-- Lets the owner's own AI agents (a Claude project, over MCP at /mcp) read and
-- change /opportunities, and what the home page says.
--
-- An agent gets in by OAuth: the owner, logged in, allows it at /connect, and it
-- swaps the one-time code for tokens of its own. Those are not session tokens:
-- they open only the functions below, for the scopes the owner ticked, until the
-- owner takes them back on /admin.
--
-- Nothing an agent does overwrites a list. Lists come from
-- scripts/upload-opportunities.mts and are replaced whole, so each change is
-- kept apart, in owner_edits, and laid over the list when it is read. Every one
-- is in owner_history with what was there before, so it can be undone.
--
-- As before: the site calls these with the publishable key, so each assumes its
-- caller is a stranger with curl.

-- ---------------------------------------------------------------------- tables

create table zetamath.agents (
  id uuid primary key default gen_random_uuid(),
  -- The account that let it in. If that stops being the owner, so does this.
  account_id uuid not null references zetamath.accounts (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  scopes text[] not null check (scopes <@ array['opportunities', 'site'] and cardinality(scopes) > 0),
  redirect text not null check (char_length(redirect) <= 300),
  -- PKCE: base64url(sha256(verifier)).
  challenge text not null check (challenge ~ '^[A-Za-z0-9_-]{43}$'),
  code_hash bytea unique,
  code_until timestamptz,
  created_at timestamptz not null default now(),
  -- Null until the code is swapped, which is when it is really connected.
  connected_at timestamptz,
  used_at timestamptz
);

create table zetamath.agent_tokens (
  token_hash bytea primary key,
  agent_id uuid not null references zetamath.agents (id) on delete cascade,
  kind text not null check (kind in ('access', 'refresh')),
  until timestamptz not null,
  -- When a refresh token was swapped for the next one.
  spent_at timestamptz,
  -- The refresh token a refresh token was got with.
  parent bytea
);
create index on zetamath.agent_tokens (agent_id);
create index on zetamath.agent_tokens (parent);

-- One row per listing changed, added or hidden. `tab` is one of the lists, a
-- list the owner or an agent made, or: 'tabs' (those made lists), 'site' (pages).
create table zetamath.owner_edits (
  tab text not null check (tab ~ '^[a-z]{1,20}$'),
  item text not null check (char_length(item) between 1 and 120),
  -- Laid over the listing of that id, or the whole of a new one.
  patch jsonb not null default '{}' check (jsonb_typeof(patch) = 'object'),
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (tab, item)
);

create table zetamath.owner_history (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who text not null,
  kind text not null check (kind in ('edit', 'mark')),
  tab text not null,
  item text not null,
  -- The row before and after; null for none.
  before jsonb,
  after jsonb,
  why text not null default '',
  bytes integer not null
);
create index on zetamath.owner_history (tab, item, id desc);
create index on zetamath.owner_history (who, at);
create index on zetamath.owner_history (at);

-- --------------------------------------------------------------------- helpers

create function zetamath.agent_for(p_token text) returns zetamath.agents
language sql stable set search_path = '' as $$
  select g from zetamath.agent_tokens t
  join zetamath.agents g on g.id = t.agent_id
  join zetamath.accounts a on a.id = g.account_id and a.owner
  where t.token_hash = zetamath.hash_token(p_token) and t.kind = 'access' and t.until > now()
$$;

-- Who this is, if they may: 'you' for the owner's own login, an agent's label for
-- one with that scope, else null.
create function zetamath.editor(p_token text, p_scope text) returns text
language plpgsql stable set search_path = '' as $$
declare
  g zetamath.agents;
begin
  if zetamath.owner_of(p_token) then
    return 'you';
  end if;
  g := zetamath.agent_for(p_token);
  if g.id is not null and p_scope = any (g.scopes) then
    return g.label;
  end if;
  return null;
end $$;

-- The scope a tab's changes need: pages are 'site', everything else is a list.
create function zetamath.scope_of(p_tab text) returns text
language sql immutable set search_path = '' as $$
  select case when p_tab = 'site' then 'site' else 'opportunities' end
$$;

create function zetamath.edit_json(e zetamath.owner_edits) returns jsonb
language sql immutable set search_path = '' as $$
  select case when e.tab is null then null else jsonb_build_object('patch', e.patch, 'hidden', e.hidden) end
$$;

create function zetamath.mark_json(m zetamath.owner_marks) returns jsonb
language sql immutable set search_path = '' as $$
  select case when m.tab is null then null else jsonb_build_object('status', m.status, 'note', m.note) end
$$;

create function zetamath.remember(
  p_who text, p_kind text, p_tab text, p_item text, p_before jsonb, p_after jsonb, p_why text) returns bigint
language plpgsql volatile set search_path = '' as $$
declare
  n bigint;
begin
  insert into zetamath.owner_history (who, kind, tab, item, before, after, why, bytes)
  values (p_who, p_kind, p_tab, p_item, p_before, p_after, left(coalesce(p_why, ''), 500),
    coalesce(octet_length(p_before::text), 0) + coalesce(octet_length(p_after::text), 0))
  returning id into n;
  -- By age, not by number: or an agent could push a change out of reach of undo by
  -- making enough of its own.
  delete from zetamath.owner_history where at < now() - interval '180 days';
  return n;
end $$;

-- Whether an agent has changed as much as it may in a day, which is far more than
-- it needs and little enough to keep.
create function zetamath.had_enough(p_who text) returns boolean
language sql stable set search_path = '' as $$
  select p_who <> 'you' and (
    select count(*) >= 2000 or coalesce(sum(h.bytes), 0) > 20000000
    from zetamath.owner_history h where h.who = p_who and h.at > now() - interval '1 day')
$$;

-- Whether the owner has said this listing may be submitted in their name. What it
-- says is what they said yes to, so only they can change it until that is done.
create function zetamath.is_approved(p_tab text, p_item text) returns boolean
language plpgsql volatile set search_path = '' as $$
begin
  -- Held to the end, so it can't be approved while it is being changed. Always
  -- taken after the listing's own lock.
  perform pg_advisory_xact_lock(20261224, hashtext('mark:' || p_tab || '/' || p_item));
  return exists (select 1 from zetamath.owner_marks m where m.tab = p_tab and m.item = p_item and m.status = 'approved');
end $$;

create function zetamath.new_agent_token(p_agent uuid, p_kind text, p_for interval, p_parent bytea) returns text
language plpgsql volatile set search_path = '' as $$
declare
  token text := 'bla_' || encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into zetamath.agent_tokens (token_hash, agent_id, kind, until, parent)
  values (zetamath.hash_token(token), p_agent, p_kind, now() + p_for, p_parent);
  return token;
end $$;

create function zetamath.agent_pair(p_agent zetamath.agents, p_parent bytea default null) returns jsonb
language plpgsql volatile set search_path = '' as $$
begin
  delete from zetamath.agent_tokens t where t.agent_id = p_agent.id and t.until <= now();
  update zetamath.agents g set used_at = now() where g.id = p_agent.id;
  return jsonb_build_object(
    'access_token', zetamath.new_agent_token(p_agent.id, 'access', interval '1 hour', null),
    'refresh_token', zetamath.new_agent_token(p_agent.id, 'refresh', interval '90 days', p_parent),
    'expires_in', 3600,
    'scopes', to_jsonb(p_agent.scopes));
end $$;

-- ---------------------------------------------------------------- letting one in

-- The owner only, by their own login: an agent can't let in another.
create function public.zetamath_agent_allow(
  p_token text, p_label text, p_scopes text[], p_redirect text, p_challenge text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  code text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if not zetamath.owner_of(p_token) then
    return '{"error": "not_owner"}';
  end if;
  -- 'you' is how the owner's own changes are signed.
  if coalesce(char_length(p_label), 0) not between 1 and 60 or lower(btrim(p_label)) in ('you', '')
     or p_scopes is null or cardinality(p_scopes) = 0 or not p_scopes <@ array['opportunities', 'site']
     or coalesce(char_length(p_redirect), 0) not between 1 and 300
     or coalesce(p_challenge, '') !~ '^[A-Za-z0-9_-]{43}$' then
    return '{"error": "bad_agent"}';
  end if;
  -- Codes nobody came back for.
  delete from zetamath.agents g where g.connected_at is null and g.code_until <= now();
  insert into zetamath.agents (account_id, label, scopes, redirect, challenge, code_hash, code_until)
  values (zetamath.account_for(p_token), p_label, p_scopes, p_redirect, p_challenge,
    zetamath.hash_token(code), now() + interval '5 minutes');
  return jsonb_build_object('code', code);
end $$;

-- The code for a first pair of tokens. Once: a code seen again means someone else
-- has it too, so what it gave out is taken back.
create function public.zetamath_agent_swap(p_code text, p_verifier text, p_redirect text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  g zetamath.agents;
begin
  select * into g from zetamath.agents where code_hash = zetamath.hash_token(p_code) for update;
  if g.id is null then
    return '{"error": "bad_code"}';
  end if;
  if g.connected_at is not null then
    delete from zetamath.agents where id = g.id;
    return '{"error": "bad_code"}';
  end if;
  if g.code_until <= now() or g.redirect is distinct from p_redirect
     or coalesce(p_verifier, '') !~ '^[A-Za-z0-9._~-]{43,128}$'
     or g.challenge <> rtrim(translate(encode(sha256(convert_to(p_verifier, 'UTF8')), 'base64'), '+/', '-_'), '=') then
    delete from zetamath.agents where id = g.id;
    return '{"error": "bad_code"}';
  end if;
  update zetamath.agents set connected_at = now() where id = g.id;
  return zetamath.agent_pair(g);
end $$;

-- A refresh token for the next pair. The same one again within two minutes is a
-- reply that got lost, and gets another pair; the first of those pairs to be used is
-- the one that goes on. Later than that, or once one has been, it has leaked, and
-- the agent is out.
create function public.zetamath_agent_refresh(p_refresh text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  t zetamath.agent_tokens;
  g zetamath.agents;
begin
  select * into t from zetamath.agent_tokens
  where token_hash = zetamath.hash_token(p_refresh) and kind = 'refresh' for update;
  if t.token_hash is null or t.until <= now() then
    return '{"error": "bad_code"}';
  end if;
  if t.spent_at < now() - interval '2 minutes'
     or exists (select 1 from zetamath.agent_tokens c where c.parent = t.token_hash and c.spent_at is not null) then
    delete from zetamath.agents where id = t.agent_id;
    return '{"error": "bad_code"}';
  end if;
  select a.* into g from zetamath.agents a
  join zetamath.accounts o on o.id = a.account_id and o.owner where a.id = t.agent_id;
  if g.id is null then
    return '{"error": "bad_code"}';
  end if;
  update zetamath.agent_tokens set spent_at = coalesce(spent_at, now()) where token_hash = t.token_hash;
  delete from zetamath.agent_tokens where parent = t.parent and token_hash <> t.token_hash;
  return zetamath.agent_pair(g, t.token_hash);
end $$;

-- What an access token is good for. Never says yes to a session token.
create function public.zetamath_agent_whoami(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g zetamath.agents := zetamath.agent_for(p_token);
begin
  if g.id is null then
    return '{"error": "bad_token"}';
  end if;
  return jsonb_build_object('id', g.id, 'label', g.label, 'scopes', to_jsonb(g.scopes));
end $$;

create function public.zetamath_agents(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not zetamath.owner_of(p_token) then
    return '{"error": "not_owner"}';
  end if;
  return jsonb_build_object('agents', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', g.id, 'label', g.label, 'scopes', to_jsonb(g.scopes), 'redirect', g.redirect,
      'connected_at', g.connected_at, 'used_at', g.used_at) order by g.connected_at desc)
    from zetamath.agents g where g.connected_at is not null), '[]'::jsonb));
end $$;

create function public.zetamath_agent_remove(p_token text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not zetamath.owner_of(p_token) then
    return '{"error": "not_owner"}';
  end if;
  delete from zetamath.agents where id = p_id;
  return '{"ok": true}';
end $$;

-- --------------------------------------------------------------------- changes

create function public.zetamath_owner_edits(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if zetamath.editor(p_token, 'opportunities') is null then
    return '{"error": "not_owner"}';
  end if;
  return jsonb_build_object('edits', coalesce((
    select jsonb_agg(jsonb_build_object(
      'tab', e.tab, 'item', e.item, 'patch', e.patch, 'hidden', e.hidden,
      'updated_at', e.updated_at) order by e.tab, e.updated_at, e.item)
    from zetamath.owner_edits e where e.tab <> 'site'), '[]'::jsonb));
end $$;

-- Lay p_patch over what is there (or, with p_replace, put it in its place), and
-- show or hide the listing (null leaves that as it is).
create function public.zetamath_owner_edit(
  p_token text, p_tab text, p_item text, p_patch jsonb default '{}', p_hidden boolean default null,
  p_replace boolean default false, p_why text default '') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  who text;
  old zetamath.owner_edits;
  new zetamath.owner_edits;
begin
  if coalesce(p_tab, '') !~ '^[a-z]{1,20}$' or coalesce(char_length(p_item), 0) not between 1 and 120
     or p_patch is null or jsonb_typeof(p_patch) <> 'object' or octet_length(p_patch::text) > 200000 then
    return '{"error": "bad_edit"}';
  end if;
  who := zetamath.editor(p_token, zetamath.scope_of(p_tab));
  if who is null then
    return '{"error": "not_owner"}';
  end if;
  -- One at a time per listing, so no change is lost and history is in order.
  perform pg_advisory_xact_lock(20261224, hashtext(p_tab || '/' || p_item));
  select * into old from zetamath.owner_edits where tab = p_tab and item = p_item;
  if old.tab is null and (select count(*) from zetamath.owner_edits) >= 20000 then
    return '{"error": "full"}';
  end if;
  if not p_replace and old.tab is not null and octet_length((old.patch || p_patch)::text) > 200000 then
    return '{"error": "bad_edit"}';
  end if;
  if zetamath.had_enough(who) then
    return '{"error": "enough_today"}';
  end if;
  if who <> 'you' and zetamath.is_approved(p_tab, p_item) then
    return '{"error": "approved"}';
  end if;
  insert into zetamath.owner_edits (tab, item, patch, hidden)
  values (p_tab, p_item, p_patch, coalesce(p_hidden, false))
  on conflict (tab, item) do update set
    patch = case when p_replace then excluded.patch else zetamath.owner_edits.patch || excluded.patch end,
    hidden = coalesce(p_hidden, zetamath.owner_edits.hidden),
    updated_at = now()
  returning * into new;
  return jsonb_build_object('change',
    zetamath.remember(who, 'edit', p_tab, p_item, zetamath.edit_json(old), zetamath.edit_json(new), p_why));
end $$;

-- Marks, for an agent as well as the owner, and remembered.
create or replace function public.zetamath_owner_marks(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if zetamath.editor(p_token, 'opportunities') is null then
    return '{"error": "not_owner"}';
  end if;
  return jsonb_build_object('marks', coalesce((
    select jsonb_agg(jsonb_build_object(
      'tab', m.tab, 'item', m.item, 'status', m.status, 'note', m.note,
      'updated_at', m.updated_at) order by m.updated_at)
    from zetamath.owner_marks m), '[]'::jsonb));
end $$;

create or replace function public.zetamath_owner_mark(
  p_token text, p_tab text, p_item text, p_status text, p_note text default ''
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  who text := zetamath.editor(p_token, 'opportunities');
  old zetamath.owner_marks;
  new zetamath.owner_marks;
begin
  if who is null then
    return '{"error": "not_owner"}';
  end if;
  if p_tab is null or p_tab !~ '^[a-z]{1,20}$' or p_item is null or char_length(p_item) not between 1 and 120
     or p_status is null or p_status !~ '^[a-z-]{1,20}$' or char_length(coalesce(p_note, '')) > 2000 then
    return '{"error": "bad_mark"}';
  end if;
  perform pg_advisory_xact_lock(20261224, hashtext('mark:' || p_tab || '/' || p_item));
  select * into old from zetamath.owner_marks where tab = p_tab and item = p_item;
  -- "Approved" is the owner's word that something may be submitted in their name,
  -- so no agent can say it for them. It can still write a note beside one.
  if who <> 'you' and p_status = 'approved' and old.status is distinct from 'approved' then
    return '{"error": "only_you"}';
  end if;
  if zetamath.had_enough(who) then
    return '{"error": "enough_today"}';
  end if;
  if p_status = 'none' and coalesce(p_note, '') = '' then
    delete from zetamath.owner_marks where tab = p_tab and item = p_item;
  else
    insert into zetamath.owner_marks (tab, item, status, note, updated_at)
    values (p_tab, p_item, p_status, coalesce(p_note, ''), now())
    on conflict (tab, item) do update
      set status = excluded.status, note = excluded.note, updated_at = now()
    returning * into new;
  end if;
  return jsonb_build_object('ok', true, 'change',
    zetamath.remember(who, 'mark', p_tab, p_item, zetamath.mark_json(old), zetamath.mark_json(new), ''));
end $$;

-- The latest changes, newest first: those the caller may make. p_before, for the
-- ones after them, is the last one's id.
create function public.zetamath_owner_history(
  p_token text, p_limit integer default 50, p_tab text default null, p_item text default null,
  p_before bigint default null, p_who text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  lists boolean := zetamath.editor(p_token, 'opportunities') is not null;
  pages boolean := zetamath.editor(p_token, 'site') is not null;
begin
  if not (lists or pages) then
    return '{"error": "not_owner"}';
  end if;
  return jsonb_build_object('changes', coalesce((
    select jsonb_agg(to_jsonb(h) order by h.id desc) from (
      select * from zetamath.owner_history x
      where (p_tab is null or x.tab = p_tab) and (p_item is null or x.item = p_item)
        and (p_before is null or x.id < p_before) and (p_who is null or x.who = p_who)
        and case when x.tab = 'site' then pages else lists end
      order by x.id desc limit least(greatest(coalesce(p_limit, 50), 1), 200)) h), '[]'::jsonb));
end $$;

-- Put a listing, page or mark back to what it was before change p_id. Refused if
-- it has changed again since, unless p_force: that would undo the later one too.
create function public.zetamath_owner_undo(p_token text, p_id bigint, p_force boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  h zetamath.owner_history;
  who text;
  now_is jsonb;
begin
  select * into h from zetamath.owner_history where id = p_id;
  -- The same answer whether it isn't there or isn't theirs.
  who := zetamath.editor(p_token, zetamath.scope_of(coalesce(h.tab, 'site')));
  if h.id is null or who is null then
    return case when zetamath.editor(p_token, 'opportunities') is null and zetamath.editor(p_token, 'site') is null
      then '{"error": "not_owner"}' else '{"error": "no_change"}' end::jsonb;
  end if;
  if h.kind = 'edit' then
    perform pg_advisory_xact_lock(20261224, hashtext(h.tab || '/' || h.item));
    select zetamath.edit_json(e) into now_is from zetamath.owner_edits e where e.tab = h.tab and e.item = h.item;
  else
    perform pg_advisory_xact_lock(20261224, hashtext('mark:' || h.tab || '/' || h.item));
    select zetamath.mark_json(m) into now_is from zetamath.owner_marks m where m.tab = h.tab and m.item = h.item;
  end if;
  if now_is is distinct from h.after and not coalesce(p_force, false) then
    return '{"error": "changed_since"}';
  end if;
  if who <> 'you' and h.kind = 'mark' and h.before ->> 'status' = 'approved'
     and now_is ->> 'status' is distinct from 'approved' then
    return '{"error": "only_you"}';
  end if;
  if who <> 'you' and h.kind = 'edit' and zetamath.is_approved(h.tab, h.item) then
    return '{"error": "approved"}';
  end if;
  if zetamath.had_enough(who) then
    return '{"error": "enough_today"}';
  end if;
  if h.kind = 'edit' then
    delete from zetamath.owner_edits where tab = h.tab and item = h.item;
    if h.before is not null then
      insert into zetamath.owner_edits (tab, item, patch, hidden)
      values (h.tab, h.item, h.before -> 'patch', (h.before ->> 'hidden')::boolean);
    end if;
  else
    delete from zetamath.owner_marks where tab = h.tab and item = h.item;
    if h.before is not null then
      insert into zetamath.owner_marks (tab, item, status, note)
      values (h.tab, h.item, h.before ->> 'status', h.before ->> 'note');
    end if;
  end if;
  return jsonb_build_object('tab', h.tab, 'item', h.item, 'change',
    zetamath.remember(who, h.kind, h.tab, h.item, now_is, h.before, 'undid change ' || h.id));
end $$;

-- ----------------------------------------------------------------------- files

-- An agent reads the lists, and only those: not the resume or the transcript.
create or replace function public.zetamath_owner_doc(p_token text, p_name text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  d zetamath.owner_docs;
begin
  if not (zetamath.owner_of(p_token)
          or (p_name like '%.json' and zetamath.editor(p_token, 'opportunities') is not null)) then
    return '{"error": "not_owner"}';
  end if;
  select * into d from zetamath.owner_docs where name = p_name;
  if d.name is null then
    return '{"error": "missing"}';
  end if;
  return jsonb_build_object(
    'type', d.content_type,
    'body', translate(encode(d.body, 'base64'), E'\n', ''),
    'updated_at', d.updated_at);
end $$;

create or replace function public.zetamath_owner_docs(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  mine boolean := zetamath.owner_of(p_token);
begin
  if not mine and zetamath.editor(p_token, 'opportunities') is null then
    return '{"error": "not_owner"}';
  end if;
  return jsonb_build_object('docs', coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', d.name, 'type', d.content_type, 'bytes', octet_length(d.body),
      'updated_at', d.updated_at) order by d.name)
    from zetamath.owner_docs d where mine or d.name like '%.json'), '[]'::jsonb));
end $$;

-- ----------------------------------------------------------------------- pages

-- What a public page says, for anyone: null until it has been changed, and once
-- taken down.
create function public.zetamath_site_page(p_page text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('page', (
    select e.patch from zetamath.owner_edits e where e.tab = 'site' and e.item = p_page and not e.hidden))
$$;

create function public.zetamath_site_pages(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if zetamath.editor(p_token, 'site') is null then
    return '{"error": "not_owner"}';
  end if;
  return jsonb_build_object('pages', coalesce((
    select jsonb_agg(jsonb_build_object('page', e.item, 'hidden', e.hidden, 'updated_at', e.updated_at) order by e.item)
    from zetamath.owner_edits e where e.tab = 'site'), '[]'::jsonb));
end $$;

-- -------------------------------------------------------------------- password

-- As in 20261222000000_throttle.sql, and a new password puts out the agents too: it
-- is what the owner changes when someone else may have been in.
create or replace function public.zetamath_change_password(
  p_token text, p_username text, p_current text, p_next text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me zetamath.accounts;
  verdict text;
begin
  select a.* into me from zetamath.accounts a where a.id = zetamath.account_for(p_token);
  if me.id is null then
    return '{"error": "not_logged_in"}';
  end if;
  if me.username is distinct from p_username then
    return '{"error": "other_account"}';
  end if;
  if not zetamath.password_allowed(p_next) then
    return '{"error": "bad_password"}';
  end if;
  verdict := zetamath.check_password(me.id, p_current, true);
  if verdict <> 'ok' then
    return jsonb_build_object('error', verdict);
  end if;
  update zetamath.accounts a set password_hash = zetamath.hash_password(p_next) where a.id = me.id;
  -- Log out everywhere else.
  delete from zetamath.sessions s
  where s.account_id = me.id and s.token_hash <> zetamath.hash_token(p_token);
  delete from zetamath.agents g where g.account_id = me.id;
  return '{"ok": true}';
end $$;

-- ------------------------------------------------------------------ privileges

revoke all on table zetamath.agents, zetamath.agent_tokens, zetamath.owner_edits, zetamath.owner_history
  from public, anon, authenticated;
alter table zetamath.agents enable row level security;
alter table zetamath.agent_tokens enable row level security;
alter table zetamath.owner_edits enable row level security;
alter table zetamath.owner_history enable row level security;

do $$
declare
  f regprocedure;
begin
  foreach f in array array[
    'zetamath.agent_for(text)', 'zetamath.editor(text, text)', 'zetamath.scope_of(text)',
    'zetamath.edit_json(zetamath.owner_edits)', 'zetamath.mark_json(zetamath.owner_marks)',
    'zetamath.remember(text, text, text, text, jsonb, jsonb, text)',
    'zetamath.had_enough(text)', 'zetamath.is_approved(text, text)',
    'zetamath.new_agent_token(uuid, text, interval, bytea)', 'zetamath.agent_pair(zetamath.agents, bytea)'
  ]::regprocedure[] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.zetamath_agent_allow(text, text, text[], text, text)',
    'public.zetamath_agent_swap(text, text, text)', 'public.zetamath_agent_refresh(text)',
    'public.zetamath_agent_whoami(text)', 'public.zetamath_agents(text)',
    'public.zetamath_agent_remove(text, uuid)', 'public.zetamath_owner_edits(text)',
    'public.zetamath_owner_edit(text, text, text, jsonb, boolean, boolean, text)',
    'public.zetamath_owner_history(text, integer, text, text, bigint, text)',
    'public.zetamath_owner_undo(text, bigint, boolean)',
    'public.zetamath_site_page(text)', 'public.zetamath_site_pages(text)'
  ]::regprocedure[] loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

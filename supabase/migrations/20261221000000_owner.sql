-- /admin and /opportunities: pages only the owner can see, on the same login as
-- zetamath and /trader.
--
-- The repo is public, so what those pages show (a transcript, cover letters,
-- cold emails, the lists they come with) lives here, not in it. As before, the
-- site calls these with the publishable key, so each function assumes its
-- caller is a stranger with curl, and the tables are in the schema the API does
-- not serve. Every function below answers nobody but the owner, except
-- owner_put, which only the server's secret key can call.

-- Files by name: "transcript.pdf", "professors.json", ...
create table zetamath.owner_docs (
  name text primary key check (name ~ '^[a-z0-9][a-z0-9._-]{0,63}$'),
  content_type text not null check (content_type ~ '^[a-z]+/[a-z0-9.+-]+$'),
  body bytea not null,
  updated_at timestamptz not null default now()
);

-- What the owner has decided about each listing: applied, skip, ready, ...
create table zetamath.owner_marks (
  tab text not null check (tab ~ '^[a-z]{1,20}$'),
  item text not null check (char_length(item) between 1 and 120),
  status text not null check (status ~ '^[a-z-]{1,20}$'),
  note text not null default '' check (char_length(note) <= 2000),
  updated_at timestamptz not null default now(),
  primary key (tab, item)
);

create function zetamath.owner_of(p_token text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(
    (select a.owner from zetamath.accounts a where a.id = zetamath.account_for(p_token)),
    false)
$$;

-- Who is logged in, without their runs: for pages that only need to know whether
-- it is the owner.
create function public.zetamath_whoami(p_token text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me zetamath.accounts;
begin
  select a.* into me from zetamath.accounts a where a.id = zetamath.account_for(p_token);
  return jsonb_build_object(
    'account', case when me.id is null then null else zetamath.account_json(me) end);
end $$;

-- One file, base64, or {"error": "not_owner"} / {"error": "missing"}.
create function public.zetamath_owner_doc(p_token text, p_name text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  d zetamath.owner_docs;
begin
  if not zetamath.owner_of(p_token) then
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

-- Every file's name, type, size and age, without the bodies.
create function public.zetamath_owner_docs(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not zetamath.owner_of(p_token) then
    return '{"error": "not_owner"}';
  end if;
  return jsonb_build_object('docs', coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', d.name, 'type', d.content_type, 'bytes', octet_length(d.body),
      'updated_at', d.updated_at) order by d.name)
    from zetamath.owner_docs d), '[]'::jsonb));
end $$;

-- Put a file. The server's secret key only: scripts/upload-opportunities.mts.
create function public.zetamath_owner_put(p_name text, p_type text, p_body text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  insert into zetamath.owner_docs (name, content_type, body, updated_at)
  values (p_name, p_type, decode(p_body, 'base64'), now())
  on conflict (name) do update
    set content_type = excluded.content_type, body = excluded.body, updated_at = now();
  return '{"ok": true}';
end $$;

create function public.zetamath_owner_marks(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not zetamath.owner_of(p_token) then
    return '{"error": "not_owner"}';
  end if;
  return jsonb_build_object('marks', coalesce((
    select jsonb_agg(jsonb_build_object(
      'tab', m.tab, 'item', m.item, 'status', m.status, 'note', m.note,
      'updated_at', m.updated_at) order by m.updated_at)
    from zetamath.owner_marks m), '[]'::jsonb));
end $$;

-- Set or, with status "none", clear one mark.
create function public.zetamath_owner_mark(
  p_token text, p_tab text, p_item text, p_status text, p_note text default ''
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not zetamath.owner_of(p_token) then
    return '{"error": "not_owner"}';
  end if;
  if p_tab !~ '^[a-z]{1,20}$' or p_item is null or char_length(p_item) not between 1 and 120
     or p_status !~ '^[a-z-]{1,20}$' or char_length(coalesce(p_note, '')) > 2000 then
    return '{"error": "bad_mark"}';
  end if;
  if p_status = 'none' and coalesce(p_note, '') = '' then
    delete from zetamath.owner_marks where tab = p_tab and item = p_item;
  else
    insert into zetamath.owner_marks (tab, item, status, note, updated_at)
    values (p_tab, p_item, p_status, coalesce(p_note, ''), now())
    on conflict (tab, item) do update
      set status = excluded.status, note = excluded.note, updated_at = now();
  end if;
  return '{"ok": true}';
end $$;

-- ------------------------------------------------------------------ privileges

revoke all on table zetamath.owner_docs, zetamath.owner_marks from public, anon, authenticated;
alter table zetamath.owner_docs enable row level security;
alter table zetamath.owner_marks enable row level security;
revoke all on function zetamath.owner_of(text) from public, anon, authenticated;

revoke all on function public.zetamath_whoami(text) from public, authenticated;
grant execute on function public.zetamath_whoami(text) to anon;
revoke all on function public.zetamath_owner_doc(text, text) from public, authenticated;
grant execute on function public.zetamath_owner_doc(text, text) to anon;
revoke all on function public.zetamath_owner_docs(text) from public, authenticated;
grant execute on function public.zetamath_owner_docs(text) to anon;
revoke all on function public.zetamath_owner_marks(text) from public, authenticated;
grant execute on function public.zetamath_owner_marks(text) to anon;
revoke all on function public.zetamath_owner_mark(text, text, text, text, text) from public, authenticated;
grant execute on function public.zetamath_owner_mark(text, text, text, text, text) to anon;

revoke all on function public.zetamath_owner_put(text, text, text) from public, anon, authenticated;
grant execute on function public.zetamath_owner_put(text, text, text) to service_role;

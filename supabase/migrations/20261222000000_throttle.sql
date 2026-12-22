-- Wrong passwords are counted per account, whoever types them, so ten from a
-- stranger at the log-in form also kept the account's own browsers from changing
-- the password, linking or unlinking Google, and deleting the account. Those all
-- need a session first, so they now have a count of their own. Logging in still
-- waits as before: letting it through would let guesses through.

alter table zetamath.attempts add column inside boolean not null default false;
comment on column zetamath.attempts.inside is
  'Checked for a browser already logged in, not at the log-in form.';

-- ------------------------------------------------------------------ helpers

-- Dropped, not left beside the new one, which a call with two arguments would
-- then be ambiguous with. zetamath_log_in() still makes that call.
drop function zetamath.check_password(uuid, text);

-- As before, 'ok', 'wrong', or 'slow_down' after ten wrong ones in fifteen minutes
-- (or forty of any kind: each one costs a bcrypt), but log-ins and checks inside a
-- session are counted apart. Pass true for inside only once a session token has
-- been checked. Callers must return normally, because raising would roll back the
-- count.
create function zetamath.check_password(who uuid, guess text, inside boolean default false) returns text
language plpgsql volatile set search_path = '' as $$
declare
  hash text;
  wrong integer;
  total integer;
begin
  -- One guess at a time, so a burst cannot outrun the count.
  select a.password_hash into hash from zetamath.accounts a where a.id = who
  for no key update;
  if hash is null then
    return 'wrong';
  end if;
  delete from zetamath.attempts t
  where t.account_id = who and t.at < now() - interval '15 minutes';
  select count(*) filter (where not t.ok), count(*) into wrong, total
  from zetamath.attempts t
  where t.account_id = who and t.inside = check_password.inside;
  if wrong >= 10 or total >= 40 then
    return 'slow_down';
  end if;
  if octet_length(guess) <= 72 and extensions.crypt(guess, hash) = hash then
    delete from zetamath.attempts t
    where t.account_id = who and t.inside = check_password.inside and not t.ok;
    insert into zetamath.attempts (account_id, ok, inside) values (who, true, inside);
    return 'ok';
  end if;
  insert into zetamath.attempts (account_id, ok, inside) values (who, false, inside);
  return 'wrong';
end $$;

revoke all on function zetamath.check_password(uuid, text, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------- what the API serves

-- These four are as before, but check the password as inside. Replacing a function
-- keeps who may call it.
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
  return '{"ok": true}';
end $$;

create or replace function public.zetamath_delete_account(p_token text, p_username text, p_password text)
returns jsonb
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
  if me.owner then
    return '{"error": "owner"}';
  end if;
  verdict := zetamath.check_password(me.id, p_password, true);
  if verdict <> 'ok' then
    return jsonb_build_object('error', verdict);
  end if;
  delete from zetamath.accounts a where a.id = me.id;
  return '{"ok": true}';
end $$;

create or replace function public.zetamath_google_link(
  p_token text, p_username text, p_password text, p_google text) returns jsonb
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
  if not zetamath.google_allowed(p_google) then
    return '{"error": "bad_google"}';
  end if;
  if me.google_hash is not null then
    return '{"error": "linked"}';
  end if;
  verdict := zetamath.check_password(me.id, p_password, true);
  if verdict <> 'ok' then
    return jsonb_build_object('error', verdict);
  end if;
  -- So that two links of one Google account cannot both find it free.
  perform pg_advisory_xact_lock(20261125);
  if exists (select 1 from zetamath.accounts a where a.google_hash = zetamath.hash_token(p_google)) then
    return '{"error": "google_taken"}';
  end if;
  -- Only if still unlinked: another tab may have linked one since `me` was read.
  update zetamath.accounts a set google_hash = zetamath.hash_token(p_google)
  where a.id = me.id and a.google_hash is null returning * into me;
  if not found then
    return '{"error": "linked"}';
  end if;
  return jsonb_build_object('account', zetamath.account_json(me));
end $$;

create or replace function public.zetamath_google_unlink(p_token text, p_username text, p_password text)
returns jsonb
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
  if me.password_hash is null then
    return '{"error": "no_password"}';
  end if;
  verdict := zetamath.check_password(me.id, p_password, true);
  if verdict <> 'ok' then
    return jsonb_build_object('error', verdict);
  end if;
  update zetamath.accounts a set google_hash = null where a.id = me.id returning * into me;
  delete from zetamath.sessions s
  where s.account_id = me.id and s.token_hash <> zetamath.hash_token(p_token);
  return jsonb_build_object('account', zetamath.account_json(me));
end $$;

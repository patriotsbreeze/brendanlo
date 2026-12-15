-- /trader: practice for trading-firm online tests, on the same accounts as
-- /zetamath. One login for both, so this adds a table and its functions. The
-- one thing it changes is runs' share of the disk, which trader attempts now
-- share with them: see disk below.
--
-- As before, the site calls these with the publishable key, so each function
-- assumes its caller is a stranger with curl, and the table is in the schema the
-- API does not serve.

create table zetamath.trader_attempts (
  account_id uuid not null references zetamath.accounts on delete cascade,
  id uuid not null,
  -- When the test ended.
  played_at timestamptz not null
    check (played_at between '2020-01-01T00:00:00Z' and '2100-01-01T00:00:00Z'),
  -- The date and the minutes behind UTC on the clock of whoever played.
  day date not null check (day between '2019-12-31' and '2100-01-02'),
  utc_offset smallint check (utc_offset between -900 and 900),
  -- A drill id from _lib/drills.ts, like "optiver-80in8" or "focus-prob.cond".
  test text not null check (test ~ '^[a-z0-9][a-z0-9.-]{0,47}$'),
  -- Points, which can be negative under negative marking, out of max.
  score real not null check (score between -2000 and 2000),
  max real not null check (max between 0 and 2000),
  seconds integer not null check (seconds between 1 and 7200),
  -- One per question: [skill, ms, outcome, points], as Item in _lib/attempts.ts.
  -- outcome is 1 right, 0 wrong, -1 skipped or out of time. Held to that shape,
  -- as parseAttempt makes it (whole ms up to an hour, points rounded to three
  -- places), so that counting items bounds the bytes: 70 at most each.
  items jsonb not null check (
    jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) <= 400
    and items::text ~ '^\[(\["[a-z]{1,8}\.[a-z0-9.-]{1,32}", \d{1,7}, -?[01], -?\d{1,3}(\.\d{1,3})?\](, )?)*\]$'),
  excluded boolean not null default false,
  saved_at timestamptz not null default now(),
  primary key (account_id, id)
);
create index trader_attempts_played_at on zetamath.trader_attempts (account_id, played_at);
create index trader_attempts_saved_at on zetamath.trader_attempts (account_id, saved_at);

comment on table zetamath.trader_attempts is
  'Each finished /trader test or drill. Written once; only excluded can change.';

-- In the shape of Attempt in _lib/attempts.ts.
create function zetamath.trader_attempts_of(who uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
    'id', t.id,
    'at', round(extract(epoch from t.played_at) * 1000)::bigint,
    'day', to_char(t.day, 'YYYY-MM-DD'),
    'offset', t.utc_offset,
    'test', t.test,
    'score', t.score,
    'max', t.max,
    'seconds', t.seconds,
    'items', t.items,
    'excluded', t.excluded
  )) order by t.played_at, t.id), '[]'::jsonb)
  from zetamath.trader_attempts t where t.account_id = who
$$;

-- Who is logged in, and their attempts. Nothing for anyone else.
create function public.zetamath_trader_read(p_token text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me zetamath.accounts;
begin
  select a.* into me from zetamath.accounts a where a.id = zetamath.account_for(p_token);
  return jsonb_build_object(
    'account', case when me.id is null then null else zetamath.account_json(me) end,
    'attempts', case when me.id is null then '[]'::jsonb else zetamath.trader_attempts_of(me.id) end);
end $$;

-- ---------------------------------------------------------------------- disk

-- Runs and trader attempts share the budget runs had alone: half the free
-- plan's disk, for all strangers together, so that they cannot fill it. A half
-- each would let them fill all of it. zetamath_save holds runs to runs_limit(),
-- which now leaves out what trader attempts take, and zetamath_trader_save
-- holds the two together to disk_limit().
create function zetamath.disk_limit() returns bigint
language sql immutable set search_path = '' as $$ select 250::bigint * 1024 * 1024 $$;

create or replace function zetamath.runs_limit() returns bigint
language sql stable set search_path = '' as $$
  select zetamath.disk_limit() - pg_total_relation_size('zetamath.trader_attempts')
$$;

-- Add attempts to p_username, which must be the one logged in: another tab may
-- have switched since these were played. One already stored keeps its score, and
-- only whether it is left out can change.
--
-- One account keeps at most 5000 attempts and 100000 questions, the owner too:
-- GET /trader/api/attempts sends them all in one reply, and the host refuses a
-- reply past 4.5 MB. An 80-question test is some 2 KB of it, so a full account
-- is about 3.5 MB. If anyone gets near that, page the read rather than raise it.
create function public.zetamath_trader_save(p_token text, p_username text, p_attempts jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me zetamath.accounts;
  fresh integer;
  fresh_items bigint;
  kept integer;
  kept_items bigint;
  today integer;
  today_items bigint;
begin
  select a.* into me from zetamath.accounts a where a.id = zetamath.account_for(p_token);
  if me.id is null then
    return '{"error": "not_logged_in"}';
  end if;
  if me.username is distinct from p_username then
    return '{"error": "other_account"}';
  end if;
  if jsonb_typeof(p_attempts) is distinct from 'array' or jsonb_array_length(p_attempts) > 100 then
    return '{"error": "bad_runs"}';
  end if;
  -- One save at a time for each account, so a burst cannot slip under the limits.
  perform 1 from zetamath.accounts a where a.id = me.id for no key update;

  -- The attempts not stored yet, and their questions (the most under one id, if
  -- an id is sent twice), which count against the limits as the stored ones do.
  select count(*), coalesce(sum(f.n), 0) into fresh, fresh_items
  from (
    select i.id, max(case when jsonb_typeof(i.items) = 'array'
      then jsonb_array_length(i.items) else 0 end) as n
    from jsonb_to_recordset(p_attempts) as i(id uuid, items jsonb)
    where i.id is not null and not exists (
      select 1 from zetamath.trader_attempts t where t.account_id = me.id and t.id = i.id)
    group by i.id) f;
  if fresh > 0 then
    -- The disk strangers share with runs: see disk above. The owner can always save.
    if not me.owner and pg_total_relation_size('zetamath.runs')
        + pg_total_relation_size('zetamath.trader_attempts') > zetamath.disk_limit() then
      return '{"error": "slow_down"}';
    end if;
    select count(*), coalesce(sum(jsonb_array_length(t.items)), 0) into kept, kept_items
    from zetamath.trader_attempts t where t.account_id = me.id;
    if kept + fresh > 5000 or kept_items + fresh_items > 100000 then
      return '{"error": "full"}';
    end if;
    if not me.owner then
      select count(*), coalesce(sum(jsonb_array_length(t.items)), 0) into today, today_items
      from zetamath.trader_attempts t
      where t.account_id = me.id and t.saved_at > now() - interval '1 day';
      if today + fresh > 1000 or today_items + fresh_items > zetamath.answers_limit() then
        return '{"error": "slow_down"}';
      end if;
    end if;
  end if;

  insert into zetamath.trader_attempts as t
    (account_id, id, played_at, day, utc_offset, test, score, max, seconds, items, excluded)
  select distinct on (i.id) me.id, i.id, timestamptz 'epoch' + i.at * interval '1 millisecond',
    i.day, i."offset", i.test, i.score, i.max, i.seconds, i.items, coalesce(i.excluded, false)
  from jsonb_to_recordset(p_attempts) as i(
    id uuid, at bigint, day date, "offset" smallint, test text, score real, max real,
    seconds integer, items jsonb, excluded boolean)
  order by i.id
  on conflict (account_id, id) do update set excluded = excluded.excluded
    where t.excluded <> excluded.excluded;

  return '{"ok": true}';
end $$;

-- ------------------------------------------------------------------ privileges

revoke all on table zetamath.trader_attempts from public, anon, authenticated;
alter table zetamath.trader_attempts enable row level security;
revoke all on function zetamath.trader_attempts_of(uuid) from public, anon, authenticated;
revoke all on function zetamath.disk_limit() from public, anon, authenticated;

revoke all on function public.zetamath_trader_read(text) from public, authenticated;
grant execute on function public.zetamath_trader_read(text) to anon;
revoke all on function public.zetamath_trader_save(text, text, jsonb) from public, authenticated;
grant execute on function public.zetamath_trader_save(text, text, jsonb) to anon;

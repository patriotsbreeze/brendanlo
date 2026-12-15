/* Checks the /trader functions in supabase/migrations against a real Postgres,
 * in this process:
 *   node scripts/test-trader-db.mts
 * As scripts/test-db.mts does for zetamath: everything as the anonymous role,
 * which is all a stranger with the publishable key can do. The accounts are
 * zetamath's, so a zetamath login is a trader login. */

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { callAsAnon, open } from "../src/app/(zetamath)/zetamath/_server/devdb.ts";
import { STANDARD_KEY } from "../src/app/(zetamath)/zetamath/_lib/problems.ts";
import { parseAttempt, type Attempt } from "../src/app/(trader)/trader/_lib/attempts.ts";
import { SKILL_IDS } from "../src/app/(trader)/trader/_lib/skills.ts";

const db = await open();
await db.exec(`insert into zetamath.accounts (username, password_hash, owner)
  values ('blo', zetamath.hash_password('owner pass'), true)`);

type Answer = {
  error?: string;
  ok?: boolean;
  token: string;
  account: { username: string; owner: boolean; password: boolean; google: boolean } | null;
  attempts: Record<string, unknown>[];
};

const call = async (fn: string, args: Record<string, unknown> = {}) =>
  (await callAsAnon(db, `zetamath_${fn}`, args)) as Answer;
const signUp = (u: string, p: string) => call("sign_up", { p_username: u, p_password: p });
const read = (t: unknown) => call("trader_read", { p_token: t });
const save = (t: unknown, u: unknown, attempts: unknown) =>
  call("trader_save", { p_token: t, p_username: u, p_attempts: attempts });
const one = async (sql: string) => Object.values((await db.query<Record<string, unknown>>(sql)).rows[0])[0];

const AT = Date.UTC(2026, 11, 15, 18, 30, 0, 0);
const attempt = (over: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  at: AT,
  day: "2026-12-15",
  offset: 360,
  test: "optiver-80in8",
  score: 41,
  max: 80,
  seconds: 480,
  items: [
    ["math.add", 2100, 1, 1],
    ["math.frac", 7400, 0, -2],
    ["math.dec", 9000, -1, 0],
  ],
  ...over,
});

let count = 0;
async function test(name: string, body: () => Promise<void>) {
  try {
    await body();
    count++;
  } catch (e) {
    console.error(`FAILED: ${name}`);
    throw e;
  }
}

await test("a zetamath login reads and saves trader attempts", async () => {
  const { token } = await signUp("trader_one", "password1");
  const empty = await read(token);
  assert.deepEqual(empty.account, { username: "trader_one", owner: false, password: true, google: false });
  assert.deepEqual(empty.attempts, []);
  const sent = attempt();
  assert.deepEqual(await save(token, "trader_one", [sent]), { ok: true });
  const back = (await read(token)).attempts;
  assert.equal(back.length, 1);
  assert.deepEqual(parseAttempt(back[0]), sent);
});

await test("fractional and negative scores come back as sent", async () => {
  const { token } = await signUp("trader_two", "password1");
  const sent = [
    attempt({ test: "optiver-intervals", score: 7.25, max: 15, seconds: 700 }),
    attempt({ id: randomUUID(), score: -12, at: AT + 1000 }),
  ];
  await save(token, "trader_two", sent);
  const back = (await read(token)).attempts.map(parseAttempt);
  assert.deepEqual(back, sent);
});

await test("nobody else's attempts, and nothing logged out", async () => {
  const a = await signUp("trader_a", "password1");
  const b = await signUp("trader_b", "password1");
  await save(a.token, "trader_a", [attempt()]);
  assert.deepEqual((await read(b.token)).attempts, []);
  assert.deepEqual(await read(null), { account: null, attempts: [] });
  assert.deepEqual(await read("0".repeat(64)), { account: null, attempts: [] });
  assert.equal((await save(null, "trader_a", [attempt()])).error, "not_logged_in");
  assert.equal((await save(b.token, "trader_a", [attempt()])).error, "other_account");
});

await test("a stored attempt keeps its score; only excluded changes", async () => {
  const { token } = await signUp("trader_c", "password1");
  const sent = attempt();
  await save(token, "trader_c", [sent]);
  await save(token, "trader_c", [{ ...sent, score: 80, excluded: true }]);
  const [back] = (await read(token)).attempts;
  assert.equal(back.score, 41);
  assert.equal(back.excluded, true);
  await save(token, "trader_c", [{ ...sent, excluded: false }]);
  assert.equal((await read(token)).attempts[0].excluded, false);
});

await test("bad attempts are refused by the database too", async () => {
  const { token } = await signUp("trader_d", "password1");
  const refused = async (over: Record<string, unknown>) => {
    await assert.rejects(save(token, "trader_d", [attempt(over)]));
  };
  await refused({ test: "Not A Test" });
  await refused({ test: "" });
  await refused({ score: 5000 });
  await refused({ seconds: 0 });
  await refused({ items: { not: "an array" } });
  await refused({ items: Array.from({ length: 401 }, () => ["math.add", 1, 1, 1]) });
  assert.equal((await save(token, "trader_d", { nope: 1 })).error, "bad_runs");
  assert.equal((await save(token, "trader_d", Array.from({ length: 101 }, () => attempt()))).error, "bad_runs");
  assert.deepEqual((await read(token)).attempts, []);
});

await test("deleting the account deletes its attempts", async () => {
  const { token } = await signUp("trader_e", "password1");
  await save(token, "trader_e", [attempt()]);
  await call("delete_account", { p_token: token, p_username: "trader_e", p_password: "password1" });
  const left = await db.query(
    "select count(*)::int n from zetamath.trader_attempts t where not exists (select 1 from zetamath.accounts a where a.id = t.account_id)",
  );
  assert.equal((left.rows[0] as { n: number }).n, 0);
});

await test("the table is out of the API's reach", async () => {
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.exec("set local role anon");
      await tx.query("select * from zetamath.trader_attempts");
    }),
  );
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.exec("set local role anon");
      await tx.query("select zetamath.trader_attempts_of(gen_random_uuid())");
    }),
  );
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.exec("set local role anon");
      await tx.query("select zetamath.disk_limit()");
    }),
  );
});

await test("items are held to the shape parseAttempt makes", async () => {
  const { token } = await signUp("trader_g", "password1");
  // As the route sends them: parsed, then JSON on the way to the database.
  const parsed = (raw: unknown) => JSON.parse(JSON.stringify(parseAttempt(raw))) as Attempt;
  const edges = parsed(attempt({
    items: [
      ...[...SKILL_IDS].map((s) => [s, 1234.56, 1, 1]),
      ["math.add", 0, -1, -100],
      ["math.add", 3_600_000, 0, 100],
      ["prob.cond", 42, 1, 0.001],
      ["prob.cond", 42, 0, -0.0004],
      ["mm.width", 9000, 1, 0.6180339887],
      ["mm.risk", 9000, 0, 1 / 3],
      ["est.calc", 9000, 0, -99.9999],
      ["seq.frac", 9000, 1, 7.25],
    ],
  }));
  const random = Array.from({ length: 100 }, (_, n) =>
    parsed(attempt({
      at: AT + 1 + n,
      items: Array.from({ length: Math.floor(Math.random() * 81) }, () => [
        [...SKILL_IDS][Math.floor(Math.random() * SKILL_IDS.size)],
        Math.random() * 3_600_000,
        [1, 0, -1][Math.floor(Math.random() * 3)],
        (Math.random() * 2 - 1) * 100,
      ]),
    })),
  );
  assert.deepEqual(await save(token, "trader_g", [edges]), { ok: true });
  assert.deepEqual(await save(token, "trader_g", random), { ok: true });
  const back = (await read(token)).attempts.map(parseAttempt);
  assert.deepEqual(back, [edges, ...random]);

  // Anything else, which only a direct call could send, and which could be
  // big where an item should be small.
  const blob = "x".repeat(30000);
  for (const items of [
    [blob],
    [{ skill: "math.add" }],
    [["math.add", 1, 1, blob]],
    [["math.add", 1, 1, 1, blob]],
    [[`${"m".repeat(30000)}.add`, 1, 1, 1]],
    [["math.add", 1e300, 1, 1]],
    [["math.add", 1, 1, 1.0001]],
    [["math.add", -1, 1, 1]],
    [["math.add", 1, 2, 1]],
    [["Math.Add", 1, 1, 1]],
  ]) {
    await assert.rejects(save(token, "trader_g", [attempt({ items })]), /trader_attempts_items_check/);
  }
  assert.equal((await read(token)).attempts.length, 101);
});

await test("a batch's own questions count against the daily cap", async () => {
  const { token } = await signUp("trader_h", "password1");
  const full = () => attempt({ items: Array.from({ length: 400 }, () => ["math.add", 2100, 1, 1]) });
  // 51 x 400 is past twenty thousand with nothing stored yet.
  assert.equal((await save(token, "trader_h", Array.from({ length: 51 }, full))).error, "slow_down");
  assert.deepEqual((await read(token)).attempts, []);
  const sent = Array.from({ length: 50 }, full);
  assert.deepEqual(await save(token, "trader_h", sent), { ok: true });
  assert.equal((await save(token, "trader_h", [attempt()])).error, "slow_down");
  // One already stored is not new, so it can still be left out.
  assert.deepEqual(await save(token, "trader_h", [{ ...sent[0], excluded: true }]), { ok: true });
  // An id sent twice counts once, at its bigger size.
  // 51 copies of one 400-question attempt would be 20,400 summed, but are 400.
  const twice = await signUp("trader_i", "password1");
  const big = full();
  assert.deepEqual(await save(twice.token, "trader_i", Array.from({ length: 51 }, () => big)), { ok: true });
  // The same id with 0 and 400, then 49 x 400 and 1: 20,001 at the bigger size, 19,601 at the smaller.
  const again = await signUp("trader_dup", "password1");
  const x = full();
  assert.equal((await save(again.token, "trader_dup", [{ ...x, items: [] }, x]
    .concat(Array.from({ length: 49 }, full), [attempt({ items: [["math.add", 2100, 1, 1]] })]))).error, "slow_down");
});

await test("runs and trader attempts share one disk budget", async () => {
  const setDisk = (bytes: number | string) =>
    db.exec(`create or replace function zetamath.disk_limit() returns bigint
      language sql immutable set search_path = '' as 'select ${bytes}::bigint'`);
  const runs = Number(await one("select pg_total_relation_size('zetamath.runs')"));
  const trader = Number(await one("select pg_total_relation_size('zetamath.trader_attempts')"));
  assert.ok(runs > 0 && trader > 0);
  const { token } = await signUp("trader_j", "password1");
  const run = () => ({
    id: randomUUID(), at: AT, day: "2026-12-15", offset: 360, score: 27, seconds: 120,
    settings: STANDARD_KEY, ops: { add: [7, 29000], sub: [6, 27840], mul: [8, 54400], div: [6, 38940] },
  });
  const zetamathSave = (t: string, u: string) =>
    callAsAnon(db, "zetamath_save", { p_token: t, p_username: u, p_runs: [run()] }) as Promise<Answer>;
  const stored = attempt();
  assert.deepEqual(await save(token, "trader_j", [stored]), { ok: true });
  // Each table alone is well under this; the two together are just past it.
  await setDisk(runs + trader - 1);
  try {
    assert.equal((await save(token, "trader_j", [attempt()])).error, "slow_down");
    assert.equal((await zetamathSave(token, "trader_j")).error, "slow_down");
    assert.deepEqual(await save(token, "trader_j", [{ ...stored, excluded: true }]), { ok: true });
    const owner = await call("log_in", { p_username: "blo", p_password: "owner pass" });
    assert.deepEqual(await save(owner.token, "blo", [attempt()]), { ok: true });
    assert.equal((await zetamathSave(owner.token, "blo")).error, undefined);
    await setDisk(runs + trader + 64 * 1024 * 1024);
    assert.deepEqual(await save(token, "trader_j", [attempt()]), { ok: true });
    assert.equal((await zetamathSave(token, "trader_j")).error, undefined);
  } finally {
    await setDisk("250 * 1024 * 1024");
  }
});

await test("the daily cap holds for everyone but the owner", async () => {
  const { token } = await signUp("trader_f", "password1");
  await db.exec(`insert into zetamath.trader_attempts (account_id, id, played_at, day, test, score, max, seconds, items)
    select a.id, gen_random_uuid(), now(), current_date, 'optiver-80in8', 1, 1, 1, '[]'
    from zetamath.accounts a, generate_series(1, 1000) where a.username = 'trader_f'`);
  assert.equal((await save(token, "trader_f", [attempt()])).error, "slow_down");
  const owner = await call("log_in", { p_username: "blo", p_password: "owner pass" });
  await db.exec(`insert into zetamath.trader_attempts (account_id, id, played_at, day, test, score, max, seconds, items)
    select a.id, gen_random_uuid(), now(), current_date, 'optiver-80in8', 1, 1, 1, '[]'
    from zetamath.accounts a, generate_series(1, 1000) where a.username = 'blo'`);
  assert.deepEqual(await save(owner.token, "blo", [attempt()]), { ok: true });
});

await test("one account keeps at most 5000 attempts and 100000 questions, the owner too", async () => {
  // Saved days ago, so that only this limit is in the way.
  const fill = (username: string, rows: number, items: number) =>
    db.exec(`insert into zetamath.trader_attempts
        (account_id, id, played_at, day, test, score, max, seconds, items, saved_at)
      select a.id, gen_random_uuid(), now(), current_date, 'optiver-80in8', 1, 1, 1,
        coalesce((select jsonb_agg('["math.add", 1, 1, 1]'::jsonb) from generate_series(1, ${items})), '[]'),
        now() - interval '2 days'
      from zetamath.accounts a, generate_series(1, ${rows}) where a.username = '${username}'`);
  const many = await signUp("trader_k", "password1");
  await fill("trader_k", 250, 400);
  assert.equal((await save(many.token, "trader_k", [attempt()])).error, "full");
  assert.deepEqual(await save(many.token, "trader_k", [attempt({ items: [] })]), { ok: true });
  const often = await signUp("trader_l", "password1");
  await fill("trader_l", 4999, 0);
  assert.deepEqual(await save(often.token, "trader_l", [attempt()]), { ok: true });
  assert.equal((await save(often.token, "trader_l", [attempt()])).error, "full");
  const owner = await call("log_in", { p_username: "blo", p_password: "owner pass" });
  const has = Number(await one(`select count(*) from zetamath.trader_attempts t
    join zetamath.accounts a on a.id = t.account_id where a.username = 'blo'`));
  await fill("blo", 5000 - has, 0);
  assert.equal((await save(owner.token, "blo", [attempt()])).error, "full");
});

console.log(`${count} trader database tests passed.`);

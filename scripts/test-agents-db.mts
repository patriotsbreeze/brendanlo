/* Checks supabase/migrations/20261224000000_agents.sql: how an agent gets in, what
 * it may touch, and that every change can be undone.
 *   node scripts/test-agents-db.mts
 * As in test-owner-db.mts, everything goes through the anonymous role. */

import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { callAs, callAsAnon, open } from "../src/app/(zetamath)/zetamath/_server/devdb.ts";

const db = await open();
await db.exec(`insert into zetamath.accounts (username, password_hash, owner)
  values ('blo', zetamath.hash_password('owner pass'), true)`);

type Answer = Record<string, unknown> & { error?: string };
const call = async (fn: string, args: Record<string, unknown> = {}) => (await callAsAnon(db, `zetamath_${fn}`, args)) as Answer;
const login = async (u: string, p: string) => (await call("log_in", { p_username: u, p_password: p })).token as string;
const owner = await login("blo", "owner pass");
const friend = (await call("sign_up", { p_username: "friend", p_password: "friend pass" })).token as string;

const REDIRECT = "https://claude.ai/api/mcp/auth_callback";
const pkce = () => {
  const verifier = randomBytes(32).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
};
const allow = (token: string, scopes: string[], challenge: string) =>
  call("agent_allow", { p_token: token, p_label: "Claude", p_scopes: scopes, p_redirect: REDIRECT, p_challenge: challenge });
async function connect(scopes: string[]) {
  const { verifier, challenge } = pkce();
  const { code } = await allow(owner, scopes, challenge);
  const t = await call("agent_swap", { p_code: code, p_verifier: verifier, p_redirect: REDIRECT });
  return { code: code as string, verifier, access: t.access_token as string, refresh: t.refresh_token as string };
}

// ------------------------------------------------------------------ getting in
{
  const { challenge, verifier } = pkce();
  assert.equal((await allow(friend, ["opportunities"], challenge)).error, "not_owner");
  assert.equal((await allow("nope", ["opportunities"], challenge)).error, "not_owner");
  assert.equal((await allow(owner, [], challenge)).error, "bad_agent");
  assert.equal((await allow(owner, ["everything"], challenge)).error, "bad_agent");
  assert.equal((await allow(owner, ["site"], "short")).error, "bad_agent");

  // Wrong verifier, wrong redirect: each burns the code.
  for (const bad of [{ p_verifier: pkce().verifier }, { p_redirect: "https://claude.ai/other" }]) {
    const { code } = await allow(owner, ["site"], challenge);
    assert.equal((await call("agent_swap", { p_code: code, p_verifier: verifier, p_redirect: REDIRECT, ...bad })).error, "bad_code");
    assert.equal((await call("agent_swap", { p_code: code, p_verifier: verifier, p_redirect: REDIRECT })).error, "bad_code");
  }
  // Too late.
  const { code } = await allow(owner, ["site"], challenge);
  await db.exec("update zetamath.agents set code_until = now() - interval '1 second' where connected_at is null");
  assert.equal((await call("agent_swap", { p_code: code, p_verifier: verifier, p_redirect: REDIRECT })).error, "bad_code");
}

const lists = await connect(["opportunities"]);
const pages = await connect(["site"]);
assert.deepEqual((await call("agent_whoami", { p_token: lists.access })).scopes, ["opportunities"]);
for (const t of [owner, friend, lists.refresh, "nope", null]) {
  assert.equal((await call("agent_whoami", { p_token: t })).error, "bad_token");
}
// An agent's token is not a login, and can't manage agents.
assert.equal((await call("whoami", { p_token: lists.access })).account, null);
assert.equal((await call("agents", { p_token: lists.access })).error, "not_owner");
assert.equal((await allow(lists.access, ["site"], pkce().challenge)).error, "not_owner");
assert.equal(((await call("agents", { p_token: owner })).agents as unknown[]).length, 2);

// ---------------------------------------------------------------- what it reads
for (const [name, type] of [["yc.json", "application/json"], ["transcript.pdf", "application/pdf"]]) {
  await callAs(db, "zetamath_owner_put", { p_name: name, p_type: type, p_body: "W10=" }, "service_role");
}
assert.equal((await call("owner_doc", { p_token: lists.access, p_name: "yc.json" })).body, "W10=");
assert.equal((await call("owner_doc", { p_token: lists.access, p_name: "transcript.pdf" })).error, "not_owner");
assert.equal((await call("owner_doc", { p_token: owner, p_name: "transcript.pdf" })).body, "W10=");
assert.deepEqual(((await call("owner_docs", { p_token: lists.access })).docs as { name: string }[]).map((d) => d.name), ["yc.json"]);
assert.equal(((await call("owner_docs", { p_token: owner })).docs as unknown[]).length, 2);
for (const t of [pages.access, friend, null]) {
  assert.equal((await call("owner_doc", { p_token: t, p_name: "yc.json" })).error, "not_owner");
  assert.equal((await call("owner_docs", { p_token: t })).error, "not_owner");
  assert.equal((await call("owner_edits", { p_token: t })).error, "not_owner");
  assert.equal((await call("owner_marks", { p_token: t })).error, "not_owner");
}

// ------------------------------------------------------------ what it can change
const edit = (token: string | null, tab: string, item: string, patch: unknown, more: Record<string, unknown> = {}) =>
  call("owner_edit", { p_token: token, p_tab: tab, p_item: item, p_patch: JSON.stringify(patch), ...more });
const edits = async () => (await call("owner_edits", { p_token: owner })).edits as { tab: string; item: string; patch: Record<string, unknown>; hidden: boolean }[];

for (const t of [friend, "nope", null, pages.access]) assert.equal((await edit(t, "yc", "a", { title: "x" })).error, "not_owner");
assert.equal((await edit(lists.access, "site", "home", { bio: "x" })).error, "not_owner");
assert.equal((await edit(lists.access, "YC", "a", {})).error, "bad_edit");
assert.equal((await edit(lists.access, "yc", "", {})).error, "bad_edit");
assert.equal((await edit(lists.access, "yc", "a", [1])).error, "bad_edit");
assert.equal((await edit(lists.access, "yc", "a", { big: "x".repeat(200_001) })).error, "bad_edit");

const one = await edit(lists.access, "yc", "a", { title: "x", pay: { min: 1 } }, { p_why: "typo" });
assert.equal(typeof one.change, "number");
const two = await edit(lists.access, "yc", "a", { status: "closed" });
assert.deepEqual(await edits().then((l) => l.map(({ tab, item, patch, hidden }) => ({ tab, item, patch, hidden }))), [
  { tab: "yc", item: "a", patch: { title: "x", pay: { min: 1 }, status: "closed" }, hidden: false },
]);
const three = await edit(lists.access, "yc", "a", {}, { p_hidden: true });
assert.equal((await edits())[0].hidden, true);

// Undo: the last one goes back; an earlier one says it has changed since.
assert.equal((await call("owner_undo", { p_token: lists.access, p_id: one.change })).error, "changed_since");
assert.equal((await call("owner_undo", { p_token: pages.access, p_id: three.change })).error, "no_change");
assert.equal((await call("owner_undo", { p_token: friend, p_id: three.change })).error, "not_owner");
assert.equal((await call("owner_undo", { p_token: friend, p_id: 999 })).error, "not_owner");
assert.ok((await call("owner_undo", { p_token: lists.access, p_id: three.change })).change);
assert.equal((await edits())[0].hidden, false);
assert.ok((await call("owner_undo", { p_token: owner, p_id: two.change })).change);
assert.deepEqual((await edits())[0].patch, { title: "x", pay: { min: 1 } });
assert.ok((await call("owner_undo", { p_token: owner, p_id: one.change })).change);
assert.deepEqual(await edits(), []);

// Marks.
assert.equal((await call("owner_mark", { p_token: pages.access, p_tab: "yc", p_item: "a", p_status: "applied" })).error, "not_owner");
await call("owner_mark", { p_token: owner, p_tab: "yc", p_item: "a", p_status: "interested", p_note: "mine" });
const marked = await call("owner_mark", { p_token: lists.access, p_tab: "yc", p_item: "a", p_status: "applied" });
await call("owner_undo", { p_token: owner, p_id: marked.change });
const [m] = (await call("owner_marks", { p_token: lists.access })).marks as { status: string; note: string }[];
assert.deepEqual([m.status, m.note], ["interested", "mine"]);

// Only the owner can say something may be submitted, however it is asked.
const mark = (token: string, status: string, note = "") =>
  call("owner_mark", { p_token: token, p_tab: "handshake", p_item: "h", p_status: status, p_note: note });
assert.equal((await mark(lists.access, "approved")).error, "only_you");
await mark(owner, "approved");
const unapproved = await mark(owner, "interested");
assert.equal((await call("owner_undo", { p_token: lists.access, p_id: unapproved.change })).error, "only_you");
assert.equal((await call("owner_undo", { p_token: lists.access, p_id: unapproved.change, p_force: true })).error, "only_you");
await call("owner_undo", { p_token: owner, p_id: unapproved.change });
assert.ok((await mark(lists.access, "approved", "resume tailored")).ok, "a note beside it is fine");
// And what they said yes to stays as it was until it isn't approved any more.
const letter = { coverLetter: "mine" };
const drafted = await edit(owner, "handshake", "h", letter);
for (const more of [{}, { p_replace: true }, { p_hidden: true }]) {
  assert.equal((await edit(lists.access, "handshake", "h", { coverLetter: "theirs" }, more)).error, "approved");
}
assert.equal((await call("owner_undo", { p_token: lists.access, p_id: drafted.change })).error, "approved");
assert.deepEqual((await edits()).find((e) => e.item === "h")?.patch, letter);
await mark(lists.access, "interested");
assert.ok((await edit(lists.access, "handshake", "h", { coverLetter: "theirs" })).change);
assert.equal((await mark(lists.access, "approved")).error, "only_you", "and it can't then put that back");

// A row can't be grown past the limit a piece at a time.
await edit(lists.access, "yc", "big", { a: "x".repeat(150_000) });
assert.equal((await edit(lists.access, "yc", "big", { b: "x".repeat(150_000) })).error, "bad_edit");

// History: who, newest first, and only the part they may change.
const changes = async (t: string) => (await call("owner_history", { p_token: t })).changes as { who: string; tab: string; why: string; id: number }[];
await edit(pages.access, "site", "home", { bio: "hi" });
assert.deepEqual((await changes(pages.access)).map((c) => [c.who, c.tab]), [["Claude", "site"]]);
assert.ok((await changes(lists.access)).every((c) => c.tab !== "site"));
assert.equal((await changes(owner)).length, (await changes(lists.access)).length + 1);
assert.ok((await changes(owner)).some((c) => c.why === "typo"));
assert.equal((await call("owner_history", { p_token: friend })).error, "not_owner");
{
  const all = await changes(owner);
  const page = async (more: Record<string, unknown>) =>
    ((await call("owner_history", { p_token: owner, ...more })).changes as { id: number; who: string }[]).map((c) => c.id);
  assert.deepEqual(await page({ p_limit: 2 }), all.slice(0, 2).map((c) => c.id));
  assert.deepEqual(await page({ p_limit: 2, p_before: all[1].id }), all.slice(2, 4).map((c) => c.id));
  assert.deepEqual(await page({ p_who: "you" }), all.filter((c) => c.who === "you").map((c) => c.id));

  // An agent runs out before it can bury anything; the owner doesn't, and only age
  // takes a change out of reach.
  await db.exec(`insert into zetamath.owner_history (who, kind, tab, item, bytes) select 'Claude', 'mark', 'yc', 'z', 10 from generate_series(1, 6000)`);
  assert.equal((await edit(lists.access, "yc", "more", { title: "x" })).error, "enough_today");
  assert.equal((await mark(lists.access, "interested", "again")).error, "enough_today");
  assert.ok((await edit(owner, "yc", "more", { title: "x" })).change);
  assert.ok((await call("owner_undo", { p_token: owner, p_id: drafted.change, p_force: true })).change, "still there");
  await db.exec("delete from zetamath.owner_history where item = 'z'");
  await db.exec(`update zetamath.owner_history set at = now() - interval '181 days' where id = ${Number(drafted.change)}`);
  await edit(owner, "yc", "more", { title: "y" });
  assert.equal((await call("owner_undo", { p_token: owner, p_id: drafted.change })).error, "no_change");
}

// ----------------------------------------------------------------------- pages
assert.deepEqual((await call("site_page", { p_page: "home" })).page, { bio: "hi" });
assert.equal((await call("site_page", { p_page: "nope" })).page, null);
await edit(pages.access, "site", "home", { links: [] }, { p_replace: true });
assert.deepEqual((await call("site_page", { p_page: "home" })).page, { links: [] });
await edit(pages.access, "site", "home", {}, { p_hidden: true });
assert.equal((await call("site_page", { p_page: "home" })).page, null);
// Strangers can't read a list through the page function, and lists don't show pages.
assert.equal((await call("site_page", { p_page: "a" })).page, null);
assert.ok((await edits()).every((e) => e.tab !== "site"));
for (const t of [lists.access, friend, null]) assert.equal((await call("site_pages", { p_token: t })).error, "not_owner");
assert.equal(((await call("site_pages", { p_token: pages.access })).pages as unknown[]).length, 1);

// ------------------------------------------------------------- staying in, or not
const next = await call("agent_refresh", { p_refresh: lists.refresh });
assert.deepEqual((await call("agent_whoami", { p_token: next.access_token })).scopes, ["opportunities"]);
const retried = await call("agent_refresh", { p_refresh: lists.refresh });
assert.ok(retried.access_token, "a retry soon after is fine");
assert.equal((await call("agent_refresh", { p_refresh: next.access_token })).error, "bad_code");
// Of the two pairs, the one used first goes on and the other is dead.
const third = await call("agent_refresh", { p_refresh: retried.refresh_token });
assert.ok(third.access_token);
assert.equal((await call("agent_refresh", { p_refresh: next.refresh_token })).error, "bad_code");
assert.ok(!(await call("agent_whoami", { p_token: third.access_token })).error);
assert.equal((await call("agent_refresh", { p_refresh: lists.refresh })).error, "bad_code");
assert.equal((await call("agent_whoami", { p_token: next.access_token })).error, "bad_token", "a leaked one ends them all");
{
  const slow = await connect(["opportunities"]);
  const got = await call("agent_refresh", { p_refresh: slow.refresh });
  await db.exec("update zetamath.agent_tokens set spent_at = now() - interval '3 minutes' where spent_at is not null");
  assert.equal((await call("agent_refresh", { p_refresh: slow.refresh })).error, "bad_code");
  assert.equal((await call("agent_whoami", { p_token: got.access_token })).error, "bad_token");

  // A new password puts out agents as well as other logins.
  const there = await connect(["opportunities"]);
  assert.ok((await call("change_password", { p_token: owner, p_username: "blo", p_current: "owner pass", p_next: "owner pass 2" })).ok);
  assert.equal((await call("agent_whoami", { p_token: there.access })).error, "bad_token");
  assert.equal((await call("agent_refresh", { p_refresh: there.refresh })).error, "bad_code");
}
const more = await connect(["site"]);
Object.assign(pages, more);

// A code used twice ends what it gave.
assert.ok(await call("agent_whoami", { p_token: pages.access }).then((a) => !a.error));
await call("agent_swap", { p_code: pages.code, p_verifier: pages.verifier, p_redirect: REDIRECT });
assert.equal((await call("agent_whoami", { p_token: pages.access })).error, "bad_token");

const last = await connect(["opportunities", "site"]);
await db.exec("update zetamath.agent_tokens set until = now() where kind = 'access'");
assert.equal((await call("agent_whoami", { p_token: last.access })).error, "bad_token", "expired");
const again = await call("agent_refresh", { p_refresh: last.refresh });
const [{ id }] = (await call("agents", { p_token: owner })).agents as { id: string }[];
assert.equal((await call("agent_remove", { p_token: friend, p_id: id })).error, "not_owner");
await call("agent_remove", { p_token: owner, p_id: id });
assert.equal((await call("agent_whoami", { p_token: again.access_token })).error, "bad_token", "removed");
assert.equal((await call("agent_refresh", { p_refresh: again.refresh_token })).error, "bad_code");

// Tables and helpers stay out of reach.
for (const sql of ["select * from zetamath.agents", "select * from zetamath.owner_edits", "select zetamath.editor('x', 'site')"]) {
  await assert.rejects(db.transaction(async (tx) => {
    await tx.exec("set local role anon");
    await tx.query(sql);
  }));
}
console.log("agents db: ok");

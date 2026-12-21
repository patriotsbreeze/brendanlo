/* Checks the owner-only functions in supabase/migrations/20261221000000_owner.sql:
 *   node scripts/test-owner-db.mts
 * As in test-db.mts, everything a stranger can do goes through the anonymous
 * role, and owner_put through service_role, as only the server can. */

import assert from "node:assert/strict";
import { callAs, callAsAnon, open } from "../src/app/(zetamath)/zetamath/_server/devdb.ts";

const db = await open();
await db.exec(`insert into zetamath.accounts (username, password_hash, owner)
  values ('blo', zetamath.hash_password('owner pass'), true)`);

type Answer = Record<string, unknown> & { error?: string; token?: string };
const call = async (fn: string, args: Record<string, unknown> = {}) =>
  (await callAsAnon(db, `zetamath_${fn}`, args)) as Answer;
const asServer = async (fn: string, args: Record<string, unknown>) =>
  (await callAs(db, `zetamath_${fn}`, args, "service_role")) as Answer;

const owner = (await call("log_in", { p_username: "blo", p_password: "owner pass" })).token as string;
const friend = (await call("sign_up", { p_username: "friend", p_password: "friend pass" })).token as string;
assert.ok(owner && friend);

// whoami
assert.deepEqual((await call("whoami", { p_token: owner })).account, {
  username: "blo", owner: true, password: true, google: false,
});
assert.equal(((await call("whoami", { p_token: friend })).account as { owner: boolean }).owner, false);
assert.equal((await call("whoami", { p_token: "nope" })).account, null);
assert.equal((await call("whoami", {})).account, null);

// Strangers can't put.
await assert.rejects(call("owner_put", { p_name: "x.json", p_type: "application/json", p_body: "e30=" }));
assert.deepEqual(await asServer("owner_put", { p_name: "x.json", p_type: "application/json", p_body: "e30=" }), { ok: true });
// Replaces.
const body = Buffer.from(JSON.stringify({ hello: "world".repeat(40) })).toString("base64");
await asServer("owner_put", { p_name: "x.json", p_type: "application/json", p_body: body });

// Only the owner reads.
for (const t of [friend, "nope", null]) {
  assert.deepEqual(await call("owner_doc", { p_token: t, p_name: "x.json" }), { error: "not_owner" });
  assert.deepEqual(await call("owner_docs", { p_token: t }), { error: "not_owner" });
  assert.deepEqual(await call("owner_marks", { p_token: t }), { error: "not_owner" });
  assert.deepEqual(await call("owner_mark", { p_token: t, p_tab: "yc", p_item: "a", p_status: "applied" }), { error: "not_owner" });
}
const doc = await call("owner_doc", { p_token: owner, p_name: "x.json" });
assert.equal(doc.type, "application/json");
assert.equal(doc.body, body, "base64 without line breaks");
assert.deepEqual(await call("owner_doc", { p_token: owner, p_name: "y.json" }), { error: "missing" });
const list = (await call("owner_docs", { p_token: owner })).docs as { name: string; bytes: number }[];
assert.deepEqual(list.map((d) => d.name), ["x.json"]);

// Marks.
assert.deepEqual(await call("owner_mark", { p_token: owner, p_tab: "yc", p_item: "acme-swe-2027", p_status: "applied", p_note: "sent jan 2" }), { ok: true });
assert.deepEqual(await call("owner_mark", { p_token: owner, p_tab: "yc", p_item: "acme-swe-2027", p_status: "interview" }), { ok: true });
assert.deepEqual(await call("owner_mark", { p_token: owner, p_tab: "YC", p_item: "a", p_status: "applied" }), { error: "bad_mark" });
assert.deepEqual(await call("owner_mark", { p_token: owner, p_tab: "yc", p_item: "", p_status: "applied" }), { error: "bad_mark" });
let marks = (await call("owner_marks", { p_token: owner })).marks as { item: string; status: string; note: string }[];
assert.equal(marks.length, 1);
assert.equal(marks[0].status, "interview");
assert.equal(marks[0].note, "");
await call("owner_mark", { p_token: owner, p_tab: "yc", p_item: "acme-swe-2027", p_status: "none" });
marks = (await call("owner_marks", { p_token: owner })).marks as never[];
assert.equal(marks.length, 0);

// Tables stay out of reach.
await assert.rejects(db.transaction(async (tx) => {
  await tx.exec("set local role anon");
  await tx.query("select * from zetamath.owner_docs");
}));

console.log("owner db: ok");

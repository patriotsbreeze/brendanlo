import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";

/* The whole way in and every tool of /mcp, the way Claude does it, against a running
 * `next dev` (which has a database of its own, so nothing real changes):
 *
 *   node scripts/test-mcp.mts http://localhost:3000
 */

const SITE = process.argv[2] ?? "http://localhost:3000";
assert.match(SITE, /^http:\/\/localhost:\d+$/, "only ever against next dev");
const MCP = `${SITE}/mcp`;
const BACK = "https://claude.ai/api/mcp/auth_callback";
type Json = Record<string, unknown>;
/** assert.match, without printing a whole page when it fails. */
const has = (page: string, re: RegExp, yes = true) => assert.ok(re.test(page) === yes, `${yes ? "no" : "found"} ${re} in the page`);

// ------------------------------------------------------------- finding the way in
const shut = await fetch(MCP, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
assert.equal(shut.status, 401);
const where = /resource_metadata="([^"]+)"/.exec(shut.headers.get("www-authenticate") ?? "")?.[1];
assert.equal(where, `${SITE}/.well-known/oauth-protected-resource/mcp`);
const resource = (await (await fetch(where)).json()) as { resource: string; authorization_servers: string[] };
assert.equal(resource.resource, MCP);
assert.equal(resource.authorization_servers[0], SITE);
const as = (await (await fetch(`${SITE}/.well-known/oauth-authorization-server`)).json()) as Record<string, string> & { code_challenge_methods_supported: string[] };
assert.equal(as.issuer, SITE);
assert.deepEqual(as.code_challenge_methods_supported, ["S256"]);

const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
assert.equal((await post(as.registration_endpoint, { redirect_uris: ["https://evil.example/cb"] })).status, 400);
const reg = await post(as.registration_endpoint, { client_name: "Claude", redirect_uris: [BACK] });
assert.equal(reg.status, 201);
const { client_id } = (await reg.json()) as { client_id: string };

const verifier = randomBytes(32).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const ask = (over: Record<string, string> = {}) =>
  `${as.authorization_endpoint}?${new URLSearchParams({
    response_type: "code", client_id, redirect_uri: BACK, code_challenge: challenge, code_challenge_method: "S256",
    state: "st&te", scope: "opportunities site", resource: MCP, ...over,
  })}`;

// ------------------------------------------------------------------ the owner's part
const login = await post(`${SITE}/zetamath/api/session`, { username: "blo", password: "localhost" });
assert.equal(login.status, 200, "log in to next dev");
const cookie = login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

const page = await fetch(ask(), { headers: { cookie } });
assert.equal(page.headers.get("x-frame-options"), "DENY");
has(await page.text(), /claude\.ai/);
has(await (await fetch(ask({ redirect_uri: "https://evil.example/cb" }), { headers: { cookie } })).text(), /can(’|&#x27;|')t connect anything/);
has(await (await fetch(ask())).text(), /wants to use/, false);

const allow = { allow: true, label: "Claude project", scopes: ["opportunities", "site"], redirect: BACK, challenge, state: "st&te" };
assert.equal((await post(`${SITE}/connect/allow`, allow)).status, 403, "a stranger can't let one in");
assert.equal((await post(`${SITE}/connect/allow`, { ...allow, redirect: "https://evil.example/cb" }, { cookie })).status, 400);
const no = new URL(((await (await post(`${SITE}/connect/allow`, { ...allow, allow: false }, { cookie })).json()) as { to: string }).to);
assert.equal(no.searchParams.get("error"), "access_denied");
const to = new URL(((await (await post(`${SITE}/connect/allow`, allow, { cookie })).json()) as { to: string }).to);
assert.equal(`${to.origin}${to.pathname}`, BACK);
assert.equal(to.searchParams.get("state"), "st&te");
assert.equal(to.searchParams.get("iss"), SITE);

const swap = (fields: Record<string, string>) => fetch(as.token_endpoint, { method: "POST", body: new URLSearchParams({ client_id, resource: MCP, ...fields }) });
const got = await swap({ grant_type: "authorization_code", code: to.searchParams.get("code") ?? "", code_verifier: verifier, redirect_uri: BACK });
assert.equal(got.status, 200);
const first = (await got.json()) as { access_token: string; refresh_token: string; scope: string };
assert.equal(first.scope, "opportunities site");
const renewed = await swap({ grant_type: "refresh_token", refresh_token: first.refresh_token });
const pair = (await renewed.json()) as { access_token: string };
const wrong = await swap({ grant_type: "refresh_token", refresh_token: "nope" });
assert.deepEqual([wrong.status, ((await wrong.json()) as Json).error], [400, "invalid_grant"]);

// ------------------------------------------------------------------------- the tools
let n = 0;
async function rpc(method: string, params: Json, token = pair.access_token, origin?: string) {
  const res = await post(MCP, { jsonrpc: "2.0", id: ++n, method, params }, {
    Authorization: `Bearer ${token}`, Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-06-18", ...(origin && { Origin: origin }),
  });
  const body = await res.text();
  const line = body.split("\n").find((l) => l.startsWith("data: "));
  return { status: res.status, body: JSON.parse(line ? line.slice(6) : body || "null") as { result?: Json; error?: Json } };
}
assert.equal((await rpc("tools/list", {}, cookie.split("=")[1])).status, 401, "a log-in is not a token");
assert.equal((await rpc("tools/list", {}, pair.access_token, "https://evil.example")).status, 403);
const tools = (await rpc("tools/list", {})).body.result?.tools as { name: string }[];
console.log("tools:", tools.map((t) => t.name).join(", "));

async function tool<T = Json>(name: string, args: Json): Promise<T & { problem?: string }> {
  const { body } = await rpc("tools/call", { name, arguments: args });
  assert.ok(body.result, JSON.stringify(body));
  const said = (body.result.content as { text: string }[])[0].text;
  return (body.result.isError ? { problem: said } : JSON.parse(said)) as T & { problem?: string };
}
type Results = { results: { added?: string; changed?: string; problem?: string; change?: number }[] };

const all = await tool<{ lists: { tab: string; rows: number }[]; due: unknown[] }>("overview", {});
console.log("rows:", all.lists.map((l) => `${l.tab} ${l.rows}`).join(", "), "| due", all.due.length);
const found = await tool<{ found: number; items: { id: string; tab: string }[] }>("search_items", { query: "machine learning", tab: "internships", limit: 3 });
assert.ok(found.items.length > 0 && found.items.every((i) => i.tab === "internships"));
assert.match((await tool("search_items", { tab: "nope" })).problem ?? "", /there is no list/);
const fields = await tool<{ fields: Json }>("describe_fields", { tab: "internships" });
assert.ok("company" in fields.fields);

/** Its own each time, so it can be run again on the same server. */
const tag = randomBytes(4).toString("hex");
const company = `Test ${tag}`;
const row = { company, title: "Summer Intern", url: `https://${tag}.example/jobs/1?utm_source=x`, deadline: "2027-02-01", qualified: "yes", status: "open", sources: [`https://${tag}.example/jobs/1`] };
const why = "test";
const put = await tool<Results>("add_items", { tab: "internships", why, items: [row, { ...row, title: "Summer intern " }, { company: "No title" }, { ...row, url: `https://${tag}.example/2`, title: "B", colour: "red" }] });
const [added, twin, bare, odd] = put.results;
assert.ok(added.added, JSON.stringify(put));
assert.match(twin.problem ?? "", /already listed/);
assert.match(bare.problem ?? "", /needs/);
assert.match(odd.problem ?? "", /no such field: colour/);
const id = added.added as string;
assert.match((await tool<Results>("add_items", { tab: "quant", why, items: [{ ...row, url: `https://www.${tag}.example/jobs/1/` }] })).results[0].problem ?? "", new RegExp(`internships/${id}`));

// A second one by the same name, if it is said to be; and what is in a row, not what its fields are called.
const other = (await tool<Results>("add_items", { tab: "internships", why, allowSimilar: true, items: [{ ...row, url: `https://${tag}.example/jobs/2`, notes: `flat${tag}` }] })).results[0];
assert.equal(other.added, `${id}-2`, other.problem);
assert.equal((await tool("search_items", { query: `flat${tag}` })).found, 1);
assert.equal((await tool("search_items", { query: `${tag} postedOn` })).found, 0);
await tool("remove_items", { tab: "internships", ids: [other.added], why });

const changed = await tool<Results>("update_items", { tab: "internships", why, items: [{ id, set: { deadline: "2027-03-01", requirements: { resume: true } } }, { id: "nope", set: { title: "x" } }] });
assert.ok(changed.results[0].change && changed.results[1].problem);
assert.match((await tool<Results>("update_items", { tab: "internships", why, items: [{ id, set: { deadline: "soon" } }] })).results[0].problem ?? "", /deadline/);
const get = async () => (await tool<{ items: Json[] }>("get_item", { tab: "internships", ids: [id] })).items[0];
assert.equal((await get()).deadline, "2027-03-01");
assert.equal((await tool("undo_change", { change: changed.results[0].change })).problem, undefined);
assert.equal((await get()).deadline, "2027-02-01");
const real = found.items[0].id;
const noted = await tool<Results>("update_items", { tab: "internships", why, items: [{ id: real, set: { notes: "seen by claude" } }] });
assert.ok(noted.results[0].changed);
await tool("undo_change", { change: noted.results[0].change });

// The same company, event or person, however little else of it matches; and a rank
// they share with someone isn't their name.
const topOf = async (tab: string) => (await tool<{ items: { id: string }[] }>("search_items", { tab, limit: 1 })).items[0].id;
const whole = async (tab: string) => (await tool<{ items: Json[] }>("get_item", { tab, ids: [await topOf(tab)] })).items[0];
const again = async (tab: string, item: Json) => (await tool<Results>("add_items", { tab, why, items: [item] })).results[0];
assert.match((await again("startups", { company: (await whole("startups")).company, oneLiner: "said another way", coldEmail: { subject: "a", body: "b" } })).problem ?? "", /already listed/);
assert.match((await again("events", { name: (await whole("events")).name, url: `https://${tag}.example/e` })).problem ?? "", /already listed/);
const someone = await whole("professors");
const prof = { name: `Test ${tag}`, university: someone.university, title: someone.title, department: "CS" };
const joined = await again("professors", prof);
assert.ok(joined.added, joined.problem);
assert.match((await again("professors", { ...prof, title: "Dean" })).problem ?? "", /already listed/);
await tool("remove_items", { tab: "professors", ids: [joined.added], why });

await tool("set_status", { tab: "internships", items: [{ id, status: "applying", note: "essay left" }] });
await tool("set_status", { tab: "internships", items: [{ id, status: "applied" }] });
assert.deepEqual([(await get()).mark].map((m) => [(m as Json).status, (m as Json).note])[0], ["applied", "essay left"]);
const shake = await tool<{ items: { id: string }[] }>("search_items", { tab: "handshake", limit: 1 });
assert.match((await tool<Results>("set_status", { tab: "handshake", items: [{ id: shake.items[0].id, status: "approved" }] })).results[0].problem ?? "", /only the owner/);

await tool("remove_items", { tab: "internships", ids: [id], why });
assert.match(String((await get()).problem), /taken off/);
assert.match((await tool<Results>("add_items", { tab: "internships", why, items: [row] })).results[0].problem ?? "", /taken off this list before/);
await tool("restore_items", { tab: "internships", ids: [id], why });
assert.equal((await get()).company, company);

assert.match((await tool("save_list", { slug: "admin", title: "x", why })).problem ?? "", /taken/);
const soon = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
await tool("save_list", { slug: "scholarships", title: "scholarships", about: "money for school", why });
assert.ok((await tool<Results>("add_items", { tab: "scholarships", why, items: [{ title: `Scholarship ${tag}`, org: "Someone", amount: "$1,000", summary: "for math", deadline: soon }] })).results[0].added);
const list = await (await fetch(`${SITE}/opportunities/list/scholarships`, { headers: { cookie } })).text();
has(list, new RegExp(`Scholarship ${tag}`));
for (const at of ["/opportunities", "/admin"]) has(await (await fetch(`${SITE}${at}`, { headers: { cookie } })).text(), new RegExp(`Scholarship ${tag}`));
has(await (await fetch(`${SITE}/opportunities/internships`, { headers: { cookie } })).text(), new RegExp(company));
has(await (await fetch(`${SITE}/opportunities/internships`)).text(), new RegExp(company), false);

// ------------------------------------------------------------------------- the pages
const home = await tool<{ says: { sections: Json[]; intro: string } }>("get_page", { page: "home" });
// Whatever was tried here before.
await tool("remove_page", { page: "home", why });
const front = async () => (await fetch(`${SITE}/`)).text();
has(await front(), /cs \+ math @ uchicago/);
const saved = await tool<{ change: number }>("save_page", { page: "home", why, set: { intro: "hello from a test, [a link](https://example.com) and [not one](javascript:alert(1)) <b>x</b>" } });
assert.ok(saved.change, saved.problem);
const now = await front();
has(now, /<a href="https:\/\/example\.com"[^>]*>a link<\/a>/);
has(now, /href="javascript|<b>x<\/b>/, false);
assert.ok(now.includes("agi will be reached"), "what wasn't given stays");
assert.match((await tool("save_page", { page: "home", why, set: { links: [{ text: "x", url: "javascript:alert(1)" }] } })).problem ?? "", /should start with/);
// A blank title can't be read back, so it isn't saved; and what was there stays.
assert.match((await tool("save_page", { page: "home", why, set: { sections: [{ title: " ", text: "x" }] } })).problem ?? "", /section 1 title is missing/);
has(await front(), /hello from a test/);
await tool("undo_change", { change: saved.change });
has(await front(), /cs \+ math @ uchicago/);
await tool("save_page", { page: "now", why, set: { name: "now", intro: "what i'm doing now, [go](https://en.wikipedia.org/wiki/Go_(game))", sections: [{ title: "school", points: ["math", { text: "cs", points: ["os"] }] }] } });
has(await (await fetch(`${SITE}/p/now`)).text(), /doing now, <a href="https:\/\/en\.wikipedia\.org\/wiki\/Go_\(game\)"/);
await Promise.all([{ aside: "one" }, { description: "two" }].map((set) => tool("save_page", { page: "now", why, set })));
const both = (await tool<{ says: Json }>("get_page", { page: "now" })).says;
assert.deepEqual([both.aside, both.description, both.name], ["one", "two", "now"]);
assert.equal((await fetch(`${SITE}/p/nothing`)).status, 404);
await tool("remove_page", { page: "now", why });
assert.equal((await fetch(`${SITE}/p/now`)).status, 404);
assert.equal(home.says.sections.length, 2);

// ---------------------------------------------------------------- what the owner sees
const log = await tool<{ changes: { id: number; who: string }[] }>("recent_changes", { limit: 50 });
assert.equal(log.changes[0].who, "Claude project");
has(await (await fetch(`${SITE}/admin`, { headers: { cookie } })).text(), /Claude project/);
assert.equal((await post(`${SITE}/admin/api/changes`, { undo: log.changes[0].id })).status, 403);
assert.equal((await post(`${SITE}/admin/api/changes`, { undo: log.changes[0].id }, { cookie })).status, 200);

// The change undone was the page being taken down.
await tool("remove_page", { page: "now", why });
await tool("set_status", { tab: "internships", items: [{ id, status: "none", note: "" }] });
await tool("remove_items", { tab: "internships", ids: [id], why });
await tool("remove_list", { slug: "scholarships", why });
console.log("mcp: ok");

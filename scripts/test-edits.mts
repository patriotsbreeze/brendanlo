/* Checks src/app/_owner/edits.ts and coerce.ts: a change says what it was told to or
 * is refused, and nothing in the edits table can break a list.
 *   node scripts/test-edits.mts */

import assert from "node:assert/strict";
import { handshake, job, type R } from "../src/app/_owner/coerce.ts";
import { checkEdit, overlay, type Edit } from "../src/app/_owner/edits.ts";
import { asYou } from "../src/app/_owner/you.ts";

const row = (more: R = {}) =>
  job({ company: "Acme", title: "Intern", qualified: "yes", deadline: "2027-02-01", requirements: { resume: true }, pay: { min: 30, unit: "hour", text: "$30/hr" }, ...more }) as unknown as R;
const good = (tab: string, before: R | null, set: R) => {
  const got = checkEdit(tab, before, set, before ? (before.id as string) : undefined);
  assert.ok(got.ok, `${JSON.stringify(set)}: ${got.ok ? "" : got.why}`);
  return got.patch;
};
const bad = (tab: string, before: R | null, set: R, why: RegExp) => {
  const got = checkEdit(tab, before, set, before ? (before.id as string) : undefined);
  assert.ok(!got.ok, `taken: ${JSON.stringify(set)} as ${JSON.stringify(got)}`);
  assert.match(got.why, why);
};
const over = (tab: string, rows: R[], item: string, patch: R) =>
  overlay(tab, rows as (R & { id: string })[], [{ tab, item, patch, hidden: false }]);

// ------------------------------------------------------------------ what is read
const a = row();
assert.deepEqual(good("internships", a, { deadline: "2027-03-01" }), { deadline: "2027-03-01" });
assert.deepEqual(good("internships", a, { deadline: null }), { deadline: null });
bad("internships", a, { deadline: "2027-06-31" }, /deadline/);
bad("internships", a, { deadline: "2027-13-45" }, /deadline/);
bad("internships", a, { deadline: "soon" }, /deadline/);
bad("internships", a, { colour: "red" }, /no such field: colour/);
bad("internships", a, {}, /nothing/);

// A word from a short list, and nothing else.
for (const v of [true, false, "nope", 1, "unknown"]) bad("internships", a, { qualified: v }, /yes \| maybe \| no/);
assert.deepEqual(good("internships", a, { qualified: "No" }), { qualified: "no" });
assert.deepEqual(good("internships", a, { status: "unknown" }), { status: "unknown" });

// Parts of a field: the ones said change, and what can't be read is refused.
assert.deepEqual((good("internships", a, { requirements: { transcript: true } }).requirements as R).resume, true);
bad("internships", a, { requirements: "resume and cover letter" }, /requirements/);
bad("internships", a, { requirements: { resume: "required" } }, /requirements\.resume/);
bad("internships", a, { requirements: { essay: true } }, /requirements\.essay/);
bad("internships", a, { pay: { min: "lots" } }, /pay\.min/);
assert.equal((good("internships", a, { pay: { text: null } }).pay as R).text, null);
assert.equal(good("internships", a, { pay: { min: 40 } }).hourly, 40);
// The words go with the numbers they were for, and stay when only a gap is filled.
assert.equal((good("internships", a, { pay: { min: 40 } }).pay as R).text, null);
assert.equal((good("internships", a, { pay: { max: 35 } }).pay as R).text, "$30/hr");
assert.equal((good("internships", a, { pay: { min: 40, text: "$40/hr" } }).pay as R).text, "$40/hr");
bad("internships", a, { pay: { unit: "monthly" } }, /pay\.unit should be one of hour/);

// Lists of things: every one, or it says which.
bad("internships", a, { sources: ["https://a.example/x", "their site"] }, /their site/);
bad("internships", a, { locations: Array.from({ length: 25 }, (_, i) => `City ${i}`) }, /at most 20/);
assert.deepEqual(good("internships", a, { sources: ["a.example/x"] }).sources, ["https://a.example/x"]);
assert.deepEqual(good("internships", a, { sources: [] }).sources, []);

// Other tabs.
const event = { id: "e", name: "Hack", travel: { reimbursed: "yes", text: "$300" } };
bad("events", event, { travel: "Up to $300" }, /travel/);
bad("events", event, { travel: { reimbursed: "sometimes" } }, /travel\.reimbursed/);
bad("events", event, { tier: "Z" }, /tier/);
bad("events", event, { prestige: 50 }, /prestige/);
assert.deepEqual(good("events", event, { prestige: 9 }), { prestige: 9, tier: "S" });
const startup = { company: "Bolt", coldEmail: { subject: "hi", body: "hello" }, theme: "robotics" };
bad("startups", null, { ...startup, stage: "Series D" }, /stage/);
bad("startups", null, { ...startup, buildIdea: "a bot" }, /buildIdea/);
for (const email of ["jo@acme.com?bcc=x%40evil.com&x=", "jo@acme.com&cc=a@b.co", "a b@c.co"]) bad("startups", null, { ...startup, contact: { email } }, /contact\.email/);
assert.equal((good("startups", null, { ...startup, contact: { email: "Jo.B+x@acme.co.uk" } }).contact as R).email, "jo.b+x@acme.co.uk");
bad("clubs", { id: "c", name: "Go" }, { timeline: [{ quarter: "autumn", what: "x" }, { quarter: "fall", what: "y" }] }, /autumn/);
bad("professors", { id: "p", name: "Ann", university: "mit" }, { fields: ["ai", "robotics"] }, /robotics/);
bad("professors", null, { name: "Ann" }, /needs name and university/);

// What follows from another field goes with it.
const fund = { id: "f", company: "CCRF", title: "Quad", pay: { min: null, max: null, unit: null, text: "$5k" }, amount: "$5k", hourly: null };
assert.equal(good("uchicago", fund, { pay: { text: "$6k" } }).amount, "$6k");
assert.equal("amount" in good("uchicago", { ...fund, amount: "up to $9k" }, { pay: { text: "$6k" } }), false);
assert.equal(good("uchicago", fund, { amount: null }).amount, null);
// New numbers take the most it pays with them, and ask for an amount in words of its own.
const grant = { ...fund, amount: "$1,000", amountMax: 1000, pay: { min: 1000, max: 1000, unit: "stipend", text: "$1,000 stipend" } };
bad("uchicago", grant, { pay: { min: 2000, max: 2000 } }, /amount would still say "\$1,000"/);
const more = good("uchicago", grant, { pay: { min: 2000, max: 2000 }, amount: "$2,000" });
assert.deepEqual([more.amount, more.amountMax], ["$2,000", 2000]);
const same = good("uchicago", { ...grant, amount: "$1,000 stipend" }, { pay: { max: 2000 } });
assert.deepEqual([same.amount, same.amountMax], [null, 2000]);
assert.equal(over("uchicago", [fund], "f", { amount: null })[0].amount, null);
const role = handshake({ id: "h", company: "Acme", title: "Intern", notes: "Applied on December 17, 2026." }) as unknown as R;
assert.equal(role.applied, "2026-12-17");
assert.equal("applied" in good("handshake", role, { notes: "call them" }), false);
assert.equal(good("handshake", { ...role, applied: null }, { notes: "Applied on December 20, 2026" }).applied, "2026-12-20");

// A time just after midnight is the day before, once.
const words = "Apply by December 22, 2026 at 12:59 AM";
const late = handshake({ id: "l", company: "Acme", title: "Intern", deadline: "2026-12-22", deadlineText: words }) as unknown as R;
assert.equal(late.deadline, "2026-12-21");
assert.equal((handshake(late) as unknown as R).deadline, "2026-12-21");
assert.equal(good("handshake", late, { deadline: "2027-01-15" }).deadline, "2027-01-15");
const added = good("handshake", null, { company: "Acme", title: "New", deadline: "2026-12-22", deadlineText: words });
assert.equal(added.deadline, "2026-12-21");
assert.equal(over("handshake", [], "n", added)[0].deadline, "2026-12-21");

// Only the research notes' "he" is the owner.
const notes = "Recruiter is John Smith. Email him by Friday; he replies fast.";
assert.equal(good("internships", a, { notes }).notes, notes);
assert.equal(asYou({ notes: "Brendan has Java; his agent work fits." }).notes, "You have Java; your agent work fits.");

// --------------------------------------------------------------- laid over a list
// A new row keeps to what was said, so a fuller one under its id shows through.
const sparse = good("internships", null, { company: "Acme", title: "Intern", notes: "from claude" });
assert.deepEqual(Object.keys(sparse).sort(), ["added", "company", "notes", "title"]);
const both = over("internships", [{ ...a, added: "2026-12-01" }], a.id as string, sparse)[0];
assert.deepEqual([both.deadline, both.qualified, both.notes, both.added], ["2027-02-01", "yes", "from claude", "2026-12-01"]);
// Alone, it has everything a row has.
const alone = over("internships", [], "x", sparse)[0];
assert.deepEqual([alone.qualified, alone.status, alone.added], ["maybe", "unknown", sparse.added]);
assert.deepEqual(alone.sources, []);
assert.equal(over("startups", [], "bolt", good("startups", null, startup))[0].theme, "robotics");

// The database takes any object, so what is in one can't be trusted to be a row.
const broken = over("internships", [a], a.id as string, { company: null, deadline: 5, requirements: "x", letterChecks: "y", junk: 1 })[0];
assert.deepEqual(broken, a);
const half = over("internships", [a], a.id as string, { deadline: "2027-99-99", letterChecks: { a: 1 }, junk: 1, notes: "ok" })[0];
assert.deepEqual([half.deadline, half.letterChecks, "junk" in half, half.notes, half.company], [null, [], false, "ok", "Acme"]);
assert.deepEqual(overlay("internships", [], [{ tab: "internships", item: "z", patch: { title: "no company" }, hidden: false } as Edit]), []);

// What has been read reads the same again, for every tab's reader it goes through.
assert.deepEqual(job(a), a);

console.log("edits: ok");

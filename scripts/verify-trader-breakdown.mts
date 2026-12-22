/* Checks the sums behind each test's, each firm's and each kind's stats
 * (_lib/breakdown.ts), from made-up attempts worked out by hand: how a stored
 * answer splits into its skill and kind, the kind rows and which are weak,
 * where a test's points go (they add up to the best possible less the score),
 * how a test holds up from the first question to the last, and what each
 * firm's stats cover.
 *
 *   node scripts/verify-trader-breakdown.mts
 */

import assert from "node:assert/strict";
import { parseAttempt, type Attempt, type Item } from "../src/app/(trader)/trader/_lib/attempts.ts";
import {
  firmLines,
  kindRows,
  onlySkills,
  pointsLost,
  throughTest,
  weakKinds,
  worstKinds,
} from "../src/app/(trader)/trader/_lib/breakdown.ts";
import { ALL_DRILLS, drillById, drillsOfFirm } from "../src/app/(trader)/trader/_lib/drills.ts";
import { firmPreps } from "../src/app/(trader)/trader/_lib/firmPrep.ts";
import { summarize, type RoundResult } from "../src/app/(trader)/trader/_lib/market.ts";
import { KIND_NAMES, kindName } from "../src/app/(trader)/trader/_lib/kinds/index.ts";
import { FIRMS } from "../src/app/(trader)/trader/_content/firms/index.ts";
import { KIND_TAG, SKILL_IDS, skillIdOf, splitKind } from "../src/app/(trader)/trader/_lib/skills.ts";
import { addDays, skillRows } from "../src/app/(trader)/trader/_lib/stats.ts";

const TODAY = "2026-12-15";
const ago = (n: number) => addDays(TODAY, -n);
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} is not ${b}`);

let seq = 0;
function attempt(day: string, test: string, items: Item[], extra: Partial<Attempt> = {}): Attempt {
  seq++;
  const a = {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`,
    at: Date.parse(`${day}T12:00:00Z`) + seq * 1000,
    day,
    offset: 0,
    test,
    score: items.reduce((s, i) => s + i[3], 0),
    max: Math.max(1, items.length),
    seconds: 60,
    items,
    ...extra,
  };
  const parsed = parseAttempt(a);
  assert.ok(parsed, `made-up attempt ${a.id} is not valid`);
  return parsed;
}
const R = (skill: string, ms: number, pts = 1): Item => [skill, ms, 1, pts];
const W = (skill: string, ms: number, pts = 0): Item => [skill, ms, 0, pts];
const S = (skill: string, ms: number): Item => [skill, ms, -1, 0];

// --------------------------------------------------- stored ids, and names

{
  assert.deepEqual(splitKind("prob.count.sum"), { skill: "prob.count", tag: "sum" });
  assert.deepEqual(splitKind("prob.count"), { skill: "prob.count", tag: null });
  assert.equal(splitKind("prob.nope.sum"), null);
  assert.equal(splitKind("prob.count.Sum"), null);
  assert.equal(splitKind("prob.count.a.b"), null);
  assert.equal(splitKind("prob.count."), null);
  assert.equal(skillIdOf("math.mul.2d-1d"), "math.mul");

  // An old answer and a new one both parse; a bad kind does not.
  const base = { id: "00000000-0000-4000-8000-999999999999", at: Date.parse("2026-12-01T12:00:00Z"), day: "2026-12-01" };
  const ok = parseAttempt({ ...base, offset: 0, test: "focus-math.mul", score: 2, max: 3, seconds: 9, items: [["math.mul", 900, 1, 1], ["math.mul.table", 800, 1, 1], ["math.mul.2d-1d", 1200, 0, 0]] });
  assert.ok(ok);
  assert.equal(ok.items[1][0], "math.mul.table");
  assert.equal(parseAttempt({ ...base, offset: 0, test: "x", score: 0, max: 1, seconds: 9, items: [["math.mul.Table", 800, 1, 1]] }), null);

  // Every named kind is a skill and a tag, and fits the database's check:
  // after the area's dot, at most 32 of [a-z0-9.-].
  const names = Object.entries(KIND_NAMES);
  assert.ok(names.length > 100, `only ${names.length} kinds named`);
  for (const [id, name] of names) {
    const k = splitKind(id);
    assert.ok(k && k.tag && KIND_TAG.test(k.tag) && SKILL_IDS.has(k.skill), `bad kind id ${id}`);
    assert.match(id, /^[a-z]{1,8}\.[a-z0-9.-]{1,32}$/, `${id} would not fit the database`);
    assert.ok(name.length > 0 && name.length <= 40 && name === name.toLowerCase(), `bad name for ${id}: "${name}"`);
  }
  assert.equal(kindName("prob.count.sum"), KIND_NAMES["prob.count.sum"]);
  assert.equal(kindName("prob.count.made-up-kind"), "made up kind");
}

// ------------------------------------------------------------ kind rows

{
  const T = "math.mul.table";
  const D = "math.mul.2d-1d";
  const a1 = attempt(ago(2), "focus-math.mul", [R(T, 3000), R(T, 4000), R(T, 5000), W(T, 9000), W(D, 9000), W(D, 8000), R(D, 6000), R("math.mul", 4000)]);
  const a2 = attempt(ago(1), "focus-math.mul", [W(D, 9000), S(D, 20000), R("math.add.2d-2d", 2000)]);
  const rows = kindRows([a1, a2]);
  // Kinds by skill in SKILLS order (add before mul), then the most answered first.
  assert.deepEqual(rows.map((r) => r.id), ["math.add.2d-2d", D, T]);
  const t = rows.find((r) => r.id === T)!;
  const d = rows.find((r) => r.id === D)!;
  assert.equal(t.n, 4);
  assert.equal(t.right, 3);
  near(t.accuracy, 0.75, "table accuracy");
  assert.equal(t.medianMs, 4000);
  assert.equal(t.lastDay, ago(2));
  // math.mul over both attempts: 10 answers, 5 right (3 table, 1 2d-1d, 1 untagged).
  near(t.rest!, (5 - 3) / (10 - 4), "rest of the table kind");
  assert.equal(d.n, 5);
  assert.equal(d.right, 1);
  assert.equal(d.wrong, 3);
  assert.equal(d.skipped, 1);
  assert.equal(d.lastDay, ago(1));
  near(d.rest!, (5 - 1) / (10 - 5), "rest of 2d-1d");
  assert.equal(d.name, KIND_NAMES[D]);
  // The skill rows still add the kinds up into one skill.
  const mul = skillRows([a1, a2], TODAY).find((r) => r.skill.id === "math.mul")!;
  assert.equal(mul.n, 10);
  assert.equal(mul.right, 5);
  // Filtered to a skill.
  assert.deepEqual(kindRows([a1, a2], (s) => s === "math.add").map((r) => r.id), ["math.add.2d-2d"]);

  // Weak kinds: 2d-1d has 5 answers and 20% right; table has only 4, so is not judged.
  const weak = weakKinds(rows, TODAY);
  assert.deepEqual(weak.map((w) => w.row.id), [D]);
  assert.match(weak[0].why, /^1 of 5 right \(20%\), against 80% on the rest of multiplication\./);
  assert.equal(weak[0].drillHref, "/trader/drills/focus-math.mul");
  // What a weak multiplication is mostly down to: kinds with 3+ answers under the rest.
  assert.deepEqual(worstKinds(rows, "math.mul").map((r) => r.id), [D, T]);
}

// ------------------------------------------------------ where points go

{
  const drill = drillById("optiver-80in8")!;
  assert.deepEqual(drill.scoring, { right: 1, wrong: -2, skip: 0 });
  const M = "math.mul.table";
  const A = "math.add.2d-2d";
  // 10 reached of 80: 6 right, 3 wrong (−2 each), 1 untagged wrong; 70 not reached.
  const items: Item[] = [R(M, 3000), R(M, 3000), R(A, 2000), R(A, 2000), R(A, 2000), R(A, 2000), W(M, 5000, -2), W(M, 5000, -2), W(A, 4000, -2), W("math.div", 6000, -2)];
  const a = attempt(ago(1), drill.id, items, { max: 80 });
  const b = attempt(TODAY, drill.id, [R(A, 2000), W(A, 3000, -2)], { max: 80 });
  const lost = pointsLost([a, b], drill)!;
  // Best possible less the score, over both: (80 − (6 − 8)) + (80 − (1 − 2)) = 82 + 81.
  near(lost.total, 163, "total lost");
  near(lost.unreached, 70 + 78, "lost to unreached");
  assert.equal(lost.unreachedQuestions, 148);
  const shares = lost.bySkill.reduce((s, r) => s + r.share, 0) + lost.unreached / lost.total;
  near(shares, 1, "shares add up");
  // Biggest first: mul lost 6, add 6 (two wrong at 3 each), div 3. Ties to the more answered.
  assert.deepEqual(lost.bySkill.map((r) => [r.id, r.lost]), [["math.add", 6], ["math.mul", 6], ["math.div", 3]]);
  const add = lost.bySkill[0];
  assert.equal(add.n, 7);
  assert.equal(add.wrong, 2);
  assert.deepEqual(add.kinds.map((k) => [k.id, k.lost]), [[A, 6]]);
  assert.equal(lost.bySkill[2].kinds.length, 0, "untagged answers have no kinds");
  // A market game's score is not its answers', so it has no breakdown.
  assert.equal(pointsLost([], drillById("mm-dice")!), null);

  // An interval: holding the answer at 0.7 loses 0.3; part credit is counted.
  const iv = drillById("optiver-intervals")!;
  const c = attempt(TODAY, iv.id, [R("est.calc.mul2", 9000, 0.7), W("est.calc.sqrt", 9000, iv.scoring.wrong)], { max: iv.questions * iv.scoring.right });
  const ivLost = pointsLost([c], iv)!;
  near(ivLost.total, c.max - c.score, "interval total");
  assert.equal(ivLost.bySkill.length, 1, "both are est.calc");
  assert.equal(ivLost.bySkill[0].partial, 1);
  assert.equal(ivLost.bySkill[0].kinds.length, 2);
}

// ----------------------------------------------------- first to last

{
  const drill = drillById("optiver-80in8")!;
  const items: Item[] = [
    ...Array.from({ length: 20 }, (): Item => R("math.add", 2000)),
    ...Array.from({ length: 20 }, (): Item => W("math.add", 4000, -2)),
  ];
  const a = attempt(ago(1), drill.id, items, { max: 80 });
  const full = attempt(TODAY, drill.id, Array.from({ length: 80 }, (): Item => R("math.add", 3000)), { max: 80 });
  const t = throughTest([a, full], drill)!;
  assert.equal(t.questions, 80);
  assert.deepEqual(t.segments.map((s) => [s.from, s.to]), [[0, 20], [20, 40], [40, 60], [60, 80]]);
  assert.deepEqual(t.segments.map((s) => s.reached), [2, 2, 1, 1]);
  near(t.segments[0].accuracy!, 1, "first part");
  near(t.segments[1].accuracy!, 0.5, "second part");
  assert.equal(t.segments[0].medianMs, 2500);
  near(t.reachedMean, 60, "mean reached");
  assert.equal(t.finished, 1);
  assert.equal(throughTest([], drill), null);

  // A short test is cut in as many parts as it has questions, up to four.
  const drw = drillById("drw-oa")!;
  const short = throughTest([attempt(TODAY, drw.id, [R("prob.ev", 60000)], { max: drw.questions * drw.scoring.right })], drw)!;
  assert.equal(short.segments.length, Math.min(4, drw.questions));
  assert.equal(short.segments.at(-1)!.to, drw.questions);

  // A market game counts rounds, three answers each.
  const mm = drillById("mm-dice")!;
  const round: Item[] = [R("mm.width", 5000), R("mm.update", 5000), W("mm.risk", 5000)];
  const g = throughTest([attempt(TODAY, mm.id, [...round, ...round], { max: mm.questions })], mm)!;
  assert.equal(g.unit, "round");
  near(g.reachedMean, 2, "rounds reached");

  // One the clock ended after two rounds is stored with the rest filled in as
  // skipped: those were not reached, and are in no part's share right.
  const played = { width: 1, update: 1, risk: 0, score: 0.6, steps: [{ ms: 5000 }, { ms: 5000 }] } as unknown as RoundResult;
  const cut = summarize(mm, [played, played]);
  assert.equal(cut.items.length, 3 * mm.questions, "summarize fills in every round");
  const p = throughTest([attempt(TODAY, mm.id, cut.items, { max: cut.max })], mm)!;
  near(p.reachedMean, 2, "filled-in rounds are not reached");
  assert.equal(p.finished, 0);
  assert.equal(p.segments.reduce((n, s) => n + s.tally.n, 0), 6, "nor tallied");
  assert.equal(p.segments.at(-1)!.reached, 0);
  assert.equal(p.segments.at(-1)!.accuracy, null);
}

// --------------------------------------------------------------- firms

{
  const preps = firmPreps();
  assert.deepEqual(preps.map((p) => p.slug), FIRMS.map((f) => f.slug));
  const known = new Set(ALL_DRILLS().map((d) => d.id));
  for (const p of preps) {
    assert.deepEqual(p.own, drillsOfFirm(p.slug).map((d) => d.id), `${p.slug}: own tests`);
    assert.ok(p.own.length + p.prep.length > 0, `${p.slug} covers no drill`);
    assert.ok(p.skills.length > 0, `${p.slug} covers no skill`);
    for (const id of p.prep) assert.ok(known.has(id) && !p.own.includes(id), `${p.slug}: bad prep drill ${id}`);
    for (const s of p.skills) assert.ok(SKILL_IDS.has(s), `${p.slug}: bad skill ${s}`);
  }
  const jane = preps.find((p) => p.slug === "jane-street")!;
  assert.equal(jane.own.length, 0);
  assert.ok(jane.prep.includes("focus-prob.cond") && jane.prep.includes("mm-dice"));
  assert.ok(jane.skills.includes("prob.cond") && jane.skills.includes("mm.width"));
  // Tower names its focus drills by their skill, in quotes.
  const tower = preps.find((p) => p.slug === "tower-research-capital")!;
  assert.ok(tower.prep.includes("focus-prob.markov"), "tower: focus drills named by skill");
  // Optiver's tests ask every area it has a simulator for.
  const optiver = preps.find((p) => p.slug === "optiver")!;
  for (const s of ["math.add", "seq.arith", "prob.ev", "est.calc", "arb.bundle", "rank.prob"]) assert.ok(optiver.skills.includes(s), `optiver: ${s}`);

  // Skills a mixed test asks only now and then are still covered.
  assert.ok(preps.find((p) => p.slug === "mako-trading")!.skills.includes("math.sq"), "mako: squares");
  const belvedere = preps.find((p) => p.slug === "belvedere-trading")!;
  for (const s of ["math.pct", "seq.inter"]) assert.ok(belvedere.skills.includes(s), `belvedere: ${s}`);

  // Keeping only some skills drops the rest, and attempts left with none.
  const a = attempt(TODAY, "focus-prob.cond", [R("prob.cond.test", 40000), R("math.add", 2000)]);
  const b = attempt(TODAY, "focus-math.add", [R("math.add", 2000)]);
  const kept = onlySkills([a, b], new Set(["prob.cond"]));
  assert.equal(kept.length, 1);
  assert.deepEqual(kept[0].items.map((i) => i[0]), ["prob.cond.test"]);

  // A line a firm: Jane Street has no test, so no readiness; the attempt at a
  // drill it names counts, and its answers on its skills.
  const lines = firmLines([a, b], TODAY, preps);
  const j = lines.find((l) => l.prep.slug === "jane-street")!;
  assert.equal(j.ready, null);
  assert.equal(j.attempts, 1);
  assert.equal(j.answers, 1);
  near(j.accuracy!, 1, "jane street accuracy");
  assert.equal(j.lastDay, TODAY);
  const o = lines.find((l) => l.prep.slug === "optiver")!;
  assert.ok(o.ready !== null);
  near(o.ready.overall, 0, "optiver untried");
  // Each line is what adding up only that firm's answers gives.
  for (const l of lines) {
    const own = skillRows(onlySkills([a, b], new Set(l.prep.skills)), TODAY);
    assert.equal(l.answers, own.reduce((n, r) => n + r.n, 0), `${l.prep.slug}: answers`);
  }
}

console.log("trader breakdown: all checks pass");

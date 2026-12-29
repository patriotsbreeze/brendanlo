/* Checks the sums the trader stats tab is built on, from made-up attempts whose
 * right answers are worked out by hand below: accuracy, medians, the weak-spot
 * order and its score, each test's own pace, firm readiness, streaks, the
 * activity grid, the drill series and what "next up" picks.
 *
 *   node scripts/verify-trader-stats.mts
 */

import assert from "node:assert/strict";
import { FIRMS } from "../src/app/(trader)/trader/_content/firms/index.ts";
import { FIRM_NAMES } from "../src/app/(trader)/trader/_content/firms/names.ts";
import { parseAttempt, type Attempt, type Item } from "../src/app/(trader)/trader/_lib/attempts.ts";
import { drillById, FIRM_DRILLS, FOCUS_DRILLS, type DrillSpec } from "../src/app/(trader)/trader/_lib/drills.ts";
import { MARKET_DRILLS } from "../src/app/(trader)/trader/_lib/market.ts";
import { skillOf } from "../src/app/(trader)/trader/_lib/skills.ts";
import {
  activity,
  activityGrid,
  addDays,
  AIM,
  benchmarkOf,
  counted,
  drillFor,
  drillSeries,
  EST_AIM,
  inSpan,
  isWeak,
  level,
  longestStreak,
  median,
  nextUp,
  paceMs,
  prettyFirm,
  rawShare,
  readiness,
  skillRows,
  slowness,
  spanStart,
  streak,
  summary,
  times,
  trendOf,
  weakness,
  weakSpots,
} from "../src/app/(trader)/trader/_lib/stats.ts";

const TODAY = "2026-12-15"; // a Tuesday
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} is not ${b}`);

let seq = 0;
/** A valid attempt (checked by parseAttempt, as if it came from storage). */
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
const R = (skill: string, ms: number): Item => [skill, ms, 1, 1];
const W = (skill: string, ms: number): Item => [skill, ms, 0, 0];
const S = (skill: string, ms: number): Item => [skill, ms, -1, 0];
const ago = (n: number) => addDays(TODAY, -n);

// ------------------------------------------------------------------ days

assert.equal(addDays("2026-12-01", -1), "2026-11-30");
assert.equal(addDays("2026-02-28", 1), "2026-03-01");
assert.equal(spanStart("7d", TODAY), "2026-12-09");
assert.equal(spanStart("30d", TODAY), "2026-11-16");
assert.equal(spanStart("all", TODAY), null);

// ---------------------------------------------------------------- median

assert.equal(median([3000, 1000, 2000]), 2000);
assert.equal(median([4, 1, 3, 2]), 2.5);
assert.equal(median([]), null);

// --------------------------------------------------------------- summary

{
  const a = attempt(TODAY, "focus-math.mul", [R("math.mul", 1), R("math.mul", 1), R("math.mul", 1), W("math.mul", 1), S("math.mul", 1)], {
    seconds: 300,
  });
  const b = attempt(ago(1), "focus-math.add", [R("math.add", 1), R("math.add", 1)], { seconds: 120 });
  const s = summary([a, b]);
  assert.deepEqual(
    { ...s, accuracy: undefined },
    { attempts: 2, questions: 7, answers: 7, right: 5, wrong: 1, skipped: 1, accuracy: undefined, minutes: 7, days: 2 },
  );
  near(s.accuracy!, 5 / 7, "accuracy counts skips as not right");
  assert.equal(summary([]).accuracy, null);
  // A market round is one question with three answers.
  const round = [R("mm.width", 1), W("mm.update", 1), R("mm.risk", 1)];
  const market = attempt(TODAY, "mm-dice", [...round, ...round]);
  const m = summary([market, b]);
  assert.deepEqual([m.questions, m.answers, m.right, m.wrong], [4, 8, 6, 2]);
  near(m.accuracy!, 6 / 8, "accuracy is over the answers");
  assert.equal(activity([market]).get(TODAY)?.questions, 2);
}

// ----------------------------------------------------- periods, exclusion

{
  const list = [
    attempt(ago(6), "focus-math.add", []),
    attempt(ago(7), "focus-math.add", []),
    attempt(TODAY, "focus-math.add", [], { excluded: true }),
    attempt(ago(29), "focus-math.add", []),
    attempt(ago(30), "focus-math.add", []),
  ];
  assert.equal(counted(list).length, 4, "left-out attempts do not count");
  assert.equal(inSpan(list, "7d", TODAY).length, 1, "7 days is today and the 6 before");
  assert.equal(inSpan(list, "30d", TODAY).length, 3);
  assert.equal(inSpan(list, "all", TODAY).length, 4);
}

// ------------------------------------------------------------ skill rows

{
  // math.mul: right in 4, 8 and 5 s, wrong twice, skipped once.
  const a = attempt(TODAY, "focus-math.mul", [R("math.mul", 4000), W("math.mul", 900), R("math.mul", 8000)]);
  const b = attempt(ago(20), "focus-math.mul", [R("math.mul", 5000), W("math.mul", 1000), S("math.mul", 6000)]);
  const [row] = skillRows([a, b], TODAY);
  assert.equal(row.skill.id, "math.mul");
  assert.deepEqual([row.n, row.right, row.wrong, row.skipped], [6, 3, 2, 1]);
  near(row.accuracy, 0.5, "math.mul accuracy");
  assert.equal(row.medianMs, 5000, "median over right answers alone");
  near(row.speed!, 5000 / 6000, "math.mul speed against 6 s");
  assert.equal(row.lastDay, TODAY);
  // Last 14 days against before, here from the same attempts.
  assert.deepEqual([row.recent.n, row.recent.right], [3, 2]);
  assert.deepEqual([row.before.n, row.before.right], [3, 1]);
  // From a wider history when given one.
  const [only] = skillRows([a], TODAY, [a, b]);
  assert.equal(only.n, 3);
  assert.equal(only.before.n, 3);
  // A skill with no right answer has no time.
  const [none] = skillRows([attempt(TODAY, "focus-math.div", [W("math.div", 1), S("math.div", 2)])], TODAY);
  assert.equal(none.medianMs, null);
  assert.equal(none.speed, null);
  assert.equal(none.accuracy, 0);
}

// ------------------------------------------------------------ weak spots

assert.equal(slowness(1), 0);
assert.equal(slowness(0.5), 0);
assert.equal(slowness(2), 0.5);
assert.equal(slowness(4), 1);
assert.equal(slowness(10), 1);
assert.equal(slowness(null), 1);

{
  const rep = (n: number, f: () => Item) => Array.from({ length: n }, f);
  const list = [
    // prob.ev: 2 of 5 right, 120 s each (2× the 60 s), 30 days ago.
    // 3·0.6 + 0.5 + 1 = 3.3
    attempt(ago(30), "focus-prob.ev", [...rep(2, () => R("prob.ev", 120000)), ...rep(3, () => W("prob.ev", 50000))]),
    // math.frac: 4 of 10 right, 12 s (2× the 6 s), today. 3·0.6 + 0.5 + 0 = 2.3
    attempt(TODAY, "focus-math.frac", [...rep(4, () => R("math.frac", 12000)), ...rep(6, () => W("math.frac", 3000))]),
    // prob.cond: 5 of 6 right (83%, under 85%), 30 s, 14 days ago. 3·(1/6) + 0 + 1 = 1.5
    attempt(ago(14), "focus-prob.cond", [...rep(5, () => R("prob.cond", 30000)), S("prob.cond", 90000)]),
    // seq.geom: 5 of 5 right but 100 s (2× the 50 s), today. 0 + 0.5 + 0 = 0.5
    attempt(TODAY, "focus-seq.geom", rep(5, () => R("seq.geom", 100000))),
    // math.add: all right and quick: not weak.
    attempt(TODAY, "focus-math.add", rep(8, () => R("math.add", 3000))),
    // math.sub: 0 of 4: too few answers to judge.
    attempt(TODAY, "focus-math.sub", rep(4, () => W("math.sub", 3000))),
  ];
  const rows = skillRows(list, TODAY);
  const spots = weakSpots(rows, TODAY);
  assert.deepEqual(
    spots.map((s) => s.row.skill.id),
    ["prob.ev", "math.frac", "prob.cond", "seq.geom"],
    "weak spots worst first",
  );
  const scores = [3.3, 2.3, 1.5, 0.5];
  spots.forEach((s, i) => near(s.score, scores[i], `score of ${s.row.skill.id}`));
  assert.equal(spots[0].daysSince, 30);
  near(spots[0].parts.stale, 1, "stale is capped at 1");
  near(spots[2].parts.miss, 1 / 6, "prob.cond miss");
  assert.equal(spots[0].drillHref, "/trader/drills/focus-prob.ev");
  assert.equal(spots[0].learnHref, "/trader/learn/prob#prob.ev");
  assert.match(spots[0].why, /^2 of 5 right \(40%\), under the 85% to aim for\./);
  assert.match(spots[0].why, /2\.0× the 60 s that keeps up in probability/);
  assert.match(spots[0].why, /last practised 30 days ago\.$/);
  assert.match(spots[2].why, /1 was skipped or ran out of time/);
  assert.match(spots[3].why, /^5 of 5 right \(100%\)\. right answers take 100 s/);
  assert.equal(weakSpots(rows, TODAY, 2).length, 2, "limit");
  // The score follows from its parts with accuracy weighted three times.
  const w = weakness(rows.find((r) => r.skill.id === "math.frac")!, TODAY);
  near(w.score, 3 * w.parts.miss + w.parts.slow + w.parts.stale, "score is 3·miss + slow + stale");
}

// A little over the benchmark is not slow; more than 10% over is.
{
  const at = (ms: number) =>
    skillRows([attempt(TODAY, "focus-math.mul", Array.from({ length: 6 }, () => R("math.mul", ms)))], TODAY)[0];
  assert.equal(isWeak(at(6300)), false, "5% over the 6 s is within the slack");
  assert.equal(isWeak(at(6600)), false, "10% over is still within it");
  assert.equal(isWeak(at(6700)), true, "12% over is slow");
  assert.match(weakSpots([at(6700)], TODAY)[0].why, /1\.12× the 6 s/);
  assert.deepEqual([times(1.04), times(1.996), times(2.64), times(12.3)], ["1.04×", "2.0×", "2.6×", "12×"]);
}

// Each right answer is judged against its own test's pace: the benchmark, or
// two thirds of the time a firm test gives a question when that is more.
{
  const sk = (id: string) => skillOf(id)!;
  const d = (id: string) => drillById(id);
  assert.equal(paceMs(sk("prob.ev"), d("focus-prob.ev")), 60000, "focus drills keep the benchmark");
  assert.equal(paceMs(sk("math.add"), d("optiver-80in8")), 6000, "80 in 8 is the math benchmark");
  assert.equal(paceMs(sk("prob.ev"), d("optiver-beat-the-odds")), 60000, "two thirds of 90 s is the 60 s");
  assert.equal(paceMs(sk("prob.ev"), d("sig-problem-solving")), 141000, "SIG: 60 min for 17, two thirds of it");
  assert.equal(paceMs(sk("prob.ev"), d("wincent-quant")), 333000);
  assert.equal(paceMs(sk("math.sq"), d("five-rings-oa")), 40000, "five rings gives 60 s a question");
  assert.equal(paceMs(sk("seq.arith"), d("maven-sequences")), 12000, "20 in 4 minutes: all of its 12 s, not the 50 s");
  assert.equal(paceMs(sk("prob.ev"), d("old-mission-oa")), 43000, "25 min for 35, to the second");
  for (const id of ["optiver-80in8", "akuna-math", "flow-math", "allopts-math", "maven-numerical"]) {
    assert.equal(paceMs(sk("math.add"), d(id)), 6000, `${id} gives the benchmark`);
  }
  assert.equal(paceMs(sk("prob.ev"), null), 60000, "an unknown test keeps the benchmark");
  if (MARKET_DRILLS.length > 0) assert.equal(paceMs(sk("mm.width"), MARKET_DRILLS[0]), 30000, "market games keep it");

  const rep = (n: number, f: () => Item) => Array.from({ length: n }, f);
  // SIG at 150 s a question, every one right: a normal pace for that test, not weak.
  const sig = attempt(TODAY, "sig-problem-solving", [...rep(6, () => R("prob.ev", 150000)), ...rep(6, () => R("prob.binom", 150000))]);
  const ev = skillRows([sig], TODAY).find((r) => r.skill.id === "prob.ev")!;
  assert.equal(ev.medianMs, 150000, "the median stays the raw time");
  assert.equal(ev.benchmarkMs, 60000);
  assert.equal(ev.paceMs, 141000);
  near(ev.speed!, 150 / 141, "speed against SIG's pace");
  assert.equal(isWeak(ev), false, "a SIG pace is not slow on SIG");
  assert.deepEqual(weakSpots(skillRows([sig], TODAY), TODAY), []);
  assert.equal(nextUp([sig], TODAY)?.kind, "test", "on to a firm test, not back to a focus drill");
  // Really slow on SIG is still slow, and says against what.
  const slowSig = attempt(TODAY, "sig-problem-solving", rep(6, () => R("prob.ev", 300000)));
  const [spot] = weakSpots(skillRows([slowSig], TODAY), TODAY);
  assert.equal(spot?.row.skill.id, "prob.ev");
  assert.match(spot.why, /300 s at the median, 2\.1× the 141 s that keeps up on the tests it came up in, which give more time than the 60 s for probability\./);
  // A focus drill is still held to the benchmark.
  const focus = attempt(TODAY, "focus-prob.ev", rep(6, () => R("prob.ev", 90000)));
  const [f] = skillRows([focus], TODAY);
  assert.equal(f.paceMs, 60000);
  near(f.speed!, 1.5, "focus at 90 s");
  assert.match(weakSpots([f], TODAY)[0].why, /1\.50× the 60 s that keeps up in probability\./);
  // Both together: each answer against its own pace, the median of those.
  // Ratios 1.5 ×6 and 150/141 ×6: the median is their mean.
  const both = skillRows([focus, sig], TODAY).find((r) => r.skill.id === "prob.ev")!;
  assert.equal(both.paceMs, null, "no single pace");
  near(both.speed!, (1.5 + 150 / 141) / 2, "median of each answer's own ratio");
  assert.match(weakSpots([both], TODAY)[0].why, /the pace that keeps up on each test it came up in \(60 s in probability, more or less where a test gives more or less time\)\./);
  // Maven's sequences at 45 s: under the 50 s, but far too slow for 12 s each.
  const [slowSeq] = weakSpots(skillRows([attempt(TODAY, "maven-sequences", rep(5, () => R("seq.arith", 45000)))], TODAY), TODAY);
  assert.match(slowSeq.why, /45 s at the median, 3\.8× the 12 s that keeps up on the tests it came up in, which give less time than the 50 s for sequences\./);
  // Five Rings' math at 30 s, a quick pace for 60 s a question.
  const rings = attempt(TODAY, "five-rings-oa", rep(6, () => R("math.sq", 30000)));
  const [sq] = skillRows([rings], TODAY);
  near(sq.speed!, 0.75, "five rings math against 40 s");
  assert.equal(isWeak(sq), false);
  // 80 in 8 at 9 s is slow, against the 6 s.
  near(skillRows([attempt(TODAY, "optiver-80in8", rep(6, () => R("math.add", 9000)))], TODAY)[0].speed!, 1.5, "80 in 8");
}

// Cognitive skills whose questions are bigger have their own benchmark.
{
  assert.equal(benchmarkOf(skillOf("cog.speed")!), 5000);
  assert.equal(benchmarkOf(skillOf("cog.memory")!), 8000, "the code's time on screen included");
  assert.equal(benchmarkOf(skillOf("cog.switch")!), 15000);
  assert.equal(benchmarkOf(skillOf("cog.target")!), 15000);
  assert.equal(benchmarkOf(skillOf("prob.ev")!), 60000, "the rest keep their area's");
  const all = (id: string, ms: number) =>
    skillRows([attempt(TODAY, `focus-${id}`, Array.from({ length: 12 }, () => R(id, ms)))], TODAY)[0];
  assert.equal(isWeak(all("cog.switch", 10000)), false, "a rule and four items in 10 s keeps up");
  assert.equal(isWeak(all("cog.target", 9000)), false);
  assert.equal(isWeak(all("cog.memory", 6000)), false, "3 s to look and 3 s to type keeps up");
  assert.equal(isWeak(all("cog.speed", 6000)), true, "matching codes in 6 s is still slow");
  assert.match(weakSpots([all("cog.switch", 20000)], TODAY)[0].why, /1\.33× the 15 s that keeps up in cognitive/);
}

// 11 of 13 is 84.6%: under the aim, so it does not read as the 85% it missed.
{
  const row = (right: number, wrong: number) =>
    skillRows(
      [attempt(TODAY, "focus-math.mul", [...Array.from({ length: right }, () => R("math.mul", 3000)), ...Array.from({ length: wrong }, () => W("math.mul", 3000))])],
      TODAY,
    );
  assert.match(weakSpots(row(11, 2), TODAY)[0].why, /^11 of 13 right \(84%\), under the 85% to aim for\./);
  assert.match(weakSpots(row(5, 1), TODAY)[0].why, /^5 of 6 right \(83%\)/, "other shares round as usual");
  assert.match(weakSpots(row(7, 4), TODAY)[0].why, /^7 of 11 right \(64%\)/);
}

// Estimates: bounds that hold the answer but are far too wide are weak.
{
  const est = (points: number[], test = "focus-est.calc") =>
    skillRows([attempt(TODAY, test, points.map((p): Item => ["est.calc", 20000, p > 0 ? 1 : 0, p]))], TODAY)[0];
  const wide = est(Array(10).fill(0.1));
  assert.equal(wide.accuracy, 1);
  near(wide.credit!, 0.1, "credit is the mean share of full marks");
  assert.equal(isWeak(wide), true);
  near(weakness(wide, TODAY).parts.miss, 1 - 0.1 / EST_AIM, "miss from the credit");
  assert.match(weakSpots([wide], TODAY)[0].why, /^10 of 10 right \(100%\)\. worth 10% of full marks, under the 55% to aim for: /);
  assert.equal(nextUp([attempt(TODAY, "optiver-intervals", Array.from({ length: 10 }, (): Item => ["est.calc", 20000, 1, 0.1]))], TODAY)?.kind, "weak");
  assert.equal(isWeak(est(Array(10).fill(0.6))), false, "tight enough and always holding");
  near(est([1, 0.5, -1, 0]).credit!, 1.5 / 4, "points off for a miss do not count twice");
  const other = skillRows([attempt(TODAY, "focus-math.mul", [R("math.mul", 3000)])], TODAY)[0];
  assert.equal(other.credit, null, "no other area has it");
}

// A focus drill's clock and aim agree with the pace and marks judged by here.
for (const d of FOCUS_DRILLS) {
  const skill = skillOf(d.options.skills![0])!;
  assert.ok((d.seconds * 1000) / d.questions >= benchmarkOf(skill), `${d.id}: the pace that keeps up does not finish it`);
  assert.equal(d.target, skill.area === "est" ? EST_AIM : AIM, `${d.id}: aim`);
  assert.ok(d.blurb.includes(`${d.seconds / 60} minutes`), `${d.id}: its blurb gives another clock`);
}

// Every skill links to a drill that exists, but market making, which has
// focus drills only once there are market games for it.
for (const id of ["math.add", "prob.cond", "est.fermi", "arb.chain", "rank.prob", "cog.memory"]) {
  assert.equal(drillFor(skillOf(id)!)?.id, `focus-${id}`);
}
if (MARKET_DRILLS.length === 0) assert.equal(drillFor(skillOf("mm.width")!), null);
else assert.ok(drillFor(skillOf("mm.width")!)?.id, "a market skill links to a market game");

// ------------------------------------------------------------- readiness

{
  const by = (id: string) => FIRM_DRILLS.find((d) => d.id === id)!;
  assert.ok(by("optiver-80in8") && by("optiver-beat-the-odds") && by("optiver-numberlogic"));
  const optiver = FIRM_DRILLS.filter((d) => d.firm === "optiver");
  const list = [
    // 80 in 8: best 60/80 = 75% against a 75% target: ready. A worse try does not lower it.
    attempt(ago(3), "optiver-80in8", [], { score: 60, max: 80 }),
    attempt(ago(1), "optiver-80in8", [], { score: 40, max: 80 }),
    // Beat the Odds: 7/15 against 70%: 2/3 ready. Negative marking shows as 0.
    attempt(ago(29), "optiver-beat-the-odds", [], { score: 7, max: 15 }),
    attempt(TODAY, "optiver-beat-the-odds", [], { score: -4, max: 15 }),
    // NumberLogic: perfect, but 30 days ago: tried, not counted.
    attempt(ago(30), "optiver-numberlogic", [], { score: 27, max: 27 }),
    // Left out: does not count at all.
    attempt(TODAY, "optiver-orderbooks", [], { score: 20, max: 20, excluded: true }),
  ];
  const [firm] = readiness(list, TODAY);
  assert.equal(firm.firm, "optiver");
  assert.equal(firm.name, "Optiver");
  const get = (id: string) => firm.drills.find((d) => d.drill.id === id)!;
  near(get("optiver-80in8").best!, 0.75, "80 in 8 best");
  near(get("optiver-80in8").readiness, 1, "80 in 8 readiness");
  near(get("optiver-beat-the-odds").readiness, 7 / 15 / (11 / 15), "beat the odds readiness");
  assert.equal(get("optiver-numberlogic").best, null);
  assert.equal(get("optiver-numberlogic").readiness, 0);
  assert.equal(get("optiver-numberlogic").tried, true);
  assert.equal(get("optiver-numberlogic").lastDay, ago(30));
  assert.equal(get("optiver-orderbooks").tried, false, "left-out attempts are not tries");
  near(firm.overall, (1 + 7 / 15 / (11 / 15)) / optiver.length, "overall is the mean, untried as 0");

  // Firms by the given order and names, the rest by slug; firms without tests are skipped.
  const fake: DrillSpec[] = [
    { ...by("optiver-80in8"), id: "js-a", firm: "jane-street", target: 0.5 },
    { ...by("optiver-80in8"), id: "sig-a", firm: "sig", target: 0.8 },
  ];
  const named = readiness(
    [attempt(TODAY, "js-a", [], { score: 3, max: 4 }), attempt(TODAY, "sig-a", [], { score: 2, max: 4 })],
    TODAY,
    [
      { slug: "nobody", name: "Nobody" },
      { slug: "sig", name: "Susquehanna" },
    ],
    fake,
  );
  assert.deepEqual(
    named.map((f) => [f.firm, f.name]),
    [
      ["sig", "Susquehanna"],
      ["jane-street", "Jane Street"],
    ],
  );
  near(named[1].overall, 1, "75% against a 50% target is capped at 100%");
  near(named[0].overall, 0.5 / 0.8, "sig readiness");
  assert.equal(prettyFirm("sig"), "SIG");
  assert.equal(prettyFirm("citadel-securities"), "Citadel Securities");
  assert.equal(prettyFirm("da-vinci-trading"), "Da Vinci Trading");
  assert.equal(prettyFirm("imc-trading"), "IMC Trading");
}

// -------------------------------------------------------------- activity

assert.equal(streak([TODAY, ago(1), ago(2), ago(4)], TODAY), 3);
assert.equal(streak([ago(1), ago(2), ago(5)], TODAY), 2, "today not played yet keeps yesterday's streak");
assert.equal(streak([ago(2), ago(3)], TODAY), 0);
assert.equal(streak([], TODAY), 0);
assert.equal(streak(new Set(["2026-03-01", "2026-02-28"]), "2026-03-01"), 2, "across a month end");
assert.equal(longestStreak(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-05", "2026-12-06", "2026-12-02"]), 3);
assert.equal(longestStreak([]), 0);

{
  const list = [
    attempt(TODAY, "focus-math.add", [R("math.add", 1), R("math.add", 1)], { seconds: 90 }),
    attempt(TODAY, "focus-math.add", [R("math.add", 1)], { seconds: 30 }),
    attempt(ago(8), "focus-math.add", [R("math.add", 1)], { seconds: 60 }),
  ];
  const byDay = activity(list);
  assert.deepEqual(byDay.get(TODAY), { day: TODAY, attempts: 2, questions: 3, minutes: 2 });
  const { columns, max } = activityGrid(byDay, TODAY, 12);
  assert.equal(columns.length, 12);
  assert.ok(columns.every((c) => c.length === 7));
  assert.equal(columns[11][0].day, "2026-12-14", "the last column is the week of today, from monday");
  assert.equal(columns[0][0].day, "2026-09-28", "twelve weeks back");
  assert.equal(columns.flat().filter((c) => c.future).length, 5, "wed to sun of this week are to come");
  assert.equal(max, 3);
  assert.equal(columns[11][1].act?.questions, 3);
  assert.deepEqual([level(0, 3), level(1, 3), level(2, 3), level(3, 3), level(5, 0)], [0, 2, 3, 4, 0]);
}

// ---------------------------------------------------------- drill series

near(trendOf([0.5, 0.6, 0.7, 0.4, 0.8])!, (0.4 + 0.8) / 2 - (0.6 + 0.7) / 2, "trend of five");
assert.equal(trendOf([0.5]), null);
{
  const shares = [0.5, 0.6, 0.7, 0.4, 0.8];
  const list = [
    ...shares.map((s, i) => attempt(ago(10 - i), "optiver-80in8", [], { score: s * 80, max: 80 })),
    attempt(ago(2), "focus-math.add", [], { score: 1, max: 1 }),
    attempt(ago(1), "focus-math.add", [], { score: 1, max: 1 }),
    attempt(ago(1), "optiver-intervals", [], { score: 3, max: 15 }),
  ];
  const series = drillSeries(list);
  assert.deepEqual(
    series.map((s) => s.test),
    ["optiver-80in8", "optiver-intervals", "focus-math.add"],
    "firm tests first in their own order, then the rest",
  );
  const s = series[0];
  near(s.best, 0.8, "best");
  near(s.last, 0.8, "last");
  near(s.recent, 0.6, "average of the last five");
  assert.equal(s.recentN, 5);
  near(s.trend!, -0.05, "trend");
  assert.equal(s.target, 0.75);
  assert.equal(s.name, "80 in 8");
  assert.equal(drillSeries([attempt(TODAY, "gone-drill", [])])[0].name, "gone-drill", "an unknown drill keeps its id");
}

// Below zero (80 in 8 takes 2 off a wrong answer) shows as 0%, but the trend
// and which attempt is best go by the raw score.
{
  assert.equal(rawShare({ score: -2, max: 80 }), -2 / 80);
  assert.equal(rawShare({ score: 3, max: 0 }), 0);
  const up = drillSeries([
    attempt(ago(2), "optiver-80in8", [], { score: -40, max: 80 }),
    attempt(ago(1), "optiver-80in8", [], { score: -2, max: 80 }),
  ])[0];
  assert.deepEqual([up.best, up.last], [0, 0], "both show as 0%");
  near(up.trend!, 38 / 80, "38 points better is a rise");
  const down = drillSeries([
    attempt(ago(2), "optiver-80in8", [], { score: -2, max: 80 }),
    attempt(ago(1), "optiver-80in8", [], { score: -40, max: 80 }),
  ])[0];
  near(down.trend!, -38 / 80, "and worse is a fall");
  // The chart's best: the latest with the highest raw score.
  const bestAt = (s: typeof down) =>
    s.points.reduce((b, p, i) => (rawShare(p) >= rawShare(s.points[b]) ? i : b), 0);
  assert.equal(bestAt(down), 0, "−2 is the best, not the later −40");
  assert.equal(bestAt(up), 1);
}

// Several firms' tests share a name, so the stats page titles each with its
// firm: the series carry it.
{
  const list = ["drw-oa", "five-rings-oa", "old-mission-oa"].map((id) => attempt(TODAY, id, [], { score: 1, max: 2 }));
  const series = drillSeries(list);
  assert.equal(new Set(series.map((s) => s.name)).size, 1, "one name for all three");
  assert.deepEqual(
    series.map((s) => s.firm),
    ["drw", "five-rings", "old-mission-capital"],
  );
  assert.equal(drillSeries([attempt(TODAY, "focus-math.add", [])])[0].firm, null, "focus drills have no firm");
}

// --------------------------------------------------------------- next up

{
  // Nothing played: the first firm test, untried.
  const first = nextUp([], TODAY);
  assert.equal(first?.kind, "test");
  assert.equal(first?.kind === "test" && first.item.drill.id, FIRM_DRILLS[0].id);
  assert.equal(first?.kind === "test" && first.reason, "untried");
  assert.equal(first?.href, `/trader/drills/${FIRM_DRILLS[0].id}`);
  assert.ok(first?.why.startsWith("not tried yet: "), "an untried test says what it is");

  // A weak spot beats everything.
  const weak = nextUp([attempt(TODAY, "focus-math.frac", Array.from({ length: 5 }, () => W("math.frac", 1000)))], TODAY);
  assert.equal(weak?.kind, "weak");
  assert.equal(weak?.title, "fractions");
  assert.equal(weak?.href, "/trader/drills/focus-math.frac");

  // Bad long ago, right since: judged on the last 30 days, no longer weakest.
  const adds = (day: string, n: number, f: (skill: string, ms: number) => Item) =>
    attempt(day, "focus-math.add", Array.from({ length: n }, () => f("math.add", 3000)));
  assert.equal(nextUp([adds(ago(60), 40, W), adds(ago(2), 12, R)], TODAY)?.kind, "test", "a skill since put right");
  assert.equal(nextUp([adds(ago(60), 40, W), adds(ago(2), 4, R)], TODAY)?.kind, "weak", "too few answers since to say so");
  assert.equal(nextUp([adds(ago(60), 40, R), adds(ago(2), 5, W)], TODAY)?.kind, "weak", "gone wrong lately");

  // Every firm test done: one not done in 7 days comes first, even if more ready.
  const optiver = FIRM_DRILLS.filter((d) => d.firm === "optiver");
  const done = optiver.map((d, i) =>
    attempt(i === 2 ? ago(7) : ago(1), d.id, [], { score: i === 2 ? 100 : 40 + i, max: 100 }),
  );
  const stale = nextUp(done, TODAY, [], optiver);
  assert.equal(stale?.kind === "test" && stale.reason, "stale");
  assert.equal(stale?.kind === "test" && stale.item.drill.id, optiver[2].id);
  assert.match(stale!.why, /^last done 7 days ago, best 100% in the last 30 days\./);

  // All done within the week: the least ready one.
  const fresh = optiver.map((d) => attempt(ago(1), d.id, [], { score: d.target * 100, max: 100 }));
  fresh.push(attempt(TODAY, optiver[3].id, [], { score: 10, max: 100 }));
  const lowest = nextUp(
    fresh.map((a) => (a.test === optiver[3].id && a.day === ago(1) ? { ...a, score: 20 } : a)),
    TODAY,
    [],
    optiver,
  );
  assert.equal(lowest?.kind === "test" && lowest.reason, "lowest");
  assert.equal(lowest?.kind === "test" && lowest.item.drill.id, optiver[3].id);

  // With every firm: a started firm's stale test comes before a new firm's.
  if (FIRM_DRILLS.some((d) => d.firm !== "optiver")) {
    const mixed = nextUp(done, TODAY);
    assert.equal(mixed?.kind === "test" && mixed.item.drill.id, optiver[2].id);
    // Optiver all fresh: on to the first test of a firm not started.
    const next = nextUp(fresh, TODAY);
    const other = FIRM_DRILLS.find((d) => d.firm !== "optiver")!;
    assert.equal(next?.kind === "test" && next.item.drill.id, other.id);
    assert.equal(next?.kind === "test" && next.reason, "untried");
  }
}

// The names the stats pages show, kept apart from the guides so those stay out of
// their JavaScript.
assert.deepEqual(FIRM_NAMES, FIRMS.map((f) => ({ slug: f.slug, name: f.name })));

console.log("trader stats: all checks pass");

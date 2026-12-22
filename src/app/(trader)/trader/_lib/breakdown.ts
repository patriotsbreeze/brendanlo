import type { Attempt } from "./attempts.ts";
import { drillById, type DrillSpec } from "./drills.ts";
import { kindName } from "./kinds/index.ts";
import { skillOf, SKILLS, splitKind, type Skill } from "./skills.ts";
import {
  ago,
  AIM,
  counted,
  creditOf,
  daysBetween,
  drillFor,
  drillHref,
  isSlow,
  isWeak,
  learnHref,
  median,
  paceMs,
  pct,
  pctUnder,
  readiness,
  secs,
  skillRows,
  tallyOne,
  times,
  weakness,
  weakSpots,
  whyCredit,
  zero,
  type FirmReadiness,
  type Tally,
} from "./stats.ts";

/* The stats for one part of the practice, on top of stats.ts: one test (where
 * its points went, how it holds up from the first question to the last), one
 * firm (its tests, the drills its guide sends you to, and the skills they
 * test), and the kinds of question inside each skill, which is where a weak
 * spot is pinned down: not "counting outcomes" but "sums of three dice".
 * Pure, so scripts/verify-trader-stats.mts checks the sums. */

// ---------------------------------------------------------------- kinds

/** Kinds with fewer answers than this are left out of a weak skill's "mostly". */
export const KIND_MENTION = 3;

export type KindRow = Tally & {
  /** "prob.count.sum" */
  id: string;
  skill: Skill;
  tag: string;
  name: string;
  accuracy: number;
  /** ms, the median over right answers; null if none was right. */
  medianMs: number | null;
  /** The median of each right answer's time over its paceMs(): under 1 is quicker. */
  speed: number | null;
  /** Estimation only: the mean share of full marks, as a skill's. */
  credit: number | null;
  lastDay: string;
  /** The share right on the rest of the skill in the same attempts, older
   * answers with no kind included; null if there is no rest. */
  rest: number | null;
};

/** One row a kind of question in the attempts, for the skills `keep` lets
 * through: by skill, in SKILLS order, then the most answered first. Answers
 * from before kinds came in have none, and only count toward `rest`. */
export function kindRows(attempts: readonly Attempt[], keep: (skill: string) => boolean = () => true): KindRow[] {
  type Acc = { t: Tally; ms: number[]; ratio: number[]; credit: number; last: string; skill: Skill; tag: string };
  const kinds = new Map<string, Acc>();
  const bySkill = new Map<string, Tally>();
  for (const a of attempts) {
    const drill = drillById(a.test);
    for (const [stored, ms, outcome, points] of a.items) {
      const k = splitKind(stored);
      if (!k || !keep(k.skill)) continue;
      const skill = skillOf(k.skill);
      if (!skill) continue;
      let all = bySkill.get(k.skill);
      if (!all) bySkill.set(k.skill, (all = zero()));
      tallyOne(all, outcome);
      if (k.tag === null) continue;
      const id = `${k.skill}.${k.tag}`;
      let acc = kinds.get(id);
      if (!acc) kinds.set(id, (acc = { t: zero(), ms: [], ratio: [], credit: 0, last: a.day, skill, tag: k.tag }));
      tallyOne(acc.t, outcome);
      acc.credit += creditOf(points, drill);
      if (outcome === 1) {
        acc.ms.push(ms);
        acc.ratio.push(ms / paceMs(skill, drill));
      }
      if (a.day > acc.last) acc.last = a.day;
    }
  }
  const order = new Map(SKILLS.map((s, i) => [s.id, i]));
  const rows: KindRow[] = [];
  for (const [id, acc] of kinds) {
    const all = bySkill.get(acc.skill.id) ?? zero();
    const restN = all.n - acc.t.n;
    rows.push({
      ...acc.t,
      id,
      skill: acc.skill,
      tag: acc.tag,
      name: kindName(id),
      accuracy: acc.t.right / acc.t.n,
      medianMs: median(acc.ms),
      speed: median(acc.ratio),
      credit: acc.skill.area === "est" ? acc.credit / acc.t.n : null,
      lastDay: acc.last,
      rest: restN > 0 ? (all.right - acc.t.right) / restN : null,
    });
  }
  return rows.sort(
    (a, b) =>
      (order.get(a.skill.id) ?? 0) - (order.get(b.skill.id) ?? 0) || b.n - a.n || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

/** The kinds of one skill that drag it down most, worst first: those with
 * KIND_MENTION answers or more that are under the rest of the skill or slow,
 * by accuracy and then by pace. */
export function worstKinds(rows: readonly KindRow[], skill: string, limit = 3): KindRow[] {
  return rows
    .filter(
      (r) =>
        r.skill.id === skill &&
        r.n >= KIND_MENTION &&
        ((r.rest !== null && r.accuracy < r.rest) || r.accuracy < AIM || isSlow(r)),
    )
    .sort((a, b) => a.accuracy - b.accuracy || (b.speed ?? Infinity) - (a.speed ?? Infinity) || b.n - a.n)
    .slice(0, limit);
}

export type WeakKind = {
  row: KindRow;
  /** As a skill's: 3 × missed share + slowness + staleness, 0 to 5. */
  score: number;
  daysSince: number;
  why: string;
  /** The focus drill for its skill: engines drill a skill, not one kind. */
  drill: DrillSpec | null;
  drillHref: string | null;
  learnHref: string;
};

/** Why a kind is listed, from its own numbers. */
export function whyKind(row: KindRow, daysSince: number): string {
  const out: string[] = [];
  const rest = row.rest === null ? "" : `, against ${pct(row.rest)} on the rest of ${row.skill.name}`;
  out.push(`${row.right} of ${row.n} right (${pctUnder(row.accuracy)})${rest}.`);
  out.push(...whyCredit(row));
  if (row.medianMs === null || row.speed === null) out.push("no right answer yet, so no time to go on.");
  else if (isSlow(row)) out.push(`right answers take ${secs(row.medianMs)} at the median, ${times(row.speed)} the pace that keeps up.`);
  else out.push(`quick enough when right: ${secs(row.medianMs)} at the median.`);
  if (daysSince >= 3) out.push(`last came up ${ago(daysSince)}.`);
  return out.join(" ");
}

/** The weak kinds, worst first, judged as skills are (stats.ts weakSpots):
 * MIN_ANSWERS answers or more, and under the aim, more than 10% slow, or for
 * estimation worth under EST_AIM of full marks. */
export function weakKinds(rows: readonly KindRow[], today: string, limit = 8): WeakKind[] {
  return rows
    .filter(isWeak)
    .map((row) => {
      const { score, daysSince } = weakness(row, today);
      const drill = drillFor(row.skill);
      return {
        row,
        score,
        daysSince,
        why: whyKind(row, daysSince),
        drill,
        drillHref: drill ? drillHref(drill.id) : null,
        learnHref: learnHref(row.skill),
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score || a.row.accuracy - b.row.accuracy || b.row.n - a.row.n || (a.row.id < b.row.id ? -1 : 1),
    )
    .slice(0, limit);
}

// ---------------------------------------------------------- one test

/** Every attempt at one test, counted ones only, oldest first. */
export const attemptsAt = (attempts: readonly Attempt[], test: string) =>
  counted(attempts)
    .filter((a) => a.test === test)
    .sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));

/** Items an attempt has for each question: a market round has three. */
export const itemsPer = (drill: DrillSpec) => (drill.engine === "market" ? 3 : 1);

/** The answers an attempt really gave a question to. A market game stores three
 * −1s for each round the clock ended before (market.ts summarize), and a round
 * that was played is only ever 1 or 0, so there every −1 is one not reached. */
const playedItems = (a: Attempt, drill: DrillSpec) =>
  drill.engine === "market" ? a.items.filter(([, , outcome]) => outcome !== -1) : a.items;

/** Questions an attempt got to, answered, skipped or out of time. */
export const reachedOf = (a: Attempt, drill: DrillSpec) => Math.ceil(playedItems(a, drill).length / itemsPer(drill));

export type Loss = {
  /** A skill id, or a kind's. */
  id: string;
  name: string;
  n: number;
  wrong: number;
  skipped: number;
  /** Right, but for less than full marks: an interval wider than a pinpoint. */
  partial: number;
  /** Points short of full marks, over every attempt. */
  lost: number;
  /** lost over every point lost, unreached questions included. */
  share: number;
};

export type SkillLoss = Loss & { skill: Skill; kinds: Loss[] };

export type PointsLost = {
  attempts: number;
  /** The best possible less the score, added over the attempts. */
  total: number;
  /** Lost to questions the clock ended before. */
  unreached: number;
  unreachedQuestions: number;
  bySkill: SkillLoss[];
};

/** Where one test's points went: for every answer, full marks less what it
 * scored (a wrong answer under −2 marking loses 3), by skill and kind, and
 * full marks for each question not reached. Adds up to the best possible less
 * the score. Null for a market game, whose score is not its answers'. */
export function pointsLost(attempts: readonly Attempt[], drill: DrillSpec): PointsLost | null {
  if (drill.engine === "market") return null;
  const full = drill.scoring.right;
  if (!(full > 0)) return null;
  type Acc = { n: number; wrong: number; skipped: number; partial: number; lost: number };
  const blank = (): Acc => ({ n: 0, wrong: 0, skipped: 0, partial: 0, lost: 0 });
  const skills = new Map<string, Acc & { kinds: Map<string, Acc> }>();
  let unreached = 0;
  let unreachedQuestions = 0;
  const add = (acc: Acc, outcome: 1 | 0 | -1, lost: number) => {
    acc.n++;
    if (outcome === 0) acc.wrong++;
    else if (outcome === -1) acc.skipped++;
    else if (lost > 1e-9) acc.partial++;
    acc.lost += lost;
  };
  for (const a of attempts) {
    for (const [stored, , outcome, points] of a.items) {
      const k = splitKind(stored);
      const id = k?.skill ?? stored;
      const lost = Math.max(0, full - points);
      let s = skills.get(id);
      if (!s) skills.set(id, (s = { ...blank(), kinds: new Map() }));
      add(s, outcome, lost);
      if (k?.tag) {
        const kid = `${k.skill}.${k.tag}`;
        let kk = s.kinds.get(kid);
        if (!kk) s.kinds.set(kid, (kk = blank()));
        add(kk, outcome, lost);
      }
    }
    // The questions there were when it was played, from its own best possible.
    const left = Math.max(0, Math.round(a.max / full) - a.items.length);
    unreachedQuestions += left;
    unreached += left * full;
  }
  const answered = [...skills.values()].reduce((sum, s) => sum + s.lost, 0);
  const total = answered + unreached;
  const share = (lost: number) => (total > 0 ? lost / total : 0);
  const bySkill: SkillLoss[] = [];
  for (const [id, s] of skills) {
    const skill = skillOf(id);
    if (!skill) continue;
    bySkill.push({
      id,
      name: skill.name,
      skill,
      n: s.n,
      wrong: s.wrong,
      skipped: s.skipped,
      partial: s.partial,
      lost: s.lost,
      share: share(s.lost),
      kinds: [...s.kinds]
        .map(([kid, k]) => ({ id: kid, name: kindName(kid), ...k, share: share(k.lost) }))
        .sort((a, b) => b.lost - a.lost || b.n - a.n),
    });
  }
  bySkill.sort((a, b) => b.lost - a.lost || b.n - a.n);
  return { attempts: attempts.length, total, unreached, unreachedQuestions, bySkill };
}

export type Segment = {
  /** Questions from + 1 to `to`, counted from 1. */
  from: number;
  to: number;
  tally: Tally;
  accuracy: number | null;
  /** ms, the median right answer in it. */
  medianMs: number | null;
  /** Attempts that got to it. */
  reached: number;
};

export type Through = {
  questions: number;
  /** "question", or "round" for a market game. */
  unit: "question" | "round";
  segments: Segment[];
  attempts: number;
  /** The mean number of questions got to. */
  reachedMean: number;
  /** Attempts that got to the last question. */
  finished: number;
};

/** How one test holds up from the first question to the last: the questions in
 * four parts (fewer for a short test), each with its share right and median
 * right answer, and how far the attempts got. Shows a slow start, a fade, or a
 * clock that ends the test early. Null with no attempts. */
export function throughTest(attempts: readonly Attempt[], drill: DrillSpec): Through | null {
  if (attempts.length === 0) return null;
  const per = itemsPer(drill);
  const n = Math.max(1, drill.questions);
  const parts = Math.min(4, n);
  const bounds = Array.from({ length: parts + 1 }, (_, j) => Math.round((j * n) / parts));
  const segments: (Segment & { ms: number[] })[] = bounds.slice(0, -1).map((from, j) => ({
    from,
    to: bounds[j + 1],
    tally: zero(),
    accuracy: null,
    medianMs: null,
    reached: 0,
    ms: [],
  }));
  const partOf = (q: number) => {
    for (let j = segments.length - 1; j >= 0; j--) if (q >= segments[j].from) return j;
    return 0;
  };
  let reachedSum = 0;
  let finished = 0;
  for (const a of attempts) {
    const reached = Math.min(n, reachedOf(a, drill));
    reachedSum += reached;
    if (reached >= n) finished++;
    for (const s of segments) if (reached > s.from) s.reached++;
    playedItems(a, drill).forEach(([, ms, outcome], i) => {
      const q = Math.floor(i / per);
      if (q >= n) return;
      const s = segments[partOf(q)];
      tallyOne(s.tally, outcome);
      if (outcome === 1) s.ms.push(ms);
    });
  }
  return {
    questions: n,
    unit: drill.engine === "market" ? "round" : "question",
    segments: segments.map(({ ms, ...s }) => ({
      ...s,
      accuracy: s.tally.n ? s.tally.right / s.tally.n : null,
      medianMs: median(ms),
    })),
    attempts: attempts.length,
    reachedMean: reachedSum / attempts.length,
    finished,
  };
}

// ---------------------------------------------------------------- firms

/** What a firm's stats cover: its own simulators, the other drills its guide
 * sends you to, and every skill those test. Worked out on the server
 * (_lib/firmPrep.ts) from the guide and the engines, and passed down. */
export type FirmPrep = {
  slug: string;
  name: string;
  /** Its simulators' ids, in the firm's order. */
  own: string[];
  /** Other drills its guide names, focus drills and market games mostly. */
  prep: string[];
  /** Skill ids, in SKILLS order. */
  skills: string[];
};

/** Attempts with only the answers on `skills` kept, and those left with none dropped. */
export function onlySkills(attempts: readonly Attempt[], skills: ReadonlySet<string>): Attempt[] {
  const out: Attempt[] = [];
  for (const a of attempts) {
    const items = a.items.filter(([stored]) => skills.has(splitKind(stored)?.skill ?? stored));
    if (items.length > 0) out.push(items.length === a.items.length ? a : { ...a, items });
  }
  return out;
}

export type FirmLine = {
  prep: FirmPrep;
  /** Mean readiness over its own tests, or null with none. */
  ready: FirmReadiness | null;
  /** Counted attempts at its simulators and the drills it names. */
  attempts: number;
  /** Answers on its skills, anywhere, and the share right. */
  answers: number;
  accuracy: number | null;
  /** Its worst weak spot among its skills, from every answer on them. */
  weakest: Skill | null;
  lastDay: string | null;
};

/** A line for every firm: how ready, how much practice, how right on the skills
 * it tests, and the weakest of those. In the order given. */
export function firmLines(attempts: readonly Attempt[], today: string, preps: readonly FirmPrep[]): FirmLine[] {
  const all = counted(attempts);
  const ready = new Map(readiness(all, today, preps).map((f) => [f.firm, f]));
  // Every skill's row once: a firm's are the same rows, only fewer of them.
  const allRows = skillRows(all, today);
  return preps.map((prep) => {
    const tests = new Set([...prep.own, ...prep.prep]);
    const mine = all.filter((a) => tests.has(a.test));
    const skills = new Set(prep.skills);
    const rows = allRows.filter((r) => skills.has(r.skill.id));
    const n = rows.reduce((sum, r) => sum + r.n, 0);
    const right = rows.reduce((sum, r) => sum + r.right, 0);
    const [worst] = weakSpots(rows, today, 1);
    const last = mine.reduce<string | null>((d, a) => (d === null || a.day > d ? a.day : d), null);
    return {
      prep,
      ready: prep.own.length > 0 ? (ready.get(prep.slug) ?? null) : null,
      attempts: mine.length,
      answers: n,
      accuracy: n ? right / n : null,
      weakest: worst?.row.skill ?? null,
      lastDay: last,
    };
  });
}

/** Days since a day, for "last practised". */
export const sinceDay = (day: string, today: string) => Math.max(0, daysBetween(day, today));

import { share, type Attempt } from "./attempts.ts";
import { drillById, FIRM_DRILLS, focusDrill, type DrillSpec } from "./drills.ts";
import { MARKET_DRILLS } from "./marketDrills.ts";
import { AREAS, skillIdOf, SKILLS, type Area, type Skill } from "./skills.ts";

/* Everything the stats tab shows, added up from attempts: how each test went
 * over time, how each skill goes, where the weak spots are, how ready you are
 * for each firm, and how much you practised. Pure, so
 * scripts/verify-trader-stats.mts can check every sum without a browser.
 *
 * Days are the player's own (Attempt.day), and "today" is passed in, so the
 * same attempts always add up the same way. */

// ------------------------------------------------------------------ days

export const DAY_MS = 86_400_000;
export const dayToMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const keyOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** The day `n` days after `day` (before, if n < 0). */
export const addDays = (day: string, n: number) => keyOf(dayToMs(day) + n * DAY_MS);
/** Whole days from `from` to `to`. */
export const daysBetween = (from: string, to: string) => Math.round((dayToMs(to) - dayToMs(from)) / DAY_MS);

// --------------------------------------------------------------- periods

export type Span = "7d" | "30d" | "all";
export const SPANS: readonly Span[] = ["7d", "30d", "all"];
export const SPAN_NAME: Record<Span, string> = { "7d": "7 days", "30d": "30 days", all: "all time" };
export const DEFAULT_SPAN: Span = "30d";

export const isSpan = (v: unknown): v is Span => SPANS.includes(v as Span);

/** The first day a span covers, today included: 7 days is today and the 6 before. */
export function spanStart(span: Span, today: string): string | null {
  if (span === "all") return null;
  return addDays(today, span === "7d" ? -6 : -29);
}

/** Attempts that count: left-out ones stay out, they were left out for a reason. */
export const counted = (attempts: readonly Attempt[]) => attempts.filter((a) => !a.excluded);

/** Counted attempts in the span, oldest first as given. */
export function inSpan(attempts: readonly Attempt[], span: Span, today: string): Attempt[] {
  const from = spanStart(span, today);
  return counted(attempts).filter((a) => from === null || a.day >= from);
}

// -------------------------------------------------------------- summary

/** Items an attempt has for each question: a market round has three. */
export const itemsPer = (drill: DrillSpec | null) => (drill?.engine === "market" ? 3 : 1);

/** Questions in an attempt, a market round being one. */
export const questionsIn = (a: Attempt) => Math.ceil(a.items.length / itemsPer(drillById(a.test)));

export type Summary = {
  attempts: number;
  questions: number;
  /** One a question, or three a market round: right + wrong + skipped. */
  answers: number;
  right: number;
  wrong: number;
  skipped: number;
  /** right / answers, or null with none. */
  accuracy: number | null;
  /** From each attempt's seconds. */
  minutes: number;
  /** Days with at least one attempt. */
  days: number;
};

export function summary(attempts: readonly Attempt[]): Summary {
  let questions = 0;
  let answers = 0;
  let right = 0;
  let wrong = 0;
  let skipped = 0;
  let seconds = 0;
  const days = new Set<string>();
  for (const a of attempts) {
    days.add(a.day);
    seconds += a.seconds;
    questions += questionsIn(a);
    for (const [, , outcome] of a.items) {
      answers++;
      if (outcome === 1) right++;
      else if (outcome === 0) wrong++;
      else skipped++;
    }
  }
  return {
    attempts: attempts.length,
    questions,
    answers,
    right,
    wrong,
    skipped,
    accuracy: answers ? right / answers : null,
    minutes: seconds / 60,
    days: days.size,
  };
}

/** The middle value, or the mean of the two middle ones; null for none. */
export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  // Typed, so it sorts as numbers without a call for each pair: half the cost of
  // the sums on a long history.
  const s = Float64Array.from(values).sort();
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

// --------------------------------------------------------- drill series

export type DrillPoint = {
  id: string;
  at: number;
  day: string;
  offset: number;
  /** Score as a share of the best possible, 0 to 1. */
  share: number;
  score: number;
  max: number;
  seconds: number;
};

export type DrillSeries = {
  test: string;
  /** The drill, or null for an id this version does not know. */
  drill: DrillSpec | null;
  name: string;
  firm: string | null;
  /** The share that is a strong result, from the drill; null if unknown. */
  target: number | null;
  /** Oldest first. */
  points: DrillPoint[];
  best: number;
  last: number;
  /** The average of the last RECENT attempts (fewer if there are fewer). */
  recent: number;
  recentN: number;
  /** See trendOf(), over rawShare() so a rise below zero still shows. Null
   * with fewer than two attempts. */
  trend: number | null;
};

export const RECENT = 5;

/** score / max with a score below zero left as it is, where share() reads 0.
 * For which is best and for trends: −2 of 80 beats −40 though both show 0%. */
export const rawShare = (p: Pick<Attempt, "score" | "max">) => (p.max > 0 ? p.score / p.max : 0);

/** How the latest attempts compare with the ones just before: the average of
 * the last k minus the average of the k before them, k = min(5, half the
 * attempts, rounded down). +0.08 is eight points of the best possible better. */
export function trendOf(shares: readonly number[]): number | null {
  const k = Math.min(RECENT, Math.floor(shares.length / 2));
  if (k === 0) return null;
  const last = shares.slice(-k);
  const before = shares.slice(-2 * k, -k);
  return mean(last) - mean(before);
}

const FIRM_ORDER = new Map(FIRM_DRILLS.map((d, i) => [d.id, i]));

/** One series per test or drill in the attempts: firm tests first in their own
 * order, then the rest, most played first. */
export function drillSeries(attempts: readonly Attempt[]): DrillSeries[] {
  const by = new Map<string, Attempt[]>();
  for (const a of attempts) {
    const list = by.get(a.test);
    if (list) list.push(a);
    else by.set(a.test, [a]);
  }
  const out: DrillSeries[] = [];
  for (const [test, list] of by) {
    const sorted = [...list].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
    const points = sorted.map((a) => ({
      id: a.id,
      at: a.at,
      day: a.day,
      offset: a.offset,
      share: share(a),
      score: a.score,
      max: a.max,
      seconds: a.seconds,
    }));
    const shares = points.map((p) => p.share);
    const recent = shares.slice(-RECENT);
    const drill = drillById(test);
    out.push({
      test,
      drill,
      name: drill?.name ?? test,
      firm: drill?.firm ?? null,
      target: drill?.target ?? null,
      points,
      best: Math.max(...shares),
      last: shares[shares.length - 1],
      recent: mean(recent),
      recentN: recent.length,
      trend: trendOf(points.map(rawShare)),
    });
  }
  const rank = (s: DrillSeries) => FIRM_ORDER.get(s.test) ?? Infinity;
  return out.sort(
    (a, b) => rank(a) - rank(b) || b.points.length - a.points.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );
}

// --------------------------------------------------------------- skills

/** What a right answer should take, in ms, for each area: a pace that keeps up
 * with the real tests (80 in 8 is 6 s a question; Beat the Odds gives 90 s and
 * a good pace leaves time to check). Speed is judged against these, or
 * against more or less on a test that gives more or less time (see paceMs). */
export const BENCHMARK_MS: Record<Area, number> = {
  math: 6000,
  seq: 50000,
  prob: 60000,
  est: 40000,
  arb: 20000,
  rank: 80000,
  cog: 5000,
  mm: 30000,
};

/** Skills whose questions are a different size from the rest of their area.
 * cog.memory includes the 2.8 to 3.2 s the code is on screen (level 2), and
 * cog.switch and cog.target are a whole rule, or four sums, to check. */
export const SKILL_BENCHMARK_MS: Readonly<Record<string, number>> = {
  "cog.memory": 8000,
  "cog.switch": 15000,
  "cog.target": 15000,
};

/** A skill's own benchmark, else its area's. */
export const benchmarkOf = (skill: Skill) => SKILL_BENCHMARK_MS[skill.id] ?? BENCHMARK_MS[skill.area];

/** What a right answer to `skill` should take on `drill`: its benchmark, or on
 * a firm test that gives more time a question, two thirds of that time to the
 * second (as 60 s is of Beat the Odds' 90 s: time left to check). On a firm test
 * that gives less than the benchmark it is all of that time, to the second: at
 * the benchmark the clock would run out first. Focus drills and market games
 * keep the benchmark. */
export function paceMs(skill: Skill, drill: DrillSpec | null): number {
  const bench = benchmarkOf(skill);
  if (!drill || drill.firm === null) return bench;
  const allowed = drill.perQuestion ?? drill.seconds / Math.max(1, drill.questions);
  if (allowed * 1000 < bench) return Math.round(allowed) * 1000;
  return Math.max(bench, Math.round((allowed * 2) / 3) * 1000);
}

const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]));

/** Days counted as recent in the skill table's comparison. */
export const RECENT_DAYS = 14;

export type Tally = { n: number; right: number; wrong: number; skipped: number };

export const zero = (): Tally => ({ n: 0, right: 0, wrong: 0, skipped: 0 });

/** right / every answer, skips and timeouts included; null with none. */
export const accuracyOf = (t: Tally) => (t.n ? t.right / t.n : null);

export type SkillRow = Tally & {
  skill: Skill;
  accuracy: number;
  /** ms, the median over right answers alone; null if none was right. */
  medianMs: number | null;
  /** benchmarkOf(skill). */
  benchmarkMs: number;
  /** The paceMs() every right answer was judged against, or null if that
   * differed from test to test. benchmarkMs when none was right. */
  paceMs: number | null;
  /** The median of each right answer's time over its paceMs(): under 1 is
   * quicker. medianMs / paceMs when there is one pace. */
  speed: number | null;
  /** Estimation only: the mean share of full marks an answer earned, a miss as
   * 0. Bounds wide enough to hold anything are "right" but worth little. Null
   * for every other area. */
  credit: number | null;
  /** The last day it came up. */
  lastDay: string;
  /** From `history`: the last RECENT_DAYS days, today included, and before. */
  recent: Tally;
  before: Tally;
};

export function tallyOne(t: Tally, outcome: 1 | 0 | -1) {
  t.n++;
  if (outcome === 1) t.right++;
  else if (outcome === 0) t.wrong++;
  else t.skipped++;
}

/** What an answer adds to a row's `credit`: its share of full marks, 0 for
 * points taken off, since a miss already earns nothing. */
export const creditOf = (points: number, drill: DrillSpec | null) => Math.max(0, points) / (drill?.scoring.right || 1);

/** One row for every skill that came up in `attempts`, in SKILLS order (which
 * is by area). The recent-against-before split comes from `history`, by
 * default the same attempts: pass every counted attempt to compare over all
 * time whatever the period shown. */
export function skillRows(
  attempts: readonly Attempt[],
  today: string,
  history: readonly Attempt[] = attempts,
): SkillRow[] {
  // Each right answer is judged against the pace of its own test.
  const tallies = new Map<string, { t: Tally; ms: number[]; ratio: number[]; paces: Set<number>; credit: number; last: string }>();
  for (const a of attempts) {
    const drill = drillById(a.test);
    for (const [stored, ms, outcome, points] of a.items) {
      const skill = skillIdOf(stored);
      let s = tallies.get(skill);
      if (!s) tallies.set(skill, (s = { t: zero(), ms: [], ratio: [], paces: new Set(), credit: 0, last: a.day }));
      tallyOne(s.t, outcome);
      s.credit += creditOf(points, drill);
      const known = SKILL_BY_ID.get(skill);
      if (outcome === 1 && known) {
        const pace = paceMs(known, drill);
        s.ms.push(ms);
        s.ratio.push(ms / pace);
        s.paces.add(pace);
      }
      if (a.day > s.last) s.last = a.day;
    }
  }
  const from = addDays(today, -(RECENT_DAYS - 1));
  const split = new Map<string, { recent: Tally; before: Tally }>();
  for (const a of history) {
    for (const [stored, , outcome] of a.items) {
      const skill = skillIdOf(stored);
      let s = split.get(skill);
      if (!s) split.set(skill, (s = { recent: zero(), before: zero() }));
      tallyOne(a.day >= from ? s.recent : s.before, outcome);
    }
  }
  const rows: SkillRow[] = [];
  for (const skill of SKILLS) {
    const s = tallies.get(skill.id);
    if (!s) continue;
    const benchmarkMs = benchmarkOf(skill);
    rows.push({
      ...s.t,
      skill,
      accuracy: s.t.right / s.t.n,
      medianMs: median(s.ms),
      benchmarkMs,
      paceMs: s.paces.size === 0 ? benchmarkMs : s.paces.size === 1 ? [...s.paces][0] : null,
      speed: median(s.ratio),
      credit: skill.area === "est" ? s.credit / s.t.n : null,
      lastDay: s.last,
      recent: split.get(skill.id)?.recent ?? zero(),
      before: split.get(skill.id)?.before ?? zero(),
    });
  }
  return rows;
}

// ----------------------------------------------------------- weak spots

/** Fewer answers than this and a skill is not judged at all. */
export const MIN_ANSWERS = 5;
/** What a focus drill aims for: under this share right is a weak spot. */
export const AIM = 0.85;
/** The same for estimation, whose drills score how tight the bounds are: under
 * this share of full marks is a weak spot too, however often they hold. The
 * strong mark on Optiver's Intervals, and the focus drills' target. */
export const EST_AIM = 0.55;
/** How much each part of the weakness score counts. Accuracy most. */
export const WEIGHTS = { miss: 3, slow: 1, stale: 1 } as const;
/** Days without practice that count as fully stale. */
export const STALE_DAYS = 14;
/** Right answers slower than this many times the benchmark are "slow": a
 * little over is noise, not a weak spot. */
export const SLOW = 1.1;

export type WeakSpot = {
  row: SkillRow;
  /** WEIGHTS.miss·miss + WEIGHTS.slow·slow + WEIGHTS.stale·stale, 0 to 5. */
  score: number;
  parts: {
    /** 1 − accuracy; for estimation, 1 − credit / EST_AIM if that is more. */
    miss: number;
    /** 0 at or under the benchmark, 1 at four times it or more (log scale);
     * 1 when no answer was right, so there is no time to judge. */
    slow: number;
    /** Days since it last came up, over STALE_DAYS, at most 1. */
    stale: number;
  };
  daysSince: number;
  why: string;
  /** The focus drill for it, or null if it has none (market making). */
  drill: DrillSpec | null;
  drillHref: string | null;
  learnHref: string;
};

/** 0 at or under the benchmark, 0.5 at twice it, 1 at four times or more. */
export const slowness = (speed: number | null) =>
  speed === null ? 1 : Math.min(1, Math.max(0, Math.log2(speed) / 2));

export const drillHref = (id: string) => `/trader/drills/${id}`;
export const learnHref = (skill: Skill) => `/trader/learn/${skill.area}#${skill.id}`;

/** A drill for one skill: its focus drill, or for market making (which has
 * none) the market game made for that skill, else the first market game. */
export function drillFor(skill: Skill): DrillSpec | null {
  return (
    focusDrill(skill.id) ??
    (skill.area === "mm"
      ? (MARKET_DRILLS.find((d) => d.options.skills?.includes(skill.id)) ?? MARKET_DRILLS[0] ?? null)
      : null)
  );
}

/** Slower than the benchmark by more than the slack. */
export const isSlow = (row: Pick<SkillRow, "speed">) => row.speed !== null && row.speed > SLOW;

/** Estimates worth too little: too wide, or missing. Never so in other areas. */
export const lowCredit = (row: Pick<SkillRow, "credit">) => row.credit !== null && row.credit < EST_AIM;

/** What weakness() and isWeak() read: a skill's row, or a kind's. */
export type Judged = Pick<SkillRow, "n" | "accuracy" | "speed" | "credit" | "lastDay">;

/** Is a skill weak at all? Below the aim, clearly slower than its benchmark,
 * or for estimation, worth too little. Only then is it listed; how long since
 * it was practised only ranks it. */
export const isWeak = (row: Judged) => row.n >= MIN_ANSWERS && (row.accuracy < AIM || lowCredit(row) || isSlow(row));

/** The weakness score of a skill, and its parts. See WeakSpot. */
export function weakness(row: Judged, today: string) {
  const daysSince = Math.max(0, daysBetween(row.lastDay, today));
  const parts = {
    miss: 1 - Math.min(row.accuracy, row.credit === null ? 1 : Math.min(1, row.credit / EST_AIM)),
    slow: slowness(row.speed),
    stale: Math.min(1, daysSince / STALE_DAYS),
  };
  const score = WEIGHTS.miss * parts.miss + WEIGHTS.slow * parts.slow + WEIGHTS.stale * parts.stale;
  return { score, parts, daysSince };
}

export const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)}%`);

/** A share next to the aim it is judged by: rounded down when it is under the
 * aim but would round up to it, so 11 of 13 reads 84%, not "85%, under 85%". */
export const pctUnder = (v: number, aim = AIM) =>
  v < aim && pct(v) === pct(aim) ? `${Math.floor(v * 100)}%` : pct(v);

/** What a low `credit` says, or nothing: "worth 10% of full marks, ...". */
export const whyCredit = (row: Pick<SkillRow, "credit">): string[] =>
  row.credit !== null && lowCredit(row)
    ? [
        `worth ${pctUnder(row.credit, EST_AIM)} of full marks, under the ${pct(EST_AIM)} to aim for: your bounds are too wide or miss.`,
      ]
    : [];

/** "4.2 s" under ten seconds, "38 s" over. */
export function secs(ms: number | null): string {
  if (ms === null) return "–";
  const s = ms / 1000;
  return s < 9.95 ? `${s.toFixed(1)} s` : `${Math.round(s)} s`;
}

/** "1.04×", "2.6×", "12×" */
export const times = (v: number) => `${v < 1.995 ? v.toFixed(2) : v < 9.95 ? v.toFixed(1) : Math.round(v)}×`;

export const ago = (days: number) => (days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`);

/** A sentence or three on why a skill is listed, from its own numbers. */
export function whyOf(row: SkillRow, daysSince: number): string {
  const area = AREAS[row.skill.area].name;
  const bench = `${row.benchmarkMs / 1000} s`;
  // What the right answers were judged against: one pace, or each test's own.
  const pace = row.paceMs === null ? null : `${row.paceMs / 1000} s`;
  const par =
    row.paceMs === row.benchmarkMs
      ? `the ${bench} that keeps up in ${area}`
      : pace
        ? `the ${pace} that keeps up on the tests it came up in, which give ${row.paceMs! < row.benchmarkMs ? "less" : "more"} time than the ${bench} for ${area}`
        : `the pace that keeps up on each test it came up in (${bench} in ${area}, more or less where a test gives more or less time)`;
  const out: string[] = [];
  const got = `${row.right} of ${row.n} right (${pctUnder(row.accuracy)})`;
  const skips =
    row.skipped === 0 ? "" : row.skipped === 1 ? " 1 was skipped or ran out of time." : ` ${row.skipped} were skipped or ran out of time.`;
  out.push(row.accuracy < AIM ? `${got}, under the ${pct(AIM)} to aim for.${skips}` : `${got}.`);
  out.push(...whyCredit(row));
  if (row.medianMs === null || row.speed === null) {
    out.push("no right answer yet, so no time to go on.");
  } else if (isSlow(row)) {
    out.push(`right answers take ${secs(row.medianMs)} at the median, ${times(row.speed)} ${par}.`);
  } else if (pace) {
    out.push(`quick enough: ${secs(row.medianMs)} at the median, against ${pace}.`);
  } else {
    out.push(`quick enough: ${secs(row.medianMs)} at the median, ${times(row.speed)} ${par}.`);
  }
  if (daysSince >= 3) out.push(`last practised ${ago(daysSince)}.`);
  return out.join(" ");
}

/** The weak skills, worst first: every skill with at least MIN_ANSWERS answers
 * that is under the aim, more than 10% slower than its benchmark, or for
 * estimation worth under EST_AIM of full marks, ranked by weakness score
 * (accuracy weighs three times as much as speed or staleness). Ties go to the
 * lower accuracy, then the more answers, then SKILLS order. */
export function weakSpots(rows: readonly SkillRow[], today: string, limit = 6): WeakSpot[] {
  const order = new Map(SKILLS.map((s, i) => [s.id, i]));
  return rows
    .filter(isWeak)
    .map((row) => {
      const { score, parts, daysSince } = weakness(row, today);
      const drill = drillFor(row.skill);
      return {
        row,
        score,
        parts,
        daysSince,
        why: whyOf(row, daysSince),
        drill,
        drillHref: drill ? drillHref(drill.id) : null,
        learnHref: learnHref(row.skill),
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.row.accuracy - b.row.accuracy ||
        b.row.n - a.row.n ||
        (order.get(a.row.skill.id) ?? 0) - (order.get(b.row.skill.id) ?? 0),
    )
    .slice(0, limit);
}

/** Skills with enough answers to be judged. */
export const judged = (rows: readonly SkillRow[]) => rows.filter((r) => r.n >= MIN_ANSWERS).length;

// ------------------------------------------------------------ readiness

/** Days readiness looks back over, today included. */
export const READY_DAYS = 30;

export type DrillReadiness = {
  drill: DrillSpec;
  /** Best share in the last READY_DAYS days, or null if not done in them. */
  best: number | null;
  /** best / target, at most 1; 0 if not done in the last READY_DAYS days. */
  readiness: number;
  /** Ever done, counted attempts only. */
  tried: boolean;
  /** The last day it was done, or null. */
  lastDay: string | null;
};

export type FirmReadiness = {
  firm: string;
  name: string;
  /** The mean readiness of its tests, untried and stale ones as 0. */
  overall: number;
  drills: DrillReadiness[];
};

const SMALL_WORDS = new Set(["a", "an", "and", "da", "de", "di", "du", "la", "le", "of", "the", "van", "von"]);

/** "jane-street" to "Jane Street", and short ones as letters: "sig" to "SIG".
 * Only for a firm with no guide yet; a guide's own name is used when there is one. */
export function prettyFirm(slug: string): string {
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => (w.length <= 3 && !SMALL_WORDS.has(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

/** For each firm with tests: how near the best of each test in the last 30
 * days is to its target, and the mean of those. Firms in the order `names`
 * gives (the firms page's), then any other firm the tests name. */
export function readiness(
  attempts: readonly Attempt[],
  today: string,
  names: readonly { slug: string; name: string }[] = [],
  drills: readonly DrillSpec[] = FIRM_DRILLS,
): FirmReadiness[] {
  const from = addDays(today, -(READY_DAYS - 1));
  const best = new Map<string, number>();
  const last = new Map<string, string>();
  for (const a of counted(attempts)) {
    const prev = last.get(a.test);
    if (prev === undefined || a.day > prev) last.set(a.test, a.day);
    if (a.day < from) continue;
    best.set(a.test, Math.max(best.get(a.test) ?? 0, share(a)));
  }
  const slugs = [...names.map((n) => n.slug), ...drills.map((d) => d.firm)].filter(
    (s, i, all): s is string => s !== null && all.indexOf(s) === i,
  );
  const out: FirmReadiness[] = [];
  for (const firm of slugs) {
    const own = drills.filter((d) => d.firm === firm);
    if (own.length === 0) continue;
    const rows = own.map((drill) => {
      const b = best.get(drill.id) ?? null;
      return {
        drill,
        best: b,
        readiness: b === null ? 0 : drill.target > 0 ? Math.min(1, b / drill.target) : 1,
        tried: last.has(drill.id),
        lastDay: last.get(drill.id) ?? null,
      };
    });
    out.push({
      firm,
      name: names.find((n) => n.slug === firm)?.name ?? prettyFirm(firm),
      overall: mean(rows.map((r) => r.readiness)),
      drills: rows,
    });
  }
  return out;
}

// ------------------------------------------------------------- activity

export type DayActivity = { day: string; attempts: number; questions: number; minutes: number };

/** Per day played. */
export function activity(attempts: readonly Attempt[]): Map<string, DayActivity> {
  const out = new Map<string, DayActivity>();
  for (const a of attempts) {
    let d = out.get(a.day);
    if (!d) out.set(a.day, (d = { day: a.day, attempts: 0, questions: 0, minutes: 0 }));
    d.attempts++;
    d.questions += questionsIn(a);
    d.minutes += a.seconds / 60;
  }
  return out;
}

/** Days in a row with practice, up to today; or up to yesterday while today
 * has none yet, since the day is not over. 0 if neither was played. */
export function streak(days: ReadonlySet<string> | readonly string[], today: string): number {
  const set = days instanceof Set ? days : new Set(days as readonly string[]);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

/** The most days in a row ever played. */
export function longestStreak(days: ReadonlySet<string> | readonly string[]): number {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && daysBetween(sorted[i - 1], sorted[i]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

export type Cell = { day: string; act: DayActivity | null; future: boolean };

/** The last `weeks` weeks, Monday to Sunday, one column a week, the last
 * column the week today is in (its days after today marked future). */
export function activityGrid(
  byDay: ReadonlyMap<string, DayActivity>,
  today: string,
  weeks = 12,
): { columns: Cell[][]; max: number } {
  const monday = addDays(today, -((new Date(dayToMs(today)).getUTCDay() + 6) % 7));
  const first = addDays(monday, -7 * (weeks - 1));
  const columns: Cell[][] = [];
  let max = 0;
  for (let w = 0; w < weeks; w++) {
    const column: Cell[] = [];
    for (let d = 0; d < 7; d++) {
      const day = addDays(first, w * 7 + d);
      const future = day > today;
      const act = future ? null : (byDay.get(day) ?? null);
      if (act) max = Math.max(max, act.questions);
      column.push({ day, act, future });
    }
    columns.push(column);
  }
  return { columns, max };
}

/** 0 for none, else 1 to 4 by questions against the busiest day shown. */
export const level = (questions: number, max: number) =>
  questions <= 0 || max <= 0 ? 0 : Math.max(1, Math.min(4, Math.ceil((questions / max) * 4)));

// -------------------------------------------------------------- next up

/** Days a firm test can go undone before it is next up. */
export const FRESH_DAYS = 7;

export type NextUp =
  | { kind: "weak"; spot: WeakSpot; title: string; why: string; href: string | null; learnHref: string }
  | {
      kind: "test";
      firm: FirmReadiness;
      item: DrillReadiness;
      reason: "untried" | "stale" | "lowest";
      title: string;
      why: string;
      href: string;
    };

/** The one thing to do now: the worst weak spot, each skill judged on its last
 * 30 days if they have MIN_ANSWERS answers, else on all time (so a skill since
 * put right stops being the weakest, and one left alone still counts); else the
 * least-ready firm test not done in the last 7 days, the firms already started
 * first (someone preparing for Optiver is sent back to Optiver before being
 * sent to a new firm); else the least-ready firm test. Null only if there are
 * no firm tests at all. */
export function nextUp(
  attempts: readonly Attempt[],
  today: string,
  names: readonly { slug: string; name: string }[] = [],
  drills: readonly DrillSpec[] = FIRM_DRILLS,
): NextUp | null {
  const all = counted(attempts);
  const recent = new Map(skillRows(inSpan(all, "30d", today), today).map((r) => [r.skill.id, r]));
  const rows = skillRows(all, today).map((row) => {
    const r = recent.get(row.skill.id);
    return r && r.n >= MIN_ANSWERS ? r : row;
  });
  const [spot] = weakSpots(rows, today, 1);
  if (spot) {
    return {
      kind: "weak",
      spot,
      title: spot.row.skill.name,
      why: spot.why,
      href: spot.drillHref,
      learnHref: spot.learnHref,
    };
  }
  const firms = readiness(all, today, names, drills);
  const order = new Map(drills.map((d, i) => [d.id, i]));
  const started = (f: FirmReadiness) => (f.drills.some((d) => d.tried) ? 0 : 1);
  const items = firms
    .flatMap((firm) => firm.drills.map((item) => ({ firm, item })))
    .sort(
      (a, b) =>
        started(a.firm) - started(b.firm) ||
        a.item.readiness - b.item.readiness ||
        (order.get(a.item.drill.id) ?? 0) - (order.get(b.item.drill.id) ?? 0),
    );
  if (items.length === 0) return null;
  const fresh = addDays(today, -(FRESH_DAYS - 1));
  const due = items.find(({ item }) => item.lastDay === null || item.lastDay < fresh);
  const { firm, item } = due ?? items[0];
  const reason = !item.tried ? "untried" : due ? "stale" : "lowest";
  const d = item.drill;
  const aim = `a strong score on it is ${pct(d.target)} of the best possible.`;
  // "Rank 3–4 events ..." reads as the rest of the page does: lowercase.
  const blurb = /^[A-Z][a-z]/.test(d.blurb) ? d.blurb[0].toLowerCase() + d.blurb.slice(1) : d.blurb;
  const why =
    reason === "untried"
      ? `not tried yet: ${blurb} ${aim}`
      : reason === "stale"
        ? `last done ${ago(Math.max(0, daysBetween(item.lastDay!, today)))}${
            item.best === null ? "" : `, best ${pct(item.best)} in the last ${READY_DAYS} days`
          }. ${aim}`
        : `your least ready ${firm.name} test: best ${pct(item.best)} in the last ${READY_DAYS} days. ${aim}`;
  return { kind: "test", firm, item, reason, title: `${firm.name}: ${d.name}`, why, href: drillHref(d.id) };
}

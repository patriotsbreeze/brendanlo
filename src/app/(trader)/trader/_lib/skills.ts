/* Every skill a question can test. Each question a drill asks is tagged with
 * exactly one of these, and the stats add up by them: that is how the stats
 * can say "you are slow at fractions" rather than "your 80 in 8 was bad".
 *
 * An id is "<area>.<name>". Ids are stored in every attempt, so one is never
 * renamed or reused; a new skill gets a new id. */

export type Area = "math" | "seq" | "prob" | "est" | "arb" | "rank" | "mm" | "cog";

export const AREAS: Record<Area, { name: string; blurb: string }> = {
  math: { name: "mental math", blurb: "arithmetic under a clock, with negative marking" },
  seq: { name: "sequences", blurb: "spot the rule, pick the next term" },
  prob: { name: "probability", blurb: "dice, cards, coins, conditioning, expected value" },
  est: { name: "estimation", blurb: "bounds and ballparks when there is no time to work it out" },
  arb: { name: "arbitrage", blurb: "find the trades that lock in a profit" },
  rank: { name: "likelihood", blurb: "order events from most to least likely" },
  mm: { name: "market making", blurb: "quote two-way prices, update on information, manage risk" },
  cog: { name: "cognitive", blurb: "memory, switching and attention games" },
};

export type Skill = { id: string; area: Area; name: string };

const list: [string, string][] = [
  // mental math
  ["math.add", "addition"],
  ["math.sub", "subtraction"],
  ["math.mul", "multiplication"],
  ["math.div", "division"],
  ["math.dec", "decimals"],
  ["math.frac", "fractions"],
  ["math.pct", "percentages"],
  ["math.sq", "squares and powers"],
  ["math.big", "multi-digit products"],
  ["math.missing", "missing operand (a ∘ ? = c)"],
  // sequences
  ["seq.arith", "differences (arithmetic, 2nd order)"],
  ["seq.geom", "ratios (geometric)"],
  ["seq.alt", "alternating operations"],
  ["seq.inter", "two interleaved sequences"],
  ["seq.rec", "recurrences (each term from the last two)"],
  ["seq.frac", "fraction sequences"],
  ["seq.poly", "squares, cubes, primes"],
  // probability
  ["prob.count", "counting outcomes (dice, coins)"],
  ["prob.comb", "combinatorics (cards, choosing)"],
  ["prob.cond", "conditional probability and Bayes"],
  ["prob.binom", "binomial and repeated trials"],
  ["prob.ev", "expected value"],
  ["prob.geom", "waiting times (until the first ...)"],
  ["prob.markov", "states and recursion (ruin, win by two)"],
  // estimation
  ["est.calc", "estimating a calculation"],
  ["est.prob", "estimating a probability"],
  ["est.growth", "compounding and growth"],
  ["est.fermi", "fermi estimates and facts"],
  // arbitrage
  ["arb.bundle", "bundles against their parts"],
  ["arb.chain", "multi-leg arbitrage"],
  // likelihood ranking
  ["rank.prob", "ranking events by probability"],
  // market making
  ["mm.width", "quoting a fair, tight market"],
  ["mm.update", "updating on fills and information"],
  ["mm.risk", "managing inventory"],
  // cognitive
  ["cog.memory", "working memory"],
  ["cog.switch", "task switching"],
  ["cog.speed", "perceptual speed"],
  ["cog.target", "reaching a target number"],
];

export const SKILLS: readonly Skill[] = list.map(([id, name]) => ({ id, area: id.split(".")[0] as Area, name }));
export const SKILL_IDS: ReadonlySet<string> = new Set(SKILLS.map((s) => s.id));
const BY_ID: ReadonlyMap<string, Skill> = new Map(SKILLS.map((s) => [s.id, s]));
export const skillOf = (id: string): Skill | undefined => BY_ID.get(id);
export const skillsIn = (area: Area): Skill[] => SKILLS.filter((s) => s.area === area);

/** A question's tag (see Question.tag): lowercase letters, digits and dashes,
 * at most 20. */
export const KIND_TAG = /^[a-z0-9][a-z0-9-]{0,19}$/;

type Split = Readonly<{ skill: string; tag: string | null }>;

/** What splitKind() has worked out: a history says the same few ids thousands of
 * times. Capped, and good ids only: the server parses whatever is posted, and any
 * made-up tag is a good one. */
const SPLITS = new Map<string, Split>();
const MOST_SPLITS = 2000;

/** An answer's skill as stored: a skill id, or since kinds came in, one with
 * its question's tag after it ("prob.count.sum"). Null if it is neither. */
export function splitKind(id: string): Split | null {
  const known = SPLITS.get(id);
  if (known) return known;
  const [area, name, tag, ...rest] = id.split(".");
  const skill = `${area}.${name}`;
  if (rest.length > 0 || !SKILL_IDS.has(skill)) return null;
  if (tag !== undefined && !KIND_TAG.test(tag)) return null;
  const split = { skill, tag: tag ?? null };
  if (SPLITS.size < MOST_SPLITS) SPLITS.set(id, split);
  return split;
}

/** The skill of a stored answer: "prob.count" for "prob.count.sum". */
export const skillIdOf = (id: string) => splitKind(id)?.skill ?? id;

import type { EngineId, EngineOptions } from "./questions.ts";
import { MARKET_DRILLS } from "./marketDrills.ts";
import { AREAS, skillOf, SKILLS, type Area } from "./skills.ts";

/* Every test and drill /trader can run. A firm's tests are simulators of the
 * real thing: the same number of questions, clock, scoring and skip rules, as
 * near as is known (see _content/firms). Focus drills ("focus-prob.cond") drill
 * one skill, and are what the weak-spot list sends you to.
 *
 * The id is stored in every attempt, so one is never renamed or reused. */

export type Scoring = { right: number; wrong: number; skip: number };

export type DrillSpec = {
  id: string;
  /** As the page shows it, e.g. "80 in 8". */
  name: string;
  /** The firm's or vendor's own name for the test, if it has one. */
  official?: string;
  /** A firm slug from _content/firms, or null for a focus drill. */
  firm: string | null;
  engine: EngineId | "market";
  questions: number;
  /** The whole test's clock, in seconds. */
  seconds: number;
  /** A clock for each question as well, in seconds. */
  perQuestion?: number;
  scoring: Scoring;
  /** "none": every question must be answered to move on. "skip": a skip scores
   * scoring.skip and moves on. "return": a skipped question comes back after the
   * last one, while the clock runs. */
  skip: "none" | "skip" | "return";
  options: EngineOptions;
  /** One line on what it is. */
  blurb: string;
  /** A share of the best possible score (0 to 1) that is a strong result on the
   * real test, as near as is known. The stats measure readiness against it. The
   * firm guides and lessons quote it as a score (target × max), so change them
   * with it; a fraction like 19 / 26 keeps that score a whole number. */
  target: number;
};

const AREA_ENGINE: Record<Area, Exclude<EngineId, "mix"> | "market"> = {
  math: "math",
  seq: "sequence",
  prob: "probability",
  est: "interval",
  arb: "orderbook",
  rank: "rank",
  mm: "market",
  cog: "memory",
};

/** The firms' tests. Filled in from _content/firms; each firm's guide links to
 * its own. */
export const FIRM_DRILLS: readonly DrillSpec[] = [
  {
    id: "optiver-80in8",
    name: "80 in 8",
    official: "Optiver numerical test",
    firm: "optiver",
    engine: "math",
    questions: 80,
    seconds: 480,
    scoring: { right: 1, wrong: -2, skip: 0 },
    skip: "none",
    options: { style: "optiver", choices: 4 },
    blurb: "80 mental-arithmetic questions in 8 minutes, multiple choice, −2 for a wrong answer, no skipping.",
    target: 0.75,
  },
  {
    id: "optiver-beat-the-odds",
    name: "Beat the Odds",
    official: "Optiver probability test",
    firm: "optiver",
    engine: "probability",
    questions: 15,
    seconds: 23 * 60,
    perQuestion: 90,
    scoring: { right: 1, wrong: -1, skip: 0 },
    skip: "skip",
    options: { style: "optiver", choices: 5 },
    blurb: "15 probability questions, 90 seconds each, closest answer of 4–5, +1 / −1 / skip 0.",
    target: 11 / 15,
  },
  {
    id: "optiver-numberlogic",
    name: "NumberLogic",
    official: "Optiver sequences test",
    firm: "optiver",
    engine: "sequence",
    questions: 27,
    seconds: 25 * 60,
    scoring: { right: 1, wrong: -1, skip: 0 },
    skip: "return",
    options: { style: "optiver", choices: 5 },
    blurb: "27 number sequences in 25 minutes, 5 choices, +1 / −1, skipped ones come back at the end.",
    target: 21 / 27,
  },
  {
    id: "optiver-likelihood",
    name: "Likelihood-list",
    official: "Optiver likelihood test",
    firm: "optiver",
    engine: "rank",
    questions: 10,
    seconds: 14 * 60,
    perQuestion: 90,
    scoring: { right: 1, wrong: 0, skip: 0 },
    skip: "skip",
    options: { style: "optiver" },
    blurb: "Rank 3–4 events from most to least likely, 90 seconds each; only a fully right order scores.",
    target: 0.7,
  },
  {
    id: "optiver-intervals",
    name: "Intervals",
    official: "Optiver interval estimation",
    firm: "optiver",
    engine: "interval",
    questions: 15,
    seconds: 12 * 60,
    perQuestion: 45,
    scoring: { right: 1, wrong: 0, skip: 0 },
    skip: "skip",
    options: { style: "optiver" },
    blurb: "15 estimates in 12 minutes, 45 seconds each: a lower and an upper bound, tighter scores more, a miss scores 0.",
    target: 0.55,
  },
  {
    id: "optiver-orderbooks",
    name: "Orderbooks",
    official: "Optiver orderbook test",
    firm: "optiver",
    engine: "orderbook",
    questions: 20,
    seconds: 8 * 60,
    scoring: { right: 1, wrong: 0, skip: 0 },
    skip: "skip",
    options: { style: "optiver" },
    blurb: "20 arbitrage puzzles in 8 minutes: buy and sell products and bundles so the cash comes out ahead.",
    target: 0.75,
  },
  ...firm("flow-traders", [
    ["flow-math", "math test", "math", 60, 6 * 60, { right: 1, wrong: -1, skip: 0 }, "skip", { style: "flow", choices: 4 },
      "60 mental-arithmetic questions in 6 minutes, 4 choices, −1 for a wrong answer, blanks score 0, no going back.", 0.7],
    ["flow-sequences", "sequences test", "sequence", 26, 25 * 60, { right: 1, wrong: -1, skip: 0 }, "return", { style: "flow", choices: 5 },
      "26 number sequences in 25 minutes, 5 choices, −1 for a wrong answer; you can skip and come back.", 19 / 26],
  ]),
  ...firm("all-options", [
    ["allopts-math", "math test", "math", 80, 8 * 60, { right: 1, wrong: 0, skip: 0 }, "none", { style: "allopts", choices: 4 },
      "80 mental-arithmetic questions in 8 minutes, 4 choices. some roles only.", 0.75],
    ["allopts-sequences", "sequences test", "sequence", 26, 25 * 60, { right: 1, wrong: -1, skip: 0 }, "return", { choices: 5 },
      "26 number sequences in 25 minutes, 5 choices, −1 for a wrong answer, blanks 0.", 19 / 26],
  ]),
  ...firm("akuna-capital", [
    ["akuna-trading", "trading test", "mix", 60, 28 * 60, { right: 1, wrong: 0, skip: 0 }, "none", { style: "akuna-trading" },
      "the 2027 junior trader test: 30 sequences, then 30 fair prices of bets, one 28-minute clock. typed, except sequences of fractions, which are multiple choice here.", 0.75],
    ["akuna-math", "math test", "math", 80, 8 * 60, { right: 1, wrong: 0, skip: 0 }, "none", { style: "akuna", choices: 0 },
      "the older format: 80 typed mental-arithmetic answers in 8 minutes, fractions as fractions.", 0.7],
    ["akuna-sequences", "sequences", "sequence", 24, 12 * 60, { right: 1, wrong: 0, skip: 0 }, "none", { style: "akuna", choices: 0 },
      "the older format: 24 sequences in 12 minutes, typed next terms.", 17 / 24],
  ]),
  ...firm("maven-securities", [
    ["maven-numerical", "numerical test", "math", 50, 5 * 60, { right: 1, wrong: 0, skip: 0 }, "skip", { style: "maven", choices: 0 },
      "50 typed mental-arithmetic answers in 5 minutes: 4-digit sums, decimals, percentages, missing factors.", 0.8],
    ["maven-sequences", "sequences", "sequence", 20, 4 * 60, { right: 1, wrong: 0, skip: 0 }, "skip", { style: "maven", choices: 0 },
      "20 typed sequence answers in 4 minutes. the real test also asks for wrong terms and odd ones out.", 0.7],
    ["maven-probability", "probability", "probability", 20, 10 * 60, { right: 1, wrong: 0, skip: 0 }, "skip", { choices: 0 },
      "20 typed probability answers in 10 minutes: complements, bayes, waiting times, dice and cards.", 0.7],
    ["maven-confidence", "confidence interval", "interval", 3, 6 * 60, { right: 1, wrong: 0, skip: 0 }, "none", {},
      "the estimation section, three times over: a low and a high estimate in 2 minutes each, scored on tightness.", 0.5, 120],
  ]),
  ...firm("sig", [
    ["sig-problem-solving", "problem solving assessment", "probability", 17, 60 * 60, { right: 1, wrong: 0, skip: 0 }, "return", { style: "sig", choices: 0, level: 3 },
      "17 typed exact answers in 60 minutes: expected value, conditional probability, random walks, counting. answers lock; skipped ones come back at the end.", 15 / 17],
    ["sig-quant-eval", "quantitative evaluation", "mix", 16, 20 * 60, { right: 1, wrong: 0, skip: 0 }, "skip", { style: "sig-quant-eval" },
      "16 typed answers in 20 minutes, no going back: probability, expected value of dice games, quick arithmetic.", 0.75, 75],
  ]),
  ...firm("citadel-securities", [
    ["citadel-trading", "trading assessment", "probability", 15, 30 * 60, { right: 1, wrong: 0, skip: 0 }, "return", { style: "citadel", choices: 0, level: 3 },
      "15 typed exact probability and statistics answers in 30 minutes, no calculator. fractions in lowest terms.", 0.8],
  ]),
  ...firm("drw", [
    ["drw-oa", "online assessment", "probability", 6, 45 * 60, { right: 1, wrong: 0, skip: 0 }, "return", { style: "citadel", choices: 0, level: 3 },
      "6 harder probability, expected value, counting and random-walk questions in 45 minutes, typed and rounded as asked. the real one adds linear algebra and markov chains.", 5 / 6],
  ]),
  ...firm("wincent", [
    ["wincent-quant", "quant assessment", "probability", 12, 100 * 60, { right: 1, wrong: 0, skip: 0 }, "return", { style: "sig", choices: 0, level: 3 },
      "12 open-ended probability and expected-value problems in 100 minutes. depth, not speed.", 0.75],
  ]),
  ...firm("imc-trading", [
    ["imc-hackerrank", "hackerrank test", "probability", 4, 12 * 60, { right: 1, wrong: 0, skip: 0 }, "skip", { choices: 0, skills: ["prob.comb", "prob.cond", "prob.count"] },
      "4 typed probability answers, 3 minutes each, no going back: counting with repeats, bayes, brainteasers.", 1, 180],
  ]),
  ...firm("five-rings", [
    ["five-rings-oa", "online assessment", "mix", 17, 17 * 60, { right: 1, wrong: 0, skip: 0 }, "skip", { style: "five-rings" },
      "17 typed answers, 60 seconds each, no going back: hard arithmetic, roots and powers, counting, binomials.", 13 / 17, 60],
  ]),
  ...firm("mako-trading", [
    ["mako-aptitude", "aptitude assessment", "mix", 37, 15 * 60, { right: 1, wrong: 0, skip: 0 }, "none", { style: "mako-aptitude" },
      "37 multiple-choice questions in 15 minutes, locked once answered. arithmetic and patterns only here: the real one adds syllogisms, word pairs and cube nets.", 26 / 37],
    ["mako-codility", "codility assessment", "mix", 28, 30 * 60, { right: 1, wrong: 0, skip: 0 }, "return", { style: "mako-codility" },
      "28 multiple-choice questions in 30 minutes, mostly probability, with reasoning and quick maths. answers lock; skipped ones come back at the end.", 20 / 28],
  ]),
  ...firm("da-vinci-trading", [
    ["davinci-numerical", "numerical quiz", "math", 20, 12 * 60, { right: 1, wrong: -1, skip: 0 }, "none", { style: "davinci", choices: 3 },
      "20 multiple-choice questions in 12 minutes, 36 seconds each, no going back: decimals, fractions, percentages, roots, powers, quick arithmetic. -1 per wrong. the real one also asks comparisons.", 0.85, 36],
  ]),
  ...firm("peak6", [
    ["peak6-math", "math round", "math", 30, 4 * 60, { right: 1, wrong: 0, skip: 0 }, "skip", { choices: 0, level: 1 },
      "as many of 30 quick sums as you can in 4 minutes, typed. the real round is read aloud and answered aloud.", 23 / 30],
  ]),
  ...firm("old-mission-capital", [
    ["old-mission-oa", "online assessment", "mix", 35, 25 * 60, { right: 1, wrong: 0, skip: 0 }, "return", { style: "old-mission" },
      "sequences, then probability, multiple choice, in 25 minutes. the real one adds a python problem.", 23 / 35],
  ]),
  ...firm("chicago-trading-company", [
    ["ctc-cognitive", "cognitive aptitude", "mix", 50, 15 * 60, { right: 1, wrong: 0, skip: 0 }, "skip", { style: "ctc-ccat" },
      "50 multiple-choice questions in 15 minutes, CCAT-shaped: number series, plain arithmetic, quick matching. no word problems, verbal or spatial ones here.", 0.8],
  ]),
];

type Row = [
  id: string,
  name: string,
  engine: DrillSpec["engine"],
  questions: number,
  seconds: number,
  scoring: Scoring,
  skip: DrillSpec["skip"],
  options: EngineOptions,
  blurb: string,
  target: number,
  perQuestion?: number,
];

/** A firm's tests, from rows: shorter than writing each out in full. */
function firm(slug: string, rows: Row[]): DrillSpec[] {
  return rows.map(([id, name, engine, questions, seconds, scoring, skip, options, blurb, target, perQuestion]) => ({
    id,
    name,
    firm: slug,
    engine,
    questions,
    seconds,
    ...(perQuestion ? { perQuestion } : {}),
    scoring,
    skip,
    options,
    blurb,
    target,
  }));
}

/** Questions in a focus drill. */
const FOCUS_QUESTIONS = 12;
/** A focus drill's clock, in seconds: 30 s a question, but in the areas whose
 * questions take longer, the time a right answer should take there (the stats'
 * BENCHMARK_MS), so that keeping up finishes the drill. */
const FOCUS_SECONDS: Partial<Record<Area, number>> = { seq: 600, prob: 720, est: 480, rank: 960 };

/** A drill of one skill: 12 questions in 6 to 16 minutes, nothing taken off. */
export function focusDrill(skillId: string): DrillSpec | null {
  const skill = skillOf(skillId);
  if (!skill || skill.area === "mm") return null;
  // How the answers come: the memory engine only types when choices is 0,
  // which these drills leave unset, so speed and switch are all choices;
  // fraction sequences can't be typed, so they are always choices too.
  const answers =
    skill.area === "prob" || ["cog.speed", "cog.switch", "seq.frac"].includes(skill.id)
      ? "multiple choice"
      : skill.id === "cog.target"
        ? "mostly multiple choice"
        : "typed answers where possible";
  const seconds = FOCUS_SECONDS[skill.area] ?? 360;
  return {
    id: `focus-${skill.id}`,
    name: skill.name,
    firm: null,
    engine: AREA_ENGINE[skill.area],
    questions: FOCUS_QUESTIONS,
    seconds,
    scoring: { right: 1, wrong: 0, skip: 0 },
    skip: "skip",
    options: { skills: [skill.id], choices: skill.area === "math" || skill.area === "seq" ? 0 : undefined },
    blurb: `${FOCUS_QUESTIONS} questions on ${skill.name} (${AREAS[skill.area].name}), ${seconds / 60} minutes, ${answers}.`,
    // Estimates score by how tight the bounds are, so 85% of full marks is out
    // of reach: 55% is strong on Optiver's Intervals (the stats' EST_AIM).
    target: skill.area === "est" ? 0.55 : 0.85,
  };
}

/** Every focus drill there is. */
export const FOCUS_DRILLS: readonly DrillSpec[] = SKILLS.map((s) => focusDrill(s.id)).filter(
  (d): d is DrillSpec => d !== null,
);

export const drillById = (id: string): DrillSpec | null =>
  FIRM_DRILLS.find((d) => d.id === id) ??
  MARKET_DRILLS.find((d) => d.id === id) ??
  (id.startsWith("focus-") ? focusDrill(id.slice(6)) : null);

/** Every drill there is, for the drills page and for building each one's page. */
export const ALL_DRILLS = (): DrillSpec[] => [...FIRM_DRILLS, ...MARKET_DRILLS, ...FOCUS_DRILLS];

export const drillsOfFirm = (firm: string) => FIRM_DRILLS.filter((d) => d.firm === firm);

import type { Engine, EngineId, EngineOptions } from "../questions.ts";
import { mathEngine } from "./math.ts";
import { memoryEngine } from "./memory.ts";
import { probabilityEngine } from "./probability.ts";
import { sequenceEngine } from "./sequence.ts";

/* Tests with sections, or with several kinds of question in one list: each
 * style below is a recipe of other engines and how they take turns. "blocks"
 * asks each part's share in a row (Akuna's trading test puts its 30 bets after
 * its 30 sequences); "rotate" takes turns. */

type Part = { engine: Exclude<EngineId, "mix">; share: number; options: EngineOptions };
type Recipe = { order: "blocks" | "rotate"; parts: Part[]; total: number };

const PARTS: Record<string, Recipe> = {
  // 30 sequences, then 30 fair prices of bets, all typed.
  "akuna-trading": {
    order: "blocks",
    total: 60,
    parts: [
      { engine: "sequence", share: 30, options: { choices: 0, style: "akuna" } },
      { engine: "probability", share: 30, options: { choices: 0, style: "sig", skills: ["prob.ev", "prob.count", "prob.geom", "prob.comb"] } },
    ],
  },
  // Hard typed arithmetic (logs, roots, factorials) and counting/probability.
  "five-rings": {
    order: "rotate",
    total: 17,
    parts: [
      { engine: "math", share: 1, options: { choices: 0, level: 3, skills: ["math.big", "math.sq", "math.dec", "math.frac"] } },
      { engine: "probability", share: 1, options: { choices: 0, level: 3, skills: ["prob.comb", "prob.binom", "prob.count"] } },
    ],
  },
  // Arithmetic and number patterns; the verbal, syllogism and cube-net
  // questions of the real test are not here.
  "mako-aptitude": {
    order: "rotate",
    total: 37,
    parts: [
      { engine: "math", share: 2, options: { choices: 5, style: "maven" } },
      { engine: "sequence", share: 1, options: { choices: 5, level: 2 } },
    ],
  },
  // ~60% probability, the rest reasoning and quick maths, multiple choice.
  "mako-codility": {
    order: "rotate",
    total: 28,
    parts: [
      { engine: "probability", share: 3, options: { choices: 4, style: "citadel" } },
      { engine: "sequence", share: 1, options: { choices: 4, level: 3 } },
      { engine: "math", share: 1, options: { choices: 4, level: 3 } },
    ],
  },
  // Probability, expected value and quick arithmetic, typed, no going back.
  "sig-quant-eval": {
    order: "rotate",
    total: 16,
    parts: [
      { engine: "probability", share: 3, options: { choices: 0, style: "sig" } },
      { engine: "math", share: 1, options: { choices: 0, skills: ["math.pct", "math.dec", "math.frac"] } },
    ],
  },
  // Part 1 sequences, part 2 probability, multiple choice.
  "old-mission": {
    order: "blocks",
    total: 35,
    parts: [
      { engine: "sequence", share: 12, options: { choices: 5 } },
      { engine: "probability", share: 23, options: { choices: 5 } },
    ],
  },
  // CCAT-shaped: number series, plain arithmetic, quick matching. No word
  // problems, verbal or spatial questions, which this site cannot make well.
  "ctc-ccat": {
    order: "rotate",
    total: 50,
    parts: [
      { engine: "math", share: 2, options: { choices: 5, skills: ["math.pct", "math.dec", "math.div", "math.frac"] } },
      { engine: "sequence", share: 2, options: { choices: 5, level: 1 } },
      { engine: "memory", share: 1, options: { skills: ["cog.speed"] } },
    ],
  },
};

const ENGINES = {
  math: mathEngine,
  sequence: sequenceEngine,
  probability: probabilityEngine,
  memory: memoryEngine,
} as const;

/** Which part asks the i-th question. */
function partAt(recipe: Recipe, i: number): Part {
  const shares = recipe.parts.map((p) => p.share);
  const sum = shares.reduce((a, b) => a + b, 0);
  if (recipe.order === "blocks") {
    // Each part's share of the total, in a row; past the end, the last part.
    let left = i % Math.max(1, recipe.total);
    for (const p of recipe.parts) {
      const n = Math.round((p.share / sum) * recipe.total);
      if (left < n) return p;
      left -= n;
    }
    return recipe.parts[recipe.parts.length - 1];
  }
  let k = i % sum;
  for (const p of recipe.parts) {
    if (k < p.share) return p;
    k -= p.share;
  }
  return recipe.parts[0];
}

export const mixEngine: Engine = {
  id: "mix",
  skills: [],
  make(r, i, options) {
    const recipe = PARTS[options.style ?? ""] ?? PARTS["old-mission"];
    const part = partAt(recipe, i);
    const engine = ENGINES[part.engine as keyof typeof ENGINES] ?? mathEngine;
    return engine.make(r, i, { ...part.options, level: part.options.level ?? options.level });
  },
};

/** The engines a mix style uses, for the lesson links on a drill page. */
export const mixParts = (style: string | undefined): Exclude<EngineId, "mix">[] =>
  (PARTS[style ?? ""] ?? PARTS["old-mission"]).parts.map((p) => p.engine);

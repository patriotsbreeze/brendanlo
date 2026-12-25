import type { DrillSpec } from "./drills.ts";
import { checkArbitrage, rng, type Engine, type EngineOptions, type Question, type Rng } from "./questions.ts";
import { SKILL_IDS } from "./skills.ts";

// ------------------------------------------------------------ the questions

/** What is wrong with a question an engine made, or null if nothing. A wrong
 * answer key is the worst thing a trainer can have, so anything that does not
 * add up is thrown away and made again. */
export function flaw(q: Question): string | null {
  if (typeof q !== "object" || q === null) return "not a question";
  if (!SKILL_IDS.has(q.skill)) return `unknown skill "${q.skill}"`;
  if (typeof q.prompt !== "string" || !q.prompt.trim()) return "no prompt";
  switch (q.kind) {
    case "choice": {
      if (!Array.isArray(q.choices) || q.choices.length < 2) return "fewer than two choices";
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) return "the answer is not a choice";
      if (new Set(q.choices.map((c) => String(c).trim())).size !== q.choices.length) return "two choices read the same";
      return null;
    }
    case "number":
      if (!Number.isFinite(q.answer)) return "the answer is not a number";
      if (q.tolerance !== undefined && !(q.tolerance >= 0)) return "a bad tolerance";
      return null;
    case "interval":
      if (!Number.isFinite(q.answer)) return "the answer is not a number";
      if (q.scale === "ratio" && !(q.answer > 0)) return "a ratio scale needs a positive answer";
      if (q.scale === "absolute" && q.span !== undefined && !(q.span > 0)) return "a bad span";
      return null;
    case "rank": {
      const n = Array.isArray(q.items) ? q.items.length : 0;
      if (n < 2) return "fewer than two items";
      const ok =
        Array.isArray(q.order) &&
        q.order.length === n &&
        new Set(q.order).size === n &&
        q.order.every((v) => Number.isInteger(v) && v >= 0 && v < n);
      return ok ? null : "the order is not an ordering of the items";
    }
    case "orderbook": {
      const n = Array.isArray(q.cards) ? q.cards.length : 0;
      if (n < 1) return "no cards";
      const buy = q.example?.buy;
      const sell = q.example?.sell;
      if (!Array.isArray(buy) || !Array.isArray(sell) || buy.length !== n || sell.length !== n) {
        return "the example does not fit the cards";
      }
      if ([...buy, ...sell].some((v) => !Number.isInteger(v) || v < 0 || v > q.maxUnits)) {
        return "the example uses more units than allowed";
      }
      return checkArbitrage(q.cards, buy, sell) === null ? "the example is not an arbitrage" : null;
    }
    case "recall":
      if (typeof q.answer !== "string" || !q.answer.replace(/\s+/g, "")) return "nothing to recall";
      return q.showMs > 0 ? null : "a bad showMs";
    default:
      return `unknown kind "${(q as { kind?: unknown }).kind}"`;
  }
}

function makeOne(engine: Engine, r: Rng, i: number, options: EngineOptions): Question | null {
  for (let tries = 0; tries < 25; tries++) {
    let q: Question;
    try {
      q = engine.make(r, i, options);
    } catch (error) {
      console.error(`trader: the ${engine.id} engine threw on question ${i + 1}`, error);
      continue;
    }
    const problem = flaw(q);
    if (problem === null) return q;
    console.error(`trader: the ${engine.id} engine made a bad question (${problem}), so another is made`, q);
  }
  return null;
}

/** What makes two questions the same one. Some kinds ask in the same words every
 * time, so what they show counts too. The choices and the answer do not: the
 * same question can come back with its answer rounded another way. */
function sameness(q: Question): string {
  const shown =
    q.kind === "recall" ? q.show : q.kind === "rank" ? [...q.items].sort() : q.kind === "orderbook" ? q.cards : "";
  return JSON.stringify([q.kind, q.prompt, shown]);
}

/** Makes a test's questions in order from one seed, a slice at a time. */
export function maker(spec: DrillSpec, engine: Engine, seed: number) {
  const r = rng(seed);
  const made: Question[] = [];
  const seen = new Set<string>();
  let i = 0;
  const one = () => {
    let q = makeOne(engine, r, i, spec.options);
    // One asked already is a free point or a doubled miss, so draw again. A
    // repeat still beats a short test, so not for ever.
    for (let tries = 0; q && seen.has(sameness(q)) && tries < 20; tries++) {
      q = makeOne(engine, r, i, spec.options) ?? q;
    }
    if (q) {
      seen.add(sameness(q));
      made.push(q);
    }
    i++;
  };
  return {
    done: () => i >= spec.questions,
    /** Make questions for about `budget` ms. */
    step(budget: number) {
      const until = performance.now() + budget;
      while (i < spec.questions && performance.now() < until) one();
    },
    all(): Question[] {
      while (i < spec.questions) one();
      return made;
    },
  };
}


export type Asks = { chosen: boolean; typed: boolean; letters: boolean };
export function asksOf(spec: DrillSpec, engine: Engine): Asks {
  const made = maker(spec, engine, 1).all();
  return {
    chosen: made.some((q) => q.kind === "choice"),
    typed: made.some((q) => q.kind === "number"),
    letters: made.some((q) => q.kind === "recall" && !/^\d+$/.test(q.answer)),
  };
}

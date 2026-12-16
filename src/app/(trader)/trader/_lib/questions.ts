/* The contract between the question engines (_lib/engines/*) and the drill
 * runner (_components/Runner.tsx). An engine makes questions; the runner asks
 * them under the drill's clock and scoring, and records an Item for each.
 *
 * Everything here is plain data, so a question can be logged or tested in node
 * (scripts/verify-trader.mts) without a browser. */

/** A seeded random source: the same seed makes the same test. */
export type Rng = {
  /** Uniform in [0, 1). */
  next(): number;
  /** Integer in [lo, hi], both included. */
  int(lo: number, hi: number): number;
  pick<T>(list: readonly T[]): T;
  shuffle<T>(list: readonly T[]): T[];
  chance(p: number): boolean;
};

export function rng(seed: number): Rng {
  // mulberry32: small, fast, and good enough for picking questions.
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1));
  return {
    next,
    int,
    pick: (list) => list[Math.floor(next() * list.length)],
    shuffle(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    chance: (p) => next() < p,
  };
}

type Base = {
  /** A skill id from _lib/skills.ts. */
  skill: string;
  /** The question, as text. Plain unicode: ×, ÷, −, ², √, fractions as "3/4".
   * May hold line breaks. */
  prompt: string;
  /** How to get it fast, shown after the test: one or two sentences. */
  explain: string;
  /** The kind of question within its skill, for the stats ("sum" in
   * prob.count: sums of dice). Matches KIND_TAG, and is stored with the skill
   * as "prob.count.sum", so a tag once used is never renamed or reused. Its
   * name is in _lib/kinds. */
  tag?: string;
};

export { KIND_TAG } from "./skills.ts";

/** Multiple choice. `answer` indexes `choices`. */
export type ChoiceQ = Base & { kind: "choice"; choices: string[]; answer: number };

/** Typed in. Right when |typed − answer| <= tolerance (default 1e-9, i.e. exact). */
export type NumberQ = Base & { kind: "number"; answer: number; tolerance?: number };

/** A lower and an upper bound. Scored by intervalPoints(). */
export type IntervalQ = Base & {
  kind: "interval";
  answer: number;
  /** "ratio" for quantities that span orders of magnitude (width judged as
   * upper/lower), "absolute" for ones on a fixed scale like probabilities
   * (width judged against `span`). */
  scale: "ratio" | "absolute";
  /** For "absolute": the width that scores nothing, e.g. 0.5 for a probability. */
  span?: number;
  unit?: string;
};

/** Put `items` in order, most likely first. `order` is the right order, as
 * indexes into `items`. Right only if the whole order is. */
export type RankQ = Base & { kind: "rank"; items: string[]; order: number[] };

/** A product, or a bundle of products, you can sell at `bid` or buy at `ask`. */
export type Card = { name: string; bid: number; ask: number; holds: Record<string, number> };

/** Pick how many of each card to buy and sell so that everything sold is
 * covered by what is bought and the cash comes out ahead. Checked by
 * checkArbitrage(); `example` is one right answer, for the review. */
export type OrderbookQ = Base & {
  kind: "orderbook";
  cards: Card[];
  example: { buy: number[]; sell: number[] };
  /** Units per side per card the player may use. */
  maxUnits: number;
};

/** Shown for `showMs`, then hidden; then typed back. Right when the typed text,
 * spaces dropped, equals `answer`. For memory games (Optiver's Zap-N). */
export type RecallQ = Base & { kind: "recall"; show: string; showMs: number; answer: string };

export type Question = ChoiceQ | NumberQ | IntervalQ | RankQ | OrderbookQ | RecallQ;

/** What the player gave, by kind of question. */
export type Given =
  | { kind: "choice"; index: number }
  | { kind: "number"; value: number }
  | { kind: "interval"; lo: number; hi: number }
  | { kind: "rank"; order: number[] }
  | { kind: "orderbook"; buy: number[]; sell: number[] }
  | { kind: "recall"; text: string };

/** Whether a given answer is right, and for how much of full credit (0 to 1;
 * only an interval gets part credit). */
export function grade(q: Question, g: Given): { right: boolean; credit: number } {
  const no = { right: false, credit: 0 };
  if (q.kind !== g.kind) return no;
  switch (q.kind) {
    case "choice":
      return g.kind === "choice" && g.index === q.answer ? { right: true, credit: 1 } : no;
    case "number": {
      if (g.kind !== "number" || !Number.isFinite(g.value)) return no;
      const tol = q.tolerance ?? 1e-9 * Math.max(1, Math.abs(q.answer));
      return Math.abs(g.value - q.answer) <= tol ? { right: true, credit: 1 } : no;
    }
    case "interval": {
      if (g.kind !== "interval") return no;
      const credit = intervalPoints(q, g.lo, g.hi);
      return { right: credit > 0, credit };
    }
    case "rank":
      return g.kind === "rank" && g.order.length === q.order.length && g.order.every((v, i) => v === q.order[i])
        ? { right: true, credit: 1 }
        : no;
    case "orderbook":
      return g.kind === "orderbook" && checkArbitrage(q.cards, g.buy, g.sell) !== null ? { right: true, credit: 1 } : no;
    case "recall":
      return g.kind === "recall" && g.text.replace(/\s+/g, "").toUpperCase() === q.answer.replace(/\s+/g, "").toUpperCase()
        ? { right: true, credit: 1 }
        : no;
  }
}

/** Settings an engine reads. Engines ignore what they do not know. */
export type EngineOptions = {
  /** Only make questions for these skills (a weak-spot drill). */
  skills?: string[];
  /** 1 easy … 3 hard. Default 2. */
  level?: 1 | 2 | 3;
  /** Number of choices for multiple choice. Default 4; 0 means typed answers. */
  choices?: number;
  /** A named mix the engine understands, e.g. a firm's style ("optiver"). */
  style?: string;
};

export type Engine = {
  id: EngineId;
  /** Which skills this engine can make questions for. */
  skills: readonly string[];
  /** The i-th question of a test. Must be quick (well under 5 ms) and never
   * throw for any options. */
  make(r: Rng, i: number, options: EngineOptions): Question;
};

export type EngineId =
  | "math"
  | "sequence"
  | "probability"
  | "interval"
  | "rank"
  | "orderbook"
  | "memory"
  /** Several engines in turn, for tests with sections: _lib/engines/mix.ts. */
  | "mix";

/** Whether a bound pair holds the answer, however wide it is. */
export function holds(q: IntervalQ, lo: number, hi: number): boolean {
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) return false;
  // A little slack for rounding the bounds to what can be typed.
  const eps = Math.abs(q.answer) * 1e-9 + 1e-12;
  return lo - eps <= q.answer && q.answer <= hi + eps;
}

/** 0 to 1 for a bound pair: 0 if it misses, more the tighter it is. A
 * pinpoint is worth 1, and an interval as wide as the scale allows is worth 0
 * though it holds the answer. */
export function intervalPoints(q: IntervalQ, lo: number, hi: number): number {
  if (!holds(q, lo, hi)) return 0;
  if (q.scale === "absolute") {
    const span = q.span ?? 1;
    return round2(Math.max(0, 1 - (hi - lo) / span));
  }
  // Ratio: a factor of 4 between the bounds scores nothing; a factor of 1.1 is ~0.93.
  if (lo <= 0) return 0;
  return round2(Math.max(0, 1 - Math.log(hi / lo) / Math.log(4)));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Whether buying buy[i] and selling sell[i] of each card is an arbitrage:
 * every product sold (directly or inside a bundle) is covered by products
 * bought, and the cash is positive. Returns the profit, or null if not. */
export function checkArbitrage(cards: readonly Card[], buy: readonly number[], sell: readonly number[]): number | null {
  const net: Record<string, number> = {};
  let cash = 0;
  let any = false;
  cards.forEach((card, i) => {
    const b = buy[i] ?? 0;
    const s = sell[i] ?? 0;
    if (b > 0 || s > 0) any = true;
    cash += s * card.bid - b * card.ask;
    for (const [product, n] of Object.entries(card.holds)) {
      net[product] = (net[product] ?? 0) + (b - s) * n;
    }
  });
  if (!any) return null;
  if (Object.values(net).some((n) => n < 0)) return null;
  return cash > 1e-9 ? Math.round(cash * 100) / 100 : null;
}

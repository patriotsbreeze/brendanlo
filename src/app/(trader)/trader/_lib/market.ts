import type { Item } from "./attempts.ts";
import type { DrillSpec } from "./drills.ts";
import { rng, type Rng } from "./questions.ts";

/* Market-making practice: "make me a market", as SIG, Jane Street, IMC,
 * Optiver, Akuna and others ask it. A round has a hidden number with a known
 * distribution, made of parts that come out one at a time (three dice: die 1,
 * then die 2, and die 3 only at the end). Before each part comes out the player
 * quotes a bid and an ask; the other side trades one lot at that price if it is
 * good for them, by what they know: either they have seen the last part, or
 * nothing at all and they trade on a hunch. At the end the number is shown and
 * whatever position is left settles at it.
 *
 * Every number here is exact: an expectation is an average over every way the
 * parts can come out (216 for three dice, 30,240 ordered deals for five cards),
 * each weighted by its chance and by how likely it was to make the trades that
 * happened. scripts/verify-trader-market.mts checks it all against brute force
 * and simulation.
 *
 * The format is the one prep guides describe for the interview question
 * (tradermath.org's make-me-a-market guide, quantvault.org's market-making game
 * guide): three dice, fair 10.5, a two-wide opening market such as 9.5 at 11.5,
 * re-centre as dice come out, widen and lean when the flow looks informed.
 *
 * Pure logic only, so it runs under plain node; _components/MarketGame.tsx is
 * the page. */

/* ----------------------------------------------------------------- games */

export type GameId = "dice3" | "cards5" | "flips20" | "dice2prod";

/** One way the hidden parts can come out: the parts in the order they come
 * out, its chance, and the hidden number it makes. */
export type Outcome = { parts: number[]; p: number; x: number };

export type Game = {
  id: GameId;
  /** "sum of three dice". */
  name: string;
  /** The hidden number, in a sentence: "the sum". */
  noun: string;
  /** The round's setup, as the player reads it. */
  setup: string;
  /** What each part is called, in the order they come out. The last is never
   * shown before the end, and it is the one an informed trader has seen. */
  parts: readonly string[];
  /** Every value a part can take. */
  values: readonly number[];
  /** How many parts are public at each quote: one quote per entry. */
  shown: readonly number[];
  /** Widest market allowed (ask − bid). */
  maxWidth: number;
  /** Most lots you may be long or short at any time. */
  limit: number;
  value(parts: readonly number[]): number;
  draw(r: Rng): number[];
  /** A part's value as shown: "4", "3 heads". */
  part(v: number): string;
  /** What a set of values says about the last part: "is 5 or 6". */
  known(values: string): string;
  enumerate(): Outcome[];
};

const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const D6 = [1, 2, 3, 4, 5, 6] as const;
const DECK = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const BLOCK = [0, 1, 2, 3, 4, 5] as const;
/** Chance of k heads in five fair flips: C(5, k) / 32. */
const BLOCK_P = [1, 5, 10, 10, 5, 1].map((c) => c / 32);

/** Parts that are independent and alike: every tuple, with its chance. */
function independent(n: number, values: readonly number[], p: (v: number) => number, value: (parts: readonly number[]) => number): Outcome[] {
  let list: { parts: number[]; p: number }[] = [{ parts: [], p: 1 }];
  for (let i = 0; i < n; i++) {
    list = list.flatMap((o) => values.map((v) => ({ parts: [...o.parts, v], p: o.p * p(v) })));
  }
  return list.map((o) => ({ parts: o.parts, p: o.p, x: value(o.parts) }));
}

/** n parts dealt from a deck without replacement: every ordered deal. */
function dealt(n: number, deck: readonly number[], value: (parts: readonly number[]) => number): Outcome[] {
  const out: Outcome[] = [];
  const deal = (parts: number[], left: readonly number[], p: number) => {
    if (parts.length === n) {
      out.push({ parts, p, x: value(parts) });
      return;
    }
    left.forEach((v, i) => deal([...parts, v], [...left.slice(0, i), ...left.slice(i + 1)], p / left.length));
  };
  deal([], deck, 1);
  return out;
}

const product = (xs: readonly number[]) => xs.reduce((a, b) => a * b, 1);
const heads = (v: number) => `${v} head${v === 1 ? "" : "s"}`;

export const GAMES: Record<GameId, Game> = {
  dice3: {
    id: "dice3",
    noun: "the sum",
    name: "sum of three dice",
    setup: "three dice are rolled and the market is on their sum. die 1 and die 2 come out one at a time; die 3 only at the end.",
    parts: ["die 1", "die 2", "die 3"],
    values: D6,
    shown: [0, 1, 2],
    maxWidth: 4,
    limit: 2,
    value: total,
    draw: (r) => [r.int(1, 6), r.int(1, 6), r.int(1, 6)],
    part: String,
    known: (vs) => `is ${vs}`,
    enumerate: () => independent(3, D6, () => 1 / 6, total),
  },
  cards5: {
    id: "cards5",
    noun: "the sum",
    name: "sum of five cards",
    setup: "five cards are dealt from ten cards numbered 1 to 10 (no repeats) and the market is on their sum. cards 1 to 3 come out one at a time; cards 4 and 5 only at the end.",
    parts: ["card 1", "card 2", "card 3", "card 4", "card 5"],
    values: DECK,
    shown: [0, 1, 2, 3],
    maxWidth: 6,
    limit: 3,
    value: total,
    draw: (r) => r.shuffle(DECK).slice(0, 5),
    part: String,
    known: (vs) => `is ${vs}`,
    enumerate: () => dealt(5, DECK, total),
  },
  flips20: {
    id: "flips20",
    noun: "the number of heads",
    name: "heads in twenty flips",
    setup: "a fair coin is flipped twenty times and the market is on the number of heads. the flips come out five at a time; flips 16–20 only at the end.",
    parts: ["flips 1–5", "flips 6–10", "flips 11–15", "flips 16–20"],
    values: BLOCK,
    shown: [0, 1, 2, 3],
    maxWidth: 4,
    limit: 3,
    value: total,
    draw: (r) =>
      [0, 1, 2, 3].map(() => {
        let h = 0;
        for (let i = 0; i < 5; i++) if (r.chance(0.5)) h++;
        return h;
      }),
    part: heads,
    known: (vs) => `had ${vs} heads`,
    enumerate: () => independent(4, BLOCK, (v) => BLOCK_P[v], total),
  },
  dice2prod: {
    id: "dice2prod",
    noun: "the product",
    name: "product of two dice",
    setup: "two dice are rolled and the market is on their product. die 1 comes out after your first quote; die 2 only at the end.",
    parts: ["die 1", "die 2"],
    values: D6,
    shown: [0, 1],
    maxWidth: 8,
    limit: 1,
    value: product,
    draw: (r) => [r.int(1, 6), r.int(1, 6)],
    part: String,
    known: (vs) => `is ${vs}`,
    enumerate: () => independent(2, D6, () => 1 / 6, product),
  },
};

const outcomeCache = new Map<GameId, Outcome[]>();

/** Every way a game's parts can come out. */
export function outcomes(game: Game): Outcome[] {
  let list = outcomeCache.get(game.id);
  if (!list) {
    list = game.enumerate();
    outcomeCache.set(game.id, list);
  }
  return list;
}

/* ----------------------------------------------------------- expectations */

type Sums = Map<string, { p: number; px: number }>;
const tableCache = new Map<string, Sums>();

const keyOf = (parts: readonly number[], depth: number, last: number | null) =>
  parts.slice(0, depth).join(",") + (last === null ? "" : `|${last}`);

/** Chance and chance-weighted value of each first-`depth`-parts (and, with
 * `last`, each last part too). */
function table(game: Game, depth: number, last: boolean): Sums {
  const id = `${game.id}/${depth}/${last}`;
  let t = tableCache.get(id);
  if (t) return t;
  t = new Map();
  const n = game.parts.length;
  for (const o of outcomes(game)) {
    const k = keyOf(o.parts, depth, last ? o.parts[n - 1] : null);
    const s = t.get(k);
    if (s) {
      s.p += o.p;
      s.px += o.p * o.x;
    } else {
      t.set(k, { p: o.p, px: o.p * o.x });
    }
  }
  tableCache.set(id, t);
  return t;
}

/** The average, without the dust of adding up floats: a 12 that came out as
 * 12.000000000000009 would trade at an ask of 12. */
const average = (s: { p: number; px: number } | undefined) =>
  s && s.p > 0 ? Math.round((s.px / s.p) * 1e9) / 1e9 : NaN;

/** E[value | the first parts are `shown`]: fair on public information alone.
 * NaN if `shown` cannot happen. */
export function publicFair(game: Game, shown: readonly number[]): number {
  return average(table(game, shown.length, false).get(keyOf(shown, shown.length, null)));
}

/** E[value | the first parts are `shown` and the last part is `last`]: what it
 * is worth to a trader who has seen the last part. NaN if it cannot happen. */
export function insiderValue(game: Game, shown: readonly number[], last: number): number {
  return average(table(game, shown.length, true).get(keyOf(shown, shown.length, last)));
}

/* ---------------------------------------------------------------- trading */

export type Quote = { bid: number; ask: number };

/** What the other side did at a quote: bought one lot at your ask, sold one
 * at your bid, or nothing. */
export type Trade = "buy" | "sell" | "none";

/** Trade at a quote by a value: buy if it is worth more than the ask, sell if
 * less than the bid, else nothing. Never both, never at a loss by `value`. */
export function tradeAt(value: number, q: Quote): Trade {
  if (value > q.ask) return "buy";
  if (value < q.bid) return "sell";
  return "none";
}

/** How far a no-information trader's hunch can be from the public fair, either
 * way: half the max width. */
export const hunchRange = (game: Game) => game.maxWidth / 2;

/** The chance of each trade from a trader whose hunch is uniform within
 * `hunchRange` of the public fair `pf`. */
export function noiseOdds(game: Game, pf: number, q: Quote): Record<Trade, number> {
  const m = hunchRange(game);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const buy = clamp((pf + m - q.ask) / (2 * m));
  const sell = clamp((q.bid - (pf - m)) / (2 * m));
  return { buy, sell, none: Math.max(0, 1 - buy - sell) };
}

export type Round = {
  game: GameId;
  /** The hidden parts, in the order they come out. */
  parts: number[];
  /** Whether the other side has seen the last part. If not, it has seen nothing. */
  informed: boolean;
  /** The chance, as the player is told it, that the other side has seen the
   * last part: 1, 0, or 1/2 when it is not said. */
  told: number;
  /** Where a no-information trader's hunch is at each quote, in [−1, 1) of
   * hunchRange from the public fair. Drawn up front, so a round is fixed by
   * its seed and the quotes. */
  hunch: number[];
};

/** One quote and what came of it. */
export type Step = {
  /** Parts public when it was made. */
  shown: number;
  /** What one lot was worth to you then: given the public parts and every
   * trade so far, and what you were told about the other side. */
  fair: number;
  /** Fair on the public parts alone. */
  publicFair: number;
  quote: Quote;
  trade: Trade;
  /** What it was worth to the other side: what it knew, or its hunch. */
  theirs: number;
  /** What it was worth given everything anyone at the table knew: the other
   * side's value if it had seen the last part, else the public fair. Edge is
   * measured against this. */
  worth: number;
  /** Yours after the trade: + long, − short. */
  position: number;
  /** Yours after the trade. */
  cash: number;
  ms: number;
};

type Seen = Pick<Step, "quote" | "trade">;

/** What each last part is worth to the informed side, with `shown` public. */
function lastValues(game: Game, shown: readonly number[]): Map<number, number> {
  const out = new Map<number, number>();
  for (const v of game.values) {
    const x = insiderValue(game, shown, v);
    if (Number.isFinite(x)) out.set(v, x);
  }
  return out;
}

const startsWith = (parts: readonly number[], prefix: readonly number[]) => prefix.every((v, i) => parts[i] === v);
const fittingCache = new Map<string, Outcome[]>();

/** The outcomes whose first parts are `shown`. */
function fitting(game: Game, shown: readonly number[]): Outcome[] {
  const id = `${game.id}/${shown.join(",")}`;
  let list = fittingCache.get(id);
  if (!list) {
    list = outcomes(game).filter((o) => startsWith(o.parts, shown));
    fittingCache.set(id, list);
  }
  return list;
}

/** Each outcome that fits `shown`, weighted by its chance times the chance it
 * gave the trades in `history` (quote k made with game.shown[k] parts public),
 * mixing an informed and a no-information other side by `told`. */
function posterior(game: Game, told: number, shown: readonly number[], history: readonly Seen[]): { o: Outcome; w: number }[] {
  const n = game.parts.length;
  let noise = 1;
  const insider: Map<number, number>[] = [];
  history.forEach((h, k) => {
    const prefix = shown.slice(0, game.shown[k]);
    noise *= noiseOdds(game, publicFair(game, prefix), h.quote)[h.trade];
    insider.push(lastValues(game, prefix));
  });
  const out: { o: Outcome; w: number }[] = [];
  for (const o of fitting(game, shown)) {
    let fits = told > 0 ? 1 : 0;
    for (let k = 0; fits && k < history.length; k++) {
      const v = insider[k].get(o.parts[n - 1]);
      if (v === undefined || tradeAt(v, history[k].quote) !== history[k].trade) fits = 0;
    }
    const w = o.p * (told * fits + (1 - told) * noise);
    if (w > 0) out.push({ o, w });
  }
  return out;
}

/** What one lot is worth to you with `shown` public after the trades in
 * `history`: the conditional expectation, by enumeration. */
export function fairValue(game: Game, told: number, shown: readonly number[], history: readonly Seen[]): number {
  let w = 0;
  let wx = 0;
  for (const e of posterior(game, told, shown, history)) {
    w += e.w;
    wx += e.w * e.o.x;
  }
  return w > 0 ? wx / w : publicFair(game, shown);
}

/** The values the last part can still be, after the trades in `history`, if the
 * other side is known to have seen it. */
export function lastCandidates(game: Game, shown: readonly number[], history: readonly Seen[]): number[] {
  const n = game.parts.length;
  const set = new Set(posterior(game, 1, shown, history).map((e) => e.o.parts[n - 1]));
  return game.values.filter((v) => set.has(v));
}

/** What the other side does at quote k of a round, and why. */
export function counterparty(round: Round, k: number, q: Quote): { trade: Trade; theirs: number; worth: number } {
  const game = GAMES[round.game];
  const shown = round.parts.slice(0, game.shown[k]);
  const pf = publicFair(game, shown);
  const insider = insiderValue(game, shown, round.parts[round.parts.length - 1]);
  const theirs = round.informed ? insider : pf + round.hunch[k] * hunchRange(game);
  return { trade: tradeAt(theirs, q), theirs, worth: round.informed ? insider : pf };
}

/** The next quote of a round: what it was worth, and what the other side did. */
export function quoteStep(round: Round, steps: readonly Step[], q: Quote, ms: number): Step {
  const game = GAMES[round.game];
  const k = steps.length;
  const shown = round.parts.slice(0, game.shown[k]);
  const fair = fairValue(game, round.told, shown, steps);
  const { trade, theirs, worth } = counterparty(round, k, q);
  const before = steps.at(-1);
  const position = (before?.position ?? 0) + (trade === "sell" ? 1 : trade === "buy" ? -1 : 0);
  const cash = (before?.cash ?? 0) + (trade === "buy" ? q.ask : trade === "sell" ? -q.bid : 0);
  return { shown: shown.length, fair, publicFair: publicFair(game, shown), quote: q, trade, theirs, worth, position, cash, ms: Math.max(0, ms) };
}

/** A typed quote, or what is wrong with it. */
export function checkQuote(game: Game, bidText: string, askText: string): { quote: Quote } | { error: string } {
  const read = (s: string) => {
    const t = s.trim().replace(/−/g, "-").replace(/,/g, ".");
    return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
  };
  const bid = read(bidText);
  const ask = read(askText);
  if (!Number.isFinite(bid) || !Number.isFinite(ask)) return { error: "type a number for the bid and for the ask" };
  if (Math.abs(bid) > 10000 || Math.abs(ask) > 10000) return { error: "keep prices under 10,000" };
  if (bid >= ask) return { error: "the bid has to be below the ask" };
  if (ask - bid > game.maxWidth + 1e-9) return { error: `at most ${game.maxWidth} wide: that is ${fmt(ask - bid)}` };
  return { quote: { bid, ask } };
}

/* ---------------------------------------------------------------- scoring */

/** How a round's score in [0, 1] is made: every quote's quality, averaged;
 * edge, as 1/2 plus edge over (max width × quotes / 2), within [0, 1]; and 1
 * for never going past the position limit. */
export const WEIGHTS = { quotes: 0.6, edge: 0.25, limit: 0.15 } as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const round3 = (v: number) => Math.round(v * 1000) / 1000;
const mid = (q: Quote) => (q.bid + q.ask) / 2;

/** 0 to 1 for one quote. Centred on fair is worth 1, off by half the max width
 * or more is worth 0. Holding a position, leaning the quote up to a quarter of
 * the max width the way that gets out of it is not counted against you. Up to
 * half the max width wide is tight; the max width is worth 0.6 of tight. */
export function quality(game: Game, fair: number, q: Quote, position: number): number {
  const width = q.ask - q.bid;
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(fair)) return 0;
  const W = game.maxWidth;
  let off = mid(q) - fair;
  if (position > 0 && off < 0) off = Math.min(0, off + W / 4);
  if (position < 0 && off > 0) off = Math.max(0, off - W / 4);
  const centre = Math.max(0, 1 - Math.abs(off) / (W / 2));
  const tight = width <= W / 2 ? 1 : Math.max(0.6, 1 - (0.4 * (width - W / 2)) / (W / 2));
  return clamp01(centre * tight);
}

export type RoundResult = {
  round: Round;
  steps: Step[];
  /** The hidden number. */
  value: number;
  /** Cash plus the position settled at the value. */
  pnl: number;
  /** Each trade against what it was worth given everything anyone knew then:
   * P&L without the luck of the parts nobody had seen. */
  edge: number;
  /** Largest position held, signed. */
  peak: number;
  /** Each quote's quality. */
  quality: number[];
  /** First quote (mm.width), re-quotes (mm.update), inside the limit (mm.risk). */
  width: number;
  update: number;
  risk: 0 | 1;
  edgeScore: number;
  /** 0 to 1. */
  score: number;
  coach: string;
};

/** Score a finished round (one step per entry of game.shown). */
export function finishRound(round: Round, steps: readonly Step[]): RoundResult {
  const game = GAMES[round.game];
  const value = game.value(round.parts);
  const last = steps.at(-1);
  const pnl = last ? last.cash + last.position * value : 0;
  let edge = 0;
  let peak = 0;
  for (const s of steps) {
    if (s.trade === "buy") edge += s.quote.ask - s.worth;
    if (s.trade === "sell") edge += s.worth - s.quote.bid;
    if (Math.abs(s.position) > Math.abs(peak)) peak = s.position;
  }
  const q = steps.map((s, k) => quality(game, s.fair, s.quote, k === 0 ? 0 : steps[k - 1].position));
  const width = q[0] ?? 0;
  const rest = q.slice(1);
  const update = rest.length ? rest.reduce((a, b) => a + b, 0) / rest.length : width;
  const risk: 0 | 1 = Math.abs(peak) <= game.limit ? 1 : 0;
  const edgeScore = clamp01(0.5 + edge / ((game.maxWidth * game.shown.length) / 2));
  const score = clamp01(
    round3(WEIGHTS.quotes * (q.reduce((a, b) => a + b, 0) / Math.max(1, q.length)) + WEIGHTS.edge * edgeScore + WEIGHTS.limit * risk),
  );
  const result: RoundResult = {
    round,
    steps: [...steps],
    value,
    pnl,
    edge,
    peak,
    quality: q,
    width: round3(width),
    update: round3(update),
    risk,
    edgeScore: round3(edgeScore),
    score,
    coach: "",
  };
  result.coach = coach(result);
  return result;
}

/** Items for the stats: one each for the first quote, the re-quotes and the
 * limit. Points are each one's own 0 to 1; 0.6 or better counts as right. The
 * time is per quote: the first, the re-quotes' average, the round's average. */
export function roundItems(r: RoundResult): Item[] {
  const ok = (v: number): 1 | 0 => (v >= 0.6 ? 1 : 0);
  const ms = r.steps.map((s) => s.ms);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
  const cap = (v: number) => Math.min(3_600_000, Math.max(0, Math.round(v)));
  return [
    ["mm.width", cap(ms[0] ?? 0), ok(r.width), r.width],
    ["mm.update", cap(avg(ms.slice(1))), ok(r.update), r.update],
    ["mm.risk", cap(avg(ms)), r.risk, r.risk],
  ];
}

/** An attempt's score (the rounds' scores added up, out of one per round) and
 * items. A round not finished in time scores 0, and its items count as out of
 * time. */
export function summarize(spec: DrillSpec, results: readonly RoundResult[]): { score: number; max: number; items: Item[] } {
  const max = spec.questions;
  const done = results.slice(0, max);
  const items = done.flatMap(roundItems);
  for (let i = done.length; i < max; i++) {
    items.push(["mm.width", 0, -1, 0], ["mm.update", 0, -1, 0], ["mm.risk", 0, -1, 0]);
  }
  return { score: round3(done.reduce((a, r) => a + r.score, 0)), max, items };
}

/* --------------------------------------------------------------- coaching */

/** A number as the page shows it: at most two decimals, a real minus sign. */
export function fmt(n: number): string {
  const r = Math.round(n * 100) / 100;
  return (r < 0 ? "−" : "") + String(Math.abs(r));
}

/** With a sign: +1.5, −2, 0. */
export const signed = (n: number) => (Math.round(n * 100) === 0 ? "0" : (n > 0 ? "+" : "") + fmt(n));

export const positionText = (p: number) => (p > 0 ? `long ${p}` : p < 0 ? `short ${-p}` : "flat");

/** "6", "5 or 6", "3 to 6", "1, 4 or 6". */
export function valuesText(vs: readonly number[], part: (v: number) => string = String): string {
  const s = [...vs].sort((a, b) => a - b);
  if (s.length === 0) return "nothing";
  if (s.length === 1) return part(s[0]);
  if (s.length >= 3 && s.every((v, i) => i === 0 || v - s[i - 1] === 1)) return `${s[0]} to ${s[s.length - 1]}`;
  return `${s.slice(0, -1).join(", ")} or ${s[s.length - 1]}`;
}

/** Who the other side is, as the player is told at the start of a round. */
export function sideText(round: Round): string {
  const last = GAMES[round.game].parts.at(-1);
  if (round.told >= 1) return `the other side has seen ${last}`;
  if (round.told <= 0) return "the other side has seen nothing and trades on a hunch";
  return `the other side may have seen ${last} (even odds), or nothing`;
}

/** What the other side turned out to be, for after the round. */
export function sideAfter(round: Round): string {
  const game = GAMES[round.game];
  const n = game.parts.length;
  return round.informed
    ? `the other side had seen ${game.parts[n - 1]} (${game.part(round.parts[n - 1])})`
    : "the other side had seen nothing";
}

/** What happened between quote k − 1 and quote k: their trade, and the parts
 * that came out. */
export function between(round: Round, steps: readonly Step[], k: number): string {
  const game = GAMES[round.game];
  const prev = steps[k - 1];
  let what =
    prev.trade === "buy"
      ? `they bought at ${fmt(prev.quote.ask)}`
      : prev.trade === "sell"
        ? `they sold at ${fmt(prev.quote.bid)}`
        : "no trade";
  if (round.told >= 1) {
    // Told the other side has seen the last part: say what its trade gave away.
    const n = game.parts.length;
    const shown = round.parts.slice(0, game.shown[k - 1]);
    const before = lastCandidates(game, shown, steps.slice(0, k - 1));
    const after = lastCandidates(game, shown, steps.slice(0, k));
    if (after.length < before.length) what += ` (so ${game.parts[n - 1]} ${game.known(valuesText(after))})`;
  }
  const came: string[] = [];
  const to = k < game.shown.length ? game.shown[k] : game.parts.length;
  for (let i = game.shown[k - 1]; i < to; i++) came.push(`${game.parts[i]} came up ${game.part(round.parts[i])}`);
  return came.length ? `${what}, and ${came.join(", ")}` : what;
}

/** One line on the round: the first quote, then the biggest thing to fix. */
function coach(r: RoundResult): string {
  const game = GAMES[r.round.game];
  const W = game.maxWidth;
  const first = r.steps[0];
  if (!first) return "";
  const m0 = mid(first.quote);
  const w0 = first.quote.ask - first.quote.bid;
  const centred =
    Math.abs(m0 - first.fair) < 0.005
      ? `your first quote was centred on fair, ${fmt(first.fair)}`
      : `your first quote was centred on ${fmt(m0)}, fair was ${fmt(first.fair)}`;
  const wide =
    w0 <= W / 2 + 1e-9 ? `${fmt(w0)} wide, good` : w0 < W - 1e-9 ? `${fmt(w0)} wide, ok` : `${fmt(w0)} wide, the most allowed: tighter earns more`;
  const head = `${centred}; you were ${wide}`;
  if (r.risk === 0) {
    return `${head}; you got to ${positionText(r.peak)} with a limit of ${game.limit}: at the limit, lean or widen so that side can't trade`;
  }
  let worst = -1;
  for (let k = 1; k < r.steps.length; k++) if (worst < 0 || r.quality[k] < r.quality[worst]) worst = k;
  if (worst > 0 && r.quality[worst] < 0.7) {
    const s = r.steps[worst];
    return `${head}; after ${between(r.round, r.steps, worst)}, fair was ${fmt(s.fair)} and you centred on ${fmt(mid(s.quote))}`;
  }
  if (r.round.informed && r.edge < -1e-9) {
    return `${head}; re-quotes on track, but they knew ${game.parts.at(-1)} and took ${fmt(-r.edge)} off you`;
  }
  return `${head}; re-quotes on track`;
}

/* ------------------------------------------------------------------ drills */

const SCORING = { right: 1, wrong: 0, skip: 0 };

export const MARKET_DRILLS: readonly DrillSpec[] = [
  {
    id: "mm-dice",
    name: "three dice",
    firm: null,
    engine: "market",
    questions: 6,
    seconds: 10 * 60,
    scoring: SCORING,
    skip: "none",
    options: { style: "dice", level: 1 },
    blurb:
      "6 rounds of make-me-a-market on the sum of three dice: quote, see a die, quote again. half the rounds the other side has seen the third die, and you are told which.",
    target: 0.7,
  },
  {
    id: "mm-cards",
    name: "five cards",
    firm: null,
    engine: "market",
    questions: 5,
    seconds: 10 * 60,
    scoring: SCORING,
    skip: "none",
    options: { style: "cards", level: 2 },
    blurb:
      "5 rounds on the sum of five cards dealt from ten numbered 1 to 10, no repeats: four quotes a round as three cards come out, against a trader who may have seen the last card.",
    target: 0.7,
  },
  {
    id: "mm-mixed",
    name: "mixed markets",
    firm: null,
    engine: "market",
    questions: 6,
    seconds: 12 * 60,
    scoring: SCORING,
    skip: "none",
    options: { style: "mixed", level: 3 },
    blurb:
      "6 rounds across heads in twenty flips, the product of two dice, three dice and five cards. you are not told whether the other side has seen anything: read it from its trades.",
    target: 0.7,
  },
];

/** The games a drill plays. */
export function gamesIn(spec: DrillSpec): Game[] {
  const style = spec.options.style;
  if (style === "cards") return [GAMES.cards5];
  if (style === "mixed") return [GAMES.flips20, GAMES.dice2prod, GAMES.dice3, GAMES.cards5];
  return [GAMES.dice3];
}

/** A drill's rounds, fixed by the seed. In "dice" and "cards" half the rounds
 * (in a random order) are against a trader who has seen the last part, and the
 * player is told which; in "mixed" each round is even odds and not told. */
export function makeRounds(spec: DrillSpec, seed: number): Round[] {
  const r = rng(seed);
  const n = Math.max(1, Math.min(50, Math.floor(spec.questions) || 1));
  const mixed = spec.options.style === "mixed";
  const pool = gamesIn(spec).map((g) => g.id);
  const games: GameId[] = [];
  while (games.length < n) games.push(...r.shuffle(pool));
  const half = r.shuffle(Array.from({ length: n }, (_, i) => i < Math.floor(n / 2) || (i === Math.floor(n / 2) && n % 2 === 1 && r.chance(0.5))));
  return games.slice(0, n).map((id, i) => {
    const game = GAMES[id];
    const informed = mixed ? r.chance(0.5) : half[i];
    return {
      game: id,
      parts: game.draw(r),
      informed,
      told: mixed ? 0.5 : informed ? 1 : 0,
      hunch: game.shown.map(() => r.next() * 2 - 1),
    };
  });
}

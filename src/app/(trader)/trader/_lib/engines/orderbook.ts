import { checkArbitrage, type Card, type Engine, type EngineOptions, type OrderbookQ, type Rng } from "../questions.ts";

/* Optiver's "Orderbooks": cards of fruit, and bundles of fruit, each quoted
 * with a bid (you can sell there) and an ask (you can buy there). Find trades
 * that leave you short of no fruit with the cash up.
 *
 * How a puzzle is made, and why its key is right:
 *
 * 1. Every fruit gets a fair value, and every card is quoted around the sum of
 *    its fruit's fair values: bid below, ask above. Quoted like that there is
 *    no arbitrage at all, since any trade that leaves no fruit short makes
 *      sum(sold × bid) − sum(bought × ask)
 *        < sum(sold × fair) − sum(bought × fair) = −(fair value of what is left) ≤ 0.
 * 2. One planted trade is a set of cards whose fruit cancels exactly, which at
 *    those quotes would lose the spreads. One card in it (`mispriced`) has the
 *    side the trade uses moved by the spreads lost plus the profit, so the
 *    planted trade makes exactly the profit. That always moves the side past
 *    fair, and the card's other side is quoted again from it with a spread
 *    drawn like every other card's, so it stays past fair too and the card
 *    does not give itself away by a tight spread. Every other quote still
 *    sits on the right side of fair, so by (1) any arbitrage at all has to
 *    trade that card on that side. In arb.bundle the card moved is the bundle
 *    or one of its parts, so "it is always the bundle" is no shortcut.
 * 3. A search over every smaller set of cards that holds that card throws the
 *    puzzle away if any of them is an arbitrage too, so the planted trade is
 *    the simplest there is (for arb.chain: no two cards will do).
 *
 * scripts/verify-trader-orderbook-memory.mts checks (1)–(3) again from the
 * outside, and searches for arbitrages by brute force.
 *
 * Each puzzle's tag (its kind, named in _lib/kinds/orderbook.ts) is the shape
 * of its planted trade: how many fruits the bundle holds (arb.bundle), or
 * which of the three chains it is (arb.chain). */

export const ORDERBOOK_SKILLS = ["arb.bundle", "arb.chain"] as const;

const MAX_UNITS = 6;

const FRUITS = [
  "apples",
  "bananas",
  "cherries",
  "grapes",
  "kiwis",
  "lemons",
  "limes",
  "mangoes",
  "melons",
  "oranges",
  "peaches",
  "pears",
  "plums",
] as const;

type Holds = Record<string, number>;

/** The cards a planted trade runs through, before any prices. */
type Core = {
  holds: Holds[];
  /** Units per card: positive to buy, negative to sell. The fruit cancels. */
  trade: number[];
  /** Which card's quote is moved to make the trade pay. */
  mispriced: number;
  /** Fruits that must not get a card of their own (a product or a pack), so
   * that a chain cannot be done by buying the parts. */
  noSingle: string[];
  /** Fruits the core uses, the first ones of the puzzle's list. */
  used: number;
  /** The question's tag: the shape of the planted trade. */
  tag: string;
};

export type BuiltOrderbook = {
  q: OrderbookQ;
  /** The fair value of each fruit the quotes were built around. */
  fair: Record<string, number>;
  /** The card whose quote is off fair, and which side of it. */
  mispriced: number;
  side: "bid" | "ask";
  /** How many draws it took (1 = first try). For the verify script. */
  tries: number;
};

const key = (h: Holds) =>
  Object.keys(h)
    .sort()
    .map((f) => `${f}:${h[f]}`)
    .join(",");

const units = (h: Holds) => Object.values(h).reduce((a, b) => a + b, 0);

/** "grapes", "3× grapes", "2× grapes + cherries". */
function nameOf(h: Holds, order: readonly string[]): string {
  const fruits = order.filter((f) => (h[f] ?? 0) > 0);
  if (fruits.length === 1 && h[fruits[0]] === 1) return fruits[0];
  return fruits.map((f) => (h[f] === 1 ? f : `${h[f]}× ${f}`)).join(" + ");
}

const isSingle = (h: Holds) => Object.keys(h).length === 1;

/* ---------------------------------------------------------------- cores */

/** arb.bundle: a bundle against its parts, each part quoted on its own. */
function bundleCore(r: Rng, level: number, fruits: string[]): Core {
  const k = level === 1 ? r.pick([1, 2, 2]) : level === 2 ? r.pick([1, 2, 2, 3]) : r.pick([2, 3, 3]);
  const parts = fruits.slice(0, k);
  const bundle: Holds = {};
  if (k === 1) bundle[parts[0]] = r.int(2, 3);
  else for (const f of parts) bundle[f] = r.int(1, k === 3 ? 2 : 3);
  const sellBundle = r.chance(0.5);
  const s = sellBundle ? 1 : -1;
  return {
    holds: [bundle, ...parts.map((f) => ({ [f]: 1 }))],
    trade: [-s, ...parts.map((f) => s * bundle[f])],
    // The bundle half the time, otherwise one of its parts.
    mispriced: r.chance(0.5) ? 0 : r.int(1, k),
    noSingle: [],
    used: k,
    tag: `${k}-fruit`,
  };
}

/** arb.chain: three cards whose fruit cancels, with no way round through the
 * parts. One of three shapes. */
function chainCore(r: Rng, level: number, fruits: string[]): Core {
  const shape = level === 1 ? "plus" : r.pick(["plus", "plus", "two", "double"] as const);
  const sellBig = r.chance(0.5);
  const s = sellBig ? 1 : -1;
  if (shape === "plus") {
    // X = Y + k·P: "2× grapes + cherries" is "grapes + cherries" and one more grapes.
    const [a, b] = fruits;
    const ya = r.int(1, 2);
    const yb = r.int(1, 2);
    const k = r.int(1, 3 - ya);
    const y: Holds = { [a]: ya, [b]: yb };
    const x: Holds = { [a]: ya + k, [b]: yb };
    return { holds: [x, y, { [a]: 1 }], trade: [-s, s, s * k], mispriced: r.int(0, 1), noSingle: [b], used: 2, tag: "plus-fruit" };
  }
  if (shape === "two") {
    // X = Y + Z, two bundles, none of whose fruit is quoted on its own.
    const [a, b, c] = fruits;
    const ya = r.int(1, 2);
    const y: Holds = { [a]: ya, [b]: r.int(1, 2) };
    let z: Holds;
    if (r.chance(0.5) && ya < 3) z = { [a]: r.int(1, 3 - ya), [c]: r.int(1, 2) };
    else z = { [c]: r.int(2, 3) };
    const x: Holds = { ...y };
    for (const [f, n] of Object.entries(z)) x[f] = (x[f] ?? 0) + n;
    return { holds: [x, y, z], trade: [-s, s, s], mispriced: r.int(0, 2), noSingle: [a, b, c], used: 3, tag: "two-bundles" };
  }
  // 2·X = Y + k·P: two of a small bundle against a bigger one and a product.
  const [a, b] = fruits;
  const xb = r.int(1, 2);
  const yb = r.int(Math.max(1, 2 * xb - 3), Math.min(3, 2 * xb - 1));
  const k = 2 * xb - yb;
  const x: Holds = { [a]: 1, [b]: xb };
  const y: Holds = { [a]: 2, [b]: yb };
  return { holds: [x, y, { [b]: 1 }], trade: [-2 * s, s, s * k], mispriced: r.int(0, 1), noSingle: [a], used: 2, tag: "doubled" };
}

/** A card that is not part of the planted trade, quoted at fair. */
function distractor(r: Rng, fruits: string[], used: number, noSingle: readonly string[]): Holds {
  const core = fruits.slice(0, used);
  const spare = fruits.slice(used);
  const single = (pool: string[]) => pool.filter((f) => !noSingle.includes(f));
  switch (r.int(0, 5)) {
    case 5: {
      // A big bundle of three fruits, so the biggest card on the table is
      // not always the planted one.
      const f = r.pick(core);
      const [g, h] = r.shuffle(spare);
      return { [f]: r.int(1, 2), [g]: r.int(1, 2), [h]: r.int(1, 2) };
    }
    case 0: {
      const pool = single(spare);
      if (pool.length > 0) return { [r.pick(pool)]: 1 };
      break;
    }
    case 1: {
      const pool = single(core);
      if (pool.length > 0) return { [r.pick(pool)]: 1 };
      break;
    }
    case 2: {
      const [f, g] = [r.pick(core), r.pick(spare)];
      return { [f]: r.int(1, 2), [g]: r.int(1, 2) };
    }
    case 3: {
      const [f, g] = r.shuffle(spare);
      return { [f]: r.int(1, 2), [g]: 1 };
    }
    default: {
      const pool = single([...core, ...spare]);
      if (pool.length > 0) return { [r.pick(pool)]: r.int(2, 3) };
    }
  }
  return { [r.pick(spare)]: 1 };
}

/* ------------------------------------------------------------- searching */

type Book = { h: number[][]; bid: number[]; ask: number[] };

function book(cards: readonly Card[]): Book {
  const fruits = [...new Set(cards.flatMap((c) => Object.keys(c.holds)))];
  return {
    h: cards.map((c) => fruits.map((f) => c.holds[f] ?? 0)),
    bid: cards.map((c) => c.bid),
    ask: cards.map((c) => c.ask),
  };
}

/** Whether some trade in exactly the cards `idx` is an arbitrage, with the
 * first of them traded on side `first` (+1 buy, −1 sell, 0 either) and every
 * card traded 1..maxUnits units. */
export function arbIn(b: Book, idx: readonly number[], first: -1 | 0 | 1, maxUnits: number): boolean {
  const nf = b.h[0]?.length ?? 0;
  const net = new Array<number>(nf).fill(0);
  /* The last card's units need no search. Bought, the fewest units that
   * cover every fruit still short is best (each more costs its ask); sold,
   * the most that what is held allows (each more brings in its bid). */
  const last = (c: number, sign: number, cash: number): boolean => {
    const h = b.h[c];
    if (sign > 0) {
      let u = 1;
      for (let f = 0; f < nf; f++) {
        if (net[f] >= 0) continue;
        if (h[f] === 0) return false;
        u = Math.max(u, Math.ceil(-net[f] / h[f]));
      }
      return u <= maxUnits && cash - u * b.ask[c] > 1e-9;
    }
    let u = maxUnits;
    for (let f = 0; f < nf; f++) {
      if (net[f] < 0) return false;
      if (h[f] > 0) u = Math.min(u, Math.floor(net[f] / h[f]));
    }
    return u >= 1 && cash + u * b.bid[c] > 1e-9;
  };
  const walk = (j: number, cash: number): boolean => {
    const c = idx[j];
    const signs = j === 0 && first !== 0 ? [first] : [1, -1];
    if (j === idx.length - 1) return signs.some((sign) => last(c, sign, cash));
    for (const sign of signs) {
      for (let u = 1; u <= maxUnits; u++) {
        const t = sign * u;
        for (let f = 0; f < nf; f++) net[f] += t * b.h[c][f];
        const found = walk(j + 1, cash + (t > 0 ? -t * b.ask[c] : -t * b.bid[c]));
        for (let f = 0; f < nf; f++) net[f] -= t * b.h[c][f];
        if (found) return true;
      }
    }
    return false;
  };
  return idx.length > 0 && walk(0, 0);
}

/** Whether an arbitrage trades card `m` on side `side` together with fewer
 * than `size − 1` other cards. */
function smallerArb(cards: readonly Card[], m: number, side: -1 | 1, size: number, maxUnits: number): boolean {
  const b = book(cards);
  const others = cards.map((_, i) => i).filter((i) => i !== m);
  const pick = (from: number, chosen: number[]): boolean => {
    if (chosen.length > 0 && arbIn(b, [m, ...chosen], side, maxUnits)) return true;
    if (chosen.length + 2 >= size) return false;
    for (let i = from; i < others.length; i++) if (pick(i + 1, [...chosen, others[i]])) return true;
    return false;
  };
  return pick(0, []);
}

/* ---------------------------------------------------------------- making */

/** One try at a puzzle, or null if this draw does not work. `coreOnly` leaves
 * out the extra cards; `strict` false skips the search for a smaller
 * arbitrage (only for the last-resort draw, see buildOrderbook). */
function attempt(r: Rng, skill: string, level: number, coreOnly: boolean, strict: boolean): Omit<BuiltOrderbook, "tries"> | null {
  const fruits = r.shuffle(FRUITS);
  const core = skill === "arb.chain" ? chainCore(r, level, fruits) : bundleCore(r, level, fruits);
  const [lo, hi] = level === 1 ? [3, 4] : level === 2 ? [4, 5] : [5, 6];
  const count = coreOnly ? core.holds.length : Math.max(core.holds.length, r.int(lo, hi));

  const holds = [...core.holds];
  const seen = new Set(holds.map(key));
  for (let guard = 0; holds.length < count && guard < 40; guard++) {
    const h = distractor(r, fruits, core.used, core.noSingle);
    if (units(h) > 6 || seen.has(key(h))) continue;
    seen.add(key(h));
    holds.push(h);
  }

  // Fair values, and quotes around them.
  const order = fruits.filter((f) => holds.some((h) => f in h));
  const fair: Record<string, number> = {};
  // At least 7, so that moving the mispriced card's ask down hardly ever
  // takes its bid below 1 (a draw where it does is thrown away).
  for (const f of order) fair[f] = level === 1 ? r.int(7, 15) : r.int(7, 24);
  const value = (h: Holds) => Object.entries(h).reduce((sum, [f, n]) => sum + n * fair[f], 0);
  const half = (h: Holds) => (units(h) === 1 ? r.int(1, 2) : r.int(1, 3));
  const bid = holds.map((h) => value(h) - half(h));
  const ask = holds.map((h) => value(h) + half(h));

  // What the planted trade makes at fair quotes: a loss of the spreads.
  const t = core.trade;
  let cash = 0;
  t.forEach((n, i) => (cash += n < 0 ? -n * bid[i] : -n * ask[i]));
  const m = core.mispriced;
  const um = Math.abs(t[m]);
  const [pLo, pHi] = level === 1 ? [2, 5] : level === 2 ? [1, 5] : [1, 4];
  const profits: number[] = [];
  for (let p = pLo; p <= pHi; p++) if ((p - cash) % um === 0) profits.push(p);
  if (profits.length === 0) return null;
  const profit = r.pick(profits);
  const shift = (profit - cash) / um;
  // The moved side always ends up past fair (by the other legs' spreads and
  // the profit, over um). Quote the other side from it with a fresh spread
  // drawn like every card's, so a tight spread does not point at this card.
  const fm = value(holds[m]);
  if (t[m] < 0) {
    bid[m] += shift;
    ask[m] = bid[m] + half(holds[m]) + half(holds[m]);
    if (bid[m] <= fm) return null;
  } else {
    ask[m] -= shift;
    bid[m] = ask[m] - half(holds[m]) - half(holds[m]);
    if (ask[m] >= fm) return null;
  }
  if (bid.some((b) => b < 1)) return null;

  // Shuffle the cards so the planted ones are not always first.
  const perm = r.shuffle(holds.map((_, i) => i));
  const cards: Card[] = perm.map((i) => ({ name: nameOf(holds[i], order), bid: bid[i], ask: ask[i], holds: { ...holds[i] } }));
  const buy = perm.map((i) => Math.max(0, t[i] ?? 0));
  const sell = perm.map((i) => Math.max(0, -(t[i] ?? 0)));
  const mispriced = perm.indexOf(m);
  const side = t[m] < 0 ? "bid" : "ask";

  if (checkArbitrage(cards, buy, sell) !== profit) return null;
  const size = t.filter((n) => n !== 0).length;
  if (strict && smallerArb(cards, mispriced, side === "bid" ? -1 : 1, size, MAX_UNITS)) return null;

  const legs = (want: number[], price: (c: Card) => number) =>
    cards
      .map((c, i) => [c, want[i]] as const)
      .filter(([, n]) => n > 0)
      .map(([c, n]) => `${n} × ${isSingle(c.holds) && units(c.holds) === 1 ? c.name : `(${c.name})`} at ${price(c)}`);
  const paid = cards.reduce((sum, c, i) => sum + buy[i] * c.ask, 0);
  const got = cards.reduce((sum, c, i) => sum + sell[i] * c.bid, 0);
  const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const trades = `buy ${list(legs(buy, (c) => c.ask))} for ${paid}; sell ${list(legs(sell, (c) => c.bid))} for ${got}. the fruit cancels, so that locks in ${got} − ${paid} = ${profit}.`;
  const tip =
    skill === "arb.chain"
      ? " when a bundle's parts are not quoted on their own, look for cards that add up to it: a bigger bundle is a smaller one plus the difference."
      : " for each bundle, hold the asks of its parts against its bid, and the bids of its parts against its ask.";

  return {
    q: {
      kind: "orderbook",
      skill,
      tag: core.tag,
      prompt: "find an arbitrage: buy and sell so that nothing you sell is left uncovered and the cash comes out ahead.",
      explain: trades + tip,
      cards,
      example: { buy, sell },
      maxUnits: MAX_UNITS,
    },
    fair,
    mispriced,
    side,
  };
}

/** One puzzle for `skill` ("arb.bundle" or "arb.chain"). */
export function buildOrderbook(r: Rng, skill: string, level: number): BuiltOrderbook {
  const lv = level <= 1 ? 1 : level >= 3 ? 3 : 2;
  const s = skill === "arb.chain" ? "arb.chain" : "arb.bundle";
  for (let tries = 1; tries <= 60; tries++) {
    const built = attempt(r, s, lv, tries > 50, true);
    if (built) return { ...built, tries };
  }
  // Not reached in practice: the verify script sees at most a few draws. A
  // draw without the smaller-arbitrage search fails only when a bid would go
  // below 1 (a profit range of three or more numbers always holds one the
  // mispriced card's units divide), so this ends within a draw or two.
  for (let tries = 61; ; tries++) {
    const built = attempt(r, s, lv, true, false);
    if (built) return { ...built, tries };
  }
}

function pickSkill(r: Rng, options: EngineOptions): string {
  const wanted = (options.skills ?? []).filter((s) => (ORDERBOOK_SKILLS as readonly string[]).includes(s));
  if (wanted.length > 0) return r.pick(wanted);
  const level = options.level ?? 2;
  const chain = level === 1 ? 0.15 : level === 2 ? 0.3 : 0.5;
  return r.chance(chain) ? "arb.chain" : "arb.bundle";
}

export const orderbookEngine: Engine = {
  id: "orderbook",
  skills: ORDERBOOK_SKILLS,
  make(r, _i, options) {
    return buildOrderbook(r, pickSkill(r, options), options.level ?? 2).q;
  },
};

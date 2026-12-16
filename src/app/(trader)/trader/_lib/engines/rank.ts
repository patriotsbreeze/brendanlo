import type { Engine, EngineOptions, RankQ, Rng } from "../questions.ts";

/* Likelihood ranking, as in Optiver's "Likelihood-list": three or four
 * statements, put in order from most to least likely. Only the whole order
 * scores, so every question here has exactly one right order: each
 * probability is worked out exactly (fractions over BigInt), and any two in a
 * question differ by at least 0.02.
 *
 * Families (a question's kind tag is the one that made it):
 *   dice2, dice3  statements about one roll of two or three dice
 *   sixes          statements about the number of sixes in 4 to 6 dice, all
 *                  about the same roll (Optiver's "at least 2 sixes" against
 *                  "exactly 1 six")
 *   coins          statements about one run of n coin flips
 *   cards          statements about one hand of 2 to 5 cards
 *   trials         each statement its own experiment ("at least one six in 4
 *                  rolls" against "at least one double six in 24 rolls")
 *   walk           where a random walk on a small directed graph is after 100
 *                  or so steps, worked out by an exact matrix power
 *
 * Each question comes with its events as data, so
 * scripts/verify-trader-interval-rank.mts can count every one again by brute
 * force. */

export type Op = "eq" | "ge" | "le";

export type DiceEv =
  | { t: "sum"; op: Op; k: number }
  /** How many dice show a six. */
  | { t: "sixes"; op: Op; k: number }
  | { t: "distinct" }
  | { t: "same" }
  /** One pair, the rest all different (three dice: exactly two match). */
  | { t: "onePair" }
  | { t: "max"; op: Op; k: number }
  | { t: "min"; op: Op; k: number }
  | { t: "prodEven" }
  | { t: "sumEven" }
  /** |first − second|, two dice only. */
  | { t: "diff"; op: Op; k: number };

export type CoinEv =
  | { t: "heads"; op: Op; k: number }
  /** `s` (of H and T) shows up as consecutive flips somewhere, or never does. */
  | { t: "pattern"; s: string; not: boolean }
  | { t: "firstHead"; k: number }
  | { t: "endsMatch" }
  | { t: "more" }
  | { t: "alternate" };

export type CardEv =
  | { t: "aces" | "hearts" | "faces" | "reds"; op: Op; k: number }
  | { t: "sameSuit" }
  | { t: "sameColour" }
  | { t: "diffSuits" }
  | { t: "diffRanks" }
  /** Exactly one pair, the rest all different ranks. */
  | { t: "onePair" }
  /** Two pairs, the rest (if any) different ranks. */
  | { t: "twoPair" }
  /** Three of one rank, the rest different ranks. */
  | { t: "trips" };

export type RankEvent =
  | { exp: "dice"; n: number; ev: DiceEv }
  | { exp: "coins"; n: number; ev: CoinEv }
  | { exp: "cards"; n: number; ev: CardEv }
  /** n independent tries, counting successes: a six on a die, a double six on
   * two dice, or heads on a coin. */
  | { exp: "trials"; n: number; what: "six" | "doubleSix" | "head"; op: Op; k: number }
  /** A walk from `start` along `edges` ([from, to], nodes 0 = A, 1 = B, ...),
   * each arrow out of a node equally likely; the event is being at `at` after
   * `steps` steps. */
  | { exp: "walk"; nodes: number; edges: [number, number][]; start: number; steps: number; at: number };

export type MadeRank = { q: RankQ; events: RankEvent[]; probs: number[] };

type Level = 1 | 2 | 3;

// ---------------------------------------------------------------- fractions

type Frac = { n: bigint; d: bigint };
const big = (n: number) => BigInt(n);
const ZERO = big(0);
const ONE = big(1);

function gcd(a: bigint, b: bigint): bigint {
  a = a < ZERO ? -a : a;
  b = b < ZERO ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

const frac = (n: bigint, d: bigint): Frac => ({ n, d });

/** A fraction as a float, good to 1e-15. */
function toNum(f: Frac): number {
  const scale = big(10) ** big(15);
  return Number((f.n * scale) / f.d) / 1e15;
}

/** Whether two probabilities are at least 0.02 apart, exactly. */
function apart(a: Frac, b: Frac): boolean {
  const diff = a.n * b.d - b.n * a.d;
  return big(50) * (diff < ZERO ? -diff : diff) >= a.d * b.d;
}

const between = (f: Frac) => f.n > ZERO && f.n < f.d;

function powB(b: number, e: number): bigint {
  return big(b) ** big(e);
}

function chooseB(n: number, k: number): bigint {
  if (k < 0 || k > n) return ZERO;
  let c = ONE;
  for (let j = 1; j <= k; j++) c = (c * big(n - k + j)) / big(j);
  return c;
}

/** Sum of f(j) for the j in 0..max that satisfy `op k`. */
function tally(op: Op, k: number, max: number, f: (j: number) => bigint): bigint {
  let s = ZERO;
  for (let j = 0; j <= max; j++) if (op === "eq" ? j === k : op === "ge" ? j >= k : j <= k) s += f(j);
  return s;
}

/** "3/8 ≈ 0.375", or just "≈ 0.0019" when the fraction is unwieldy. */
function show(f: Frac): string {
  const g = gcd(f.n, f.d);
  const n = f.n / g;
  const d = f.d / g;
  const p = toNum(f);
  const dec = p >= 0.1 ? p.toFixed(3) : String(Number(p.toPrecision(2)));
  if (d === ONE) return String(n);
  return d <= big(1000) ? `${n}/${d} ≈ ${dec}` : `≈ ${dec}`;
}

// -------------------------------------------------------------------- words

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const word = (n: number) => WORDS[n] ?? String(n);

function amount(op: Op, k: number): string {
  return op === "eq" ? String(k) : op === "ge" ? `at least ${k}` : `at most ${k}`;
}

/** "no sixes", "exactly one six", "at least 2 sixes", "at most one ace". */
function counted(op: Op, k: number, one: string, many: string): string {
  if (op === "eq") return k === 0 ? `no ${many}` : k === 1 ? `exactly one ${one}` : `exactly ${k} ${many}`;
  if (op === "ge") return k === 1 ? `at least one ${one}` : `at least ${k} ${many}`;
  return k === 1 ? `at most one ${one}` : `at most ${k} ${many}`;
}

/** A key per kind of statement, so a question never holds two that are the
 * same kind and trivially nested ("at least 2" and "at least 3"). Exact counts
 * ("exactly 1", "exactly 2") are disjoint, so those may share a question. */
function kindKey(ev: { t: string; op?: Op; k?: number }): string {
  return ev.op === undefined ? ev.t : ev.op === "eq" ? `${ev.t}:eq:${ev.k}` : `${ev.t}:${ev.op}`;
}

// --------------------------------------------------------------------- dice

/** How many of the 6ⁿ rolls of n dice the event holds for. */
export function diceCount(n: number, ev: DiceEv): bigint {
  const all = powB(6, n);
  switch (ev.t) {
    case "sum": {
      // The totals' distribution, one die at a time.
      let dist = [ONE];
      for (let i = 0; i < n; i++) {
        const next = new Array<bigint>(dist.length + 6).fill(ZERO);
        dist.forEach((c, s) => {
          for (let f = 1; f <= 6; f++) next[s + f] += c;
        });
        dist = next;
      }
      return tally(ev.op, ev.k, dist.length - 1, (s) => dist[s] ?? ZERO);
    }
    case "sixes":
      return tally(ev.op, ev.k, n, (j) => chooseB(n, j) * powB(5, n - j));
    case "distinct": {
      let c = ONE;
      for (let i = 0; i < n; i++) c *= big(6 - i);
      return n > 6 ? ZERO : c;
    }
    case "same":
      return big(6);
    case "onePair": {
      // Which two dice match, their number, then the rest all different and new.
      let rest = ONE;
      for (let i = 0; i < n - 2; i++) rest *= big(5 - i);
      return n < 2 || n > 7 ? ZERO : chooseB(n, 2) * big(6) * rest;
    }
    case "max": {
      const atMost = (k: number) => powB(Math.max(0, Math.min(6, k)), n);
      return ev.op === "eq" ? atMost(ev.k) - atMost(ev.k - 1) : ev.op === "le" ? atMost(ev.k) : all - atMost(ev.k - 1);
    }
    case "min": {
      const atLeast = (k: number) => powB(Math.max(0, Math.min(6, 7 - k)), n);
      return ev.op === "eq" ? atLeast(ev.k) - atLeast(ev.k + 1) : ev.op === "ge" ? atLeast(ev.k) : all - atLeast(ev.k + 1);
    }
    case "prodEven":
      return all - powB(3, n);
    case "sumEven":
      return all / big(2);
    case "diff": {
      const ways = (d: number) => big(d === 0 ? 6 : d <= 5 ? 2 * (6 - d) : 0);
      return tally(ev.op, ev.k, 5, ways);
    }
  }
}

function diceText(n: number, ev: DiceEv): string {
  const all = n === 2 ? "both dice" : `all ${word(n)} dice`;
  switch (ev.t) {
    case "sum":
      return `the total is ${amount(ev.op, ev.k)}`;
    case "sixes":
      return counted(ev.op, ev.k, "six", "sixes");
    case "distinct":
      return n === 2 ? "the two dice show different numbers" : `${all} show different numbers`;
    case "same":
      return n === 2 ? "a double (both dice the same)" : `${all} show the same number`;
    case "onePair":
      return n === 3 ? "exactly two of the three dice match" : "exactly one pair, the rest all different";
    case "max":
      return `the highest number showing is ${amount(ev.op, ev.k)}`;
    case "min":
      return `the lowest number showing is ${amount(ev.op, ev.k)}`;
    case "prodEven":
      return "the product of the numbers is even";
    case "sumEven":
      return "the total is even";
    case "diff":
      // "differ by at most 3" leaves it open whether a double counts, so say so.
      return ev.op === "eq"
        ? `the two dice are exactly ${ev.k} apart`
        : ev.op === "ge"
          ? `the two dice are at least ${ev.k} apart`
          : `the two dice are at most ${ev.k} apart (a double is 0 apart)`;
  }
}

function diceEvents(n: number): DiceEv[] {
  const out: DiceEv[] = [];
  for (let k = n; k <= 6 * n; k++) out.push({ t: "sum", op: "eq", k });
  for (let k = n + 1; k < 6 * n; k++) out.push({ t: "sum", op: "ge", k }, { t: "sum", op: "le", k });
  for (let k = 0; k <= Math.min(n, 3); k++) out.push({ t: "sixes", op: "eq", k });
  for (let k = 1; k <= Math.min(n, 3); k++) out.push({ t: "sixes", op: "ge", k });
  out.push({ t: "distinct" }, { t: "same" }, { t: "prodEven" }, { t: "sumEven" });
  if (n === 3) out.push({ t: "onePair" });
  for (let k = 1; k <= 6; k++) {
    out.push({ t: "max", op: "eq", k }, { t: "min", op: "eq", k });
    if (k > 1 && k < 6) out.push({ t: "max", op: "le", k }, { t: "min", op: "ge", k });
  }
  if (n === 2) {
    for (let k = 1; k <= 5; k++) out.push({ t: "diff", op: "eq", k });
    for (let k = 2; k <= 4; k++) out.push({ t: "diff", op: "ge", k }, { t: "diff", op: "le", k });
  }
  return out;
}

// -------------------------------------------------------------------- coins

/** Sequences of n flips with no run of `s` in them, by the matching automaton. */
function avoiding(n: number, s: string): bigint {
  const m = s.length;
  // next[j][c]: how much of s is matched after j matched and then flip c.
  const next = Array.from({ length: m }, (_, j) =>
    ["H", "T"].map((c) => {
      const seen = s.slice(0, j) + c;
      for (let len = Math.min(m, seen.length); len > 0; len--) if (seen.endsWith(s.slice(0, len))) return len;
      return 0;
    }),
  );
  let dist = new Array<bigint>(m).fill(ZERO);
  dist[0] = ONE;
  for (let i = 0; i < n; i++) {
    const nd = new Array<bigint>(m).fill(ZERO);
    for (let j = 0; j < m; j++) {
      for (const to of next[j]) if (to < m) nd[to] += dist[j];
    }
    dist = nd;
  }
  return dist.reduce((a, b) => a + b, ZERO);
}

/** How many of the 2ⁿ sequences of n flips the event holds for. */
export function coinCount(n: number, ev: CoinEv): bigint {
  switch (ev.t) {
    case "heads":
      return tally(ev.op, ev.k, n, (j) => chooseB(n, j));
    case "pattern": {
      const avoid = avoiding(n, ev.s);
      return ev.not ? avoid : powB(2, n) - avoid;
    }
    case "firstHead":
      return ev.k >= 1 && ev.k <= n ? powB(2, n - ev.k) : ZERO;
    case "endsMatch":
      return powB(2, n - 1);
    case "more":
      return tally("ge", Math.floor(n / 2) + 1, n, (j) => chooseB(n, j));
    case "alternate":
      return big(2);
  }
}

function coinText(ev: CoinEv): string {
  switch (ev.t) {
    case "heads":
      return counted(ev.op, ev.k, "head", "heads");
    case "pattern": {
      if (/^H+$/.test(ev.s)) {
        const run = `${word(ev.s.length)} heads in a row`;
        return ev.not ? `never ${run}` : `${run} somewhere`;
      }
      const seq = ev.s.split("").join(", ");
      return ev.not ? `the flips never go ${seq} in a row` : `somewhere the flips go ${seq} in a row`;
    }
    case "firstHead":
      return ev.k === 1 ? "the first flip is a head" : `the first head comes on flip ${ev.k}`;
    case "endsMatch":
      return "the first and last flips match";
    case "more":
      return "more heads than tails";
    case "alternate":
      return "heads and tails alternate all the way";
  }
}

function coinEvents(n: number): CoinEv[] {
  const out: CoinEv[] = [];
  for (let k = 0; k <= n; k++) out.push({ t: "heads", op: "eq", k });
  for (let k = 1; k < n; k++) out.push({ t: "heads", op: "ge", k }, { t: "heads", op: "le", k });
  for (const s of ["HH", "HT", "HHH", "HTH", "HHT", "HHHH"]) {
    if (s.length < n) out.push({ t: "pattern", s, not: false }, { t: "pattern", s, not: true });
  }
  for (let k = 2; k <= Math.min(4, n); k++) out.push({ t: "firstHead", k });
  out.push({ t: "endsMatch" }, { t: "more" }, { t: "alternate" });
  return out;
}

// -------------------------------------------------------------------- cards

/** How many of the C(52, n) hands of n cards the event holds for. */
export function cardCount(n: number, ev: CardEv): bigint {
  const C = chooseB;
  switch (ev.t) {
    case "aces":
    case "hearts":
    case "faces":
    case "reds": {
      const good = { aces: 4, hearts: 13, faces: 12, reds: 26 }[ev.t];
      return tally(ev.op, ev.k, n, (j) => C(good, j) * C(52 - good, n - j));
    }
    case "sameSuit":
      return big(4) * C(13, n);
    case "sameColour":
      return big(2) * C(26, n);
    case "diffSuits":
      return C(4, n) * powB(13, n);
    case "diffRanks":
      return C(13, n) * powB(4, n);
    case "onePair":
      return n < 2 ? ZERO : big(13) * C(4, 2) * C(12, n - 2) * powB(4, n - 2);
    case "twoPair":
      return n < 4 ? ZERO : C(13, 2) * C(4, 2) * C(4, 2) * C(11, n - 4) * powB(4, n - 4);
    case "trips":
      return n < 3 ? ZERO : big(13) * C(4, 3) * C(12, n - 3) * powB(4, n - 3);
  }
}

function cardText(n: number, ev: CardEv): string {
  const all = n === 2 ? "both" : `all ${word(n)}`;
  switch (ev.t) {
    case "aces":
      return counted(ev.op, ev.k, "ace", "aces");
    case "hearts":
      return counted(ev.op, ev.k, "heart", "hearts");
    case "faces":
      return counted(ev.op, ev.k, "face card", "face cards");
    case "reds":
      return n === 2 && ev.op === "eq" && ev.k === 1 ? "one red card and one black" : counted(ev.op, ev.k, "red card", "red cards");
    case "sameSuit":
      return `${all} the same suit`;
    case "sameColour":
      return `${all} the same colour`;
    case "diffSuits":
      return n === 2 ? "two different suits" : `${all} different suits`;
    case "diffRanks":
      return n === 2 ? "two different ranks" : "no two of the same rank";
    case "onePair":
      return n === 2
        ? "a pair (both the same rank)"
        : n === 3
          ? "exactly two of the same rank"
          : `exactly one pair (two of one rank, the other ${word(n - 2)} all different ranks)`;
    case "twoPair":
      return n === 4 ? "two pairs (two of one rank, two of another)" : "two pairs (two of one rank, two of another, and one more)";
    case "trips":
      return n === 3
        ? "all three the same rank"
        : `three of a kind (three of one rank, the other ${word(n - 3)} ${n - 3 === 1 ? "a different rank" : "different ranks"})`;
  }
}

function cardEvents(n: number): CardEv[] {
  const out: CardEv[] = [];
  for (const t of ["aces", "hearts", "faces", "reds"] as const) {
    for (let k = 0; k <= Math.min(n, 3); k++) out.push({ t, op: "eq", k });
    for (let k = 1; k <= Math.min(n, 3); k++) out.push({ t, op: "ge", k });
  }
  out.push({ t: "sameSuit" }, { t: "sameColour" }, { t: "diffRanks" }, { t: "onePair" });
  if (n <= 4) out.push({ t: "diffSuits" });
  if (n >= 3) out.push({ t: "trips" });
  if (n >= 4) out.push({ t: "twoPair" });
  return out;
}

// ------------------------------------------------------------------- trials

const TRIAL_P: Record<"six" | "doubleSix" | "head", [number, number]> = { six: [1, 6], doubleSix: [1, 36], head: [1, 2] };

/** P(successes `op` k in n tries), as a fraction over dⁿ. */
export function trialsProb(n: number, what: "six" | "doubleSix" | "head", op: Op, k: number): Frac {
  const [a, d] = TRIAL_P[what];
  return frac(
    tally(op, k, n, (j) => chooseB(n, j) * powB(a, j) * powB(d - a, n - j)),
    powB(d, n),
  );
}

function trialsText(n: number, what: "six" | "doubleSix" | "head", op: Op, k: number): string {
  if (what === "head") return `${counted(op, k, "head", "heads")} in ${n} flips of a coin`;
  if (what === "doubleSix") return `${counted(op, k, "double six", "double sixes")} in ${n} rolls of two dice`;
  return `${counted(op, k, "six", "sixes")} in ${n} rolls of a die`;
}

// --------------------------------------------------------------------- walk

const NODE = "ABCD";

/** Distribution after `steps` steps from `start`, exactly: with d the lcm of
 * the out-degrees, the step matrix is M/d for an integer M, so the answer is
 * row `start` of Mˢᵗᵉᵖˢ over dˢᵗᵉᵖˢ. */
export function walkExact(nodes: number, adj: number[][], start: number, steps: number): Frac[] {
  const lcm = adj.reduce((l, a) => {
    const m = a.length;
    let x = l;
    let y = m;
    while (y) [x, y] = [y, x % y];
    return (l * m) / x;
  }, 1);
  const M: bigint[][] = Array.from({ length: nodes }, (_, u) =>
    Array.from({ length: nodes }, (_, v) => big((lcm / adj[u].length) * adj[u].filter((w) => w === v).length)),
  );
  const mul = (A: bigint[][], Bm: bigint[][]) =>
    A.map((row) =>
      Array.from({ length: nodes }, (_, j) => row.reduce((s, x, k) => s + x * Bm[k][j], ZERO)),
    );
  let result: bigint[][] = Array.from({ length: nodes }, (_, i) => Array.from({ length: nodes }, (_, j) => (i === j ? ONE : ZERO)));
  let base = M;
  for (let e = steps; e > 0; e = Math.floor(e / 2)) {
    if (e % 2) result = mul(result, base);
    if (e > 1) base = mul(base, base);
  }
  const den = powB(lcm, steps);
  return result[start].map((n) => frac(n, den));
}

function walkFloat(nodes: number, adj: number[][], start: number, steps: number): number[] {
  let v = new Array<number>(nodes).fill(0);
  v[start] = 1;
  for (let s = 0; s < steps; s++) {
    const next = new Array<number>(nodes).fill(0);
    adj.forEach((out, u) => out.forEach((w) => (next[w] += v[u] / out.length)));
    v = next;
  }
  return v;
}

function reach(adj: number[][], from: number, reverse: boolean): Set<number> {
  const seen = new Set([from]);
  const todo = [from];
  while (todo.length) {
    const u = todo.pop()!;
    adj.forEach((out, a) =>
      out.forEach((b) => {
        const [x, y] = reverse ? [b, a] : [a, b];
        if (x === u && !seen.has(y)) {
          seen.add(y);
          todo.push(y);
        }
      }),
    );
  }
  return seen;
}

/** The period of a strongly connected graph, and each node's class (its
 * distance from `start`, mod the period). */
function period(adj: number[][], start: number): { d: number; cls: number[] } {
  const level = new Array<number>(adj.length).fill(-1);
  level[start] = 0;
  const queue = [start];
  while (queue.length) {
    const u = queue.shift()!;
    for (const v of adj[u]) {
      if (level[v] >= 0) continue;
      level[v] = level[u] + 1;
      queue.push(v);
    }
  }
  let d = 0;
  adj.forEach((out, u) =>
    out.forEach((v) => {
      let a = d;
      let b = Math.abs(level[u] + 1 - level[v]);
      while (b) [a, b] = [b, a % b];
      d = a;
    }),
  );
  d = d || 1;
  return { d, cls: level.map((l) => l % d) };
}

function makeGraph(r: Rng, nodes: number, split: boolean): number[][] | null {
  for (let t = 0; t < 30; t++) {
    // A split graph only has arrows between its two sides, so every loop has
    // even length and where the token can be depends on the step's parity.
    const side = Array.from({ length: nodes }, (_, i) => (i === 0 ? 0 : r.int(0, 1)));
    if (split && !side.includes(1)) side[nodes - 1] = 1;
    const adj = Array.from({ length: nodes }, (_, u) => {
      const targets = Array.from({ length: nodes }, (_, v) => v).filter((v) =>
        split ? side[v] !== side[u] : v !== u || r.chance(0.12),
      );
      if (!targets.length) return [];
      const deg = r.int(1, Math.min(nodes === 3 ? 2 : 3, targets.length));
      return r
        .shuffle(targets)
        .slice(0, deg)
        .sort((a, b) => a - b);
    });
    if (adj.some((a) => !a.length)) continue;
    if (reach(adj, 0, false).size === nodes && reach(adj, 0, true).size === nodes) return adj;
  }
  return null;
}

// ---------------------------------------------------------------- questions

type Cand = { ev: RankEvent; text: string; p: Frac };

/** What sort of statement it is ("sum", "sixes", "pattern", ...). */
const sortOf = (c: Cand) => (c.ev.exp === "trials" ? c.ev.what : c.ev.exp === "walk" ? "walk" : c.ev.ev.t);

/** Whether a statement is a fair one to rank at this level: past level 1, none
 * that is all but certain or all but impossible (under 1% or over 97%), since
 * those always go at an end and leave less to work out. */
function fair(f: Frac, lv: Level): boolean {
  if (!between(f)) return false;
  return lv === 1 || (big(100) * f.n >= f.d && big(100) * f.n <= big(97) * f.d);
}

/** Pick m candidates of different kinds (at most `perSort` of one sort), every
 * two at least 0.02 apart. */
function pick(
  r: Rng,
  cands: Cand[],
  m: number,
  lv: Level,
  perSort = 2,
  ok: (out: Cand[]) => boolean = () => true,
): Cand[] | null {
  const usable = cands.filter((c) => fair(c.p, lv));
  for (let t = 0; t < 40; t++) {
    const out: Cand[] = [];
    const used = new Set<string>();
    for (const c of r.shuffle(usable)) {
      const k = evKey(c);
      if (used.has(k) || out.filter((o) => sortOf(o) === sortOf(c)).length >= perSort) continue;
      if (out.some((o) => !apart(o.p, c.p))) continue;
      out.push(c);
      used.add(k);
      if (out.length === m) break;
    }
    if (out.length === m && ok(out)) return out;
  }
  return null;
}

type Built = { prompt: string; tip: string; chosen: Cand[] };

const evKey = (c: Cand) => {
  const e = c.ev;
  if (e.exp === "trials") return `${e.what}:${e.op}:${e.k}`;
  if (e.exp === "walk") return `at:${e.at}`;
  if (e.exp === "coins" && e.ev.t === "pattern") return `pattern:${e.ev.s}`;
  return kindKey(e.ev as { t: string; op?: Op; k?: number });
};

function diceBuild(r: Rng, n: number, m: number, lv: Level): Built | null {
  const all = powB(6, n);
  const cands = diceEvents(n).map((ev) => ({ ev: { exp: "dice", n, ev } as RankEvent, text: diceText(n, ev), p: frac(diceCount(n, ev), all) }));
  const chosen = pick(r, cands, m, lv);
  if (!chosen) return null;
  return {
    prompt: `${word(n)} fair dice are rolled once. rank these from most to least likely.`,
    tip: n === 2 ? "count the 36 equally likely rolls." : `count the ${fmtBig(all)} equally likely rolls, or work die by die.`,
    chosen,
  };
}

function sixesBuild(r: Rng, n: number, m: number, lv: Level): Built | null {
  const all = powB(6, n);
  const evs: DiceEv[] = [];
  for (let k = 0; k <= Math.min(n, 4); k++) evs.push({ t: "sixes", op: "eq", k });
  for (let k = 1; k <= 3; k++) evs.push({ t: "sixes", op: "ge", k });
  for (let k = 1; k <= 2; k++) evs.push({ t: "sixes", op: "le", k });
  evs.push({ t: "distinct" }, { t: "sumEven" }, { t: "same" });
  const cands = evs.map((ev) => ({ ev: { exp: "dice", n, ev } as RankEvent, text: diceText(n, ev), p: frac(diceCount(n, ev), all) }));
  const isSixes = (c: Cand) => c.ev.exp === "dice" && c.ev.ev.t === "sixes";
  const chosen = pick(r, cands, m, lv, 4, (out) => out.filter(isSixes).length >= m - 1);
  if (!chosen) return null;
  const distinct = chosen.some((c) => c.ev.exp === "dice" && c.ev.ev.t === "distinct");
  return {
    prompt: `${word(n)} fair dice are rolled once. rank these from most to least likely.`,
    tip: `the number of sixes is binomial: P(k sixes) = C(${n}, k)·5${sup(n)}⁻ᵏ ÷ 6${sup(n)}.${
      distinct ? ` all different is 6!/${6 - n}! ÷ 6${sup(n)}.` : ""
    }`,
    chosen,
  };
}

function coinsBuild(r: Rng, n: number, m: number, lv: Level): Built | null {
  const all = powB(2, n);
  const cands = coinEvents(n).map((ev) => ({ ev: { exp: "coins", n, ev } as RankEvent, text: coinText(ev), p: frac(coinCount(n, ev), all) }));
  const chosen = pick(r, cands, m, lv);
  if (!chosen) return null;
  const facts: string[] = [];
  for (const c of chosen) {
    if (c.ev.exp !== "coins" || c.ev.ev.t !== "pattern") continue;
    if (c.ev.ev.s === "HT") facts.push(`only the ${n + 1} sequences of tails then heads (T…TH…H) avoid H, T`);
    if (c.ev.ev.s === "HH") facts.push(`sequences with no two heads in a row are counted by Fibonacci numbers (${fmtBig(avoiding(n, "HH"))} of ${fmtBig(all)})`);
  }
  return {
    prompt: `a fair coin is flipped ${n} times. rank these from most to least likely.`,
    tip: `all ${fmtBig(all)} sequences are equally likely, so count them; exactly k heads is C(${n}, k) of them.${facts.length ? ` ${facts.join("; ")}.` : ""}`,
    chosen,
  };
}

function cardsBuild(r: Rng, n: number, m: number, lv: Level): Built | null {
  const all = chooseB(52, n);
  const cands = cardEvents(n).map((ev) => ({ ev: { exp: "cards", n, ev } as RankEvent, text: cardText(n, ev), p: frac(cardCount(n, ev), all) }));
  const chosen = pick(r, cands, m, lv);
  if (!chosen) return null;
  const faces = chosen.some((c) => c.ev.exp === "cards" && c.ev.ev.t === "faces");
  return {
    prompt: `${word(n)} cards are dealt from a shuffled 52-card deck.${faces ? " face cards are jacks, queens and kings." : ""} rank these from most to least likely.`,
    tip: `count hands: there are C(52, ${n}) = ${fmtBig(all)}; or multiply the chances card by card.`,
    chosen,
  };
}

function trialsBuild(r: Rng, m: number, level: Level): Built | null {
  const cands: Cand[] = [];
  const add = (n: number, what: "six" | "doubleSix" | "head", op: Op, k: number) =>
    cands.push({ ev: { exp: "trials", n, what, op, k }, text: trialsText(n, what, op, k), p: trialsProb(n, what, op, k) });
  for (let i = 0; i < 4; i++) {
    add(r.int(2, 8), "six", "ge", 1);
    add(r.int(6, 14), "six", "ge", 2);
    add(r.int(4, 8), "six", "eq", 1);
    const flips = 2 * r.int(2, level === 1 ? 5 : 10);
    add(flips, "head", "eq", flips / 2);
  }
  if (level > 1) {
    for (let i = 0; i < 4; i++) {
      add(r.int(12, 18), "six", "ge", 3);
      add(r.int(12, 40), "doubleSix", "ge", 1);
      const flips = r.int(6, 12);
      add(flips, "head", "ge", r.int(Math.floor(flips / 2) + 1, flips - 1));
    }
  }
  const chosen = pick(r, cands, m, level);
  if (!chosen) return null;
  return {
    prompt: "rank these from most to least likely. every die and coin is fair.",
    tip: "each is binomial: P(exactly k) = C(n, k)·pᵏ(1 − p)ⁿ⁻ᵏ; at least one is 1 − (1 − p)ⁿ, and at least k is 1 minus the chances of fewer than k.",
    chosen,
  };
}

function walkBuild(r: Rng, m: number, level: Level): Built | null {
  for (let t = 0; t < 30; t++) {
    const nodes = level === 1 ? 3 : level === 3 ? 4 : r.pick([3, 4]);
    const split = nodes === 4 && r.chance(0.35);
    const adj = makeGraph(r, nodes, split);
    if (!adj) continue;
    const steps = level === 3 ? r.pick([100, 101, 1000, 1001]) : r.pick([100, 101]);
    const { d, cls } = period(adj, 0);
    // Only where the long-run picture gives the same order as the exact one.
    const now = walkFloat(nodes, adj, 0, steps);
    const later = walkFloat(nodes, adj, 0, steps + 200 * d);
    if (now.some((p, i) => Math.abs(p - later[i]) > 0.002)) continue;
    const want = Math.min(m, nodes);
    // Every node if they are far enough apart, else three of them.
    const all = Array.from({ length: nodes }, (_, i) => i);
    const threes = nodes === 4 ? r.shuffle([0, 1, 2, 3].map((skip) => all.filter((i) => i !== skip))) : [];
    const sets = want === nodes ? [all, ...threes] : threes;
    // The floats are right to ~1e-12, so they rule sets out before the exact
    // power (the costly part, ~0.3 ms at 1001 steps) is worked out.
    const near = sets.filter((set) => set.every((a) => set.every((b) => a === b || Math.abs(now[a] - now[b]) > 0.0199)));
    if (!near.length) continue;
    const exact = walkExact(nodes, adj, 0, steps);
    const cands: Cand[] = exact.map((p, at) => ({
      ev: { exp: "walk", nodes, edges: adj.flatMap((out, u) => out.map((v) => [u, v] as [number, number])), start: 0, steps, at },
      text: `at ${NODE[at]}`,
      p,
    }));
    const set = near.find((set) => set.every((a) => set.every((b) => a === b || apart(exact[a], exact[b]))));
    if (!set) continue;
    const chosen = set.map((i) => cands[i]);
    const arrows = adj.flatMap((out, u) => out.map((v) => `${NODE[u]}→${NODE[v]}`)).join(", ");
    const where = cls.map((c, i) => (c === steps % d ? NODE[i] : "")).filter(Boolean);
    const tip =
      d > 1
        ? `every loop here has ${d === 2 ? "even length" : `a length divisible by ${d}`}, so after ${steps} steps the token can only be at ${where.join(" or ")}; among those it sits in its long-run shares, which solve π = πP (each node gets what flows in).`
        : `after ${steps} steps the walk has forgotten where it started: it sits in its long-run shares, which solve π = πP (each node gets what flows in).`;
    return {
      prompt: `a token starts at A on a graph with arrows ${arrows}. each step it moves along one of the arrows out of the node it is on, each equally likely. after ${steps} steps, where is it? rank from most to least likely.`,
      tip,
      chosen,
    };
  }
  return null;
}

function fmtBig(b: bigint): string {
  return b.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).replace(/[0-9]/g, (c) => SUP[Number(c)]);

type FamilyId = "dice2" | "dice3" | "sixes" | "coins" | "cards" | "trials" | "walk";

const FAMILIES: Record<Level, FamilyId[]> = {
  1: ["dice2", "sixes", "coins", "cards", "trials", "walk"],
  2: ["dice2", "dice3", "sixes", "coins", "cards", "trials", "walk"],
  3: ["dice3", "sixes", "coins", "cards", "trials", "walk"],
};

function build(r: Rng, family: FamilyId, level: Level, m: number): Built | null {
  switch (family) {
    case "dice2":
      return diceBuild(r, 2, m, level);
    case "dice3":
      return diceBuild(r, 3, m, level);
    case "sixes":
      return sixesBuild(r, level === 1 ? 4 : r.int(4, 6), m, level);
    case "coins":
      return coinsBuild(r, level === 1 ? r.int(4, 6) : level === 2 ? r.int(4, 8) : r.int(6, 10), m, level);
    case "cards":
      return cardsBuild(r, level === 1 ? 2 : level === 2 ? r.pick([2, 3, 5]) : r.pick([3, 4, 5]), m, level);
    case "trials":
      return trialsBuild(r, m, level);
    case "walk":
      return walkBuild(r, m, level);
  }
}

/** Per test (per Rng): the last few families, so one does not come up twice running. */
const recent = new WeakMap<Rng, FamilyId[]>();

function level(options: EngineOptions): Level {
  return options.level === 1 || options.level === 3 ? options.level : 2;
}

/** The i-th question, with its events and their exact probabilities. */
export function makeRank(r: Rng, _i: number, options: EngineOptions = {}): MadeRank {
  const lv = level(options);
  const m = lv === 1 ? 3 : lv === 3 ? 4 : r.pick([3, 4]);
  const last = recent.get(r) ?? [];
  const pool = FAMILIES[lv];
  let family = r.pick(pool);
  for (let t = 0; t < 6 && last.includes(family); t++) family = r.pick(pool);
  recent.set(r, [family, ...last].slice(0, 3));

  // The family that made it is its kind tag, stored with every answer, so a
  // family is never renamed; each one's name is in _lib/kinds/rank.ts.
  let tag: FamilyId = family;
  let built = build(r, family, lv, m) ?? build(r, family, lv, 3);
  for (let t = 0; !built && t < 10; t++) {
    tag = r.pick(pool);
    built = build(r, tag, lv, 3);
  }
  if (!built) {
    tag = "dice2";
    built = diceBuild(r, 2, 3, 1)!;
  }

  // Shown in a shuffled order that is never already the right one.
  // Every two are at least 0.02 apart, so floats sort them right.
  const right = [...built.chosen].sort((a, b) => toNum(b.p) - toNum(a.p));
  let shown = r.shuffle(right);
  for (let t = 0; t < 10 && shown.every((c, i) => c === right[i]); t++) shown = r.shuffle(right);
  if (shown.every((c, i) => c === right[i])) shown = [...right].reverse();
  const order = right.map((c) => shown.indexOf(c));
  const list = right.map((c) => `${c.text.replace(/ \(.*\)$/, "")} (${show(c.p)})`).join(" > ");
  const q: RankQ = {
    kind: "rank",
    skill: "rank.prob",
    tag,
    prompt: built.prompt,
    items: shown.map((c) => c.text),
    order,
    explain: `${built.tip} in order: ${list}.`,
  };
  return { q, events: shown.map((c) => c.ev), probs: shown.map((c) => toNum(c.p)) };
}

export const rankEngine: Engine = {
  id: "rank",
  skills: ["rank.prob"],
  make(r, i, options) {
    try {
      return makeRank(r, i, options).q;
    } catch {
      return makeRank(r, i, { level: 1 }).q;
    }
  },
};

/* Checks the /trader probability engine against independent working:
 *
 * - every family's exact answer, recomputed from the numbers in the problem by a
 *   different method: brute force over every outcome (dice, coins, cards,
 *   seatings, strategies), or an exact solve of the Markov chain the prompt
 *   describes, plus a 200,000-trial simulation (within 4 standard errors) for
 *   the families whose outcomes can't all be listed;
 * - that every number a problem says it shows is in its prompt;
 * - that the marked choice is the only closest one to the true value, that the
 *   choices are distinct, and that a typed answer is graded right;
 * - that the answer's place among the choices gives nothing away;
 * - that the explanation states the answer, and that the engine is quick;
 * - that every question, odd options and the fallback included, carries a kind
 *   tag matching KIND_TAG whose `${skill}.${tag}` is named in
 *   _lib/kinds/probability.ts, and that every named kind turns up.
 *
 * 3 seeds × 200 questions per skill, across styles, levels and choice counts.
 *
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/verify-trader-probability.mts
 */

import { build, FAMILIES, PROB_SKILLS, probabilityEngine } from "../src/app/(trader)/trader/_lib/engines/probability.ts";
import type { Problem } from "../src/app/(trader)/trader/_lib/engines/probability.ts";
import { grade, KIND_TAG, rng } from "../src/app/(trader)/trader/_lib/questions.ts";
import type { EngineOptions, Question } from "../src/app/(trader)/trader/_lib/questions.ts";
import { SKILL_IDS } from "../src/app/(trader)/trader/_lib/skills.ts";
import { PROBABILITY_KINDS } from "../src/app/(trader)/trader/_lib/kinds/probability.ts";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  if (failures <= 40) console.error("FAIL", msg);
};

// ---------------------------------------------------------------------------
// Exact rationals, written again here so nothing is shared with the engine

type R = { n: bigint; d: bigint };
const Z = BigInt(0);
const ONE = BigInt(1);

function g(a: bigint, b: bigint): bigint {
  a = a < Z ? -a : a;
  b = b < Z ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}
function Q(n: number | bigint, d: number | bigint = 1): R {
  let N = BigInt(n);
  let D = BigInt(d);
  if (D === Z) throw new Error("zero denominator");
  if (D < Z) [N, D] = [-N, -D];
  const k = g(N, D) || ONE;
  return { n: N / k, d: D / k };
}
const plus = (a: R, b: R) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
const minus = (a: R, b: R) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
const times = (a: R, b: R) => Q(a.n * b.n, a.d * b.d);
const over = (a: R, b: R) => Q(a.n * b.d, a.d * b.n);
const same = (a: R, b: R) => a.n === b.n && a.d === b.d;
const less = (a: R, b: R) => a.n * b.d < b.n * a.d;
const float = (a: R) => {
  const neg = a.n < Z;
  const n = neg ? -a.n : a.n;
  const x = Number(n / a.d) + Number(((n % a.d) * BigInt(10) ** BigInt(18)) / a.d) / 1e18;
  return neg ? -x : x;
};
const show = (a: R) => (a.d === ONE ? `${a.n}` : `${a.n}/${a.d}`);

/** "0.15" → 3/20, "1/3" → 1/3, 0.6 → 3/5. */
function parse(x: number | string): R {
  const s = String(x).replace("−", "-");
  if (s.includes("/")) {
    const [a, b] = s.split("/");
    return Q(BigInt(a), BigInt(b));
  }
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) throw new Error(`not a number: ${s}`);
  const frac = m[3] ?? "";
  const v = Q(BigInt(m[2] + frac), BigInt(10) ** BigInt(frac.length));
  return m[1] ? Q(-v.n, v.d) : v;
}

function binom(n: number, k: number): bigint {
  if (k < 0 || k > n) return Z;
  // Pascal's rule, not the product formula.
  let row: bigint[] = [ONE];
  for (let i = 1; i <= n; i++) {
    const next: bigint[] = [ONE];
    for (let j = 1; j < i; j++) next.push(row[j - 1] + row[j]);
    next.push(ONE);
    row = next;
  }
  return row[k];
}

// ---------------------------------------------------------------------------
// Brute force

function tuples(N: number, k: number, f: (t: number[]) => void) {
  const t = new Array<number>(k).fill(1);
  for (;;) {
    f(t);
    let i = k - 1;
    while (i >= 0 && t[i] === N) t[i--] = 1;
    if (i < 0) return;
    t[i]++;
  }
}
/** Every 0/1 string of length n (1 = heads). */
function bits(n: number, f: (b: number[]) => void) {
  for (let m = 0; m < 2 ** n; m++) f(Array.from({ length: n }, (_, i) => (m >> i) & 1));
}
function combos(n: number, k: number, f: (c: number[]) => void) {
  const c = Array.from({ length: k }, (_, i) => i);
  for (;;) {
    f(c);
    let i = k - 1;
    while (i >= 0 && c[i] === n - k + i) i--;
    if (i < 0) return;
    c[i]++;
    for (let j = i + 1; j < k; j++) c[j] = c[j - 1] + 1;
  }
}
/** Heap's algorithm: p[i] is who is in place i. */
function perms(n: number, f: (p: number[]) => void) {
  const p = Array.from({ length: n }, (_, i) => i);
  const c = new Array<number>(n).fill(0);
  f(p);
  let i = 0;
  while (i < n) {
    if (c[i] < i) {
      const j = i % 2 === 0 ? 0 : c[i];
      [p[j], p[i]] = [p[i], p[j]];
      f(p);
      c[i]++;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
}
/** Share of outcomes where `good`, or the mean of `value`, over equally likely outcomes. */
function share(each: (f: (o: number[]) => void) => void, good: (o: number[]) => boolean): R {
  let hit = 0;
  let all = 0;
  each((o) => {
    all++;
    if (good(o)) hit++;
  });
  return Q(hit, all);
}
function mean(each: (f: (o: number[]) => void) => void, value: (o: number[]) => number): R {
  let total = 0;
  let all = 0;
  each((o) => {
    all++;
    total += value(o);
  });
  return Q(total, all);
}
/** Weighted 0/1 strings: P(1) = p at each place. */
function weighted(n: number, p: R, f: (b: number[], w: R) => void) {
  const q = minus(Q(1), p);
  bits(n, (b) => f(b, b.reduce((w, x) => times(w, x ? p : q), Q(1))));
}
const cache = new Map<string, R>();
function cached(key: string, work: () => R): R {
  let v = cache.get(key);
  if (!v) {
    v = work();
    cache.set(key, v);
  }
  return v;
}

const rank = (c: number) => c % 13; // 0 ace, 1..8 = 2..9, 9 = 10, 10 J, 11 Q, 12 K
const suit = (c: number) => Math.floor(c / 13); // 0 spades, 1 hearts, 2 diamonds, 3 clubs
const isRed = (c: number) => suit(c) === 1 || suit(c) === 2;
const isPrime = (x: number) => x > 1 && Array.from({ length: x - 2 }, (_, i) => i + 2).every((d) => x % d !== 0);

// ---------------------------------------------------------------------------
// Exact Markov chains

function solve(A: R[][], b: R[]): R[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    while (piv < n && M[piv][col].n === Z) piv++;
    if (piv === n) throw new Error("singular system");
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < n; r++) {
      if (r === col || M[r][col].n === Z) continue;
      const f = over(M[r][col], M[col][col]);
      for (let c = col; c <= n; c++) M[r][c] = minus(M[r][c], times(f, M[col][c]));
    }
  }
  return M.map((row, i) => over(row[n], row[i]));
}

type Step = { p: R; to: number | string; gain?: R };

/** x[s] = Σ p · (gain + x[to]) over the moves out of s, where a string `to` is
 * an end worth `ends[to]` (0 if unlisted). With gain 1 and no ends this is
 * the expected time; with no gain and ends {win: 1} the chance of winning. */
function chain(n: number, moves: (s: number) => Step[], ends: Record<string, R>, defaultGain: R): R[] {
  const A: R[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Q(i === j ? 1 : 0)));
  const b: R[] = Array.from({ length: n }, () => Q(0));
  for (let s = 0; s < n; s++) {
    for (const m of moves(s)) {
      b[s] = plus(b[s], times(m.p, m.gain ?? defaultGain));
      if (typeof m.to === "number") A[s][m.to] = minus(A[s][m.to], m.p);
      else b[s] = plus(b[s], times(m.p, ends[m.to] ?? Q(0)));
    }
  }
  return solve(A, b);
}
const winChance = (n: number, moves: (s: number) => Step[], win: string) => chain(n, moves, { [win]: Q(1) }, Q(0));
const expectedTime = (n: number, moves: (s: number) => Step[]) => chain(n, moves, {}, Q(1));

/** Expected tosses until `pat` appears, from the automaton of matched prefixes. */
function patternTime(pat: string, p: R): R {
  const q = minus(Q(1), p);
  const L = pat.length;
  const next = (s: number, c: string) => {
    const t = pat.slice(0, s) + c;
    for (let k = Math.min(L, t.length); k > 0; k--) if (t.endsWith(pat.slice(0, k))) return k;
    return 0;
  };
  const moves = (s: number): Step[] =>
    (["H", "T"] as const).map((c) => {
      const to = next(s, c);
      return { p: c === "H" ? p : q, to: to === L ? "done" : to };
    });
  return expectedTime(L, moves)[0];
}

// ---------------------------------------------------------------------------
// The independent answer for each family

const num = (p: Problem, k: string): number => {
  const v = p.params[k] ?? p.meta?.[k];
  if (typeof v !== "number") throw new Error(`${p.family}: no number ${k}`);
  return v;
};
const opt = (p: Problem, k: string, d: number) => (p.params[k] === undefined ? d : num(p, k));
const str = (p: Problem, k: string): string => String(p.meta?.[k] ?? p.params[k]);
const says = (p: Problem, ...words: string[]) => {
  for (const w of words) if (!p.prompt.includes(w)) fail(`${p.family}/${p.variant}: prompt should say "${w}": ${p.prompt}`);
};
const pct = (p: Problem, k: string) => over(parse(p.params[k]), Q(100));

const RANK_OF: Record<string, number> = { aces: 0, kings: 12, queens: 11, jacks: 10, sevens: 6 };

const FIRST_PAIRS: Record<string, [(c: number) => boolean, (c: number) => boolean]> = {
  "ace-king": [(c) => rank(c) === 0, (c) => rank(c) === 12],
  "ace-face": [(c) => rank(c) === 0, (c) => rank(c) >= 10],
  "spade-king": [(c) => c === 0, (c) => rank(c) === 12],
  "ace-low": [(c) => rank(c) === 0, (c) => rank(c) === 1 || rank(c) === 2],
  "queen-ace": [(c) => suit(c) === 1 && rank(c) === 11, (c) => rank(c) === 0],
  "ten-face": [(c) => rank(c) === 9, (c) => rank(c) >= 10],
};

/** P(one trial succeeds), by listing the trial's outcomes. */
const EVENT_P: Record<string, () => R> = {
  six: () => share((f) => tuples(6, 1, f), (o) => o[0] === 6),
  fivesix: () => share((f) => tuples(6, 1, f), (o) => o[0] >= 5),
  seven: () => share((f) => tuples(6, 2, f), (o) => o[0] + o[1] === 7),
  boxcars: () => share((f) => tuples(6, 2, f), (o) => o[0] === 6 && o[1] === 6),
  double: () => share((f) => tuples(6, 2, f), (o) => o[0] === o[1]),
  heads: () => Q(1, 2),
  d20: () => share((f) => tuples(20, 1, f), (o) => o[0] === 20),
  ace: () => share((f) => tuples(52, 1, f), (o) => rank(o[0] - 1) === 0),
};

const DICE_A: Record<string, (x: number, y: number, k: number) => boolean> = {
  sumEq: (x, y, k) => x + y === k,
  sumGe: (x, y, k) => x + y >= k,
  oneSix: (x, y) => x === 6 || y === 6,
  sumEven: (x, y) => (x + y) % 2 === 0,
  redGe: (x, _y, k) => x >= k,
  differ: (x, y) => x !== y,
};
const DICE_E: Record<string, (x: number, y: number, k: number) => boolean> = {
  double: (x, y) => x === y,
  bothSix: (x, y) => x === 6 && y === 6,
  hasSix: (x, y) => x === 6 || y === 6,
  redSix: (x) => x === 6,
  redMore: (x, y) => x > y,
  bothOdd: (x, y) => x % 2 === 1 && y % 2 === 1,
  maxGe: (x, y, k) => Math.max(x, y) >= k,
};

/** Best value over every subset S of faces 1..N, where value(sum of S, size of S). */
function bestSubset(N: number, value: (sum: number, size: number) => R, nonEmpty = false): R {
  const size = 1 << N;
  const sums = new Int32Array(size);
  const counts = new Int8Array(size);
  let best: R | null = null;
  for (let m = 1; m < size; m++) {
    const low = m & -m;
    const face = 31 - Math.clz32(low) + 1;
    sums[m] = sums[m ^ low] + face;
    counts[m] = counts[m ^ low] + 1;
  }
  for (let m = nonEmpty ? 1 : 0; m < size; m++) {
    const v = value(sums[m], counts[m]);
    if (best === null || less(best, v)) best = v;
  }
  return best as R;
}

const CHECK: Record<string, (p: Problem) => R> = {
  "count.differ": (p) => {
    const k = num(p, "dice");
    const N = opt(p, "sides", 6);
    return share((f) => tuples(N, k, f), (t) => new Set(t).size === k);
  },
  "count.sum": (p) => {
    if (p.variant === "three") {
      says(p, "three", "exactly");
      return share((f) => tuples(6, 3, f), (t) => t[0] + t[1] + t[2] === num(p, "s"));
    }
    const N = opt(p, "sides", 6);
    const type = str(p, "type");
    const inSet: Record<string, (s: number) => boolean> = {
      pair: (s) => s === num(p, "a") || s === num(p, "b"),
      atMost: (s) => s <= num(p, "k"),
      atLeast: (s) => s >= num(p, "k"),
      prime: isPrime,
      mult: (s) => s % num(p, "m") === 0,
    };
    says(p, { pair: " or ", atMost: "at most", atLeast: "at least", prime: "prime", mult: "multiple of" }[type] ?? "?");
    return share((f) => tuples(N, 2, f), (t) => inSet[type](t[0] + t[1]));
  },
  "count.coins": (p) => {
    const n = num(p, "n");
    const each = (f: (o: number[]) => void) => bits(n, f);
    switch (p.variant) {
      case "same":
        says(p, "all heads or all tails");
        return share(each, (b) => b.every((x) => x === b[0]));
      case "mixed":
        says(p, "at least one head and at least one tail");
        return share(each, (b) => b.includes(0) && b.includes(1));
      case "noHH":
        says(p, "no two heads");
        return share(each, (b) => !b.some((x, i) => x && b[i + 1]));
      default:
        says(p, "three heads in a row");
        return share(each, (b) => b.some((x, i) => x && b[i + 1] && b[i + 2]));
    }
  },
  "count.max": (p) => {
    const n = num(p, "dice");
    const N = opt(p, "sides", 6);
    const k = num(p, "k");
    const each = (f: (o: number[]) => void) => tuples(N, n, f);
    if (p.variant === "max") return share(each, (t) => Math.max(...t) === k);
    if (p.variant === "min") return share(each, (t) => Math.min(...t) === k);
    return share(each, (t) => t.some((x) => x >= k));
  },
  "count.product": (p) => {
    const each = (f: (o: number[]) => void) => tuples(6, 2, f);
    if (p.variant === "odd") return share(each, (t) => (t[0] * t[1]) % 2 === 1);
    if (p.variant === "square") return share(each, (t) => Number.isInteger(Math.sqrt(t[0] * t[1])));
    return share(each, (t) => (t[0] * t[1]) % num(p, "m") === 0);
  },
  "comb.two": (p) => {
    if (p.variant === "first") {
      const [A, B] = FIRST_PAIRS[str(p, "pair")];
      let a = 0;
      let b = 0;
      for (let c = 0; c < 52; c++) {
        if (A(c) && B(c)) throw new Error("overlapping groups");
        if (A(c)) a++;
        if (B(c)) b++;
      }
      // Σ over the place of the first card of either group: all before it are neither.
      const o = 52 - a - b;
      let total = Q(0);
      let before = Q(1);
      for (let k = 0; k <= o; k++) {
        total = plus(total, times(before, Q(a, 52 - k)));
        before = times(before, Q(o - k, 52 - k));
      }
      return total;
    }
    const r = RANK_OF[str(p, "rank")] ?? -1;
    const pred: Record<string, (x: number, y: number) => boolean> = {
      bothRank: (x, y) => rank(x) === r && rank(y) === r,
      faces: (x, y) => rank(x) >= 10 && rank(y) >= 10,
      sameSuit: (x, y) => suit(x) === suit(y),
      pair: (x, y) => rank(x) === rank(y),
      redBlack: (x, y) => isRed(x) !== isRed(y),
      atLeastOne: (x, y) => rank(x) === r || rank(y) === r,
    };
    if (p.variant === "bothRank" || p.variant === "atLeastOne") says(p, str(p, "rank").slice(0, -1));
    let hit = 0;
    let all = 0;
    for (let x = 0; x < 52; x++)
      for (let y = 0; y < 52; y++) {
        if (x === y) continue;
        all++;
        if (pred[p.variant](x, y)) hit++;
      }
    return Q(hit, all);
  },
  "comb.hand": (p) => {
    const k = num(p, "cards");
    const pred: Record<string, (c: number[]) => boolean> = {
      red: (c) => c.every(isRed),
      noAce: (c) => c.every((x) => rank(x) !== 0),
      oneAce: (c) => c.filter((x) => rank(x) === 0).length === 1,
      suits3: (c) => new Set(c.map(suit)).size === 3,
      suits4: (c) => new Set(c.map(suit)).size === 4,
      pair5: (c) => new Set(c.map(rank)).size < c.length,
    };
    return cached(`hand|${p.variant}|${k}`, () => share((f) => combos(52, k, f), pred[p.variant]));
  },
  "comb.people": (p) => {
    if (p.variant === "committee") {
      return share((f) => combos(num(p, "n"), num(p, "k"), f), (c) => c.includes(0) && c.includes(1));
    }
    if (p.variant === "hyper") {
      const m = num(p, "m");
      return share((f) => combos(m + num(p, "w"), num(p, "k"), f), (c) => c.filter((x) => x >= m).length === num(p, "j"));
    }
    const n = num(p, "n");
    return cached(`people|${p.variant}|${n}`, () =>
      share(
        (f) => perms(n, f),
        (seat) => {
          const d = Math.abs(seat.indexOf(0) - seat.indexOf(1));
          if (p.variant === "line") return d === 1;
          if (p.variant === "between") return d === 2;
          return d === 1 || d === n - 1;
        },
      ),
    );
  },
  "comb.boxes": (p) => {
    if (p.variant === "week" || p.variant === "month") {
      const D = p.variant === "week" ? 7 : num(p, "D");
      says(p, p.variant === "week" ? "day of the week" : "12 months");
      const k = num(p, "k");
      return cached(`days|${D}|${k}`, () => share((f) => tuples(D, k, f), (t) => new Set(t).size === k));
    }
    if (p.variant === "surject") {
      const n = num(p, "n");
      return share((f) => tuples(n, num(p, "k"), f), (t) => new Set(t).size === n);
    }
    const n = num(p, "n");
    const fixed = (q: number[]) => q.filter((x, i) => x === i).length;
    return share((f) => perms(n, f), (q) => fixed(q) === (p.variant === "derange" ? 0 : 1));
  },
  "cond.test": (p) => {
    const prior = pct(p, "prior");
    const sens = pct(p, "sens");
    const fp = pct(p, "fp");
    const tests = p.variant === "twice" ? 2 : 1;
    const seen = p.variant === "neg" ? 0 : 1;
    let sick = Q(0);
    let all = Q(0);
    for (const ill of [1, 0]) {
      const base = ill ? prior : minus(Q(1), prior);
      const pPos = ill ? sens : fp;
      bits(tests, (b) => {
        if (!b.every((x) => x === seen)) return;
        const w = b.reduce((t, x) => times(t, x ? pPos : minus(Q(1), pPos)), base);
        all = plus(all, w);
        if (ill) sick = plus(sick, w);
      });
    }
    says(p, p.variant === "neg" ? "tests negative" : "positive");
    return over(sick, all);
  },
  "cond.breakdown": (p) => {
    const ps = [parse(p.params.a), parse(p.params.b)];
    if (p.params.c !== undefined) ps.push(parse(p.params.c));
    if ((p.variant === "three") !== (ps.length === 3)) fail(`${p.family}: three causes ⇔ variant three`);
    let broke = Q(0);
    let hit = Q(0);
    const target: Record<string, (b: number[]) => boolean> = {
      given: (b) => b[1] === 1,
      three: (b) => b[1] === 1,
      only: (b) => b[1] === 1 && b[0] === 0,
      both: (b) => b[0] === 1 && b[1] === 1,
    };
    bits(ps.length, (b) => {
      if (!b.includes(1)) return;
      const w = b.reduce((t, x, i) => times(t, x ? ps[i] : minus(Q(1), ps[i])), Q(1));
      broke = plus(broke, w);
      if (target[p.variant](b)) hit = plus(hit, w);
    });
    return over(hit, broke);
  },
  "cond.dice": (p) => {
    const A = DICE_A[str(p, "cond")];
    const E = DICE_E[str(p, "event")];
    const cs = opt(p, "cs", 0);
    const ek = opt(p, "ek", 0);
    let nA = 0;
    let nAE = 0;
    tuples(6, 2, ([x, y]) => {
      if (!A(x, y, cs)) return;
      nA++;
      if (E(x, y, ek)) nAE++;
    });
    return Q(nAE, nA);
  },
  "cond.bags": (p) => {
    if (p.variant === "bags") {
      const bags = [
        [num(p, "a"), num(p, "b")],
        [num(p, "c"), num(p, "d")],
      ];
      let red = Q(0);
      let first = Q(0);
      bags.forEach(([r, b], i) => {
        for (let ball = 0; ball < r + b; ball++) {
          if (ball >= r) continue;
          const w = Q(1, 2 * (r + b));
          red = plus(red, w);
          if (i === 0) first = plus(first, w);
        }
      });
      return over(first, red);
    }
    if (p.variant === "coins") {
      const k = num(p, "k");
      const m = num(p, "m");
      const n = num(p, "n");
      let heads = Q(0);
      let twoHeaded = Q(0);
      for (let coin = 0; coin < k + m; coin++) {
        const fair = coin < k;
        bits(n, (b) => {
          if (!b.every((x) => x === 1)) return;
          const w = times(Q(1, k + m), fair ? Q(1, 2 ** n) : Q(1));
          heads = plus(heads, w);
          if (!fair) twoHeaded = plus(twoHeaded, w);
        });
      }
      return over(twoHeaded, heads);
    }
    const red = num(p, "red");
    const n = red + num(p, "blue");
    let second = 0;
    let both = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (i === j || j >= red) continue;
        second++;
        if (i < red) both++;
      }
    return Q(both, second);
  },
  "cond.coins": (p) => {
    const n = num(p, "n");
    const h = (b: number[]) => b.filter((x) => x).length;
    const pairs: Record<string, [(b: number[]) => boolean, (b: number[]) => boolean]> = {
      oneAll: [(b) => h(b) >= 1, (b) => h(b) === n],
      oneOne: [(b) => h(b) >= 1, (b) => h(b) === 1],
      exactFirst: [(b) => h(b) === num(p, "k"), (b) => b[0] === 1],
      firstExact: [(b) => b[0] === 1, (b) => h(b) === num(p, "j")],
      noAdj: [(b) => h(b) === num(p, "k"), (b) => !b.some((x, i) => x && b[i + 1])],
      twoAll: [(b) => h(b) >= 2, (b) => h(b) === n],
    };
    const [A, E] = pairs[p.variant];
    let nA = 0;
    let nAE = 0;
    bits(n, (b) => {
      if (!A(b)) return;
      nA++;
      if (E(b)) nAE++;
    });
    return Q(nAE, nA);
  },
  "binom.exact": (p) => {
    const k = num(p, "k");
    if (p.variant === "coin") return share((f) => bits(num(p, "n"), f), (b) => b.filter((x) => x).length === k);
    if (p.variant === "sixes") return share((f) => tuples(6, num(p, "dice"), f), (t) => t.filter((x) => x === 6).length === k);
    let total = Q(0);
    weighted(num(p, "n"), parse(p.params.p), (b, w) => {
      if (b.filter((x) => x).length === k) total = plus(total, w);
    });
    return total;
  },
  "binom.atleast": (p) => {
    if (p.variant === "needed") {
      const pr = num(p, "die") ? EVENT_P.six() : parse(p.params.p);
      const t = pct(p, "target");
      let s = Q(0);
      for (let n = 1; n < 1000; n++) {
        s = plus(s, times(minus(Q(1), s), pr)); // P(a success by try n)
        if (less(t, s)) return Q(n);
      }
      throw new Error("never");
    }
    const pr = p.variant === "six" ? EVENT_P.six() : parse(p.params.p);
    const n = p.variant === "six" ? num(p, "dice") : num(p, "n");
    const need = p.variant === "two" ? 2 : 1;
    let total = Q(0);
    weighted(n, pr, (b, w) => {
      if (b.filter((x) => x).length >= need) total = plus(total, w);
    });
    return total;
  },
  "binom.tail": (p) => {
    const n = num(p, "n");
    const k = p.variant === "near" ? num(p, "k") : num(p, "j");
    // Head counts one flip at a time.
    let ways: bigint[] = [ONE];
    for (let i = 0; i < n; i++) ways = [...ways, Z].map((w, j) => w + (j > 0 ? ways[j - 1] : Z));
    return Q(
      ways.slice(k).reduce((a, b) => a + b, Z),
      BigInt(2) ** BigInt(n),
    );
  },
  "binom.series": (p) => {
    const k = num(p, "k");
    if (num(p, "games") !== 2 * k - 1) fail(`${p.family}: best of ${num(p, "games")} is not first to ${k}`);
    return firstTo(parse(p.params.p), k, 0, 0);
  },
  "binom.same": (p) => {
    const n = num(p, "n");
    const h = (b: number[]) => b.filter((x) => x).length;
    const na = p.variant === "extra" ? n + 1 : n;
    let hit = 0;
    let all = 0;
    bits(na, (a) =>
      bits(n, (b) => {
        all++;
        if (p.variant === "same" ? h(a) === h(b) : h(a) > h(b)) hit++;
      }),
    );
    return Q(hit, all);
  },
  "ev.order": (p) => {
    const N = opt(p, "sides", 6);
    const k = num(p, "dice");
    const f: Record<string, (t: number[]) => number> = {
      max: (t) => Math.max(...t),
      max3: (t) => Math.max(...t),
      min: (t) => Math.min(...t),
      diff: (t) => Math.abs(t[0] - t[1]),
    };
    return mean((g2) => tuples(N, k, g2), f[p.variant]);
  },
  "ev.reroll": (p) => {
    const N = opt(p, "sides", 6);
    const avg = Q(N + 1, 2);
    const keepOrRoll = (cont: R) => bestSubset(N, (sum, size) => over(plus(Q(sum), times(Q(N - size), cont)), Q(N)));
    return cached(`reroll|${p.variant}|${N}|${opt(p, "c", 0)}`, () => {
      if (p.variant === "one") return keepOrRoll(avg);
      if (p.variant === "two") return keepOrRoll(keepOrRoll(avg));
      if (p.variant === "cost") return keepOrRoll(minus(avg, Q(num(p, "c"))));
      return bestSubset(N, (sum, size) => Q(sum - (N - size), size), true);
    });
  },
  "ev.linear": (p) => {
    switch (p.variant) {
      case "aces": {
        const k = num(p, "k");
        let e = Q(0);
        for (let j = 0; j <= 4; j++) e = plus(e, Q(BigInt(j) * binom(4, j) * binom(48, k - j), binom(52, k)));
        return e;
      }
      case "distinct":
        return mean((f) => tuples(opt(p, "sides", 6), num(p, "n"), f), (t) => new Set(t).size);
      case "empty": {
        const n = num(p, "n");
        const k = num(p, "k");
        return cached(`empty|${n}|${k}`, () => mean((f) => tuples(n, k, f), (t) => n - new Set(t).size));
      }
      case "pairs": {
        // N × E[C(c, 2)] for the count c ~ Bin(k, 1/N) of one number.
        const k = num(p, "k");
        const N = num(p, "N");
        let e = Q(0);
        for (let c = 2; c <= k; c++) {
          const pr = Q(binom(k, c) * BigInt(N - 1) ** BigInt(k - c), BigInt(N) ** BigInt(k));
          e = plus(e, times(Q((c * (c - 1)) / 2), pr));
        }
        return times(Q(N), e);
      }
      case "runs":
        return mean((f) => bits(num(p, "n"), f), (b) => 1 + b.filter((x, i) => i > 0 && x !== b[i - 1]).length);
      case "hh":
        return mean((f) => bits(num(p, "n"), f), (b) => b.filter((x, i) => x && b[i + 1]).length);
      case "suits":
        return cached("suits5", () => mean((f) => combos(52, 5, f), (c) => new Set(c.map(suit)).size));
      default: {
        const n = num(p, "n");
        return cached(`fixed|${n}`, () => mean((f) => perms(n, f), (q) => q.filter((x, i) => x === i).length));
      }
    }
  },
  "ev.game": (p) => {
    switch (p.variant) {
      case "square":
        return mean((f) => tuples(opt(p, "sides", 6), 1, f), (t) => t[0] * t[0]);
      case "product":
        return mean((f) => tuples(opt(p, "sides", 6), 2, f), (t) => t[0] * t[1]);
      case "threshold":
        return mean((f) => tuples(6, 1, f), (t) => (t[0] >= num(p, "k") ? num(p, "w") : 0) - num(p, "c"));
      case "differ":
        return mean((f) => tuples(opt(p, "sides", 6), 2, f), (t) => (t[0] !== t[1] ? Math.max(t[0], t[1]) : 0));
      default: {
        const cap = num(p, "cap");
        const m = Math.log2(cap);
        if (!Number.isInteger(m)) fail(`${p.family}: cap ${cap} is not a power of 2`);
        return mean(
          (f) => bits(m + 1, f),
          (b) => {
            const h = b.indexOf(0) === -1 ? m + 1 : b.indexOf(0);
            return Math.min(2 ** h, cap);
          },
        );
      }
    }
  },
  "geom.first": (p) => {
    const pr = EVENT_P[str(p, "event")]();
    const q = minus(Q(1), pr);
    if (p.variant === "mean") return expectedTime(1, () => [{ p: pr, to: "done" }, { p: q, to: 0 }])[0];
    if (p.variant === "before") return chain(1, () => [{ p: pr, to: "done", gain: Q(0) }, { p: q, to: 0, gain: Q(1) }], {}, Q(0))[0];
    if (p.variant === "even")
      // state 0: the next try is odd-numbered; 1: even-numbered.
      return winChance(2, (s) => [{ p: pr, to: s === 1 ? "even" : "odd" }, { p: q, to: 1 - s }], "even")[0];
    const k = num(p, "k");
    let total = Q(0);
    weighted(k, pr, (b, w) => {
      if (b.indexOf(1) === k - 1) total = plus(total, w);
    });
    return total;
  },
  "geom.pattern": (p) => {
    if (p.variant === "die66") {
      // state 0: last roll not a 6; 1: last roll a 6.
      return expectedTime(2, (s) => [
        { p: Q(1, 6), to: s === 1 ? "done" : 1 },
        { p: Q(5, 6), to: 0 },
      ])[0];
    }
    if (p.variant === "dieMatch") {
      // state 0: no roll yet; v: last roll was v.
      return expectedTime(7, (s) =>
        Array.from({ length: 6 }, (_, i) => ({ p: Q(1, 6), to: s !== 0 && s === i + 1 ? "done" : i + 1 })),
      )[0];
    }
    return patternTime(str(p, "pattern"), p.params.p === undefined ? Q(1, 2) : parse(p.params.p));
  },
  "geom.coupon": (p) => {
    if (p.variant === "some") {
      const k = num(p, "k");
      // state c: c different numbers seen so far.
      return expectedTime(k, (c) => [
        { p: Q(c, 6), to: c },
        { p: Q(6 - c, 6), to: c + 1 === k ? "done" : c + 1 },
      ])[0];
    }
    // Inclusion–exclusion on which faces are still missing.
    const N = p.variant === "both" ? 2 : num(p, "N");
    let e = Q(0);
    for (let j = 1; j <= N; j++) {
      const term = Q(binom(N, j) * BigInt(N), j);
      e = j % 2 === 1 ? plus(e, term) : minus(e, term);
    }
    return e;
  },
  "geom.urn": (p) => {
    if (p.variant === "deck") {
      const isTarget: Record<string, (c: number) => boolean> = {
        ace: (c) => rank(c) === 0,
        king: (c) => rank(c) === 12,
        heart: (c) => suit(c) === 1,
        face: (c) => rank(c) >= 10,
      };
      let m = 0;
      for (let c = 0; c < 52; c++) if (isTarget[str(p, "target")](c)) m++;
      // E[T] = Σ P(T > t), and T > t means the first t cards miss.
      let e = Q(0);
      let miss = Q(1);
      for (let t = 0; t <= 52 - m; t++) {
        e = plus(e, miss);
        miss = times(miss, Q(52 - m - t, 52 - t));
      }
      return e;
    }
    const red = num(p, "red");
    const n = red + num(p, "blue");
    const each = (f: (o: number[]) => void) => combos(n, red, f);
    if (p.variant === "urn") return mean(each, (c) => c[0] + 1);
    if (p.variant === "all") return mean(each, (c) => c[red - 1] + 1);
    return share(each, (c) => c[0] + 1 === num(p, "k"));
  },
  "geom.wald": (p) => {
    const N = opt(p, "sides", 6);
    const stop = p.variant === "exclOne" ? 1 : N;
    says(p, `shows a ${stop}`);
    return chain(
      1,
      () =>
        Array.from({ length: N }, (_, i) => {
          const x = i + 1;
          const gain = x === stop && p.variant !== "incl" ? 0 : x;
          return { p: Q(1, N), to: x === stop ? "done" : 0, gain: Q(gain) };
        }),
      {},
      Q(0),
    )[0];
  },
  "markov.winby": (p) => {
    const pr = parse(p.params.p);
    const k = num(p, "k");
    // state i: ann's lead is i − (k − 1).
    const ann = winChance(2 * k - 1, (s) => [
      { p: pr, to: s === 2 * k - 2 ? "ann" : s + 1 },
      { p: minus(Q(1), pr), to: s === 0 ? "bo" : s - 1 },
    ], "ann")[k - 1];
    return p.variant === "ann" ? ann : minus(Q(1), ann);
  },
  "markov.ruin": (p) => {
    const a = num(p, "a");
    const N = num(p, "N");
    const pr = p.variant === "biased" ? parse(p.params.p) : Q(1, 2);
    // state s: holding s + 1 dollars.
    const moves = (s: number): Step[] => [
      { p: pr, to: s + 1 === N - 1 ? "top" : s + 1 },
      { p: minus(Q(1), pr), to: s === 0 ? "broke" : s - 1 },
    ];
    return p.variant === "time" ? expectedTime(N - 1, moves)[a - 1] : winChance(N - 1, moves, "top")[a - 1];
  },
  "markov.turns": (p) => {
    if (p.variant === "three") {
      const pr = EVENT_P[str(p, "event")]();
      const who = num(p, "who");
      return winChance(3, (s) => [{ p: pr, to: `p${s}` }, { p: minus(Q(1), pr), to: (s + 1) % 3 }], `p${who}`)[0];
    }
    const pa = EVENT_P[str(p, "a")]();
    const pb = EVENT_P[str(p, "b")]();
    if (p.variant === "same" && str(p, "a") !== str(p, "b")) fail(`${p.family}: same game, different events`);
    return winChance(2, (s) => [{ p: s === 0 ? pa : pb, to: s === 0 ? "ann" : "bo" }, { p: minus(Q(1), s === 0 ? pa : pb), to: 1 - s }], "ann")[0];
  },
  "markov.walk": (p) => {
    if (p.variant === "cube") {
      const s = num(p, "s");
      // One named target, never "a corner next to it" (any of three, 1 step).
      says(p, ["", "one particular corner next to its start", "one particular corner diagonally across a face", "the opposite corner"][s]);
      if (/reaches (a|the) corner (next to it|diagonally)/.test(p.prompt)) fail(`${p.family}: the target corner is not pinned down`);
      // vertices 0..7; the target is 0; states are 1..7 as 0..6.
      const T = expectedTime(7, (v) =>
        [1, 2, 4].map((bit) => {
          const w = (v + 1) ^ bit;
          return { p: Q(1, 3), to: w === 0 ? "done" : w - 1 };
        }),
      );
      return T[(1 << s) - 1 - 1];
    }
    const n = num(p, "n");
    const d = num(p, "d");
    if (p.params.d !== undefined && p.params.d !== d) fail(`${p.family}: d shown ${p.params.d}, used ${d}`);
    if (n % 2 === 0 && d === n / 2) says(p, "opposite");
    // vertices 0..n−1, target d; states: the others, in order.
    const others = Array.from({ length: n }, (_, i) => i).filter((v) => v !== d);
    const T = expectedTime(n - 1, (s) =>
      [1, n - 1].map((step) => {
        const w = (others[s] + step) % n;
        return { p: Q(1, 2), to: w === d ? "done" : others.indexOf(w) };
      }),
    );
    return T[others.indexOf(0)];
  },
  "markov.total": (p) => {
    const t = num(p, "t");
    const faces = p.variant === "die" ? 6 : 2;
    // Every way to land on t exactly: a sum over sequences of steps.
    let total = Q(0);
    const walk = (left: number, w: R) => {
      if (left === 0) {
        total = plus(total, w);
        return;
      }
      for (let s = 1; s <= faces && s <= left; s++) walk(left - s, times(w, Q(1, faces)));
    };
    walk(t, Q(1));
    return total;
  },
  "markov.score": (p) => firstTo(parse(p.params.p), num(p, "k"), num(p, "i"), num(p, "j")),
  "markov.penney": (p) => {
    const A = str(p, "A");
    const B = str(p, "B");
    const L = Math.max(A.length, B.length);
    // States: the last L − 1 flips (shorter at the start).
    const states: string[] = [""];
    const index = new Map<string, number>([["", 0]]);
    const moves: Step[][] = [];
    for (let i = 0; i < states.length; i++) {
      moves.push(
        ["H", "T"].map((c) => {
          const t = states[i] + c;
          if (t.endsWith(A)) return { p: Q(1, 2), to: "A" };
          if (t.endsWith(B)) return { p: Q(1, 2), to: "B" };
          const keep = t.slice(-(L - 1));
          if (!index.has(keep)) {
            index.set(keep, states.length);
            states.push(keep);
          }
          return { p: Q(1, 2), to: index.get(keep) as number };
        }),
      );
    }
    return winChance(states.length, (s) => moves[s], "A")[0];
  },
};

/** P(ann wins a first-to-k match from i–j), by playing out every game. */
function firstTo(p: R, k: number, i: number, j: number): R {
  if (i === k) return Q(1);
  if (j === k) return Q(0);
  return plus(times(p, firstTo(p, k, i + 1, j)), times(minus(Q(1), p), firstTo(p, k, i, j + 1)));
}

// ---------------------------------------------------------------------------
// Simulation, for the families whose outcomes can't all be listed

function sampler(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const die = (rand: Rand, N = 6) => 1 + Math.floor(rand() * N);

const TRY: Record<string, (rand: Rand) => boolean> = {
  six: (rand) => die(rand) === 6,
  fivesix: (rand) => die(rand) >= 5,
  seven: (rand) => die(rand) + die(rand) === 7,
  boxcars: (rand) => die(rand) === 6 && die(rand) === 6,
  double: (rand) => die(rand) === die(rand),
  heads: (rand) => rand() < 0.5,
  d20: (rand) => die(rand, 20) === 20,
  ace: (rand) => Math.floor(rand() * 52) % 13 === 0,
};

const SIM: Record<string, (p: Problem, rand: Rand) => number> = {
  "geom.first": (p, rand) => {
    const t = TRY[str(p, "event")];
    let n = 1;
    while (!t(rand)) n++;
    if (p.variant === "mean") return n;
    if (p.variant === "before") return n - 1;
    if (p.variant === "even") return n % 2 === 0 ? 1 : 0;
    return n === num(p, "k") ? 1 : 0;
  },
  "geom.pattern": (p, rand) => {
    if (p.variant === "die66" || p.variant === "dieMatch") {
      let last = 0;
      let n = 0;
      for (;;) {
        const x = die(rand);
        n++;
        if (p.variant === "die66" ? x === 6 && last === 6 : x === last) return n;
        last = x;
      }
    }
    const pat = str(p, "pattern");
    const ph = p.params.p === undefined ? 0.5 : float(parse(p.params.p));
    let s = "";
    let n = 0;
    while (!s.endsWith(pat)) {
      s = (s + (rand() < ph ? "H" : "T")).slice(-pat.length);
      n++;
    }
    return n;
  },
  "geom.coupon": (p, rand) => {
    const N = p.variant === "both" ? 2 : p.variant === "some" ? 6 : num(p, "N");
    const want = p.variant === "some" ? num(p, "k") : N;
    const seen = new Set<number>();
    let n = 0;
    while (seen.size < want) {
      seen.add(die(rand, N));
      n++;
    }
    return n;
  },
  "geom.wald": (p, rand) => {
    const N = opt(p, "sides", 6);
    const stop = p.variant === "exclOne" ? 1 : N;
    let total = 0;
    for (;;) {
      const x = die(rand, N);
      if (x === stop) return p.variant === "incl" ? total + x : total;
      total += x;
    }
  },
  "markov.winby": (p, rand) => {
    const ph = float(parse(p.params.p));
    const k = num(p, "k");
    let lead = 0;
    while (Math.abs(lead) < k) lead += rand() < ph ? 1 : -1;
    return (lead > 0) === (p.variant === "ann") ? 1 : 0;
  },
  "markov.ruin": (p, rand) => {
    const ph = p.variant === "biased" ? float(parse(p.params.p)) : 0.5;
    const N = num(p, "N");
    let x = num(p, "a");
    let n = 0;
    while (x > 0 && x < N) {
      x += rand() < ph ? 1 : -1;
      n++;
    }
    return p.variant === "time" ? n : x === N ? 1 : 0;
  },
  "markov.turns": (p, rand) => {
    if (p.variant === "three") {
      const t = TRY[str(p, "event")];
      for (let turn = 0; ; turn++) if (t(rand)) return turn % 3 === num(p, "who") ? 1 : 0;
    }
    const ta = TRY[str(p, "a")];
    const tb = TRY[str(p, "b")];
    for (;;) {
      if (ta(rand)) return 1;
      if (tb(rand)) return 0;
    }
  },
  "markov.walk": (p, rand) => {
    if (p.variant === "cube") {
      let v = (1 << num(p, "s")) - 1;
      let n = 0;
      while (v !== 0) {
        v ^= 1 << Math.floor(rand() * 3);
        n++;
      }
      return n;
    }
    const n = num(p, "n");
    const d = num(p, "d");
    let v = 0;
    let steps = 0;
    while (v !== d) {
      v = (v + (rand() < 0.5 ? 1 : n - 1)) % n;
      steps++;
    }
    return steps;
  },
  "markov.total": (p, rand) => {
    const t = num(p, "t");
    let total = 0;
    while (total < t) total += p.variant === "die" ? die(rand) : rand() < 0.5 ? 1 : 2;
    return total === t ? 1 : 0;
  },
  "markov.score": (p, rand) => {
    const ph = float(parse(p.params.p));
    const k = num(p, "k");
    let i = num(p, "i");
    let j = num(p, "j");
    while (i < k && j < k) if (rand() < ph) i++;
    else j++;
    return i === k ? 1 : 0;
  },
  "binom.series": (p, rand) => {
    const ph = float(parse(p.params.p));
    const k = num(p, "k");
    let i = 0;
    let j = 0;
    while (i < k && j < k) if (rand() < ph) i++;
    else j++;
    return i === k ? 1 : 0;
  },
  "markov.penney": (p, rand) => {
    const A = str(p, "A");
    const B = str(p, "B");
    let s = "";
    for (;;) {
      s = (s + (rand() < 0.5 ? "H" : "T")).slice(-4);
      if (s.endsWith(A)) return 1;
      if (s.endsWith(B)) return 0;
    }
  },
  "comb.two": (p, rand) => {
    if (p.variant !== "first") return NaN;
    const [A, B] = FIRST_PAIRS[str(p, "pair")];
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 0; i < 52; i++) {
      const j = i + Math.floor(rand() * (52 - i));
      [deck[i], deck[j]] = [deck[j], deck[i]];
      if (A(deck[i])) return 1;
      if (B(deck[i])) return 0;
    }
    return NaN;
  },
  "ev.linear": (p, rand) => {
    if (p.variant !== "pairs") return NaN;
    const k = num(p, "k");
    const N = num(p, "N");
    const picks = Array.from({ length: k }, () => die(rand, N));
    let pairs = 0;
    for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) if (picks[a] === picks[b]) pairs++;
    return pairs;
  },
};

const TRIALS = 200_000;
const SIMS_PER_FAMILY = 12;
const simmed = new Map<string, number>();
const simDone = new Set<string>();
let simCount = 0;

function simulate(p: Problem, exact: R, key: string) {
  const sim = SIM[p.family];
  if (!sim || simDone.has(key)) return;
  if ((simmed.get(p.family) ?? 0) >= SIMS_PER_FAMILY) return;
  const rand = sampler(simDone.size * 7919 + 17);
  if (Number.isNaN(sim(p, rand))) return;
  simDone.add(key);
  simmed.set(p.family, (simmed.get(p.family) ?? 0) + 1);
  simCount++;
  let s = 0;
  let s2 = 0;
  for (let t = 0; t < TRIALS; t++) {
    const x = sim(p, rand);
    s += x;
    s2 += x * x;
  }
  const m = s / TRIALS;
  const se = Math.sqrt(Math.max(0, s2 / TRIALS - m * m) / TRIALS);
  const x = float(exact);
  if (Math.abs(m - x) > 4 * se + 1e-12) fail(`${p.family}/${p.variant} ${JSON.stringify(p.params)} ${JSON.stringify(p.meta ?? {})}: simulated ${m.toFixed(5)} ± ${se.toFixed(5)}, exact ${x}`);
}

// ---------------------------------------------------------------------------
// The question checks

const WORD_N = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** The number appears in the prompt as a whole token (or, for a small whole
 * number, as a word). */
function shows(prompt: string, v: number | string): boolean {
  const s = String(v).replace("-", "−");
  const esc = s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  if (new RegExp(`(^|[^0-9./])${esc}(?![0-9]|\\.[0-9]|/[0-9])`).test(prompt)) return true;
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < WORD_N.length && new RegExp(`\\b${WORD_N[v]}\\b`).test(prompt);
}

function value(choice: string): number {
  const s = choice.replace("−", "-");
  if (s.includes("/")) {
    const [a, b] = s.split("/").map(Number);
    return a / b;
  }
  return Number(s);
}

/** Every number written in an explanation, fractions as one. */
function numbersIn(text: string): number[] {
  const out: number[] = [];
  for (const m of text.replace(/(\d),(\d{3})/g, "$1$2").matchAll(/(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?/g)) {
    out.push(m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]));
  }
  return out;
}

function checkQuestion(q: Question, p: Problem, truth: R, o: EngineOptions, where: string) {
  const x = float(truth);
  if (q.skill !== p.skill) fail(`${where}: question skill ${q.skill} vs problem ${p.skill}`);
  if (!SKILL_IDS.has(q.skill)) fail(`${where}: unknown skill ${q.skill}`);
  for (const text of [q.prompt, q.explain]) {
    if (!text || /NaN|undefined|Infinity|\[object|null/.test(text)) fail(`${where}: bad text "${text}"`);
  }
  if (/^[A-Z][a-z]/.test(q.prompt) || /^[A-Z][a-z]/.test(q.explain)) fail(`${where}: copy should start lowercase`);
  // Wordings that read wrong or admit a second meaning.
  const BAD: [RegExp, string][] = [
    [/\ball two\b/, `"all two" for "both"`],
    [/\b[HT]{2,} comes? up in a row/, "a pattern that \"comes up in a row\" (say which flips)"],
    [/(breaks down|stops|is delayed) if /, "a cause list with a bare \"if\" (other causes would be allowed)"],
    [/, both\?/, "a trailing \", both?\""],
    [/\b1 (heads|tails|steps|go in)\b/, "a plural after 1"],
    [/\band win \$\d+ if\b/, "\"win $w\" for a payout (gross or net?)"],
  ];
  for (const [re, what] of BAD) if (re.test(q.prompt) || re.test(q.explain)) fail(`${where}: ${what}: ${q.prompt}`);
  // The explanation states the answer.
  const near = numbersIn(q.explain).some((y) => Math.abs(y - Math.abs(x)) <= Math.max(1e-9, 0.002 * Math.abs(x)));
  if (!near) fail(`${where}: explanation never states ${x}: ${q.explain}`);

  const want = o.choices ?? 4;
  if (!(want > 0)) {
    if (q.kind !== "number") return fail(`${where}: wanted a typed question, got ${q.kind}`);
    if (Math.abs(q.answer - x) > 1e-9 * Math.max(1, Math.abs(x))) fail(`${where}: typed answer ${q.answer} vs ${x}`);
    if (p.kind === "int") {
      if (q.tolerance !== undefined || !Number.isInteger(q.answer)) fail(`${where}: whole answers must be exact`);
    } else {
      const dp = Number(/to (\d) d\.p\./.exec(q.prompt)?.[1]);
      // "to 3 d.p." means within half a unit of the third place (0.0005), plus
      // only a sliver for float error: 0.005 would pass 0.74 for 0.7407 and
      // 1.000 for 0.9994, the very rounding the near-1 questions test.
      const half = 0.5 * 10 ** -dp;
      const tol = q.tolerance ?? 0;
      if (!dp || !(tol >= half && tol <= half * (1 + 1e-6) + 1e-9)) fail(`${where}: tolerance ${q.tolerance} vs "${q.prompt.split("\n").pop()}"`);
      // The truth rounded to the asked places is right, and so is an exact
      // fraction typed in; one unit off in the last place is wrong (unless the
      // truth sits on a tie, where both roundings are right).
      const rounded = Math.round(x * 10 ** dp) / 10 ** dp;
      if (!grade(q, { kind: "number", value: rounded }).right) fail(`${where}: ${rounded} graded wrong`);
      if (!grade(q, { kind: "number", value: Number(truth.n) / Number(truth.d) }).right) fail(`${where}: the exact fraction is graded wrong`);
      for (const step of [-1, 1]) {
        const y = Math.round(x * 10 ** dp + step) / 10 ** dp;
        if (Math.abs(y - x) > half * (1 + 1e-9) && grade(q, { kind: "number", value: y }).right) fail(`${where}: ${y} graded right for ${x} at ${dp} d.p.`);
      }
      // Ties: both neighbours of an exact half are right.
      const scaled = x * 10 ** dp;
      if (Math.abs(scaled - Math.floor(scaled) - 0.5) < 1e-9) {
        for (const y of [Math.floor(scaled) / 10 ** dp, Math.ceil(scaled) / 10 ** dp]) {
          if (!grade(q, { kind: "number", value: y }).right) fail(`${where}: ${y} graded wrong for the tie ${x}`);
        }
      }
    }
    if (!grade(q, { kind: "number", value: x }).right) fail(`${where}: the exact answer is graded wrong`);
    return;
  }
  if (q.kind !== "choice") return fail(`${where}: wanted choices, got ${q.kind}`);
  const n = Math.min(6, Math.max(2, Math.round(want)));
  if (q.choices.length !== n) fail(`${where}: ${q.choices.length} choices, wanted ${n}`);
  if (new Set(q.choices).size !== q.choices.length) fail(`${where}: repeated choices ${q.choices.join(" | ")}`);
  const vals = q.choices.map(value);
  if (vals.some((v) => !Number.isFinite(v))) fail(`${where}: unreadable choice in ${q.choices.join(" | ")}`);
  if (new Set(vals).size !== vals.length) fail(`${where}: two choices are the same number: ${q.choices.join(" | ")}`);
  if (vals.some((v, i) => i > 0 && v < vals[i - 1])) fail(`${where}: choices not in order: ${q.choices.join(" | ")}`);
  const fractions = q.choices.some((c) => c.includes("/"));
  if (fractions) {
    for (const c of q.choices) {
      if (!c.includes("/")) continue;
      const [a, b] = c.split("/").map(BigInt);
      if (g(a, b) !== ONE) fail(`${where}: ${c} not in lowest terms`);
    }
    if (!same(parse(q.choices[q.answer]), truth)) fail(`${where}: marked ${q.choices[q.answer]} but the answer is ${show(truth)}`);
  } else {
    const places = new Set(q.choices.map((c) => (c.split(".")[1] ?? "").length));
    if (places.size !== 1) fail(`${where}: mixed decimal places ${q.choices.join(" | ")}`);
    if (!q.prompt.includes("closest")) fail(`${where}: rounded choices but no "closest" in the prompt`);
  }
  if (p.kind === "prob" || p.kind === undefined) {
    if (vals.some((v) => v < 0 || v > 1)) fail(`${where}: a probability choice out of [0, 1]: ${q.choices.join(" | ")}`);
  }
  const dist = vals.map((v) => Math.abs(v - x));
  for (let i = 0; i < vals.length; i++) {
    if (i !== q.answer && dist[i] <= dist[q.answer] + 1e-12) {
      fail(`${where}: ${q.choices[i]} is as close as the marked ${q.choices[q.answer]} to ${x} (${q.choices.join(" | ")})`);
    }
  }
  if (!grade(q, { kind: "choice", index: q.answer }).right) fail(`${where}: the marked choice is graded wrong`);
  if (grade(q, { kind: "choice", index: (q.answer + 1) % q.choices.length }).right) fail(`${where}: a wrong choice is graded right`);
}

// ---------------------------------------------------------------------------
// The run

// The families themselves.
for (const f of FAMILIES) {
  if (!(PROB_SKILLS as readonly string[]).includes(f.skill)) fail(`${f.id}: skill ${f.skill} is not the engine's`);
  if (!CHECK[f.id]) fail(`${f.id}: no independent check`);
}
for (const s of PROB_SKILLS) {
  if (!SKILL_IDS.has(s)) fail(`${s} is not in skills.ts`);
  const fams = FAMILIES.filter((f) => f.skill === s);
  if (fams.length < 4) fail(`${s}: only ${fams.length} families`);
  if (!fams.some((f) => f.level === 1)) fail(`${s}: nothing at level 1`);
}
if (probabilityEngine.id !== "probability" || probabilityEngine.skills.join() !== PROB_SKILLS.join()) fail("engine id or skills");

const STYLES = [undefined, "optiver", "sig", "citadel"];
const LEVELS: (1 | 2 | 3)[] = [1, 2, 3];
const CHOICES = [4, 5, 0, undefined];
const SEEDS = [1, 2, 3];
const PER_SKILL = 200;

const seen = new Map<string, number>();
const kinds = { fraction: 0, decimal: 0, typed: 0 };
/** Questions per `${skill}.${tag}`. */
const kindSeen = new Map<string, number>();
function checkTag(q: Question, where: string) {
  if (typeof q.tag !== "string" || !KIND_TAG.test(q.tag)) return fail(`${where}: tag ${JSON.stringify(q.tag)} does not match KIND_TAG`);
  const id = `${q.skill}.${q.tag}`;
  if (!(id in PROBABILITY_KINDS)) fail(`${where}: kind ${id} is not named in kinds/probability.ts`);
  kindSeen.set(id, (kindSeen.get(id) ?? 0) + 1);
}
let checked = 0;
let slowest = 0;
let totalMs = 0;
const times_: number[] = [];

for (const [si, skill] of PROB_SKILLS.entries()) {
  for (const seed of SEEDS) {
    const r = rng(seed * 1000 + si);
    for (let i = 0; i < PER_SKILL; i++) {
      const o: EngineOptions = {
        skills: [skill],
        style: STYLES[i % 4],
        level: LEVELS[Math.floor(i / 4) % 3],
        choices: CHOICES[Math.floor(i / 12) % 4],
      };
      const t0 = performance.now();
      let made: { problem: Problem; question: Question };
      try {
        made = build(r, o);
      } catch (e) {
        fail(`${skill} seed ${seed} #${i}: threw ${(e as Error).stack}`);
        continue;
      }
      const ms = performance.now() - t0;
      if (checked > 50) {
        slowest = Math.max(slowest, ms);
        times_.push(ms);
      }
      totalMs += ms;
      const { problem: p, question: q } = made;
      const where = `${p.family}/${p.variant} seed ${seed} #${i} ${JSON.stringify(p.params)}`;
      checked++;
      seen.set(`${p.family}/${p.variant}`, (seen.get(`${p.family}/${p.variant}`) ?? 0) + 1);
      if (p.skill !== skill) fail(`${where}: asked for ${skill}, got ${p.skill}`);
      checkTag(q, where);
      if (q.tag !== p.tag) fail(`${where}: question tag ${q.tag} vs problem ${p.tag}`);
      for (const [k, v] of Object.entries(p.params)) if (!shows(p.prompt, v)) fail(`${where}: ${k} = ${v} is not in the prompt: ${p.prompt}`);
      let truth: R;
      try {
        truth = CHECK[p.family](p);
      } catch (e) {
        fail(`${where}: check threw ${(e as Error).message}`);
        continue;
      }
      if (!same(truth, { n: p.value.n, d: p.value.d })) {
        fail(`${where}: engine says ${p.value.n}/${p.value.d}, brute force says ${show(truth)}\n  ${p.prompt}`);
        continue;
      }
      if ((p.kind ?? "prob") === "prob" && (float(truth) <= 0 || float(truth) > 1)) fail(`${where}: a probability of ${show(truth)}`);
      simulate(p, truth, `${p.family}|${p.variant}|${JSON.stringify(p.params)}|${JSON.stringify(p.meta ?? {})}`);
      checkQuestion(q, p, truth, o, where);
      if (q.kind === "number") kinds.typed++;
      else if (q.choices.some((c) => c.includes("/"))) kinds.fraction++;
      else kinds.decimal++;
    }
  }
}

// Every family turns up, and the engine survives odd options.
for (const f of FAMILIES) {
  const n = [...seen.entries()].filter(([k]) => k.startsWith(`${f.id}/`)).reduce((t, [, c]) => t + c, 0);
  if (n < 10) fail(`${f.id}: only ${n} questions in the run`);
}
const odd: EngineOptions[] = [{}, { skills: ["math.add"] }, { level: 7 as 3 }, { choices: 1 }, { choices: 99 }, { choices: NaN }, { style: "nonsense" }, { skills: [] }];
for (const [k, o] of odd.entries()) {
  const r = rng(99 + k);
  for (let i = 0; i < 300; i++) {
    const q = probabilityEngine.make(r, i, o);
    if (!q || !q.prompt || !PROB_SKILLS.includes(q.skill as (typeof PROB_SKILLS)[number])) fail(`odd options ${JSON.stringify(o)}: ${JSON.stringify(q)}`);
    if (q.kind === "choice" && (q.answer < 0 || q.answer >= q.choices.length)) fail(`odd options ${JSON.stringify(o)}: answer out of range`);
    checkTag(q, `odd options ${JSON.stringify(o)} #${i}`);
  }
}
// The fallback, for when a family throws, is tagged too.
{
  const broken = { ...rng(1), next: () => { throw new Error("no randomness"); } };
  checkTag(probabilityEngine.make(broken, 0, {}), "the fallback");
}

// The answer's place gives nothing away: the choices are in order, so if the
// wrong ones fell evenly around it, always clicking a middle one would pay.
const placed: string[] = [];
for (const n of [2, 3, 4, 5, 6]) {
  const r = rng(700 + n);
  const places = { fraction: Array<number>(n).fill(0), decimal: Array<number>(n).fill(0) };
  const byFamily = new Map<string, number[]>();
  const total = 20_000;
  for (let i = 0; i < total; i++) {
    const { problem: p, question: q } = build(r, { choices: n, level: LEVELS[i % 3], style: STYLES[Math.floor(i / 3) % 4] });
    if (q.kind !== "choice") {
      fail(`${n} choices #${i}: got a ${q.kind} question`);
      continue;
    }
    const vals = q.choices.map(value);
    if (vals.length !== n || vals.some((v, k) => !Number.isFinite(v) || (k > 0 && v <= vals[k - 1]))) {
      fail(`${p.family}/${p.variant}, ${n} choices #${i}: want ${n} different ones in order, got ${q.choices.join(" | ")}`);
    }
    places[q.choices.some((c) => c.includes("/")) ? "fraction" : "decimal"][q.answer]++;
    const mine = byFamily.get(p.family) ?? Array<number>(n).fill(0);
    mine[q.answer]++;
    byFamily.set(p.family, mine);
  }
  // The counts the tests and drills use.
  if (n !== 4 && n !== 5) continue;
  for (const [kind, at] of Object.entries(places)) {
    const all = at.reduce((a, b) => a + b, 0);
    const shares = at.map((c) => c / all);
    placed.push(`${n} ${kind}s ${shares.map((x) => x.toFixed(2)).join(" ")}`);
    if (shares.some((x) => x < 0.6 / n || x > 1.5 / n)) fail(`${n} ${kind} choices: the answer's place is lopsided: ${shares.map((x) => x.toFixed(3)).join(" ")}`);
  }
  // What someone scores who knows each family's usual place and nothing else.
  const known = [...byFamily.values()].reduce((t, at) => t + Math.max(...at), 0) / total;
  placed.push(`${n} by family ${known.toFixed(2)}`);
  if (known > 1.5 / n) fail(`${n} choices: each family's usual place is right ${(100 * known).toFixed(0)}% of the time`);
}

// Every named kind turns up, and its name reads well in a stats table.
for (const [id, name] of Object.entries(PROBABILITY_KINDS)) {
  const skill = id.slice(0, id.lastIndexOf("."));
  const tag = id.slice(id.lastIndexOf(".") + 1);
  if (!(PROB_SKILLS as readonly string[]).includes(skill) || !KIND_TAG.test(tag)) fail(`kinds/probability.ts: bad id ${id}`);
  if (!name || name.length > 40 || name !== name.toLowerCase()) fail(`kinds/probability.ts: ${id} is named "${name}"`);
  if (!kindSeen.has(id)) fail(`kinds/probability.ts: ${id} never came up`);
}

console.log(`${FAMILIES.length} families, ${checked} questions checked against brute force or exact chains; ${simCount} simulated (${TRIALS.toLocaleString("en-US")} trials each)`);
console.log(`  choices: ${kinds.decimal} closest-decimal, ${kinds.fraction} fraction, ${kinds.typed} typed`);
console.log(`  answer's place: ${placed.join("; ")}`);
console.log(`  kinds: ${Object.keys(PROBABILITY_KINDS).length} named, ${kindSeen.size} seen, fewest ${Math.min(...kindSeen.values())} questions`);
times_.sort((a, b) => a - b);
const p99 = times_[Math.floor(times_.length * 0.99)] ?? 0;
console.log(`  make: ${(totalMs / Math.max(1, checked)).toFixed(3)} ms average, ${p99.toFixed(2)} ms at the 99th percentile, ${slowest.toFixed(2)} ms slowest (a busy machine or a GC pause shows up here)`);
for (const s of PROB_SKILLS) {
  const fams = FAMILIES.filter((f) => f.skill === s);
  console.log(`  ${s}: ${fams.length} families`);
  for (const f of fams) {
    const vs = [...seen.entries()].filter(([k]) => k.startsWith(`${f.id}/`)).map(([k, c]) => `${k.split("/")[1]} ${c}`);
    console.log(`     ${f.id.padEnd(16)} ${vs.join(", ")}`);
  }
}
if (p99 > 1) fail(`make took ${p99.toFixed(2)} ms at the 99th percentile`);
if (failures) {
  console.error(`${failures} failures`);
  process.exit(1);
}
console.log("ok");

import type { Engine, EngineOptions, Question, Rng } from "../questions.ts";

/* The probability engine: Optiver's Beat the Odds, and the dice, cards, Bayes,
 * expected value and Markov questions SIG, Jane Street and Citadel ask.
 *
 * Each skill has several families, and each family many variants with random
 * numbers. Every answer is worked out exactly, in fractions of BigInts, from
 * the same numbers the prompt shows; nothing is simulated or typed in by hand.
 * Distractors are the classic mistakes (the complement, forgetting order,
 * assuming independence, adding instead of multiplying, off by one) and then
 * near values. scripts/verify-trader-probability.mts checks every family
 * against brute force, and that the marked choice is the only closest one. */

// ---------------------------------------------------------------------------
// Exact fractions

export type Frac = { n: bigint; d: bigint };

const big = (x: number | bigint): bigint => (typeof x === "bigint" ? x : BigInt(x));
const B0 = BigInt(0);
const B1 = BigInt(1);
const B2 = BigInt(2);
const B10 = BigInt(10);

function gcd(a: bigint, b: bigint): bigint {
  let x = a < B0 ? -a : a;
  let y = b < B0 ? -b : b;
  while (y !== B0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function fr(n: number | bigint, d: number | bigint = 1): Frac {
  let N = big(n);
  let D = big(d);
  if (D === B0) throw new Error("fraction with a zero denominator");
  if (D < B0) {
    N = -N;
    D = -D;
  }
  const g = gcd(N, D);
  return g > B1 ? { n: N / g, d: D / g } : { n: N, d: D };
}

const add = (a: Frac, b: Frac) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Frac, b: Frac) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Frac, b: Frac) => fr(a.n * b.n, a.d * b.d);
const div = (a: Frac, b: Frac) => fr(a.n * b.d, a.d * b.n);
const pow = (a: Frac, k: number) => fr(a.n ** big(k), a.d ** big(k));
const one = fr(1);
const half = fr(1, 2);
const comp = (a: Frac) => sub(one, a);
const sumOf = (list: Frac[]) => list.reduce(add, fr(0));
const eq = (a: Frac, b: Frac) => a.n === b.n && a.d === b.d;
const cmp = (a: Frac, b: Frac) => {
  const x = a.n * b.d - b.n * a.d;
  return x > B0 ? 1 : x < B0 ? -1 : 0;
};
const maxF = (a: Frac, b: Frac) => (cmp(a, b) >= 0 ? a : b);

export function toNumber(a: Frac): number {
  const neg = a.n < B0;
  const n = neg ? -a.n : a.n;
  const whole = n / a.d;
  const rest = n % a.d;
  const x = Number(whole) + Number((rest * B10 ** BigInt(18)) / a.d) / 1e18;
  return neg ? -x : x;
}

function choose(n: number, k: number): bigint {
  if (k < 0 || k > n) return B0;
  const kk = Math.min(k, n - k);
  let out = B1;
  for (let i = 1; i <= kk; i++) out = (out * big(n - kk + i)) / big(i);
  return out;
}

function factorial(n: number): bigint {
  let out = B1;
  for (let i = 2; i <= n; i++) out *= big(i);
  return out;
}

/** Derangements of n things. */
function derangements(n: number): bigint {
  let a = B1; // d(0)
  let b = B0; // d(1)
  if (n === 0) return a;
  for (let i = 2; i <= n; i++) {
    const c = big(i - 1) * (a + b);
    a = b;
    b = c;
  }
  return b;
}

// ---------------------------------------------------------------------------
// Words

/** m / 10^dp, rounded half away from zero. */
function roundScaled(a: Frac, dp: number): bigint {
  const s = B10 ** big(dp);
  const neg = a.n < B0;
  const n = neg ? -a.n : a.n;
  const m = (B2 * n * s + a.d) / (B2 * a.d);
  return neg ? -m : m;
}

function fmtScaled(m: bigint, dp: number): string {
  const neg = m < B0;
  let s = (neg ? -m : m).toString();
  if (dp > 0) {
    s = s.padStart(dp + 1, "0");
    s = `${s.slice(0, s.length - dp)}.${s.slice(s.length - dp)}`;
  }
  return neg ? `−${s}` : s;
}

function fq(a: Frac): string {
  const neg = a.n < B0;
  const n = neg ? -a.n : a.n;
  const body = a.d === B1 ? `${n}` : `${n}/${a.d}`;
  return neg ? `−${body}` : body;
}

/** a as a terminating decimal of at most `max` places, or null. */
function exactDec(a: Frac, max = 6): string | null {
  for (let dp = 0; dp <= max; dp++) {
    const s = B10 ** big(dp);
    if ((a.n * s) % a.d === B0) return fmtScaled((a.n * s) / a.d, dp);
  }
  return null;
}

/** A decimal for an explanation: 4 significant figures, more for one that
 * would otherwise read as exactly 0 or 1. */
function approx(a: Frac): string {
  const x = Math.abs(toNumber(a));
  let dp = 3;
  if (x > 0 && x < 1) dp = Math.max(3, Math.ceil(-Math.log10(x)) + 3);
  for (; dp < 8; dp++) {
    const m = roundScaled(a, dp);
    const s = B10 ** big(dp);
    const looksExact = (m === s || m === -s || m === B0) && !(a.n === B0 || a.d === B1);
    if (!looksExact) break;
  }
  return fmtScaled(roundScaled(a, dp), dp);
}

/** The answer as an explanation states it: "7/8 = 0.875", "30/47 ≈ 0.638". */
function ans(a: Frac): string {
  if (a.d === B1) return fq(a);
  const e = exactDec(a, 4);
  if (e !== null) return a.d <= BigInt(64) ? `${fq(a)} = ${e}` : e;
  return a.d <= BigInt(10000) ? `${fq(a)} ≈ ${approx(a)}` : `≈ ${approx(a)}`;
}

/** A number for a sentence: exact if it is short, else about 3 places. */
function num(a: Frac): string {
  return exactDec(a, 3) ?? (a.d <= BigInt(100) ? fq(a) : approx(a));
}

/** The same for a probability, with its sign: "= 23/80", or "≈ 0.2461" where
 * num() had to round it. */
const eqNum = (p: Frac) => `${exactDec(p, 4) !== null || p.d <= BigInt(100) ? "=" : "≈"} ${num(p)}`;

/** A probability as a prompt shows it: 0.6, 0.15, or 1/3. */
const pShow = (p: Frac) => exactDec(p, 2) ?? fq(p);
/** The same, as a base of a power: (1/3), 0.6. */
const pBase = (p: Frac) => (exactDec(p, 2) !== null ? pShow(p) : `(${fq(p)})`);
/** What a params record keeps for it: the number as typed, or "1/3". */
const pParam = (p: Frac): number | string => {
  const e = exactDec(p, 2);
  return e !== null ? Number(e) : fq(p);
};

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n: number) => WORDS[n] ?? String(n);
const sup = (n: number) =>
  n === 1
    ? ""
    : String(n)
        .split("")
        .map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)])
        .join("");
const commas = (n: number | bigint) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function dice(k: number, N: number): string {
  const sided = N === 6 ? "" : `${N}-sided `;
  return k === 1 ? `a fair ${sided}die` : `${word(k)} fair ${sided}dice`;
}

const range = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);

// ---------------------------------------------------------------------------
// Families

type Kind = "prob" | "pos" | "real" | "int";
type Params = Record<string, number | string>;

type Made = {
  variant: string;
  /** Every number the prompt shows, as it shows it (a word like "three" counts
   * as 3). The checker reads these back out of the prompt. */
  params: Params;
  /** What the prompt says in words rather than numbers. */
  meta?: Params;
  prompt: string;
  explain: string;
  value: Frac;
  /** Classic mistakes, most telling first. */
  traps: Frac[];
  /** "prob" in (0, 1]; "pos" not negative; "real" any sign; "int" whole. */
  kind?: Kind;
  /** Offer the neighbours one place away (a rounding trap, 0.999 vs 1.000). */
  tight?: boolean;
  /** How far apart choices must be, as a share of the answer. Default 0.05. */
  spread?: number;
  /** Decimal places to start from. */
  dp?: number;
  /** The answer reads well as a fraction. */
  frac?: boolean;
};

export type Problem = Made & { family: string; skill: string; level: number; tag: string };

/** `id` is the skill's short name, a dot, then the family's own name
 * ("count.sum" in prob.count). That own name is the tag its questions carry,
 * which the stats keep for good: a family is never renamed, and a new one gets
 * a new name and a line in _lib/kinds/probability.ts. */
type Family = { id: string; skill: string; level: number; make: (r: Rng, lv: number) => Made };

/** A family's tag for the stats: its id without the skill's short name, in
 * kebab case ("count.sum" → "sum", "geom.first" → "first"). */
function tagOf(f: Family): string {
  const short = f.skill.slice(f.skill.indexOf(".") + 1);
  const rest = f.id.startsWith(`${short}.`) ? f.id.slice(short.length + 1) : f.id;
  return rest
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^A-Za-z0-9-]+/g, "-")
    .toLowerCase();
}

const byLevel = <T,>(lv: number, l1: T, l2: T, l3: T): T => (lv <= 1 ? l1 : lv === 2 ? l2 : l3);

// prob.count ----------------------------------------------------------------

const countDiffer: Family = {
  id: "count.differ",
  skill: "prob.count",
  level: 1,
  make(r, lv): Made {
    const k = byLevel(lv, 2, r.pick([2, 2, 3]), r.pick([3, 3, 4]));
    const N = k === 2 ? r.pick(lv === 1 ? [4, 6, 8] : [6, 8, 10, 12, 20]) : k === 3 ? r.pick(lv === 2 ? [4, 6] : [6, 8, 10]) : 6;
    let v = one;
    const terms: string[] = [];
    for (let i = 1; i < k; i++) {
      v = mul(v, fr(N - i, N));
      terms.push(`${N - i}/${N}`);
    }
    const pairs = (k * (k - 1)) / 2;
    const traps = [fr(choose(N, k), choose(N + k - 1, k)), comp(v)];
    if (k === 2) traps.push(fr(N * N - 1, N * N), fr(1, N));
    else traps.push(pow(fr(N - 1, N), pairs), pow(fr(N - 1, N), k - 1), comp(fr(pairs, N)));
    const params: Params = { dice: k };
    if (N !== 6) params.sides = N;
    return {
      variant: "differ",
      params,
      prompt: `${dice(k, N)} are rolled. what is the probability that ${k === 2 ? "they show different numbers" : `all ${word(k)} show different numbers`}?`,
      explain:
        k === 2
          ? `whatever the first shows, the second misses it with chance ${ans(v)}. counting unordered pairs as equally likely is the trap.`
          : `each die must miss all the ones before it: ${terms.join(" × ")} = ${ans(v)}.`,
      value: v,
      traps,
      frac: true,
    };
  },
};

const countSum: Family = {
  id: "count.sum",
  skill: "prob.count",
  level: 1,
  make(r, lv): Made {
    if (lv >= 2 && r.chance(lv === 3 ? 0.35 : 0.15)) {
      const s = r.int(5, 12);
      let ways = 0;
      let multisets = 0;
      for (let a = 1; a <= 6; a++)
        for (let b = 1; b <= 6; b++)
          for (let c = 1; c <= 6; c++) {
            if (a + b + c !== s) continue;
            ways++;
            if (a <= b && b <= c) multisets++;
          }
      const v = fr(ways, 216);
      const over = s >= 9 ? `, minus 3 × C(${s - 7}, 2) = ${3 * Number(choose(s - 7, 2))} with a die over 6` : "";
      return {
        variant: "three",
        params: { dice: 3, s },
        prompt: `three fair dice are rolled. what is the probability that they add up to exactly ${s}?`,
        explain: `ordered triples: stars and bars gives C(${s - 1}, 2) = ${choose(s - 1, 2)}${over}, so ${ways}/216 = ${ans(v)}.`,
        value: v,
        traps: [fr(1, 16), fr(multisets, 56), fr(multisets, 216), fr(choose(s - 1, 2), 216)],
        frac: true,
      };
    }
    const N = byLevel(lv, 6, r.pick([6, 6, 8]), r.pick([6, 8, 4]));
    const cnt = (s: number) => (s < 2 || s > 2 * N ? 0 : N - Math.abs(s - (N + 1)));
    const type = r.pick(["pair", "atMost", "atLeast", "prime", "mult"]);
    const params: Params = {};
    if (N !== 6) params.sides = N;
    let S: number[] = [];
    let desc = "";
    let shifted: number[][] = [];
    if (type === "pair") {
      const a = r.int(2, 2 * N - 1);
      const b = r.int(a + 1, 2 * N);
      S = [a, b];
      desc = `${a} or ${b}`;
      params.a = a;
      params.b = b;
    } else if (type === "atMost") {
      const k = r.int(3, N + 2);
      S = range(2, k);
      desc = `at most ${k}`;
      params.k = k;
      shifted = [range(2, k - 1), range(2, k + 1)];
    } else if (type === "atLeast") {
      const k = r.int(N + 2, 2 * N - 1);
      S = range(k, 2 * N);
      desc = `at least ${k}`;
      params.k = k;
      shifted = [range(k + 1, 2 * N), range(k - 1, 2 * N)];
    } else if (type === "prime") {
      S = range(2, 2 * N).filter((s) => range(2, s - 1).every((d) => s % d !== 0));
      desc = "a prime number";
    } else {
      const m = r.pick([3, 4, 5]);
      S = range(2, 2 * N).filter((s) => s % m === 0);
      desc = `a multiple of ${m}`;
      params.m = m;
    }
    const count = S.reduce((t, s) => t + cnt(s), 0);
    let unordered = 0;
    for (let a = 1; a <= N; a++) for (let b = a; b <= N; b++) if (S.includes(a + b)) unordered++;
    const v = fr(count, N * N);
    const traps = [
      fr(S.length, 2 * N - 1),
      fr(unordered, N * N),
      fr(unordered, (N * (N + 1)) / 2),
      comp(v),
      ...shifted.map((T) => fr(T.reduce((t, s) => t + cnt(s), 0), N * N)),
    ];
    const how =
      S.length <= 4
        ? `ordered ways: ${S.map((s) => `${cnt(s)} for ${s}`).join(", ")}`
        : `the sums ${S.join(", ")} come up ${S.map(cnt).join(" + ")} = ${count} ways`;
    return {
      variant: "two",
      params,
      meta: { type },
      prompt: `${dice(2, N)} are rolled. what is the probability that the sum is ${desc}?`,
      explain: `${how}, out of ${N * N}: ${ans(v)}. the sums themselves are not equally likely.`,
      value: v,
      traps,
      frac: true,
    };
  },
};

const countCoins: Family = {
  id: "count.coins",
  skill: "prob.count",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["same", "mixed"], ["same", "mixed", "noHH"], ["noHH", "run3", "mixed"]));
    const n = variant === "same" || variant === "mixed" ? r.int(lv === 1 ? 3 : 4, lv === 1 ? 5 : 8) : r.int(4, 8);
    const all = 2 ** n;
    const head = `a fair coin is flipped ${n} times.`;
    if (variant === "same") {
      const v = fr(2, all);
      return {
        variant,
        params: { n },
        prompt: `${head} what is the probability that all ${n} flips land the same way (all heads or all tails)?`,
        explain: `only all heads and all tails work: 2/${all} = ${ans(v)}.`,
        value: v,
        traps: [fr(1, all), fr(2, n + 1), fr(4, all), comp(v)],
        frac: true,
      };
    }
    if (variant === "mixed") {
      const v = comp(fr(2, all));
      return {
        variant,
        params: { n },
        prompt: `${head} what is the probability of getting at least one head and at least one tail?`,
        explain: `the only failures are all heads and all tails: 1 − 2/${all} = ${ans(v)}.`,
        value: v,
        traps: [fr(2, all), comp(fr(1, all)), fr(n - 1, n + 1), comp(fr(4, all))],
        frac: true,
      };
    }
    if (variant === "noHH") {
      let a = 1;
      let b = 2;
      for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
      const v = fr(b, all);
      return {
        variant,
        params: { n },
        prompt: `${head} what is the probability that no two heads come up in a row?`,
        explain: `strings with no HH end in T or TH, so they follow fibonacci (2, 3, 5, 8, 13, …): ${b} of ${all}, so ${ans(v)}.`,
        value: v,
        traps: [pow(fr(3, 4), n - 1), comp(fr(n - 1, 4)), fr(n + 1, all), comp(v)],
        frac: true,
      };
    }
    const t = [1, 2, 4];
    for (let i = 3; i <= n; i++) t.push(t[i - 1] + t[i - 2] + t[i - 3]);
    const v = comp(fr(t[n], all));
    return {
      variant: "run3",
      params: { n },
      prompt: `${head} what is the probability of a run of at least three heads in a row somewhere?`,
      explain: `count strings with no HHH: a(n) = a(n−1) + a(n−2) + a(n−3) (2, 4, 7, 13, 24, …): ${t[n]} of ${all}, so 1 − ${t[n]}/${all} = ${ans(v)}.`,
      value: v,
      traps: [fr(n - 2, 8), comp(pow(fr(7, 8), n - 2)), fr(1, 8), comp(v)],
      frac: true,
    };
  },
};

const countMax: Family = {
  id: "count.max",
  skill: "prob.count",
  level: 1,
  make(r, lv): Made {
    const n = lv === 1 ? 2 : r.pick([2, 3]);
    const N = lv === 3 ? r.pick([6, 8]) : 6;
    const variant = r.pick(["max", "min", "atLeast"]);
    const all = N ** n;
    const params: Params = { dice: n };
    if (N !== 6) params.sides = N;
    const head = `${dice(n, N)} are rolled.`;
    if (variant === "max") {
      const k = r.int(2, N);
      params.k = k;
      const v = fr(k ** n - (k - 1) ** n, all);
      return {
        variant,
        params,
        prompt: `${head} what is the probability that the highest number showing is exactly ${k}?`,
        explain: `P(all ≤ ${k}) − P(all ≤ ${k - 1}) = (${k}/${N})${sup(n)} − (${k - 1}/${N})${sup(n)} = ${ans(v)}.`,
        value: v,
        traps: [fr(k ** n, all), fr(n * (k - 1) ** (n - 1), all), fr(1, N), fr((k - 1) ** n, all)],
        frac: true,
      };
    }
    if (variant === "min") {
      const k = r.int(1, N - 1);
      params.k = k;
      const v = fr((N - k + 1) ** n - (N - k) ** n, all);
      return {
        variant,
        params,
        prompt: `${head} what is the probability that the lowest number showing is exactly ${k}?`,
        explain: `P(all ≥ ${k}) − P(all ≥ ${k + 1}) = (${N - k + 1}/${N})${sup(n)} − (${N - k}/${N})${sup(n)} = ${ans(v)}.`,
        value: v,
        traps: [fr((N - k + 1) ** n, all), fr(n * (N - k) ** (n - 1), all), fr(1, N), fr((N - k) ** n, all)],
        frac: true,
      };
    }
    const k = r.int(3, N - 1);
    params.k = k;
    const v = comp(fr((k - 1) ** n, all));
    return {
      variant: "atLeast",
      params,
      prompt: `${head} what is the probability that at least one die shows ${k} or more?`,
      explain: `1 − P(every die below ${k}) = 1 − (${k - 1}/${N})${sup(n)} = ${ans(v)}.`,
      value: v,
      traps: [fr(n * (N - k + 1), N), fr((N - k + 1) ** n, all), comp(fr(k ** n, all)), fr((k - 1) ** n, all)],
      frac: true,
    };
  },
};

const countProduct: Family = {
  id: "count.product",
  skill: "prob.count",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(lv === 1 ? ["odd", "div"] : ["div", "div", "square", "odd"]);
    const count = (f: (a: number, b: number) => boolean) => {
      let c = 0;
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (f(a, b)) c++;
      return c;
    };
    const head = "two fair dice are rolled and the two numbers multiplied.";
    if (variant === "odd") {
      const v = fr(count((a, b) => (a * b) % 2 === 1), 36);
      return {
        variant,
        params: {},
        prompt: `${head} what is the probability that the product is odd?`,
        explain: `the product is odd only if both dice are odd: (1/2)² = ${ans(v)}.`,
        value: v,
        traps: [half, fr(3, 4), fr(2, 7), fr(1, 3)],
        frac: true,
      };
    }
    if (variant === "square") {
      const isSquare = (x: number) => Math.round(Math.sqrt(x)) ** 2 === x;
      const c = count((a, b) => isSquare(a * b));
      let unordered = 0;
      const extra: string[] = [];
      for (let a = 1; a <= 6; a++)
        for (let b = 1; b <= 6; b++) {
          if (!isSquare(a * b)) continue;
          if (a <= b) unordered++;
          if (a !== b) extra.push(`(${a}, ${b})`);
        }
      const v = fr(c, 36);
      return {
        variant,
        params: {},
        prompt: `${head} what is the probability that the product is a perfect square?`,
        explain: `the 6 doubles, plus ${extra.join(" and ")}: ${c}/36 = ${ans(v)}.`,
        value: v,
        traps: [fr(6, 36), fr(unordered, 36), fr(unordered, 21), fr(c, 21)],
        frac: true,
      };
    }
    const m = r.pick(lv === 1 ? [2, 3, 5] : [3, 4, 5, 6, 4, 6]);
    const c = count((a, b) => (a * b) % m === 0);
    const v = fr(c, 36);
    const fl = Math.floor(6 / m);
    let explain: string;
    if (m === 4) {
      const oddOdd = count((a, b) => a % 2 === 1 && b % 2 === 1);
      const oddTwo = count((a, b) => (a % 2 === 1 && (b === 2 || b === 6)) || (b % 2 === 1 && (a === 2 || a === 6)));
      explain = `it needs two factors of 2. it misses when both dice are odd (${oddOdd} ways) or one is odd and the other is 2 or 6 (${oddTwo} ways): 1 − ${oddOdd + oddTwo}/36 = ${ans(v)}.`;
    } else if (m === 6) {
      const no2 = count((a, b) => a % 2 === 1 && b % 2 === 1);
      const no3 = count((a, b) => a % 3 !== 0 && b % 3 !== 0);
      const neither = count((a, b) => a * b % 2 === 1 && a % 3 !== 0 && b % 3 !== 0);
      explain = `it needs a factor 2 and a factor 3: 1 − P(no 2) − P(no 3) + P(neither) = 1 − ${no2}/36 − ${no3}/36 + ${neither}/36 = ${ans(v)}.`;
    } else {
      explain = `it is a multiple of ${m} unless neither die is: 1 − (${6 - fl}/6)² = ${ans(v)}.`;
    }
    return {
      variant: "div",
      params: { m },
      prompt: `${head} what is the probability that the product is a multiple of ${m}?`,
      explain,
      value: v,
      traps: [comp(pow(fr(6 - fl, 6), 2)), fr(1, m), fr(2 * fl, 6), pow(fr(fl, 6), 2)],
      frac: true,
    };
  },
};

// prob.comb -----------------------------------------------------------------

const RANKS: [string, string][] = [
  ["aces", "an ace"],
  ["kings", "a king"],
  ["queens", "a queen"],
  ["jacks", "a jack"],
  ["sevens", "a seven"],
];

const FIRSTS = [
  { id: "ace-king", a: "the first ace", b: "the first king", na: 4, nb: 4 },
  { id: "ace-face", a: "the first ace", b: "the first jack, queen or king", na: 4, nb: 12 },
  { id: "spade-king", a: "the ace of spades", b: "the first king", na: 1, nb: 4 },
  { id: "ace-low", a: "the first ace", b: "the first 2 or 3", na: 4, nb: 8 },
  { id: "queen-ace", a: "the queen of hearts", b: "the first ace", na: 1, nb: 4 },
  { id: "ten-face", a: "the first 10", b: "the first jack, queen or king", na: 4, nb: 12 },
];

const combTwo: Family = {
  id: "comb.two",
  skill: "prob.comb",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(
      byLevel(
        lv,
        ["bothRank", "sameSuit", "redBlack"],
        ["bothRank", "faces", "sameSuit", "pair", "atLeastOne", "redBlack"],
        ["faces", "pair", "atLeastOne", "first", "first"],
      ),
    );
    const head = "two cards are dealt from a shuffled 52-card deck.";
    const params: Params = { deck: 52 };
    const q = (v: Frac, prompt: string, explain: string, traps: Frac[], meta?: Params): Made => ({
      variant,
      params,
      meta,
      prompt: `${head} what is the probability that ${prompt}?`,
      explain,
      value: v,
      traps,
      frac: true,
    });
    const [plural, single] = r.pick(RANKS);
    switch (variant) {
      case "bothRank": {
        const v = fr(4 * 3, 52 * 51);
        return q(v, `both are ${plural}`, `4/52 × 3/51 = ${ans(v)}.`, [fr(1, 169), fr(8, 52), fr(12, 52 * 52), fr(16, 52 * 51)], { rank: plural });
      }
      case "faces": {
        const v = fr(12 * 11, 52 * 51);
        return q(v, "both are face cards (jack, queen or king)", `12/52 × 11/51 = ${ans(v)}.`, [
          pow(fr(12, 52), 2),
          fr(24, 52),
          fr(132, 52 * 52),
          fr(12 * 12, 52 * 51),
        ]);
      }
      case "sameSuit": {
        const v = fr(12, 51);
        return q(v, "they are the same suit", `whatever the first card is, 12 of the other 51 share its suit: ${ans(v)}.`, [
          fr(1, 4),
          fr(13 * 12, 52 * 51),
          fr(12, 52),
          fr(13, 51),
        ]);
      }
      case "pair": {
        const v = fr(3, 51);
        return q(v, "they have the same rank (a pair)", `3 of the other 51 cards match the first card's rank: ${ans(v)}.`, [
          fr(1, 13),
          fr(12, 52 * 51),
          fr(3, 52),
          fr(4, 51),
        ]);
      }
      case "redBlack": {
        const v = fr(26, 51);
        return q(v, "one is red and the other black", `whatever the first card is, 26 of the other 51 are the other colour: ${ans(v)}.`, [
          half,
          fr(13, 51),
          fr(25, 51),
          fr(1, 4),
        ]);
      }
      case "atLeastOne": {
        const v = comp(fr(48 * 47, 52 * 51));
        return q(v, `at least one of them is ${single}`, `1 − P(neither) = 1 − 48/52 × 47/51 = ${ans(v)}.`, [
          fr(8, 52),
          comp(pow(fr(12, 13), 2)),
          fr(12, 52 * 51),
          fr(1, 13),
        ], { rank: plural });
      }
      default: {
        const f = r.pick(FIRSTS);
        const v = fr(f.na, f.na + f.nb);
        const traps = [fr(f.na, 52), half, fr(f.nb, f.na + f.nb)];
        if (f.na < f.nb) traps.splice(1, 0, fr(f.na, f.nb));
        return {
          variant: "first",
          params,
          meta: { pair: f.id },
          prompt: `a shuffled 52-card deck is dealt out one card at a time. what is the probability that ${f.a} comes before ${f.b}?`,
          explain: `only the ${f.na + f.nb} cards of either kind matter, and each is equally likely to be the first of them: ${f.na}/${f.na + f.nb} = ${ans(v)}.`,
          value: v,
          traps,
          frac: true,
        };
      }
    }
  },
};

const combHand: Family = {
  id: "comb.hand",
  skill: "prob.comb",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["red", "noAce"], ["noAce", "oneAce", "suits3", "red"], ["oneAce", "suits3", "suits4", "pair5"]));
    const k = variant === "suits3" ? 3 : variant === "suits4" ? 4 : variant === "pair5" ? 5 : variant === "oneAce" ? r.int(3, 5) : r.int(2, lv === 1 ? 4 : 5);
    const head = `${word(k)} cards are dealt from a shuffled 52-card deck.`;
    const params: Params = { deck: 52, cards: k };
    const run = (top: number, count: number) => range(0, count - 1).map((i) => `${top - i}/${52 - i}`).join(" × ");
    const q = (v: Frac, what: string, explain: string, traps: Frac[]): Made => ({
      variant,
      params,
      prompt: `${head} what is the probability that ${what}?`,
      explain,
      value: v,
      traps,
      frac: true,
    });
    switch (variant) {
      case "red": {
        const v = fr(choose(26, k), choose(52, k));
        return q(v, k === 2 ? "both are red" : `all ${word(k)} are red`, `${run(26, k)} = ${ans(v)}.`, [pow(half, k), mul(fr(2), v), comp(v), pow(half, k - 1)]);
      }
      case "noAce": {
        const v = fr(choose(48, k), choose(52, k));
        return q(v, k === 2 ? "neither is an ace" : "none of them is an ace", `${run(48, k)} = ${ans(v)}.`, [pow(fr(12, 13), k), comp(fr(4 * k, 52)), comp(v)]);
      }
      case "oneAce": {
        const ways = big(4) * choose(48, k - 1);
        const v = fr(ways, choose(52, k));
        return q(v, "exactly one of them is an ace", `4 × C(48, ${k - 1}) / C(52, ${k}) = ${commas(ways)}/${commas(choose(52, k))} = ${ans(v)}.`, [
          mul(fr(k), mul(fr(1, 13), pow(fr(12, 13), k - 1))),
          div(v, fr(k)),
          fr(4, 52),
          comp(fr(choose(48, k), choose(52, k))),
        ]);
      }
      case "suits3": {
        const v = fr(39 * 26, 51 * 50);
        return q(v, "all three are different suits", `the 2nd card must miss the 1st suit (39/51), the 3rd both (26/50): ${ans(v)}.`, [
          fr(3, 8),
          fr(39, 51),
          fr(1, 16),
          comp(v),
        ]);
      }
      case "suits4": {
        const v = fr(39 * 26 * 13, 51 * 50 * 49);
        return q(v, "there is one card of each suit", `39/51 × 26/50 × 13/49 = ${ans(v)}.`, [fr(3, 32), fr(1, 64), fr(39 * 26, 51 * 50), fr(1, 4)]);
      }
      default: {
        const v = comp(fr(48 * 44 * 40 * 36, 51 * 50 * 49 * 48));
        return q(v, "at least two of them have the same rank", `1 − P(five different ranks) = 1 − 48/51 × 44/50 × 40/49 × 36/48 = ${ans(v)}.`, [
          comp(v),
          fr(30, 51),
          comp(pow(fr(48, 51), 10)),
          fr(1, 13),
        ]);
      }
    }
  },
};

const combPeople: Family = {
  id: "comb.people",
  skill: "prob.comb",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["line", "committee"], ["line", "table", "committee", "between"], ["table", "between", "hyper", "committee"]));
    if (variant === "line" || variant === "between") {
      const n = r.int(4, 8);
      const head = `${n} people, ann and bo among them, line up in a random order. what is the probability that`;
      if (variant === "line") {
        const v = fr(2, n);
        return {
          variant,
          params: { n },
          prompt: `${head} ann and bo stand next to each other?`,
          explain: `glue ann and bo into one block: 2 × ${n - 1}! of the ${n}! orders, so 2/${n} = ${ans(v)}.`,
          value: v,
          traps: [fr(1, n), fr(2, n - 1), fr(1, n - 1), fr(2, n + 1)],
          frac: true,
        };
      }
      const v = fr(2 * (n - 2), n * (n - 1));
      return {
        variant,
        params: { n },
        prompt: `${head} exactly one person stands between ann and bo?`,
        explain: `${n - 2} pairs of spots are two apart, times 2 orders, out of ${n} × ${n - 1} ordered spots for ann and bo: ${ans(v)}.`,
        value: v,
        traps: [fr(2, n), fr(1, n), fr(n - 2, n * (n - 1)), fr(2, n - 1)],
        frac: true,
      };
    }
    if (variant === "table") {
      const n = r.int(4, 9);
      const v = fr(2, n - 1);
      return {
        variant,
        params: { n },
        prompt: `${n} people, ann and bo among them, sit in random seats around a round table. what is the probability that ann and bo sit next to each other?`,
        explain: `seat ann first; bo gets one of the other ${n - 1} seats, 2 of them beside ann: ${ans(v)}.`,
        value: v,
        traps: [fr(2, n), fr(1, n - 1), fr(1, n), fr(2, n - 2)],
        frac: true,
      };
    }
    if (variant === "committee") {
      const n = r.int(6, 12);
      const k = r.int(2, Math.floor(n / 2) + 1);
      const v = fr(k * (k - 1), n * (n - 1));
      return {
        variant,
        params: { n, k },
        prompt: `a committee of ${k} is chosen at random from ${n} people. what is the probability that both ann and bo are on it?`,
        explain: `${k}/${n} × ${k - 1}/${n - 1} = ${ans(v)}.`,
        value: v,
        traps: [pow(fr(k, n), 2), fr(k, n), fr(k * (k - 1), n * n), fr(2 * k, n)],
        frac: true,
      };
    }
    const m = r.int(4, 8);
    const w = r.int(3, 7);
    const k = r.int(3, 5);
    const j = r.int(1, Math.min(k - 1, w));
    const T = m + w;
    const ways = choose(w, j) * choose(m, k - j);
    const v = fr(ways, choose(T, k));
    return {
      variant: "hyper",
      params: { m, w, k, j },
      prompt: `a team of ${k} is picked at random from ${m} men and ${w} women. what is the probability that it has exactly ${j} ${plural(j, "woman", "women")}?`,
      explain: `C(${w}, ${j}) × C(${m}, ${k - j}) / C(${T}, ${k}) = ${ways}/${choose(T, k)} = ${ans(v)}.`,
      value: v,
      traps: [
        mul(fr(choose(k, j)), mul(pow(fr(w, T), j), pow(fr(m, T), k - j))),
        fr(w, T),
        fr(1, k + 1),
        fr(choose(w, j), choose(T, k)),
      ],
      frac: true,
    };
  },
};

const combBoxes: Family = {
  id: "comb.boxes",
  skill: "prob.comb",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["days"], ["days", "derange"], ["surject", "derange", "oneHat"]));
    if (variant === "days") {
      const month = r.chance(0.4);
      const D = month ? 12 : 7;
      const k = month ? r.int(3, 6) : r.int(2, 5);
      let v = one;
      const terms: string[] = [];
      for (let i = 0; i < k; i++) {
        v = mul(v, fr(D - i, D));
        terms.push(`${D - i}/${D}`);
      }
      const pairs = (k * (k - 1)) / 2;
      return {
        variant: month ? "month" : "week",
        params: month ? { k, D } : { k },
        prompt: month
          ? `${k} people each have a birthday in a random one of the 12 months, independently. what is the probability that no two of them share a month?`
          : `${k} people were each born on a random day of the week, independently. what is the probability that no two of them share a day?`,
        explain: `${terms.join(" × ")} = ${ans(v)}.`,
        value: v,
        traps: [comp(fr(pairs, D)), pow(fr(D - 1, D), pairs), fr(choose(D, k), choose(D + k - 1, k)), comp(v)],
        frac: true,
      };
    }
    if (variant === "surject") {
      const n = r.int(2, 4);
      const k = r.int(n + 1, Math.min(7, n + 3));
      let good = B0;
      const parts: string[] = [];
      for (let i = 0; i <= n; i++) {
        const term = choose(n, i) * big(n - i) ** big(k);
        good += i % 2 === 0 ? term : -term;
        if (i >= 1 && i < n) parts.push(`${i % 2 === 1 ? "−" : "+"} ${choose(n, i)}·(${n - i}/${n})${sup(k)}`);
      }
      const v = fr(good, big(n) ** big(k));
      return {
        variant,
        params: { n, k },
        prompt: `${k} balls are dropped into ${n} boxes, each ball into a random box. what is the probability that no box is left empty?`,
        explain: `inclusion–exclusion on the empty boxes: 1 ${parts.join(" ")} = ${ans(v)}.`,
        value: v,
        traps: [
          comp(fr(big(n) * big(n - 1) ** big(k), big(n) ** big(k))),
          fr(choose(k - 1, n - 1), choose(k + n - 1, n - 1)),
          comp(v),
          fr(factorial(n), big(n) ** big(n)),
        ],
        frac: true,
      };
    }
    const n = r.int(3, 7);
    const head = `${n} people put their hats in a pile and each takes one back at random. what is the probability that`;
    if (variant === "derange") {
      const v = fr(derangements(n), factorial(n));
      return {
        variant,
        params: { n },
        prompt: `${head} nobody gets their own hat back?`,
        explain: `derangements, d(n) = (n − 1)(d(n − 1) + d(n − 2)): ${derangements(n)} of ${n}! = ${factorial(n)}, so ${ans(v)} (it tends to 1/e ≈ 0.368).`,
        value: v,
        traps: [pow(fr(n - 1, n), n), fr(1, n), comp(v), fr(3679, 10000)],
        frac: true,
      };
    }
    const ways = big(n) * derangements(n - 1);
    const v = fr(ways, factorial(n));
    return {
      variant: "oneHat",
      params: { n },
      prompt: `${head} exactly one person gets their own hat back?`,
      explain: `pick who gets theirs (${n} ways); the other ${n - 1} all miss (${derangements(n - 1)} ${derangements(n - 1) === B1 ? "way" : "ways"}): ${commas(ways)}/${commas(factorial(n))} = ${ans(v)}.`,
      value: v,
      traps: [pow(fr(n - 1, n), n - 1), fr(1, n), fr(derangements(n), factorial(n)), fr(1, 2)],
      frac: true,
    };
  },
};

// prob.cond -----------------------------------------------------------------

const condTest: Family = {
  id: "cond.test",
  skill: "prob.cond",
  level: 1,
  make(r, lv): Made {
    const variant = byLevel(lv, "pos", r.pick(["pos", "pos", "neg"]), r.pick(["pos", "twice", "twice", "neg"]));
    const prior = variant === "neg" ? r.pick([10, 20]) : byLevel(lv, r.pick([10, 20]), r.pick([1, 2, 5]), r.pick([0.5, 1, 2]));
    const sens = variant === "neg" ? r.pick([80, 90]) : byLevel(lv, r.pick([80, 90]), r.pick([90, 95, 99]), r.pick([90, 95, 99]));
    const fp = byLevel(lv, r.pick([10, 20]), r.pick([2, 5, 10]), r.pick([1, 2, 5]));
    const pr = fr(Math.round(prior * 10), 1000);
    const s = fr(sens, 100);
    const f = fr(fp, 100);
    const head = `${prior}% of people have a disease. a test catches it in ${sens}% of people who have it, and wrongly flags ${fp}% of people who don't.`;
    const sick = Math.round(prior * 1000);
    const well = 100000 - sick;
    const tp = (sick * sens) / 100;
    const fpc = (well * fp) / 100;
    const posV = div(mul(pr, s), add(mul(pr, s), mul(comp(pr), f)));
    if (variant === "pos") {
      return {
        variant,
        params: { prior, sens, fp },
        prompt: `${head} a random person tests positive. what is the probability that they have the disease?`,
        explain: `out of 100,000 people: ${commas(sick)} sick, ${commas(tp)} of them test positive; ${commas(well)} well, ${commas(fpc)} false positives. ${commas(tp)}/(${commas(tp)} + ${commas(fpc)}) = ${ans(posV)}.`,
        value: posV,
        traps: [s, comp(f), mul(pr, s), div(mul(pr, s), add(mul(pr, s), f)), pr],
      };
    }
    if (variant === "neg") {
      const v = div(mul(pr, comp(s)), add(mul(pr, comp(s)), mul(comp(pr), comp(f))));
      const fn = sick - tp;
      const tn = well - fpc;
      return {
        variant,
        params: { prior, sens, fp },
        prompt: `${head} a random person tests negative. what is the probability that they have the disease anyway?`,
        explain: `out of 100,000 people: ${commas(fn)} sick people test negative, and ${commas(tn)} well people do. ${commas(fn)}/(${commas(fn)} + ${commas(tn)}) = ${ans(v)}.`,
        value: v,
        traps: [comp(s), f, mul(pr, comp(s)), pr, posV],
      };
    }
    const v = div(mul(pr, pow(s, 2)), add(mul(pr, pow(s, 2)), mul(comp(pr), pow(f, 2))));
    const odds = div(pr, comp(pr));
    return {
      variant: "twice",
      params: { prior, sens, fp },
      prompt: `${head} a random person takes the test twice (independent results, given whether they are sick) and tests positive both times. what is the probability that they have the disease?`,
      explain: `prior odds ${fq(odds)}, times the likelihood ratio (${sens}/${fp})² for two positives, gives odds ${num(mul(odds, pow(fr(sens, fp), 2)))}: probability ${ans(v)}.`,
      value: v,
      traps: [posV, s, mul(pr, pow(s, 2)), pow(posV, 2)],
    };
  },
};

const FAILURES = [
  {
    thing: "car",
    rule: "breaks down",
    did: "broke down",
    when: "this year",
    now: ["its engine fails", "its gearbox fails", "its battery dies"],
    each: ["the engine fails", "the gearbox fails", "the battery dies"],
    past: ["the engine failed", "the gearbox failed", "the battery died"],
    not: ["the engine did not fail", "the gearbox did not fail", "the battery did not die"],
  },
  {
    thing: "machine",
    rule: "stops",
    did: "stopped",
    when: "today",
    now: ["its motor burns out", "its belt snaps", "its fuse blows"],
    each: ["the motor burns out", "the belt snaps", "the fuse blows"],
    past: ["the motor burned out", "the belt snapped", "the fuse blew"],
    not: ["the motor did not burn out", "the belt did not snap", "the fuse did not blow"],
  },
  {
    thing: "flight",
    rule: "is delayed",
    did: "was delayed",
    when: "today",
    now: ["the crew is late", "the weather is bad", "a part is faulty"],
    each: ["the crew is late", "the weather is bad", "a part is faulty"],
    past: ["the crew was late", "the weather was bad", "a part was faulty"],
    not: ["the crew was not late", "the weather was not bad", "no part was faulty"],
  },
];

const condBreakdown: Family = {
  id: "cond.breakdown",
  skill: "prob.cond",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["given"], ["given", "only", "both"], ["three", "only", "both", "given"]));
    const fw = r.pick(FAILURES);
    const pool = r.shuffle([0.05, 0.1, 0.15, 0.2, 0.25, 0.3]);
    const n = variant === "three" ? 3 : 2;
    const ps = pool.slice(0, n).map((x) => fr(Math.round(x * 100), 100));
    const [a, b] = ps;
    const P = comp(ps.reduce((t, p) => mul(t, comp(p)), one));
    const list = n === 3 ? `${fw.now[0]}, ${fw.now[1]} or ${fw.now[2]} (or more than one)` : `${fw.now[0]} or ${fw.now[1]} (or both)`;
    const chances = ps.map((p, i) => `${fw.each[i]} with probability ${pShow(p)}`);
    const each = n === 3 ? `${chances[0]}, ${chances[1]} and ${chances[2]}` : `${chances[0]} and ${chances[1]}`;
    // "exactly when": the answer needs these to be the only causes, and a bare
    // "if" leaves room for others.
    const head = `a ${fw.thing} ${fw.rule} exactly when ${list}. ${fw.when}, ${each}, independently. the ${fw.thing} ${fw.did} ${fw.when}.`;
    const params: Params = { a: pParam(a), b: pParam(b) };
    if (n === 3) params.c = pParam(ps[2]);
    const broke = `P(the ${fw.thing} ${fw.did}) = 1 − ${ps.map((p) => pShow(comp(p))).join(" × ")} ${eqNum(P)}`;
    const meta = { thing: fw.thing };
    if (variant === "given" || variant === "three") {
      const v = div(b, P);
      const traps = [b, div(b, add(a, b)), div(mul(b, comp(a)), P), div(a, P)];
      if (n === 3) traps.splice(1, 1, div(b, sumOf(ps)), div(b, comp(mul(comp(a), comp(b)))));
      return {
        variant,
        params,
        meta,
        prompt: `${head} what is the probability that ${fw.past[1]}?`,
        explain: `${broke}, and that covers every case where ${fw.past[1]}: ${pShow(b)} ÷ ${num(P)} = ${ans(v)}. the causes can overlap, so not ${pShow(b)}/(${ps.map(pShow).join(" + ")}).`,
        value: v,
        traps,
      };
    }
    if (variant === "only") {
      const v = div(mul(b, comp(a)), P);
      return {
        variant,
        params,
        meta,
        prompt: `${head} what is the probability that ${fw.past[1]} and ${fw.not[0]}?`,
        explain: `${broke}; that case alone is ${pShow(b)} × ${pShow(comp(a))} = ${num(mul(b, comp(a)))}, so ${ans(v)}.`,
        value: v,
        traps: [div(b, P), mul(b, comp(a)), div(b, add(a, b)), div(mul(b, comp(a)), add(a, b))],
      };
    }
    const v = div(mul(a, b), P);
    return {
      variant: "both",
      params,
      meta,
      prompt: `${head} what is the probability that both happened: ${fw.past[0]} and ${fw.past[1]}?`,
      explain: `${broke}; both happen with ${pShow(a)} × ${pShow(b)} = ${num(mul(a, b))}, so ${ans(v)}.`,
      value: v,
      traps: [mul(a, b), div(mul(a, b), add(a, b)), mul(div(a, P), div(b, P)), div(min2(a, b), P)],
    };
  },
};

function min2(a: Frac, b: Frac): Frac {
  return cmp(a, b) <= 0 ? a : b;
}

type DiceEvent = { id: string; text: string; f: (a: number, b: number) => boolean; sym: boolean; p?: number };

const DICE_CONDS: ((r: Rng) => DiceEvent)[] = [
  (r) => {
    const s = r.int(4, 10);
    return { id: "sumEq", p: s, text: `the sum is ${s}`, f: (a, b) => a + b === s, sym: true };
  },
  (r) => {
    const s = r.int(8, 11);
    return { id: "sumGe", p: s, text: `the sum is at least ${s}`, f: (a, b) => a + b >= s, sym: true };
  },
  () => ({ id: "oneSix", text: "at least one die shows a 6", f: (a, b) => a === 6 || b === 6, sym: true }),
  () => ({ id: "sumEven", text: "the sum is even", f: (a, b) => (a + b) % 2 === 0, sym: true }),
  (r) => {
    const k = r.int(4, 5);
    return { id: "redGe", p: k, text: `the red die shows ${k} or more`, f: (a) => a >= k, sym: false };
  },
  () => ({ id: "differ", text: "the two dice show different numbers", f: (a, b) => a !== b, sym: true }),
];

const DICE_EVENTS: ((r: Rng) => DiceEvent)[] = [
  () => ({ id: "double", text: "both dice show the same number", f: (a, b) => a === b, sym: true }),
  () => ({ id: "bothSix", text: "both dice show a 6", f: (a, b) => a === 6 && b === 6, sym: true }),
  () => ({ id: "hasSix", text: "at least one die shows a 6", f: (a, b) => a === 6 || b === 6, sym: true }),
  () => ({ id: "redSix", text: "the red die shows a 6", f: (a) => a === 6, sym: false }),
  () => ({ id: "redMore", text: "the red die shows more than the blue die", f: (a, b) => a > b, sym: false }),
  () => ({ id: "bothOdd", text: "both dice are odd", f: (a, b) => a % 2 === 1 && b % 2 === 1, sym: true }),
  (r) => {
    const k = r.int(4, 6);
    return { id: "maxGe", p: k, text: `the higher of the two numbers is at least ${k}`, f: (a, b) => Math.max(a, b) >= k, sym: true };
  },
];

const condDice: Family = {
  id: "cond.dice",
  skill: "prob.cond",
  level: 1,
  make(r): Made {
    let A: DiceEvent = DICE_CONDS[2](r);
    let E: DiceEvent = DICE_EVENTS[1](r);
    for (let tries = 0; tries < 40; tries++) {
      const a = r.pick(DICE_CONDS)(r);
      const e = r.pick(DICE_EVENTS)(r);
      if (a.id === e.id) continue;
      let nA = 0;
      let nE = 0;
      let nAE = 0;
      for (let x = 1; x <= 6; x++)
        for (let y = 1; y <= 6; y++) {
          if (a.f(x, y)) nA++;
          if (e.f(x, y)) nE++;
          if (a.f(x, y) && e.f(x, y)) nAE++;
        }
      if (nAE === 0 || nAE === nA || nA === 36 || nAE * 36 === nA * nE) continue;
      A = a;
      E = e;
      break;
    }
    let nA = 0;
    let nE = 0;
    let nAE = 0;
    let uA = 0;
    let uAE = 0;
    for (let x = 1; x <= 6; x++)
      for (let y = 1; y <= 6; y++) {
        const inA = A.f(x, y);
        const inE = E.f(x, y);
        if (inA) nA++;
        if (inE) nE++;
        if (inA && inE) nAE++;
        if (x <= y && inA) uA++;
        if (x <= y && inA && inE) uAE++;
      }
    const v = fr(nAE, nA);
    const traps = [fr(nE, 36), fr(nAE, 36), fr(nAE, nE)];
    if (A.sym && E.sym && uA > 0) traps.splice(1, 0, fr(uAE, uA));
    const params: Params = {};
    if (A.p !== undefined) params.cs = A.p;
    if (E.p !== undefined) params.ek = E.p;
    return {
      variant: "dice",
      params,
      meta: { cond: A.id, event: E.id },
      prompt: `a red die and a blue die are rolled. given that ${A.text}, what is the probability that ${E.text}?`,
      explain: `${nA} of the 36 equally likely outcomes fit (${A.text}); in ${nAE} of those, ${E.text}: ${nAE}/${nA} = ${ans(v)}.`,
      value: v,
      traps,
      frac: true,
    };
  },
};

const condBags: Family = {
  id: "cond.bags",
  skill: "prob.cond",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["bags"], ["bags", "coins", "second"], ["coins", "second", "bags"]));
    if (variant === "bags") {
      let a = 1;
      let b = 1;
      let c = 1;
      let d = 1;
      for (let t = 0; t < 30; t++) {
        a = r.int(1, 5);
        b = r.int(1, 5);
        c = r.int(1, 5);
        d = r.int(1, 7);
        if (a + b !== c + d && a * (c + d) !== c * (a + b)) break;
      }
      const l1 = fr(a, a + b);
      const l2 = fr(c, c + d);
      const v = div(l1, add(l1, l2));
      return {
        variant,
        params: { a, b, c, d },
        prompt: `the first bag holds ${a} red and ${b} blue balls; the second holds ${c} red and ${d} blue. a fair coin picks a bag, and a ball is drawn from it at random. the ball is red. what is the probability that it came from the first bag?`,
        explain: `P(red | first) = ${fq(l1)}, P(red | second) = ${fq(l2)}; with equal priors, ${fq(l1)} ÷ (${fq(l1)} + ${fq(l2)}) = ${ans(v)}. pooling the balls (${a} of ${a + c} reds) is the trap when the bags differ in size.`,
        value: v,
        traps: [fr(a, a + c), half, l1, mul(l1, half)],
        frac: true,
      };
    }
    if (variant === "coins") {
      const k = r.int(1, lv === 3 ? 6 : 3);
      const m = r.int(1, 2);
      const n = r.int(2, 5);
      const v = fr(m * 2 ** n, m * 2 ** n + k);
      return {
        variant,
        params: { k, m, n },
        prompt: `a jar holds ${k} fair ${plural(k, "coin", "coins")} and ${m} ${plural(m, "coin", "coins")} with heads on both sides. you pick one at random and flip it ${n} times: all heads. what is the probability that you picked a two-headed coin?`,
        explain: `the odds two-headed : fair start at ${m} : ${k}, and each head doubles them: ${m * 2 ** n} : ${k}, so ${ans(v)}.`,
        value: v,
        traps: [fr(m, k + m), comp(fr(1, 2 ** n)), fr(m * 2 ** (n - 1), m * 2 ** (n - 1) + k), fr(m * 2 ** (n + 1), m * 2 ** (n + 1) + k)],
        frac: true,
      };
    }
    const red = r.int(2, 6);
    const blue = r.int(2, 6);
    const v = fr(red - 1, red + blue - 1);
    return {
      variant: "second",
      params: { red, blue },
      prompt: `a bag holds ${red} red and ${blue} blue balls. two are drawn, one after the other, without replacement, and the second one is red. what is the probability that the first was red too?`,
      explain: `by symmetry the second draw is like the first: given it is red, the first is one of the other ${red + blue - 1} balls, ${red - 1} of them red: ${ans(v)}.`,
      value: v,
      traps: [fr(red, red + blue), fr(red - 1, red + blue), fr(red, red + blue - 1), fr(blue, red + blue - 1)],
      frac: true,
    };
  },
};

const condCoins: Family = {
  id: "cond.coins",
  skill: "prob.cond",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["oneAll", "oneOne", "exactFirst"], ["oneAll", "oneOne", "exactFirst", "firstExact"], ["noAdj", "twoAll", "firstExact", "exactFirst"]));
    const n = lv === 1 ? r.int(3, 4) : r.int(3, 7);
    const all = 2 ** n;
    const heads = (m: number) => {
      let h = 0;
      for (let i = 0; i < n; i++) if ((m >> i) & 1) h++;
      return h;
    };
    const first = (m: number) => (m & 1) === 1;
    const noAdj = (m: number) => (m & (m >> 1)) === 0;
    let k = 0;
    let j = 0;
    let A: (m: number) => boolean;
    let E: (m: number) => boolean;
    let aText: string;
    let eText: string;
    const params: Params = { n };
    const extra: Frac[] = [];
    let explain = "";
    switch (variant) {
      case "oneAll":
        A = (m) => heads(m) >= 1;
        E = (m) => heads(m) === n;
        aText = "at least one flip is heads";
        eText = "all of them are heads";
        extra.push(fr(1, 2 ** (n - 1)));
        explain = `only all heads is good, out of the 2${sup(n)} − 1 = ${all - 1} sequences with a head: ${ans(fr(1, all - 1))}.`;
        break;
      case "oneOne":
        A = (m) => heads(m) >= 1;
        E = (m) => heads(m) === 1;
        aText = "at least one flip is heads";
        eText = "exactly one of them is heads";
        extra.push(fr(1, n));
        explain = `${n} sequences have exactly one head, out of the ${all - 1} with any: ${ans(fr(n, all - 1))}.`;
        break;
      case "exactFirst":
        k = r.int(1, n - 1);
        params.k = k;
        A = (m) => heads(m) === k;
        E = first;
        aText = k === 1 ? "exactly one flip is heads" : `exactly ${k} of the flips are heads`;
        eText = "the first flip is heads";
        extra.push(half, fr(k - 1, n - 1));
        explain =
          k === 1
            ? `the one head is equally likely to be any of the ${n} flips, so it is the first with chance ${ans(fr(1, n))}.`
            : `the ${k} heads are equally likely to be any ${k} of the ${n} places, so the first is heads with chance ${ans(fr(k, n))}.`;
        break;
      case "firstExact":
        j = r.int(2, n - 1);
        params.j = j;
        A = first;
        E = (m) => heads(m) === j;
        aText = "the first flip is heads";
        eText = `exactly ${j} of the flips are heads`;
        extra.push(fr(choose(n - 1, j), 2 ** (n - 1)));
        explain = `the other ${n - 1} flips need exactly ${j - 1} ${plural(j - 1, "head", "heads")}: C(${n - 1}, ${j - 1})/2${sup(n - 1)} = ${ans(fr(choose(n - 1, j - 1), 2 ** (n - 1)))}.`;
        break;
      case "noAdj":
        k = r.int(2, Math.max(2, Math.ceil(n / 2)));
        params.k = k;
        A = (m) => heads(m) === k;
        E = noAdj;
        aText = `exactly ${k} of the flips are heads`;
        eText = "no two heads are next to each other";
        explain = `put the ${k} heads in the ${n - k + 1} gaps around the ${n - k} ${plural(n - k, "tail", "tails")}: C(${n - k + 1}, ${k}) of C(${n}, ${k}) ways = ${ans(fr(choose(n - k + 1, k), choose(n, k)))}.`;
        break;
      default:
        A = (m) => heads(m) >= 2;
        E = (m) => heads(m) === n;
        aText = "at least two flips are heads";
        eText = "all of them are heads";
        extra.push(fr(1, all - 1));
        explain = `${all} − 1 − ${n} = ${all - 1 - n} sequences have two or more heads, and one of them is all heads: ${ans(fr(1, all - 1 - n))}.`;
    }
    let nA = 0;
    let nE = 0;
    let nAE = 0;
    for (let m = 0; m < all; m++) {
      if (A(m)) nA++;
      if (E(m)) nE++;
      if (A(m) && E(m)) nAE++;
    }
    const v = fr(nAE, nA);
    return {
      variant,
      params,
      prompt: `a fair coin is flipped ${n} times. given that ${aText}, what is the probability that ${eText}?`,
      explain,
      value: v,
      traps: [fr(nE, all), ...extra, fr(nAE, all), fr(nAE, nE)],
      frac: true,
    };
  },
};

// prob.binom ----------------------------------------------------------------

const BIASES = [fr(1, 3), fr(1, 4), fr(1, 5), fr(3, 10), fr(2, 5), fr(3, 5), fr(7, 10), fr(4, 5), fr(2, 3)];

const binomExact: Family = {
  id: "binom.exact",
  skill: "prob.binom",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["coin", "sixes"], ["coin", "biased", "sixes"], ["biased", "coin", "biased"]));
    if (variant === "coin") {
      const n = byLevel(lv, r.int(3, 6), r.int(4, 10), r.int(8, 12));
      const k = r.int(1, n - 1);
      const all = 2 ** n;
      const v = fr(choose(n, k), all);
      return {
        variant,
        params: { n, k },
        prompt: `a fair coin is flipped ${n} times. what is the probability of exactly ${k} ${plural(k, "head", "heads")}?`,
        explain: `C(${n}, ${k}) = ${choose(n, k)} of the 2${sup(n)} = ${commas(all)} sequences: ${ans(v)}.`,
        value: v,
        traps: [fr(1, all), fr(1, n + 1), fr(choose(n, k - 1), all), fr(choose(n, k + 1), all)],
        frac: true,
      };
    }
    if (variant === "sixes") {
      const n = lv === 1 ? r.int(2, 4) : r.int(3, 6);
      const k = r.int(1, Math.min(3, n - 1));
      const v = fr(choose(n, k) * big(5) ** big(n - k), big(6) ** big(n));
      return {
        variant,
        params: { dice: n, k },
        prompt: `${dice(n, 6)} are rolled. what is the probability of exactly ${k} ${plural(k, "six", "sixes")}?`,
        explain: `C(${n}, ${k}) × (1/6)${sup(k)} × (5/6)${sup(n - k)} = ${ans(v)}.`,
        value: v,
        traps: [
          fr(big(5) ** big(n - k), big(6) ** big(n)),
          mul(fr(choose(n, k)), pow(fr(1, 6), k)),
          fr(k, 6),
          fr(choose(n, k), big(6) ** big(k + 1)),
        ],
        frac: true,
      };
    }
    // A count near the mean, so the answer is not vanishingly small.
    let p = BIASES[0];
    let n = 4;
    let k = 1;
    let v = fr(0);
    for (let t = 0; t < 30 && toNumber(v) < 0.02; t++) {
      p = r.pick(BIASES);
      n = r.int(4, lv === 3 ? 10 : 7);
      const mid = Math.round(n * toNumber(p));
      k = Math.min(n - 1, Math.max(1, mid + r.int(-2, 2)));
      v = mul(fr(choose(n, k)), mul(pow(p, k), pow(comp(p), n - k)));
    }
    const q = comp(p);
    const shot = r.chance(0.5);
    return {
      variant,
      params: { p: pParam(p), n, k },
      meta: { frame: shot ? "shot" : "coin" },
      prompt: shot
        ? `a player makes each free throw with probability ${pShow(p)}, independently. she takes ${n} shots. what is the probability that exactly ${k} ${plural(k, "goes", "go")} in?`
        : `a biased coin lands heads with probability ${pShow(p)}. it is flipped ${n} times. what is the probability of exactly ${k} ${plural(k, "head", "heads")}?`,
      explain: `C(${n}, ${k}) × ${pBase(p)}${sup(k)} × ${pBase(q)}${sup(n - k)} = ${ans(v)}.`,
      value: v,
      traps: [
        mul(pow(p, k), pow(q, n - k)),
        mul(fr(choose(n, k)), pow(p, k)),
        fr(choose(n, k), 2 ** n),
        mul(fr(choose(n, k - 1)), mul(pow(p, k - 1), pow(q, n - k + 1))),
      ],
    };
  },
};

const binomAtLeast: Family = {
  id: "binom.atleast",
  skill: "prob.binom",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["six"], ["six", "hits", "two"], ["two", "needed", "hits", "needed"]));
    if (variant === "six") {
      const n = lv === 1 ? r.int(2, 4) : r.int(3, 10);
      const q = pow(fr(5, 6), n);
      const v = comp(q);
      return {
        variant,
        params: { dice: n },
        prompt: `${dice(n, 6)} are rolled. what is the probability of at least one six?`,
        explain: `1 − P(no six) = 1 − (5/6)${sup(n)} = ${ans(v)}. adding ${n} × 1/6 counts the double sixes twice.`,
        value: v,
        traps: [fr(n, 6), q, mul(fr(n, 6), pow(fr(5, 6), n - 1)), comp(pow(fr(1, 6), n))],
        frac: n <= 3,
      };
    }
    if (variant === "hits") {
      const p = r.pick([fr(1, 10), fr(1, 5), fr(1, 4), fr(3, 10), fr(1, 20)]);
      const n = r.int(3, 10);
      const q = comp(p);
      const v = comp(pow(q, n));
      return {
        variant,
        params: { p: pParam(p), n },
        prompt: `each of ${n} independent shots hits the target with probability ${pShow(p)}. what is the probability that at least one hits?`,
        explain: `1 − P(all miss) = 1 − ${pBase(q)}${sup(n)} = ${ans(v)}.`,
        value: v,
        traps: [mul(fr(n), p), pow(q, n), mul(fr(n), mul(p, pow(q, n - 1))), comp(pow(p, n))],
      };
    }
    if (variant === "two") {
      const p = r.pick([fr(1, 6), fr(1, 4), fr(1, 5), fr(3, 10), fr(1, 10)]);
      const n = r.int(3, 8);
      const q = comp(p);
      const none = pow(q, n);
      const once = mul(fr(n), mul(p, pow(q, n - 1)));
      const v = comp(add(none, once));
      return {
        variant,
        params: { p: pParam(p), n },
        prompt: `each of ${n} independent trials succeeds with probability ${pShow(p)}. what is the probability of at least two successes?`,
        explain: `1 − P(none) − P(exactly one) = 1 − ${pBase(q)}${sup(n)} − ${n} × ${pShow(p)} × ${pBase(q)}${sup(n - 1)} = ${ans(v)}.`,
        value: v,
        traps: [comp(none), comp(add(none, mul(p, pow(q, n - 1)))), mul(fr(choose(n, 2)), mul(pow(p, 2), pow(q, n - 2))), mul(fr(choose(n, 2)), pow(p, 2))],
      };
    }
    const [p, die] = r.pick([
      [fr(1, 6), true],
      [fr(1, 10), false],
      [fr(1, 4), false],
      [fr(3, 10), false],
      [fr(1, 5), false],
      [fr(1, 20), false],
    ] as [Frac, boolean][]);
    const target = r.pick([50, 90, 95, 99]);
    const t = fr(target, 100);
    const q = comp(p);
    // Smallest n with qⁿ < 1 − t, on raw powers (no gcd at each step).
    const left = comp(t);
    let n = 1;
    let top = q.n;
    let bottom = q.d;
    while (n < 500 && top * left.d >= left.n * bottom) {
      n++;
      top *= q.n;
      bottom *= q.d;
    }
    const params: Params = { target };
    if (!die) params.p = pParam(p);
    return {
      variant: "needed",
      params,
      meta: { die: die ? 1 : 0 },
      prompt: die
        ? `you roll a fair die again and again. how many rolls do you need for the chance of at least one six to be more than ${target}%?`
        : `each try succeeds with probability ${pShow(p)}, independently. how many tries do you need for the chance of at least one success to be more than ${target}%?`,
      explain: `you need ${pBase(q)}ⁿ below ${pShow(comp(t))}: ${pBase(q)}${sup(n - 1)} ≈ ${approx(pow(q, n - 1))} is not enough, ${pBase(q)}${sup(n)} ≈ ${approx(pow(q, n))} is. so ${n}.`,
      value: fr(n),
      traps: [fr(n - 1), fr(n + 1), fr(Math.ceil(target / 100 / toNumber(p))), fr(Math.round(1 / toNumber(p)))],
      kind: "int",
      spread: 0.02,
    };
  },
};

const binomTail: Family = {
  id: "binom.tail",
  skill: "prob.binom",
  level: 1,
  make(r, lv): Made {
    const variant = lv === 1 ? "moderate" : r.pick(lv === 2 ? ["moderate", "near"] : ["near", "near", "moderate"]);
    if (variant === "near") {
      const options: [number, number][] = [];
      for (const n of [20, 24, 25, 30, 40])
        for (let k = 2; k <= 6; k++) {
          let below = B0;
          for (let j = 0; j < k; j++) below += choose(n, j);
          const v = comp(fr(below, B2 ** big(n)));
          // Rounds to 0.999 or 1.000 with room to spare, so the trap is the point.
          if (toNumber(v) > 0.9985 && snug(v, 3, true)) options.push([n, k]);
        }
      const [n, k] = r.pick(options);
      let below = B0;
      const terms: string[] = [];
      for (let j = 0; j < k; j++) {
        below += choose(n, j);
        terms.push(commas(choose(n, j)));
      }
      const all = B2 ** big(n);
      const v = comp(fr(below, all));
      return {
        variant,
        params: { n, k },
        prompt: `a fair coin is flipped ${n} times. what is the probability of at least ${k} heads?`,
        explain: `1 − (${terms.join(" + ")})/2${sup(n)} = 1 − ${commas(below)}/${commas(all)} ≈ ${approx(v)}, which is ${fmtScaled(roundScaled(v, 3), 3)} to 3 d.p.`,
        value: v,
        traps: [fr(99, 100), fr(95, 100), fr(9, 10), comp(fr(choose(n, k - 1), all))],
        tight: true,
        spread: 0.008,
        dp: 3,
      };
    }
    const n = lv === 1 ? r.int(4, 6) : r.pick([8, 10, 12]);
    const j = r.int(Math.floor(n / 2) + 1, n - 1);
    let above = B0;
    const terms: string[] = [];
    for (let i = j; i <= n; i++) {
      above += choose(n, i);
      terms.push(String(choose(n, i)));
    }
    const all = 2 ** n;
    const v = fr(above, all);
    return {
      variant: "moderate",
      params: { n, j },
      prompt: `a fair coin is flipped ${n} times. what is the probability of at least ${j} heads?`,
      explain: `(${terms.join(" + ")})/2${sup(n)} = ${above}/${all} = ${ans(v)}.`,
      value: v,
      traps: [fr(choose(n, j), all), fr(above - choose(n, j), all), comp(v), fr(above + choose(n, j - 1), all)],
      frac: true,
    };
  },
};

const SERIES_P = [fr(2, 5), fr(11, 20), fr(3, 5), fr(13, 20), fr(7, 10), fr(3, 4), fr(1, 3), fr(2, 3)];

const binomSeries: Family = {
  id: "binom.series",
  skill: "prob.binom",
  level: 1,
  make(r, lv): Made {
    const k = byLevel(lv, 2, r.pick([2, 3]), r.pick([3, 4]));
    const p = r.pick(SERIES_P);
    const q = comp(p);
    let v = fr(0);
    for (let j = 0; j < k; j++) v = add(v, mul(fr(choose(k - 1 + j, j)), mul(pow(p, k), pow(q, j))));
    const g = 2 * k - 1;
    return {
      variant: "series",
      params: { p: pParam(p), games: g, k },
      prompt: `ann beats bo in each game with probability ${pShow(p)}, independently. they play a best-of-${g} match (first to ${k} wins). what is the probability that ann wins the match?`,
      explain: `pretend all ${g} games are played: ann wins the match exactly when she wins at least ${k} of them. Σ C(${g}, i) ${pBase(p)}ⁱ ${pBase(q)}^(${g}−i) for i ≥ ${k} = ${ans(v)}.`,
      value: v,
      traps: [p, pow(p, k), mul(fr(choose(g, k)), mul(pow(p, k), pow(q, k - 1))), comp(pow(q, k))],
    };
  },
};

const binomSame: Family = {
  id: "binom.same",
  skill: "prob.binom",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["same"], ["same", "more", "extra"], ["more", "extra", "same"]));
    const n = r.int(2, 6);
    const same = fr(choose(2 * n, n), B2 ** big(2 * n));
    if (variant === "same") {
      return {
        variant,
        params: { n },
        prompt: `ann and bo each flip a fair coin ${n} times. what is the probability that they get the same number of heads?`,
        explain: `ann's heads = bo's heads exactly when ann's heads + bo's tails = ${n}, a count over ${2 * n} fair flips: C(${2 * n}, ${n})/2${sup(2 * n)} = ${ans(same)}.`,
        value: same,
        traps: [fr(1, n + 1), half, comp(same), fr(choose(n, Math.floor(n / 2)), 2 ** n)],
        frac: true,
      };
    }
    if (variant === "more") {
      const v = mul(comp(same), half);
      return {
        variant,
        params: { n },
        prompt: `ann and bo each flip a fair coin ${n} times. what is the probability that ann gets more heads than bo?`,
        explain: `by symmetry P(more) = P(fewer) = (1 − P(same))/2, and P(same) = C(${2 * n}, ${n})/2${sup(2 * n)} ${eqNum(same)}: ${ans(v)}.`,
        value: v,
        traps: [half, comp(same), same, fr(n, 2 * n + 1)],
        frac: true,
      };
    }
    return {
      variant: "extra",
      params: { n, n1: n + 1 },
      prompt: `ann flips a fair coin ${n + 1} times and bo flips one ${n} times. what is the probability that ann gets more heads than bo?`,
      explain: `ann has either more heads or more tails than bo (not both, as she has one more flip), and the two cases are mirror images: exactly 1/2.`,
      value: half,
      traps: [fr(n + 1, 2 * n + 1), mul(add(one, same), half), mul(comp(same), half), fr(n, 2 * n + 1)],
      frac: true,
    };
  },
};

// prob.ev -------------------------------------------------------------------

function eMax(N: number, k: number): Frac {
  let s = B0;
  for (let x = 1; x <= N; x++) s += big(x) * (big(x) ** big(k) - big(x - 1) ** big(k));
  return fr(s, big(N) ** big(k));
}

const evOrder: Family = {
  id: "ev.order",
  skill: "prob.ev",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["max", "min"], ["max", "min", "diff"], ["max3", "diff", "max"]));
    const N = lv === 1 ? 6 : r.pick([4, 6, 6, 8, 10, 12]);
    const params: Params = {};
    if (N !== 6) params.sides = N;
    const mean = fr(N + 1, 2);
    const max2 = eMax(N, 2);
    const diff = fr(N * N - 1, 3 * N);
    const min2 = sub(fr(N + 1), max2);
    if (variant === "max3") {
      params.dice = 3;
      const v = eMax(N, 3);
      return {
        variant,
        params,
        prompt: `${dice(3, N)} are rolled. what is the expected value of the highest number showing?`,
        explain: `E = Σ P(max ≥ k) = Σ (1 − ((k − 1)/${N})³) for k = 1…${N} = ${ans(v)}.`,
        value: v,
        traps: [max2, fr(3 * (N + 1), 4), fr(N - 1), mean],
        kind: "pos",
      };
    }
    params.dice = 2;
    const fast = `E[max] + E[min] = ${N + 1} and E[max] − E[min] = E|X − Y| = (${N}² − 1)/(3 × ${N}) = ${num(diff)}`;
    if (variant === "max")
      return {
        variant,
        params,
        prompt: `${dice(2, N)} are rolled. what is the expected value of the higher of the two numbers?`,
        explain: `${fast}, so E[max] = ${ans(max2)}.`,
        value: max2,
        traps: [mean, fr(2 * (N + 1), 3), fr(N + 3, 2), eMax(N, 3)],
        kind: "pos",
      };
    if (variant === "min")
      return {
        variant,
        params,
        prompt: `${dice(2, N)} are rolled. what is the expected value of the lower of the two numbers?`,
        explain: `${fast}, so E[min] = ${ans(min2)}.`,
        value: min2,
        traps: [mean, fr(N + 1, 3), fr(N - 1, 2), sub(fr(N + 1), eMax(N, 3))],
        kind: "pos",
      };
    return {
      variant: "diff",
      params,
      prompt: `${dice(2, N)} are rolled. what is the expected difference between them, larger minus smaller?`,
      explain: `E|X − Y| = 2 Σ d(${N} − d)/${N}² over d = 1…${N - 1} = (${N}² − 1)/(3 × ${N}) = ${ans(diff)}. not 0: that is E[X − Y].`,
      value: diff,
      traps: [fr(0), fr(N, 3), fr(N - 1, 2), fr(N + 1, 3)],
      kind: "pos",
    };
  },
};

const evReroll: Family = {
  id: "ev.reroll",
  skill: "prob.ev",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["one"], ["one", "two", "cost"], ["two", "cost", "unlimited"]));
    const N = variant === "two" ? r.pick([4, 6, 8]) : variant === "unlimited" ? r.pick([6, 8, 10, 12]) : lv === 1 ? 6 : r.pick([4, 6, 8, 10, 12, 20]);
    const faces = range(1, N);
    const die = dice(1, N);
    const params: Params = {};
    if (N !== 6) params.sides = N;
    const mean = fr(N + 1, 2);
    const best = (cont: Frac) => div(sumOf(faces.map((x) => maxF(fr(x), cont))), fr(N));
    const v1 = best(mean);
    const intro = `you roll ${die} and win its value in dollars.`;
    if (variant === "one") {
      const t = N / 2 + 1;
      const thr = (s: number) => div(add(fr(faces.filter((x) => x >= s).reduce((a, b) => a + b, 0)), mul(fr(s - 1), mean)), fr(N));
      const kept = faces.filter((x) => x >= t).reduce((a, b) => a + b, 0);
      return {
        variant,
        params,
        prompt: `${intro} you may re-roll once, but then you must keep the second roll. what is the game worth with the best strategy?`,
        explain: `a re-roll is worth ${num(mean)}, so keep ${t} or more: (${kept} + ${t - 1} × ${num(mean)})/${N} = ${ans(v1)}.`,
        value: v1,
        traps: [mean, eMax(N, 2), thr(t + 1), thr(t - 1)],
        kind: "pos",
      };
    }
    if (variant === "two") {
      const v2 = best(v1);
      return {
        variant,
        params,
        prompt: `${intro} you may re-roll up to two times, and you keep the last roll. what is the game worth with the best strategy?`,
        explain: `with one re-roll left the game is worth ${num(v1)}; on the first roll keep anything above that: ${ans(v2)}.`,
        value: v2,
        traps: [v1, mean, eMax(N, 3), best(mean)],
        kind: "pos",
      };
    }
    if (variant === "cost") {
      const c = N >= 10 ? r.pick([1, 2]) : 1;
      params.c = c;
      const cont = sub(mean, fr(c));
      const v = best(cont);
      return {
        variant,
        params,
        prompt: `${intro} you may pay $${c} to re-roll once, and then you must keep the second roll. what is the game worth with the best strategy, after paying for any re-roll?`,
        explain: `a re-roll nets ${num(mean)} − ${c} = ${num(cont)}, so keep anything above that: ${ans(v)}.`,
        value: v,
        traps: [v1, mean, sub(v1, fr(c)), cont],
        kind: "pos",
      };
    }
    let V = fr(0);
    let bestT = 1;
    for (let t = 1; t <= N; t++) {
      const val = fr(faces.filter((x) => x >= t).reduce((a, b) => a + b, 0) - (t - 1), N - t + 1);
      if (cmp(val, V) > 0) {
        V = val;
        bestT = t;
      }
    }
    const top = faces.filter((x) => x >= bestT).reduce((a, b) => a + b, 0);
    return {
      variant: "unlimited",
      params,
      prompt: `${intro} after any roll you may pay $1 to roll again, as often as you like, and you keep the last roll. what is the game worth with the best strategy?`,
      explain: `stop on ${bestT} or more: you stop after ${N}/${N - bestT + 1} rolls on average, paying for ${bestT - 1}/${N - bestT + 1} re-rolls, so V = (${top} − ${bestT - 1})/${N - bestT + 1} = ${ans(V)}.`,
      value: V,
      traps: [mean, v1, best(sub(mean, one)), fr(N - 1)],
      kind: "pos",
    };
  },
};

const evLinear: Family = {
  id: "ev.linear",
  skill: "prob.ev",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["aces", "distinct", "runs"], ["distinct", "empty", "pairs", "runs", "hh"], ["suits", "pairs", "empty", "fixed", "distinct"]));
    switch (variant) {
      case "aces": {
        const k = r.int(3, 13);
        const v = fr(k, 13);
        return {
          variant,
          params: { k, deck: 52 },
          prompt: `${k} cards are dealt from a shuffled 52-card deck. what is the expected number of aces among them?`,
          explain: `each card is an ace with chance 1/13, dependence or not: ${k}/13 = ${ans(v)}.`,
          value: v,
          traps: [fr(4 * k, 51), fr(4, 13), comp(fr(choose(48, k), choose(52, k))), fr(1, 13)],
          kind: "pos",
        };
      }
      case "distinct": {
        const N = r.pick([4, 6, 6]);
        const n = r.int(2, 6);
        const v = mul(fr(N), comp(pow(fr(N - 1, N), n)));
        const params: Params = { n };
        if (N !== 6) params.sides = N;
        return {
          variant,
          params,
          prompt: `${dice(1, N)} is rolled ${n} times. what is the expected number of different numbers that come up?`,
          explain: `each face shows up at least once with chance 1 − (${N - 1}/${N})${sup(n)}; add over the ${N} faces: ${ans(v)}.`,
          value: v,
          traps: [fr(n), mul(fr(n), fr(N - 1, N)), sub(fr(n), fr((n * (n - 1)) / 2, N)), fr(Math.min(n, N))],
          kind: "pos",
        };
      }
      case "empty": {
        const n = r.int(3, 6);
        const k = r.int(3, 8);
        const e = pow(fr(n - 1, n), k);
        const v = mul(fr(n), e);
        return {
          variant,
          params: { k, n },
          prompt: `${k} balls are dropped into ${n} boxes, each ball into a random box. what is the expected number of empty boxes?`,
          explain: `each box is empty with chance (${n - 1}/${n})${sup(k)}; times ${n} boxes: ${ans(v)}.`,
          value: v,
          traps: [fr(Math.max(0, n - k)), e, mul(fr(n), comp(e)), fr(n, k)],
          kind: "pos",
        };
      }
      case "pairs": {
        const k = r.int(3, 10);
        const N = r.pick([10, 20, 30, 50]);
        const pairs = (k * (k - 1)) / 2;
        const v = fr(pairs, N);
        let allDiff = one;
        for (let i = 0; i < k; i++) allDiff = mul(allDiff, fr(N - i, N));
        return {
          variant,
          params: { k, N },
          prompt: `${k} people each pick a whole number from 1 to ${N} at random. what is the expected number of pairs of people who picked the same number?`,
          explain: `C(${k}, 2) = ${pairs} pairs, each matching with chance 1/${N}: ${ans(v)}.`,
          value: v,
          traps: [fr(k, N), fr(k * (k - 1), N), comp(allDiff), fr(pairs, N * N)],
          kind: "pos",
        };
      }
      case "runs": {
        const n = r.int(4, 12);
        const v = fr(n + 1, 2);
        return {
          variant,
          params: { n },
          prompt: `a fair coin is flipped ${n} times. a run is a block of equal results that can't be made longer (HHTHH has 3 runs). what is the expected number of runs?`,
          explain: `1 run to start, plus a new one at each of the ${n - 1} flips that differ from the one before (chance 1/2 each): 1 + ${n - 1}/2 = ${ans(v)}.`,
          value: v,
          traps: [fr(n, 2), fr(n - 1, 2), fr(n + 2, 2), fr(n, 4)],
          kind: "pos",
        };
      }
      case "hh": {
        const n = r.int(4, 12);
        const v = fr(n - 1, 4);
        return {
          variant,
          params: { n },
          prompt: `a fair coin is flipped ${n} times. what is the expected number of places where a head is followed straight away by another head? (HHH counts as 2.)`,
          explain: `${n - 1} neighbouring pairs, each HH with chance 1/4: ${n - 1}/4 = ${ans(v)}.`,
          value: v,
          traps: [fr(n, 4), fr(n - 1, 2), fr(n - 2, 4), fr(n - 1, 8)],
          kind: "pos",
        };
      }
      case "suits": {
        const miss = fr(choose(39, 5), choose(52, 5));
        const v = mul(fr(4), comp(miss));
        return {
          variant,
          params: { deck: 52, cards: 5 },
          prompt: `five cards are dealt from a shuffled 52-card deck. what is the expected number of different suits among them?`,
          explain: `a given suit is missing with chance C(39, 5)/C(52, 5) ≈ ${approx(miss)}, so 4 × (1 − ${approx(miss)}) = ${ans(v)}.`,
          value: v,
          traps: [fr(4), fr(3), fr(5, 2), mul(fr(4), comp(pow(fr(3, 4), 4)))],
          kind: "pos",
        };
      }
      default: {
        const n = r.int(3, 10);
        return {
          variant: "fixed",
          params: { n },
          prompt: `${n} letters are put into their ${n} addressed envelopes at random, one per envelope. what is the expected number that land in the right envelope?`,
          explain: `each letter is right with chance 1/${n}, so ${n} × 1/${n} = 1, whatever the number of letters.`,
          value: one,
          traps: [fr(1, n), fr(n, 2), fr(n - 1, n), fr(2)],
          kind: "pos",
        };
      }
    }
  },
};

const evGame: Family = {
  id: "ev.game",
  skill: "prob.ev",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["square", "threshold"], ["square", "product", "threshold", "differ"], ["capped", "differ", "product", "threshold"]));
    switch (variant) {
      case "square": {
        const N = lv === 1 ? 6 : r.pick([4, 6, 8, 10]);
        const v = fr((N + 1) * (2 * N + 1), 6);
        const params: Params = {};
        if (N !== 6) params.sides = N;
        return {
          variant,
          params,
          prompt: `you roll ${dice(1, N)} and are paid the square of the number, in dollars. what is the fair price to play?`,
          explain: `E[X²] = (1² + 2² + … + ${N}²)/${N} = ${ans(v)}. squaring the average, ${num(pow(fr(N + 1, 2), 2))}, is too low.`,
          value: v,
          traps: [pow(fr(N + 1, 2), 2), fr(N * N, 2), fr(N * (N + 1), 2), fr((N + 1) * (N + 1) + 1, 4)],
          kind: "pos",
        };
      }
      case "product": {
        const N = r.pick([4, 6, 6, 8]);
        const v = pow(fr(N + 1, 2), 2);
        const params: Params = {};
        if (N !== 6) params.sides = N;
        return {
          variant,
          params,
          prompt: `you roll ${dice(2, N)} and are paid the product of the two numbers, in dollars. what is the fair price to play?`,
          explain: `independent dice, so E[XY] = E[X] × E[Y] = ${num(fr(N + 1, 2))}² = ${ans(v)}.`,
          value: v,
          traps: [fr((N + 1) * (2 * N + 1), 6), fr(N + 1), fr(N * N, 2), fr(N * N, 4)],
          kind: "pos",
        };
      }
      case "threshold": {
        let c = 2;
        let w = 6;
        let k = 4;
        let v = fr(0);
        for (let t = 0; t < 30; t++) {
          k = r.int(4, 6);
          w = r.pick([6, 10, 12, 18, 20, 30]);
          c = r.int(2, 8);
          v = sub(fr(w * (7 - k), 6), fr(c));
          if (v.n !== B0) break;
        }
        return {
          variant,
          params: { c, w, k },
          // "are paid", not "win": the $w is the whole payout, the stake is not handed back on top.
          prompt: `you pay $${c} to roll a fair die and are paid $${w} if it shows ${k} or more (nothing otherwise). what is your expected profit per game, in dollars?`,
          explain: `P(win) = ${7 - k}/6, so ${w} × ${7 - k}/6 − ${c} = ${ans(v)}.`,
          value: v,
          traps: [sub(fr(w * (6 - k), 6), fr(c)), fr(w * (7 - k), 6), sub(fr(w * (8 - k), 6), fr(c)), sub(fr(w, 2), fr(c))],
          kind: "real",
        };
      }
      case "differ": {
        const N = r.pick([4, 6, 6]);
        const em = eMax(N, 2);
        const lost = fr(N + 1, 2 * N);
        const v = sub(em, lost);
        const params: Params = {};
        if (N !== 6) params.sides = N;
        return {
          variant,
          params,
          prompt: `you roll ${dice(2, N)}. if they differ you win the larger number in dollars; if they match you win nothing. what is the game worth?`,
          explain: `E[larger] = ${num(em)}; a double would have paid (1 + … + ${N})/${N}² = ${num(lost)} of that, so ${ans(v)}.`,
          value: v,
          traps: [em, mul(em, fr(N - 1, N)), mul(fr(N + 1, 2), fr(N - 1, N)), fr(N + 1, 2)],
          kind: "pos",
        };
      }
      default: {
        const m = r.int(3, 8);
        const cap = 2 ** m;
        const v = add(fr(m, 2), one);
        return {
          variant: "capped",
          params: { cap },
          prompt: `a fair coin is flipped until it lands tails. you win $2 raised to the number of heads before that ($1 if none), but never more than $${cap}. what is the game worth?`,
          explain: `each of the ${m} uncapped amounts 2ʰ comes with chance 1/2ʰ⁺¹, worth 1/2 each; the cap pays ${cap} × (1/2)${sup(m)} = 1. so ${m}/2 + 1 = ${ans(v)}.`,
          value: v,
          traps: [fr(m + 1), fr(cap, 2), fr(m, 2), fr(m + 1, 2)],
          kind: "pos",
        };
      }
    }
  },
};

// prob.geom -----------------------------------------------------------------

const TRIALS = [
  { id: "six", setup: "you roll a fair die", until: "it shows a 6", trial: "roll", trials: "rolls", p: fr(1, 6) },
  { id: "fivesix", setup: "you roll a fair die", until: "it shows a 5 or a 6", trial: "roll", trials: "rolls", p: fr(1, 3) },
  { id: "seven", setup: "you roll two fair dice", until: "they add up to 7", trial: "roll", trials: "rolls", p: fr(1, 6) },
  { id: "boxcars", setup: "you roll two fair dice", until: "both show a 6", trial: "roll", trials: "rolls", p: fr(1, 36) },
  { id: "heads", setup: "you flip a fair coin", until: "it lands heads", trial: "flip", trials: "flips", p: fr(1, 2) },
  { id: "d20", setup: "you roll a fair 20-sided die", until: "it shows a 20", trial: "roll", trials: "rolls", p: fr(1, 20) },
  { id: "ace", setup: "you draw a card from a shuffled 52-card deck and put it back", until: "you draw an ace", trial: "draw", trials: "draws", p: fr(1, 13) },
];

const ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth"];

const geomFirst: Family = {
  id: "geom.first",
  skill: "prob.geom",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["mean", "exactly"], ["mean", "before", "exactly", "even"], ["even", "before", "exactly", "mean"]));
    const t = r.pick(TRIALS);
    const p = t.p;
    const q = comp(p);
    const head = `${t.setup}, again and again, stopping once ${t.until}.`;
    const meta = { event: t.id };
    if (variant === "mean") {
      const v = div(one, p);
      return {
        variant,
        params: {},
        meta,
        prompt: `${head} what is the expected number of ${t.trials}, counting the last one?`,
        explain: `each ${t.trial} succeeds with chance ${fq(p)}, so you wait 1/p = ${ans(v)} ${t.trials} on average.`,
        value: v,
        traps: [sub(v, one), add(v, one), div(half, p), mul(v, fr(7, 10))],
        kind: "pos",
      };
    }
    if (variant === "before") {
      const v = div(q, p);
      return {
        variant,
        params: {},
        meta,
        prompt: `${head} what is the expected number of ${t.trials} before the last one?`,
        explain: `1/p − 1 = ${num(div(one, p))} − 1 = ${ans(v)}.`,
        value: v,
        traps: [div(one, p), sub(v, one), div(half, p)],
        kind: "pos",
      };
    }
    if (variant === "exactly") {
      const k = r.int(2, 5);
      const v = mul(pow(q, k - 1), p);
      return {
        variant,
        params: { k },
        meta,
        prompt: `${head} what is the probability that you stop on the ${ORD[k]} ${t.trial} (${t.trial} ${k})?`,
        explain: `${k - 1} misses, then a hit: ${pBase(q)}${sup(k - 1)} × ${fq(p)} = ${ans(v)}.`,
        value: v,
        traps: [mul(pow(q, k), p), pow(q, k - 1), p, mul(fr(k), p)],
        frac: true,
      };
    }
    const v = div(q, add(one, q));
    return {
      variant: "even",
      params: {},
      meta,
      prompt: `${head} what is the probability that it takes an even number of ${t.trials}?`,
      explain: `each even finish is an odd finish with one more miss first, so P(even) = q × P(odd) and P(even) = q/(1 + q) = ${ans(v)}.`,
      value: v,
      traps: [half, div(one, add(one, q)), mul(q, half), mul(p, q)],
      frac: true,
    };
  },
};

/** Expected tosses until `pat` first appears, for heads with chance p, by
 * Conway's rule: add 1/P(prefix) for every prefix that is also a suffix. */
function patternWait(pat: string, p: Frac): Frac {
  const q = comp(p);
  let e = fr(0);
  for (let k = 1; k <= pat.length; k++) {
    if (pat.slice(0, k) !== pat.slice(pat.length - k)) continue;
    let pr = one;
    for (const c of pat.slice(0, k)) pr = mul(pr, c === "H" ? p : q);
    e = add(e, div(one, pr));
  }
  return e;
}

const geomPattern: Family = {
  id: "geom.pattern",
  skill: "prob.geom",
  level: 1,
  make(r, lv): Made {
    const variant = byLevel(lv, "coin", r.pick(["coin", "coin", "die"]), r.pick(["coin", "biased", "die"]));
    if (variant === "die") {
      const two = r.chance(0.5);
      const v = two ? fr(6 + 36) : fr(1 + 6);
      return {
        variant: two ? "die66" : "dieMatch",
        params: {},
        prompt: two
          ? `you roll a fair die until you get two 6s in a row. what is the expected number of rolls?`
          : `you roll a fair die until two rolls in a row show the same number. what is the expected number of rolls?`,
        explain: two
          ? `E = 1/p + 1/p² for two in a row: 6 + 36 = ${ans(v)}.`
          : `after the first roll, each roll matches the one before with chance 1/6: 1 + 6 = ${ans(v)}.`,
        value: v,
        traps: two ? [fr(36), fr(12), fr(72), fr(7)] : [fr(6), fr(36), fr(12), fr(42)],
        kind: "pos",
      };
    }
    const pats = byLevel(lv, ["HH", "HT"], ["HH", "HT", "HHH", "HTH", "HHT"], ["HHH", "HTH", "HHT", "HTHT", "HHTT", "HTTH"]);
    const pat = variant === "biased" ? r.pick(["HH", "HT", "HHH", "HTH"]) : r.pick(pats);
    const p = variant === "biased" ? r.pick([fr(1, 3), fr(2, 3), fr(2, 5), fr(3, 5), fr(1, 4), fr(3, 4)]) : half;
    const v = patternWait(pat, p);
    let naive = one;
    for (const c of pat) naive = mul(naive, c === "H" ? p : comp(p));
    const L = pat.length;
    const traps = [div(one, naive), patternWait("H".repeat(L), p), patternWait("H".repeat(L - 1) + "T", p), fr(2 * L)];
    const parts: string[] = [];
    for (let k = 1; k <= L; k++) if (pat.slice(0, k) === pat.slice(L - k)) parts.push(pat.slice(0, k));
    const params: Params = { pattern: pat };
    if (variant === "biased") params.p = pParam(p);
    return {
      variant,
      params,
      prompt:
        variant === "biased"
          ? `a coin lands heads with probability ${pShow(p)}. it is flipped until the last ${word(L)} flips read ${pat}. what is the expected number of flips?`
          : `a fair coin is flipped until the last ${word(L)} flips read ${pat}. what is the expected number of flips?`,
      explain:
        parts.length === 1
          ? `${pat} can't overlap itself, so the wait is just 1/P(${pat}) = ${ans(v)}.`
          : `add 1/P for each start of ${pat} that is also its end (${parts.join(", ")}): ${parts.map((s) => num(div(one, prefixP(s, p)))).join(" + ")} = ${ans(v)}. 1/P(${pat}) alone ignores the overlaps.`,
      value: v,
      traps,
      kind: "pos",
    };
  },
};

function prefixP(s: string, p: Frac): Frac {
  let pr = one;
  for (const c of s) pr = mul(pr, c === "H" ? p : comp(p));
  return pr;
}

function harmonic(N: number, from: number, to: number): Frac {
  let s = fr(0);
  for (let i = from; i <= to; i++) s = add(s, fr(N, N - i));
  return s;
}

const geomCoupon: Family = {
  id: "geom.coupon",
  skill: "prob.geom",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["all", "both"], ["all", "some"], ["all", "toys", "some"]));
    if (variant === "both") {
      const v = harmonic(2, 0, 1);
      return {
        variant,
        params: {},
        prompt: `a fair coin is flipped until both heads and tails have come up. what is the expected number of flips?`,
        explain: `1 flip for the first face, then 2 on average for the other: 1 + 2 = ${ans(v)}.`,
        value: v,
        traps: [fr(2), fr(4), fr(5, 2), fr(6)],
        kind: "pos",
      };
    }
    if (variant === "some") {
      const k = r.int(2, 5);
      const v = harmonic(6, 0, k - 1);
      return {
        variant,
        params: { k },
        prompt: `a fair die is rolled until ${k} different numbers have come up. what is the expected number of rolls?`,
        explain: `the i-th new number takes 6/(7 − i) rolls on average: ${range(0, k - 1).map((i) => `6/${6 - i}`).join(" + ")} = ${ans(v)}.`,
        value: v,
        traps: [fr(k), harmonic(6, 0, k - 2), fr(6 * k, 7 - k), fr(k * 6, 6)],
        kind: "pos",
      };
    }
    const N = byLevel(lv, r.pick([3, 4]), r.pick([4, 6]), r.pick([5, 6, 8, 10]));
    const v = harmonic(N, 0, N - 1);
    const toys = variant === "toys";
    return {
      variant: toys ? "toys" : "all",
      params: { N },
      prompt: toys
        ? `each cereal box holds one of ${N} toys, each equally likely. what is the expected number of boxes you open to collect all ${N}?`
        : `${dice(1, N)} is rolled until every number from 1 to ${N} has come up. what is the expected number of rolls?`,
      explain: `wait for each new one in turn: ${N}/${N} + ${N}/${N - 1} + … + ${N}/1 = ${N} × (1 + 1/2 + … + 1/${N}) = ${ans(v)}.`,
      value: v,
      traps: [fr(N), fr(N * N), fr((N * (N + 1)) / 2), harmonic(N, 0, N - 2)],
      kind: "pos",
    };
  },
};

const DECK_TARGETS = [
  { id: "ace", name: "ace", m: 4 },
  { id: "king", name: "king", m: 4 },
  { id: "heart", name: "heart", m: 13 },
  { id: "face", name: "face card (jack, queen or king)", m: 12 },
];

const geomUrn: Family = {
  id: "geom.urn",
  skill: "prob.geom",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["urn", "probK"], ["deck", "urn", "probK"], ["all", "deck", "probK"]));
    if (variant === "deck") {
      const t = r.pick(DECK_TARGETS);
      const v = fr(53, t.m + 1);
      return {
        variant,
        params: { deck: 52 },
        meta: { target: t.id },
        prompt: `cards are dealt one at a time from a shuffled 52-card deck until the first ${t.name} appears. what is the expected number of cards dealt, counting that one?`,
        explain: `the ${52 - t.m} other cards fall evenly into the ${t.m + 1} gaps around the ${t.m} targets, so ${52 - t.m}/${t.m + 1} come before the first: 1 + ${52 - t.m}/${t.m + 1} = ${ans(v)}.`,
        value: v,
        traps: [fr(52, t.m), fr(52 - t.m, t.m + 1), fr(52, t.m + 1), fr(53, t.m)],
        kind: "pos",
      };
    }
    const red = r.int(2, 6);
    const blue = r.int(2, 8);
    const n = red + blue;
    const head = `a bag holds ${red} red and ${blue} blue balls. you draw balls one at a time, without replacement,`;
    if (variant === "urn") {
      const v = fr(n + 1, red + 1);
      return {
        variant,
        params: { red, blue },
        prompt: `${head} until you get a red one. what is the expected number of draws, counting the red one?`,
        explain: `the ${blue} blue balls fall evenly into the ${red + 1} gaps around the ${red} red ones, so ${blue}/${red + 1} come first: 1 + ${blue}/${red + 1} = ${ans(v)}.`,
        value: v,
        traps: [fr(n, red), fr(blue, red + 1), fr(n, red + 1), fr(n + 1, red)],
        kind: "pos",
      };
    }
    if (variant === "all") {
      const v = fr(red * (n + 1), red + 1);
      return {
        variant,
        params: { red, blue },
        prompt: `${head} until every red ball is out. what is the expected number of draws?`,
        explain: `the ${blue} blue balls fall evenly into the ${red + 1} gaps, so ${blue}/${red + 1} of them are left after the last red: ${n} − ${blue}/${red + 1} = ${ans(v)}.`,
        value: v,
        traps: [fr(n), fr(red * n, red + 1), fr(n + 1, red + 1), fr(n - 1)],
        kind: "pos",
      };
    }
    const k = r.int(2, Math.min(4, blue + 1));
    let v = one;
    const terms: string[] = [];
    for (let i = 0; i < k - 1; i++) {
      v = mul(v, fr(blue - i, n - i));
      terms.push(`${blue - i}/${n - i}`);
    }
    v = mul(v, fr(red, n - (k - 1)));
    terms.push(`${red}/${n - k + 1}`);
    return {
      variant: "probK",
      params: { red, blue, k },
      prompt: `${head} until you get a red one. what is the probability that the first red comes on draw ${k}?`,
      explain: `${k - 1} blue, then red: ${terms.join(" × ")} = ${ans(v)}.`,
      value: v,
      traps: [mul(pow(fr(blue, n), k - 1), fr(red, n)), fr(red, n), div(v, fr(red, n - k + 1)), fr(1, n)],
      frac: true,
    };
  },
};

const geomWald: Family = {
  id: "geom.wald",
  skill: "prob.geom",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["incl"], ["incl", "excl"], ["excl", "incl", "exclOne"]));
    const N = lv === 3 ? r.pick([4, 6, 8, 10]) : 6;
    const params: Params = {};
    if (N !== 6) params.sides = N;
    const die = dice(1, N);
    const avg = fr(N + 1, 2);
    if (variant === "incl") {
      const v = fr(N * (N + 1), 2);
      return {
        variant,
        params,
        prompt: `you roll ${die} until it shows a ${N}. what is the expected total of all your rolls, the ${N} included?`,
        explain: `wald: expected rolls ${N} × average roll ${num(avg)} = ${ans(v)}.`,
        value: v,
        traps: [add(mul(fr(N - 1), avg), fr(N)), fr((N - 1) * N, 2), avg, fr(N * N)],
        kind: "pos",
      };
    }
    if (variant === "excl") {
      const v = fr((N - 1) * N, 2);
      return {
        variant,
        params,
        prompt: `you roll ${die} until it shows a ${N}. what is the expected total of the rolls before the ${N}, not counting it?`,
        explain: `the rolls before the ${N} can't be ${N}, so they average ${num(fr(N, 2))}, and there are ${N - 1} of them on average: ${ans(v)}. not ${N - 1} × ${num(avg)}.`,
        value: v,
        traps: [mul(fr(N - 1), avg), fr(N * (N + 1), 2), fr(N * N, 2), fr((N - 1) * (N - 1), 2)],
        kind: "pos",
      };
    }
    const v = fr((N - 1) * (N + 2), 2);
    return {
      variant: "exclOne",
      params,
      prompt: `you roll ${die} until it shows a 1. what is the expected total of the rolls before the 1, not counting it?`,
      explain: `the rolls before the 1 are 2…${N}, averaging ${num(fr(N + 2, 2))}, and there are ${N - 1} of them on average: ${ans(v)}.`,
      value: v,
      traps: [mul(fr(N - 1), avg), fr(N * (N + 1), 2), sub(fr(N * (N + 1), 2), one), fr((N - 1) * N, 2)],
      kind: "pos",
    };
  },
};

// prob.markov ---------------------------------------------------------------

const WIN_P = [fr(2, 5), fr(3, 5), fr(13, 20), fr(7, 10), fr(3, 4), fr(1, 3), fr(2, 3), fr(11, 20)];

const markovWinBy: Family = {
  id: "markov.winby",
  skill: "prob.markov",
  level: 1,
  make(r, lv): Made {
    const k = lv === 3 ? r.pick([2, 3]) : 2;
    const p = lv === 1 ? r.pick([fr(3, 5), fr(2, 5), fr(3, 4)]) : r.pick(WIN_P);
    const q = comp(p);
    const forAnn = r.chance(0.5);
    const mine = forAnn ? p : q;
    const theirs = forAnn ? q : p;
    const v = div(pow(mine, k), add(pow(mine, k), pow(theirs, k)));
    const other = k === 2 ? 3 : 2;
    return {
      variant: forAnn ? "ann" : "bo",
      params: { p: pParam(p), k },
      prompt: `ann and bo play points; ann wins each point with probability ${pShow(p)}, independently. they play until one of them is ${k} points ahead. what is the probability that ${forAnn ? "ann" : "bo"} wins?`,
      explain:
        k === 2
          ? `look at points in pairs: ${forAnn ? "ann" : "bo"} takes both (${num(pow(mine, 2))}), the other takes both (${num(pow(theirs, 2))}), or they split and it starts over: ${num(pow(mine, 2))} ÷ (${num(pow(mine, 2))} + ${num(pow(theirs, 2))}) = ${ans(v)}.`
          : `a walk from 0 to ±${k}: ${pBase(mine)}${sup(k)}/(${pBase(mine)}${sup(k)} + ${pBase(theirs)}${sup(k)}) = ${ans(v)}.`,
      value: v,
      traps: [mine, pow(mine, k), comp(pow(theirs, k)), div(pow(mine, other), add(pow(mine, other), pow(theirs, other)))],
    };
  },
};

const markovRuin: Family = {
  id: "markov.ruin",
  skill: "prob.markov",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["fair"], ["fair", "time", "biased"], ["biased", "time", "biased"]));
    const N = r.int(4, variant === "biased" ? 8 : 10);
    const a = r.int(1, N - 1);
    if (variant === "fair") {
      const v = fr(a, N);
      return {
        variant,
        params: { a, N },
        prompt: `you have $${a}. you bet $1 at a time on flips of a fair coin, winning or losing $1 each time, until you have $${N} or nothing. what is the probability that you reach $${N}?`,
        explain: `a fair game keeps your expected money at ${a}, so ${N} × P = ${a}: P = ${ans(v)}.`,
        value: v,
        traps: [half, pow(half, N - a), fr(N - a, N), fr(a, N + a)],
        frac: true,
      };
    }
    if (variant === "time") {
      const v = fr(a * (N - a));
      return {
        variant,
        params: { a, N },
        prompt: `you have $${a}. you bet $1 at a time on flips of a fair coin, winning or losing $1 each time, until you have $${N} or nothing. what is the expected number of bets?`,
        explain: `for a fair walk from ${a} between 0 and ${N}, the expected time is ${a} × ${N - a} = ${ans(v)}.`,
        value: v,
        traps: [fr(N), fr(a * N), fr((N - a) * (N - a)), fr(Math.min(a, N - a))],
        kind: "int",
      };
    }
    const p = r.pick([fr(2, 5), fr(9, 20), fr(11, 20), fr(3, 5), fr(1, 3), fr(2, 3)]);
    const q = comp(p);
    const ratio = div(q, p);
    const v = div(comp(pow(ratio, a)), comp(pow(ratio, N)));
    return {
      variant: "biased",
      params: { a, N, p: pParam(p) },
      prompt: `you have $${a}. you bet $1 at a time on a game you win with probability ${pShow(p)}, winning or losing $1 each time, until you have $${N} or nothing. what is the probability that you reach $${N}?`,
      explain: `with r = q/p = ${fq(ratio)}: (1 − r${sup(a)})/(1 − r${sup(N)}) = ${ans(v)}.`,
      value: v,
      traps: [fr(a, N), p, pow(p, N - a), comp(v)],
    };
  },
};

const TURN_EVENTS = [
  { id: "six", roll: "rolls a fair die", win: "a 6", p: fr(1, 6) },
  { id: "fivesix", roll: "rolls a fair die", win: "a 5 or a 6", p: fr(1, 3) },
  { id: "heads", roll: "flips a fair coin", win: "heads", p: fr(1, 2) },
  { id: "double", roll: "rolls two fair dice", win: "a double", p: fr(1, 6) },
  { id: "d20", roll: "rolls a fair 20-sided die", win: "a 20", p: fr(1, 20) },
];

const markovTurns: Family = {
  id: "markov.turns",
  skill: "prob.markov",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["same"], ["same", "mixed"], ["mixed", "three"]));
    if (variant === "three") {
      const e = r.pick(TURN_EVENTS.slice(0, 2));
      const q = comp(e.p);
      const i = r.int(0, 2);
      const names = ["ann", "bo", "cy"];
      const v = div(mul(pow(q, i), e.p), comp(pow(q, 3)));
      return {
        variant,
        params: {},
        meta: { event: e.id, who: i },
        prompt: `ann, bo and cy take turns in that order; each turn the player ${e.roll} and wins on ${e.win}. what is the probability that ${names[i]} wins?`,
        explain: `each round, ${names[i]} wins with chance ${i === 0 ? fq(e.p) : `${pBase(q)}${sup(i)} × ${fq(e.p)}`}, and the round repeats with chance ${pBase(q)}³: ${ans(v)}.`,
        value: v,
        traps: [fr(1, 3), e.p, mul(pow(q, i), e.p), div(e.p, comp(pow(q, 2)))],
        frac: true,
      };
    }
    const ea = r.pick(TURN_EVENTS);
    const eb = variant === "same" ? ea : r.pick(TURN_EVENTS.filter((x) => x.id !== ea.id));
    const pa = ea.p;
    const pb = eb.p;
    const v = div(pa, comp(mul(comp(pa), comp(pb))));
    return {
      variant,
      params: {},
      meta: { a: ea.id, b: eb.id },
      prompt:
        variant === "same"
          ? `ann and bo take turns, ann first; each turn the player ${ea.roll} and wins on ${ea.win}. what is the probability that ann wins?`
          : `ann and bo take turns, ann first. on her turn ann ${ea.roll} and wins on ${ea.win}; on his turn bo ${eb.roll} and wins on ${eb.win}. what is the probability that ann wins?`,
      explain: `each round ann wins with chance ${fq(pa)}, or the round repeats with chance ${fq(comp(pa))} × ${fq(comp(pb))}: ${fq(pa)} ÷ (1 − ${fq(mul(comp(pa), comp(pb)))}) = ${ans(v)}.`,
      value: v,
      traps: [half, div(pa, add(pa, pb)), pa, comp(v)],
      frac: true,
    };
  },
};

const SHAPES: Record<number, string> = { 3: "triangle", 4: "square", 5: "pentagon", 6: "hexagon", 8: "octagon" };

const markovWalk: Family = {
  id: "markov.walk",
  skill: "prob.markov",
  level: 1,
  make(r, lv): Made {
    const variant = byLevel(lv, "cycle", "cycle", r.pick(["cycle", "cube"]));
    if (variant === "cube") {
      const s = r.int(1, 3);
      // Expected steps down one level of the cube's distance from the target.
      const T = [fr(0), fr(0), fr(0), fr(0)];
      for (let i = 3; i >= 1; i--) T[i] = i === 3 ? one : div(add(fr(3), mul(fr(3 - i), T[i + 1])), fr(i));
      const v = sumOf(T.slice(1, s + 1));
      // One named target corner: "a corner next to it" would be any of three
      // (reached in 1 step), and a face has its diagonal corner on three faces.
      const where = [
        "",
        "one particular corner next to its start (one edge away)",
        "one particular corner diagonally across a face from its start",
        "the opposite corner (across the cube's long diagonal)",
      ][s];
      return {
        variant,
        params: {},
        meta: { s },
        prompt: `a bug starts at a corner of a cube and each second walks along one of the 3 edges at its corner, at random. what is the expected time until it first reaches ${where}?`,
        explain: `track the distance to the target: from distance i it steps closer with chance i/3. the times to drop a level are ${T.slice(1).map(num).join(", ")} (from 1, 2, 3), so ${ans(v)}.`,
        value: v,
        traps: [fr(s), fr(2 * s), fr(3 * s), fr(s * s + 1)],
        kind: "pos",
      };
    }
    const n = r.pick(lv === 1 ? [3, 4] : [4, 5, 6, 8]);
    const d = n === 3 ? 1 : r.int(1, Math.floor(n / 2));
    const v = fr(d * (n - d));
    const opposite = n % 2 === 0 && d === n / 2;
    const where = opposite ? "the opposite corner" : d === 1 ? "the next corner clockwise" : `the corner ${d} places clockwise from the start`;
    const params: Params = {};
    if (!opposite && d > 1) params.d = d;
    return {
      variant,
      params,
      meta: { n, d },
      prompt: `a bug starts at a corner of a ${SHAPES[n]} and each second walks along an edge to one of the two neighbouring corners, at random. what is the expected time until it first reaches ${where}?`,
      explain: `on a cycle the walk is a fair gambler's ruin between ${d} ${plural(d, "step", "steps")} one way and ${n - d} the other: ${d} × ${n - d} = ${ans(v)}.`,
      value: v,
      traps: [fr(d), fr(n), fr(d * d), fr(2 * d)],
      kind: "pos",
    };
  },
};

const markovTotal: Family = {
  id: "markov.total",
  skill: "prob.markov",
  level: 1,
  make(r, lv): Made {
    const variant = r.pick(byLevel(lv, ["stairs", "die"], ["die", "stairs"], ["die", "die", "stairs"]));
    if (variant === "stairs") {
      const t = r.int(3, 10);
      const p: Frac[] = [one];
      for (let i = 1; i <= t; i++) p.push(comp(mul(p[i - 1], half)));
      const v = p[t];
      return {
        variant,
        params: { t },
        prompt: `you climb a staircase from the ground, taking 1 or 2 steps at a time with equal chance. what is the probability that you set foot on step ${t}?`,
        explain: `you miss step n only by landing on n − 1 and then taking 2: p(n) = 1 − p(n − 1)/2, from p(0) = 1. so p(${t}) = ${ans(v)}.`,
        value: v,
        traps: [half, fr(2, 3), p[t - 1], pow(half, t)],
        frac: true,
      };
    }
    const t = r.int(2, lv === 1 ? 6 : 12);
    const p: Frac[] = [one];
    for (let i = 1; i <= t; i++) {
      let s = fr(0);
      for (let j = 1; j <= 6; j++) if (i - j >= 0) s = add(s, p[i - j]);
      p.push(div(s, fr(6)));
    }
    const v = p[t];
    return {
      variant: "die",
      params: { t },
      prompt: `you roll a fair die again and again, keeping a running total. what is the probability that the total is exactly ${t} at some point?`,
      explain: `p(n) = (p(n − 1) + … + p(n − 6))/6 with p(0) = 1, so p(1) = 1/6, p(2) = 7/36, …, p(${t}) = ${ans(v)}. it settles at 1/3.5 = 2/7.`,
      value: v,
      traps: [fr(1, 6), fr(2, 7), p[t - 1], fr(1, t + 1)],
      frac: true,
    };
  },
};

const markovScore: Family = {
  id: "markov.score",
  skill: "prob.markov",
  level: 1,
  make(r, lv): Made {
    const k = byLevel(lv, 3, r.pick([3, 4, 5]), r.pick([4, 5]));
    const p = r.pick([half, fr(2, 5), fr(3, 5), fr(1, 3), fr(2, 3)]);
    const q = comp(p);
    let i = 0;
    let j = 0;
    for (let t = 0; t < 20 && i === j; t++) {
      i = r.int(0, k - 1);
      j = r.int(0, k - 1);
    }
    if (i === j) j = i === 0 ? 1 : i - 1;
    const a = k - i;
    const b = k - j;
    let v = fr(0);
    for (let m = 0; m < b; m++) v = add(v, mul(fr(choose(a - 1 + m, m)), mul(pow(p, a), pow(q, m))));
    let series = fr(0);
    for (let m = 0; m < k; m++) series = add(series, mul(fr(choose(k - 1 + m, m)), mul(pow(p, k), pow(q, m))));
    const left = a + b - 1;
    return {
      variant: "score",
      params: { k, i, j, p: pParam(p) },
      prompt: `ann and bo play a match: the first to win ${k} games wins. ann wins each game with probability ${pShow(p)}, independently. the score is ann ${i}, bo ${j}. what is the probability that ann wins the match?`,
      explain: `ann needs ${a} more, bo ${b}: play out all ${left} games that could be left; ann wins if she takes at least ${a} of them: ${ans(v)}.`,
      value: v,
      traps: [p, pow(p, a), fr(b, a + b), series],
    };
  },
};

const PENNEY2 = ["HH", "HT", "TH", "TT"];
const PENNEY3 = ["HHH", "HHT", "HTH", "HTT", "THH", "THT", "TTH", "TTT"];

/** Conway's leading number of x against y. */
function lead(x: string, y: string): number {
  let s = 0;
  for (let k = 1; k <= Math.min(x.length, y.length); k++) if (x.slice(x.length - k) === y.slice(0, k)) s += 2 ** (k - 1);
  return s;
}

const markovPenney: Family = {
  id: "markov.penney",
  skill: "prob.markov",
  level: 2,
  make(r, lv): Made {
    const pool = lv === 3 ? PENNEY3 : r.chance(0.5) ? PENNEY2 : PENNEY3;
    const pairs: [string, string][] = [];
    for (const a of pool)
      for (const b of pool)
        if (a !== b && !a.includes(b) && !b.includes(a) && lead(b, b) - lead(b, a) !== lead(a, a) - lead(a, b)) pairs.push([a, b]);
    const [A, B] = r.pick(pairs);
    const x = lead(B, B) - lead(B, A);
    const y = lead(A, A) - lead(A, B);
    const v = fr(x, x + y);
    const eA = patternWait(A, half);
    const eB = patternWait(B, half);
    return {
      variant: "penney",
      params: { A, B },
      prompt: `a fair coin is flipped until the last ${word(A.length)} flips read ${A} or ${B}. what is the probability that ${A} comes first?`,
      explain: `conway's leading numbers, with A = ${A} and B = ${B}: the odds that A comes first are (BB − BA) : (AA − AB) = ${x} : ${y}, so ${ans(v)}. waiting times (${num(eA)} vs ${num(eB)}) don't settle a race.`,
      value: v,
      traps: [half, div(eB, add(eA, eB)), comp(v), fr(1, 3)],
      frac: true,
    };
  },
};

export const FAMILIES: readonly Family[] = [
  countDiffer,
  countSum,
  countCoins,
  countMax,
  countProduct,
  combTwo,
  combHand,
  combPeople,
  combBoxes,
  condTest,
  condBreakdown,
  condDice,
  condBags,
  condCoins,
  binomExact,
  binomAtLeast,
  binomTail,
  binomSeries,
  binomSame,
  evOrder,
  evReroll,
  evLinear,
  evGame,
  geomFirst,
  geomPattern,
  geomCoupon,
  geomUrn,
  geomWald,
  markovWinBy,
  markovRuin,
  markovTurns,
  markovWalk,
  markovTotal,
  markovScore,
  markovPenney,
];

// ---------------------------------------------------------------------------
// From a problem to a question

/** Whether the answer rounded to dp places sits inside its rounding interval
 * with room to spare, so that the rounded choice is plainly the closest. */
function snug(v: Frac, dp: number, tight: boolean): boolean {
  const s = B10 ** big(dp);
  const m = roundScaled(v, dp);
  let e = v.n * s - m * v.d;
  if (e < B0) e = -e;
  // Other choices sit at least two places away, so anything short of a tie
  // is plain; a neighbour one place away needs more room.
  return e * BigInt(100) <= BigInt(tight ? 35 : 49) * v.d;
}

function typed(p: Problem): Question {
  const base = { skill: p.skill, tag: p.tag, explain: p.explain };
  const x = toNumber(p.value);
  if (p.kind === "int") return { ...base, kind: "number", prompt: `${p.prompt}\nanswer with a whole number.`, answer: x };
  const ax = Math.abs(x);
  const dp = ax >= 0.1 || ax === 0 ? 3 : ax >= 0.01 ? 4 : ax >= 0.001 ? 5 : 6;
  // Right to dp places means within half a unit of the last place: 0.741 or
  // the exact 20/27 for 0.7407…, but not 0.740 or 0.74. The sliver on top only
  // absorbs float error, so both roundings of an exact tie (3/16 = 0.1875) pass.
  const tolerance = 5 * 10 ** -(dp + 1) + 1e-12 * Math.max(1, ax);
  return { ...base, kind: "number", prompt: `${p.prompt}\nanswer to ${dp} d.p., or as an exact fraction.`, answer: x, tolerance };
}

/** How many choices to put under the answer and how many over it. They are shown
 * in order, and the classic mistakes tend to fall on both sides, so without
 * this the answer would nearly always be a middle one. */
function sides(r: Rng, n: number): { under: number; over: number } {
  const under = r.int(0, n - 1);
  return { under, over: n - 1 - under };
}

function decimalChoices(p: Problem, r: Rng, n: number): { choices: string[]; answer: number } {
  const v = p.value;
  const x = toNumber(v);
  const kind = p.kind ?? "prob";
  const whole = kind === "int" || (v.d === B1 && p.traps.every((t) => t.d === B1));
  let dp =
    p.dp ??
    (whole ? 0 : kind === "prob" ? (x >= 0.1 ? (r.chance(0.35) ? 2 : 3) : x >= 0.01 ? 3 : x >= 0.001 ? 4 : 5) : Math.abs(x) >= 10 ? 1 : Math.abs(x) >= 1 ? 2 : 3);
  while (!whole && dp < 8 && !snug(v, dp, p.tight === true)) dp++;
  const scale = 10 ** dp;
  const step = 1 / scale;
  const m = roundScaled(v, dp);
  const cx = Number(m) / scale;
  const spread = p.spread ?? 0.05;
  const sep = whole ? Math.max(1, Math.round(spread * Math.abs(x))) : Math.max(2 * step, spread * Math.max(Math.abs(x), kind === "prob" ? 0.001 : 0.1));
  const ok = (y: number) => Number.isFinite(y) && (kind === "prob" ? y > 0 && y <= 1 : kind === "real" ? true : y >= 0);
  const picked: { s: string; y: number }[] = [{ s: fmtScaled(m, dp), y: cx }];
  const mine = Math.abs(cx - x);
  const room = sides(r, n);
  let balanced = true;
  const offer = (raw: number, tight = false) => {
    if (picked.length >= n || !Number.isFinite(raw)) return;
    const k = Math.round(raw * scale);
    const y = k / scale;
    if (!ok(raw) || !ok(y)) return;
    const s = fmtScaled(BigInt(k), dp);
    if (picked.some((c) => c.s === s)) return;
    // Plainly farther from the true value than the answer is.
    if (Math.abs(y - x) <= mine + step / 4) return;
    for (let i = 0; i < picked.length; i++) {
      const need = tight && i === 0 ? step / 2 : sep;
      if (Math.abs(picked[i].y - y) < need - 1e-12) return;
    }
    const side = y < cx ? "under" : "over";
    if (balanced && room[side] === 0) return;
    room[side]--;
    picked.push({ s, y });
  };
  const fill = () => {
    if (p.tight) {
      offer(cx + step, true);
      offer(cx - step, true);
    }
    const traps = p.traps.length > 0 ? [p.traps[0], ...r.shuffle(p.traps.slice(1))] : [];
    for (const t of traps) offer(toNumber(t));
    for (const f of r.shuffle([0.5, 0.6, 0.75, 1.25, 1.4, 1.5, 2, 0.4, 1.75, 2.5, 0.3, 3])) offer(x * f);
    if (kind === "prob") for (const y of r.shuffle([1 - x, x + 0.1, x - 0.1, x + 0.2, x - 0.2])) offer(y);
    if (whole) for (const dx of r.shuffle([1, -1, 2, -2, 3, -3])) offer(x + dx * sep);
    for (let k = 1; picked.length < n && k < 80; k++) {
      offer(cx + k * sep * 1.25);
      offer(cx - k * sep * 1.25);
    }
  };
  fill();
  // One side can be too narrow for its share (over an answer near 1), so the
  // rest go wherever they fit.
  balanced = false;
  if (picked.length < n) fill();
  const order = [...picked].sort((a, b) => a.y - b.y);
  return { choices: order.map((c) => c.s), answer: order.indexOf(picked[0]) };
}

function fractionChoices(p: Problem, r: Rng, n: number): { choices: string[]; answer: number } | null {
  const v = p.value;
  if (v.d <= B2) return null;
  const picked: Frac[] = [v];
  const room = sides(r, n);
  let balanced = true;
  const offer = (f: Frac) => {
    if (picked.length >= n) return;
    if (f.n <= B0 || cmp(f, one) > 0 || f.d > BigInt(2000)) return;
    if (picked.some((g) => eq(g, f))) return;
    const side = cmp(f, v) < 0 ? "under" : "over";
    if (balanced && room[side] === 0) return;
    room[side]--;
    picked.push(f);
  };
  const traps = p.traps.length > 0 ? [p.traps[0], ...r.shuffle(p.traps.slice(1))] : [];
  const near = [comp(v), mul(v, fr(2)), mul(v, half), fr(v.n + B1, v.d), fr(v.n - B1, v.d), mul(v, fr(3, 2)), mul(v, fr(2, 3)), fr(v.n, v.d + B1), fr(v.n, v.d - B1)];
  const all = [...traps, ...r.shuffle(near)];
  for (const f of all) offer(f);
  // A side without enough to offer leaves its share to the other.
  balanced = false;
  for (const f of all) offer(f);
  if (picked.length < n) return null;
  const order = [...picked].sort(cmp);
  return { choices: order.map(fq), answer: order.indexOf(v) };
}

/** The question a problem makes under these options: typed when choices is 0,
 * else that many choices, as fractions or as decimals to pick the closest of. */
export function toQuestion(p: Problem, r: Rng, o: EngineOptions = {}): Question {
  const want = o.choices ?? 4;
  if (!(want > 0)) return typed(p);
  const n = Math.min(6, Math.max(2, Math.round(want)));
  const base = { skill: p.skill, tag: p.tag, explain: p.explain };
  if ((p.kind ?? "prob") === "prob" && p.frac && !p.tight && p.value.d <= BigInt(400) && r.chance(o.style === "optiver" ? 0.3 : 0.4)) {
    const f = fractionChoices(p, r, n);
    if (f) return { ...base, kind: "choice", prompt: p.prompt, choices: f.choices, answer: f.answer };
  }
  const d = decimalChoices(p, r, n);
  return { ...base, kind: "choice", prompt: `${p.prompt}\nchoose the closest.`, choices: d.choices, answer: d.answer };
}

// ---------------------------------------------------------------------------
// The engine

export const PROB_SKILLS = ["prob.count", "prob.comb", "prob.cond", "prob.binom", "prob.ev", "prob.geom", "prob.markov"] as const;

/** How often each skill comes up, by firm style. Beat the Odds is mostly dice,
 * cards, coins and Bayes; SIG leans on expected value and betting; Citadel on
 * conditioning and states. */
const WEIGHTS: Record<string, Record<string, number>> = {
  optiver: { "prob.count": 3, "prob.comb": 2, "prob.cond": 2, "prob.binom": 2, "prob.ev": 1, "prob.geom": 1, "prob.markov": 1 },
  sig: { "prob.count": 1, "prob.comb": 1, "prob.cond": 1, "prob.binom": 2, "prob.ev": 3, "prob.geom": 2, "prob.markov": 1 },
  citadel: { "prob.count": 1, "prob.comb": 1, "prob.cond": 3, "prob.binom": 1, "prob.ev": 2, "prob.geom": 2, "prob.markov": 3 },
};

/** A problem for these options. Throws only on a bug; the engine catches it. */
export function makeProblem(r: Rng, o: EngineOptions = {}): Problem {
  const style = o.style ?? "";
  const base = o.level === 1 || o.level === 2 || o.level === 3 ? o.level : 2;
  const lv = style === "citadel" ? Math.min(3, base + 1) : base;
  const asked = (o.skills ?? []).filter((s) => (PROB_SKILLS as readonly string[]).includes(s));
  const skills: string[] = asked.length > 0 ? asked : [...PROB_SKILLS];
  const w = WEIGHTS[style];
  const weights = skills.map((s) => w?.[s] ?? 1);
  let pickAt = r.next() * weights.reduce((a, b) => a + b, 0);
  let skill = skills[skills.length - 1];
  for (let i = 0; i < skills.length; i++) {
    pickAt -= weights[i];
    if (pickAt < 0) {
      skill = skills[i];
      break;
    }
  }
  const families = FAMILIES.filter((f) => f.skill === skill && f.level <= lv);
  const family = r.pick(families);
  const made = family.make(r, lv);
  const explain = made.explain.replace(/= ≈/g, "≈").replace(/(\d+\/\d+) = \1(?![\d/])/g, "$1");
  return { ...made, explain, family: family.id, skill, level: lv, tag: tagOf(family) };
}

/** Both the problem (with its exact answer and numbers, for checking) and the
 * question the runner asks. */
export function build(r: Rng, o: EngineOptions = {}): { problem: Problem; question: Question } {
  const problem = makeProblem(r, o);
  return { problem, question: toQuestion(problem, r, o) };
}

// A count.differ question, so it carries that family's tag.
const FALLBACK: Question = {
  kind: "choice",
  skill: "prob.count",
  tag: "differ",
  prompt: "two fair 8-sided dice are rolled. what is the probability that they show different numbers?",
  choices: ["1/8", "7/9", "7/8", "63/64"],
  answer: 2,
  explain: "whatever the first shows, the second misses it with chance 7/8 = 0.875.",
};

export const probabilityEngine: Engine = {
  id: "probability",
  skills: PROB_SKILLS,
  make(r, _i, o) {
    try {
      return build(r, o).question;
    } catch {
      return FALLBACK;
    }
  },
};

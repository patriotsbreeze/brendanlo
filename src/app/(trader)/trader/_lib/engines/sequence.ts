import type { ChoiceQ, Engine, EngineOptions, NumberQ, Question, Rng } from "../questions.ts";

/* Number sequences: spot the rule, give the next term. Optiver's NumberLogic
 * is the model (27 in 25 minutes, 5 choices): interleaved series, alternating
 * operations, recurrences, fraction sequences.
 *
 * Every question is made from a rule, and then checked against a family of
 * other rules a test-taker could reasonably see in the same terms (differences,
 * ratios, alternating steps, two series, recurrences, primes …; see `fits`).
 * A question is thrown away unless its own answer is the best-supported
 * continuation and no other well-supported rule gives a different one, and no
 * wrong choice is what some rule that fits the terms would give.
 * scripts/verify-trader-sequence.mts re-derives all of it independently. */

export const SEQ_SKILLS = ["seq.arith", "seq.geom", "seq.alt", "seq.inter", "seq.rec", "seq.frac", "seq.poly"] as const;
export type SeqSkill = (typeof SEQ_SKILLS)[number];

/** A term as written: n/d with d >= 1 (d = 1 for a whole number). */
export type Term = { n: number; d: number };

/** "int": whole numbers. "raw": fractions written as made, numerator and
 * denominator each following their own rule (so 6/8 stays 6/8). "value":
 * fractions written in lowest terms, the values following the rule. */
export type Shape = "int" | "raw" | "value";

/** Each maker's kind tag, for the stats: the question's tag, stored with its
 * skill as "seq.arith.second", so a tag here is never renamed or reused. The
 * names a reader sees are in _lib/kinds/sequence.ts. */
const TAGS = {
  "arith.const": "constant",
  "arith.second": "second",
  "arith.geomdiff": "geom-diff",
  "arith.third": "third",
  "geom.const": "constant",
  "geom.alt": "alternating",
  "geom.growing": "growing",
  "geom.affine": "affine",
  "alt.two": "two-steps",
  "alt.growing": "growing",
  "alt.three": "three-steps",
  "inter.two": "two-series",
  "inter.dep": "dependent",
  "rec.fib": "fibonacci",
  "rec.linear": "linear",
  "rec.shift": "fibonacci-offset",
  "rec.product": "product",
  "frac.simple": "num-den-steps",
  "frac.mixed": "num-den-mixed",
  "frac.named": "num-den-famous",
  "frac.valuestep": "value-step",
  "frac.valuegeom": "value-ratio",
  "frac.interleaved": "two-series",
  "poly.squares": "squares",
  "poly.closed": "closed-form",
  "poly.primes": "primes",
  "poly.primediff": "prime-diff",
  "poly.squarediff": "square-diff",
  "poly.primesq": "prime-squares",
} as const;
type Family = keyof typeof TAGS;

export type Gen = {
  skill: SeqSkill;
  /** Which maker, e.g. "inter.two", for the verify script's coverage; its
   * question's tag is TAGS[family]. */
  family: Family;
  shape: Shape;
  /** The shown terms, then the answer. */
  terms: Term[];
  /** How many leading terms are given rather than made by `rule`. */
  seeds: number;
  /** Term k from the terms before it (k >= seeds). The verify script runs it
   * on the terms as parsed back from the prompt. */
  rule(k: number, prev: readonly Term[]): Term;
  explain: string;
  /** Plausible wrong continuations, best first. Filtered before use. */
  wrong: Term[];
};

// ---------------------------------------------------------------- numbers

const LIMIT = 99999;
const FRAC_LIMIT = 999;

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};
const int = (n: number): Term => ({ n, d: 1 });
const frac = (n: number, d: number): Term => (d < 0 ? { n: -n, d: -d } : { n, d });
const valueOf = (t: Term) => t.n / t.d;
const lowest = (t: Term): Term => {
  const g = gcd(t.n, t.d) || 1;
  return { n: t.n / g, d: t.d / g };
};

const MINUS = "−";
/** A whole number as shown: unicode minus. */
const num = (x: number) => (x < 0 ? MINUS + -x : String(x));
/** A number after an operator: negatives in brackets. */
const arg = (x: number) => (x < 0 ? `(${MINUS}${-x})` : String(x));
const showFrac = (t: Term) => (t.d === 1 ? num(t.n) : (t.n < 0 ? MINUS : "") + Math.abs(t.n) + "/" + t.d);

export function showTerm(t: Term, shape: Shape): string {
  return showFrac(shape === "value" ? lowest(t) : t);
}

/** "+ 3", "− 3". */
const plus = (x: number) => (x < 0 ? `${MINUS} ${-x}` : `+ ${x}`);
/** "+3", "−3", for lists of steps. */
const step = (x: number) => (x < 0 ? MINUS + -x : "+" + x);
const list = (xs: readonly number[]) => xs.map(num).join(", ");
const steps = (xs: readonly number[]) => xs.map(step).join(", ");
const terms = (ts: readonly Term[], shape: Shape) => ts.map((t) => showTerm(t, shape)).join(", ");

const diffsOf = (xs: readonly number[]) => xs.slice(1).map((x, i) => x - xs[i]);

const PRIMES: number[] = (() => {
  const max = 2000;
  const sieve = new Uint8Array(max + 1);
  const out: number[] = [];
  for (let i = 2; i <= max; i++) {
    if (sieve[i]) continue;
    out.push(i);
    for (let j = i * i; j <= max; j += i) sieve[j] = 1;
  }
  return out;
})();
const PRIME_INDEX = new Map(PRIMES.map((p, i) => [p, i]));
/** Squares, cubes, triangular numbers, n × (n + 1), factorials: from 0 (0! = 1). */
const KNOWN: readonly number[][] = [
  Array.from({ length: 320 }, (_, n) => n * n),
  Array.from({ length: 50 }, (_, n) => n ** 3),
  Array.from({ length: 450 }, (_, n) => (n * (n + 1)) / 2),
  Array.from({ length: 320 }, (_, n) => n * (n + 1)),
  Array.from({ length: 10 }, (_, n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }),
];
/** Where each of those numbers sits: value -> [list, index]. */
const KNOWN_AT = new Map<number, [readonly number[], number][]>();
for (const K of KNOWN) K.forEach((v, s) => KNOWN_AT.set(v, [...(KNOWN_AT.get(v) ?? []), [K, s]]));

// ---------------------------------------------------------------- rules a reader could see

/** A rule that fits the shown terms and what it says comes next. `conf` is how
 * many shown terms it got right beyond the ones it needed to pin it down;
 * `own` is that count for the part of the rule that makes the next term (for
 * two series or cycling steps, only the half or the step that comes next). */
type Fit = { next: number; conf: number; own: number };

const EPS = 1e-9;
const same = (a: number, b: number) => Math.abs(a - b) <= EPS * Math.max(1, Math.abs(a), Math.abs(b));
const allSame = (xs: readonly number[]) => xs.length > 0 && xs.every((x) => same(x, xs[0]));
const isWhole = (x: number) => same(x, Math.round(x));
const fit = (next: number, conf: number): Fit => ({ next, conf, own: conf });

/** Rules on a plain run of numbers (also used on each half of two series). */
function plainFits(t: readonly number[], out: Fit[]): void {
  const m = t.length;
  if (m < 2) return;
  // k-th differences constant, k = 1..4.
  let row = [...t];
  const lasts: number[] = [];
  for (let k = 1; k <= 4 && row.length >= 2; k++) {
    lasts.push(row[row.length - 1]);
    row = diffsOf(row);
    if (allSame(row)) {
      let next = row[0];
      for (let j = lasts.length - 1; j >= 0; j--) next += lasts[j];
      out.push(fit(next, row.length - 1));
      break; // higher orders agree
    }
  }
  if (t.every((x) => x !== 0)) {
    const r = t.slice(1).map((x, i) => x / t[i]);
    if (allSame(r)) out.push(fit(t[m - 1] * r[0], m - 2));
    else if (r.length >= 2) {
      // Ratios that grow by a step, or by a factor.
      const dr = diffsOf(r);
      if (allSame(dr)) out.push(fit(t[m - 1] * (r[r.length - 1] + dr[0]), m - 3));
      if (r.every((x) => x !== 0)) {
        const rr = r.slice(1).map((x, i) => x / r[i]);
        if (allSame(rr)) out.push(fit(t[m - 1] * r[r.length - 1] * rr[0], m - 3));
      }
    }
  }
  // x -> p x + q
  if (m >= 3 && !same(t[1], t[0])) {
    const p = (t[2] - t[1]) / (t[1] - t[0]);
    const q = t[1] - p * t[0];
    if (t.every((x, i) => i === 0 || same(x, p * t[i - 1] + q))) out.push(fit(p * t[m - 1] + q, m - 3));
  }
  // t(n) = p t(n-1) + q t(n-2) (+ c), small whole p and q. The plain sum of
  // the two before is the one everybody knows, so it needs no coefficients
  // found: 2, 3, 5, 8 confirms it as well as it confirms +1, +2, +3.
  if (m >= 4) {
    for (let p = -6; p <= 6; p++) {
      for (let q = -6; q <= 6; q++) {
        if (p === 0 && q === 0) continue;
        const c = t[2] - p * t[1] - q * t[0];
        let ok = true;
        for (let i = 3; i < m && ok; i++) ok = same(t[i], p * t[i - 1] + q * t[i - 2] + c);
        const fib = p === 1 && q === 1 && same(c, 0);
        if (ok) out.push(fit(p * t[m - 1] + q * t[m - 2] + c, m - 2 - (fib ? 1 : same(c, 0) ? 2 : 3)));
      }
    }
  }
  // The sum of the three before; the product of the two before.
  if (m >= 5 && t.every((x, i) => i < 3 || same(x, t[i - 1] + t[i - 2] + t[i - 3]))) out.push(fit(t[m - 1] + t[m - 2] + t[m - 3], m - 3));
  if (m >= 3 && t.every((x, i) => i < 2 || same(x, t[i - 1] * t[i - 2]))) out.push(fit(t[m - 1] * t[m - 2], m - 2));
  // Primes: the primes in a row, differences that are, squares of them.
  if (t.every(isWhole)) {
    const at = (xs: readonly number[]) => {
      const i = PRIME_INDEX.get(Math.round(xs[0]));
      if (i === undefined) return -1;
      return xs.every((x, j) => PRIMES[i + j] === Math.round(x)) ? i : -1;
    };
    const i = at(t);
    if (i >= 0 && i + m < PRIMES.length) out.push(fit(PRIMES[i + m], m - 1));
    // One off the primes: 6, 10, 12, 16, 18 is also 7, 11, 13, 17, 19 less 1.
    for (const c of [-1, 1]) {
      const k = at(t.map((x) => x - c));
      if (k >= 0 && k + m < PRIMES.length) out.push(fit(PRIMES[k + m] + c, m - 2));
    }
    // Famous numbers in a row: 1, 8, 27 reads as cubes and 1, 2, 6 as
    // factorials, whatever else they are.
    for (const [K, s] of KNOWN_AT.get(Math.round(t[0])) ?? []) {
      if (s + m < K.length && t.every((x, j) => K[s + j] === Math.round(x))) out.push(fit(K[s + m], m - 2));
    }
    const d = diffsOf(t);
    const j = at(d);
    if (j >= 0 && j + d.length < PRIMES.length) out.push(fit(t[m - 1] + PRIMES[j + d.length], d.length - 1));
    if (t.every((x) => x > 0 && isWhole(Math.sqrt(x)))) {
      const k = at(t.map((x) => Math.round(Math.sqrt(x))));
      if (k >= 0 && k + m < PRIMES.length) out.push(fit(PRIMES[k + m] ** 2, m - 1));
    }
  }
}

/** Steps that cycle with period P: each class of step is a constant add or
 * multiply, an add or multiply that grows steadily, or x -> p x + q. */
function cycleFits(t: readonly number[], P: number, out: Fit[]): void {
  const m = t.length;
  if (m - 1 < P + 1) return;
  const classes: { from: number[]; to: number[] }[] = Array.from({ length: P }, () => ({ from: [], to: [] }));
  for (let j = 0; j + 1 < m; j++) {
    classes[j % P].from.push(t[j]);
    classes[j % P].to.push(t[j + 1]);
  }
  const x = t[m - 1];
  const models = classes.map(({ from, to }) => {
    const n = from.length;
    const res: Fit[] = [];
    const d = to.map((y, i) => y - from[i]);
    const r = from.every((v) => v !== 0) ? to.map((y, i) => y / from[i]) : null;
    if (allSame(d)) res.push(fit(x + d[0], n - 1));
    if (r && allSame(r)) res.push(fit(x * r[0], n - 1));
    if (n >= 2) {
      const dd = diffsOf(d);
      if (allSame(dd)) res.push(fit(x + d[n - 1] + dd[0], n - 2));
      // Adds that double (or triple …) each time: +2, +4, +8.
      if (d.every((v) => v !== 0)) {
        const rd = d.slice(1).map((v, i) => v / d[i]);
        if (allSame(rd)) res.push(fit(x + d[n - 1] * rd[0], n - 2));
      }
      if (r) {
        const dr = diffsOf(r);
        if (allSame(dr)) res.push(fit(x * (r[n - 1] + dr[0]), n - 2));
      }
      const k = from.findIndex((v) => !same(v, from[0]));
      if (k > 0) {
        const p = (to[k] - to[0]) / (from[k] - from[0]);
        const q = to[0] - p * from[0];
        if (from.every((v, i) => same(to[i], p * v + q))) res.push(fit(p * x + q, n - 2));
      }
    }
    return res;
  });
  const nextClass = (m - 1) % P;
  let rest = 0;
  for (let c = 0; c < P; c++) {
    if (c === nextClass) continue;
    if (models[c].length === 0) return;
    rest += Math.max(...models[c].map((f) => f.conf));
  }
  for (const f of models[nextClass]) out.push({ next: f.next, conf: f.conf + rest, own: f.conf });
}

/** Two series on alternate terms. Each half follows a plain rule, or each of
 * its terms is made from the two terms just before it (a t(n-1) + b t(n-2)). */
function interleaveFits(t: readonly number[], out: Fit[]): void {
  const m = t.length;
  if (m < 5) return;
  const models = [0, 1].map((par) => {
    const res: Fit[] = [];
    plainFits(t.filter((_, i) => i % 2 === par), res);
    const at = [];
    for (let n = 2; n < m; n++) if (n % 2 === par) at.push(n);
    if (at.length >= 2) {
      for (let a = -3; a <= 3; a++) {
        for (let b = -3; b <= 3; b++) {
          if (a === 0) continue; // b alone is a plain rule on the half
          if (at.every((n) => same(t[n], a * t[n - 1] + b * t[n - 2]))) res.push(fit(a * t[m - 1] + b * t[m - 2], at.length - 2));
        }
      }
    }
    return res.filter((f) => f.conf >= 0);
  });
  const nextPar = m % 2;
  const other = models[1 - nextPar];
  if (other.length === 0) return;
  const rest = Math.max(...other.map((f) => f.conf));
  for (const f of models[nextPar]) out.push({ next: f.next, conf: f.conf + rest, own: f.conf });
}

function fits(t: readonly number[]): Fit[] {
  const out: Fit[] = [];
  plainFits(t, out);
  for (const P of [2, 3, 4]) cycleFits(t, P, out);
  interleaveFits(t, out);
  return out.filter((f) => Number.isFinite(f.next) && f.conf >= 0);
}

/** Every continuation some rule would give, by value. For fractions,
 * numerators and denominators are also read as series of their own. */
function alternatives(shown: readonly Term[], shape: Shape): Fit[] {
  if (shape === "int") return fits(shown.map((t) => t.n));
  const written = shown.map((t) => (shape === "value" ? lowest(t) : t));
  const out = fits(shown.map(valueOf));
  const nums = fits(written.map((t) => t.n)).filter((f) => f.conf >= 1);
  const dens = fits(written.map((t) => t.d)).filter((f) => f.conf >= 1 && !same(f.next, 0));
  for (const a of nums) for (const b of dens) out.push({ next: a.next / b.next, conf: a.conf + b.conf, own: Math.min(a.own, b.own) });
  return out;
}

/** Whether the answer is the clear continuation. Only rules whose deciding
 * part is itself confirmed count: one of them must give the answer, and every
 * one that gives something else must have less support than that and fewer
 * than two confirming terms. */
function clear(alts: readonly Fit[], answer: number): boolean {
  const strong = alts.filter((f) => f.own >= 1);
  let best = 0;
  for (const f of strong) if (same(f.next, answer)) best = Math.max(best, f.conf);
  if (best < 1) return false;
  return strong.every((f) => same(f.next, answer) || (f.conf < 2 && f.conf < best));
}

// ---------------------------------------------------------------- makers

type Maker = (r: Rng, level: number) => Gen | null;

const sign = (r: Rng, p = 0.5) => (r.chance(p) ? -1 : 1);

/** A whole-number sequence of m shown terms plus the answer. */
function ints(
  skill: SeqSkill,
  family: Family,
  seeds: readonly number[],
  m: number,
  next: (k: number, prev: readonly number[]) => number,
  explain: (t: readonly number[]) => string,
  wrong: (t: readonly number[]) => number[],
): Gen | null {
  const t = [...seeds];
  for (let k = seeds.length; k <= m; k++) t.push(next(k, t));
  if (!t.every((x) => Number.isSafeInteger(x) && Math.abs(x) <= LIMIT)) return null;
  return {
    skill,
    family,
    shape: "int",
    terms: t.map(int),
    seeds: seeds.length,
    rule: (k, prev) => int(next(k, prev.map((p) => p.n))),
    explain: explain(t),
    wrong: wrong(t).filter(Number.isSafeInteger).map(int),
  };
}

/** Last shown, the one before, and the answer. */
const ends = (t: readonly number[]) => ({ ans: t[t.length - 1], last: t[t.length - 2], prev: t[t.length - 3] });

// ---- seq.arith

const arithConst: Maker = (r, level) => {
  const d = level === 1 ? r.int(2, 9) * sign(r, 0.2) : r.int(11, 39) * sign(r, 0.35);
  const a0 = level === 1 ? r.int(1, 30) + (d < 0 ? 50 : 0) : r.int(10, 250);
  return ints("seq.arith", "arith.const", [a0], r.int(5, 6), (k, p) => p[k - 1] + d,
    (t) => { const { ans, last } = ends(t); return `the same step, ${step(d)}, each time; next is ${num(last)} ${plus(d)} = ${num(ans)}`; },
    (t) => { const { ans, last } = ends(t); return [ans + d, last - d, ans + 1, ans - 1, ans + 10, ans - 10]; });
};

const arithSecond: Maker = (r, level) => {
  let e0: number, c: number, a0: number;
  if (level === 1) [e0, c, a0] = [r.int(1, 5), r.int(1, 3), r.int(1, 20)];
  else if (level === 2) {
    if (r.chance(0.3)) [e0, c] = [r.int(15, 30), -r.int(2, 5)];
    else [e0, c] = [r.int(-6, 8), r.int(2, 7)];
    a0 = r.int(-10, 60);
  } else [e0, c, a0] = [r.int(-15, 25), r.int(3, 12) * sign(r, 0.3), r.int(-20, 120)];
  const e = (j: number) => e0 + j * c;
  return ints("seq.arith", "arith.second", [a0], r.int(5, 6), (k, p) => p[k - 1] + e(k - 1),
    (t) => {
      const { ans, last } = ends(t);
      const d = diffsOf(t);
      const shown = d.slice(0, -1);
      return `differences ${list(shown)} ${c > 0 ? "go up" : "go down"} by ${Math.abs(c)}; next difference is ${num(d[d.length - 1])}, so ${num(last)} ${plus(d[d.length - 1])} = ${num(ans)}`;
    },
    (t) => { const { ans, last } = ends(t); const d = diffsOf(t); return [ans - c, ans + c, last - d[d.length - 1], ans + 2 * c, ans + 1, ans - 1]; });
};

const arithGeomDiff: Maker = (r, level) => {
  const ratio = level === 3 ? r.pick([2, 3, -2]) : r.pick([2, 3]);
  const e0 = r.int(1, ratio === 3 ? 3 : 5) * sign(r, level === 3 ? 0.3 : 0);
  const a0 = r.int(-10, 30);
  // When the first difference is a0 × (ratio − 1) the terms are just a0 × ratio^n
  // (2, 4, 8, 16, …): a ratio question, not a differences one.
  if (e0 === a0 * (ratio - 1)) return null;
  return ints("seq.arith", "arith.geomdiff", [a0], r.int(5, 6), (k, p) => p[k - 1] + e0 * ratio ** (k - 1),
    (t) => {
      const { ans, last } = ends(t);
      const d = diffsOf(t);
      return `differences ${list(d.slice(0, -1))} are each × ${arg(ratio)} the one before; next difference is ${num(d[d.length - 1])}, so ${num(last)} ${plus(d[d.length - 1])} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last } = ends(t);
      const d = diffsOf(t);
      const ld = d[d.length - 2];
      const pd = d[d.length - 3];
      return [last + ld, last + 2 * ld - pd, last * ratio, ans + e0, ans - e0, ans + 1, ans - 1];
    });
};

const arithThird: Maker = (r) => {
  const e0 = r.int(1, 6);
  const s0 = r.int(1, 5);
  const g = r.int(1, 3);
  const a0 = r.int(1, 20);
  const e = (j: number) => {
    let x = e0;
    for (let i = 0; i < j; i++) x += s0 + i * g;
    return x;
  };
  return ints("seq.arith", "arith.third", [a0], r.int(6, 7), (k, p) => p[k - 1] + e(k - 1),
    (t) => {
      const { ans, last } = ends(t);
      const d = diffsOf(t);
      const s = diffsOf(d);
      const ld = d[d.length - 1];
      return `differences ${list(d.slice(0, -1))} grow by ${steps(s.slice(0, -1))}; next difference is ${num(d[d.length - 2])} ${plus(s[s.length - 1])} = ${num(ld)}, so ${num(last)} ${plus(ld)} = ${num(ans)}`;
    },
    (t) => { const { ans } = ends(t); return [ans - g, ans + g, ans - 2 * g, ans + 1, ans - 1]; });
};

// ---- seq.geom

/** The ratio as a word: "× 2", "÷ 2", "× 3/2", "× (−2)". */
function ratioWords(p: number, q: number): string {
  if (q === 1) return `× ${arg(p)}`;
  if (p === 1) return `÷ ${q}`;
  if (p === -1) return `÷ ${arg(-q)}`;
  return `× ${p < 0 ? `(${MINUS}${-p}/${q})` : `${p}/${q}`}`;
}

const geomConst: Maker = (r, level) => {
  const options: [number, number][] =
    level === 1 ? [[2, 1], [3, 1], [1, 2]]
    : level === 2 ? [[2, 1], [3, 1], [4, 1], [-2, 1], [-3, 1], [1, 2], [1, 3], [5, 1]]
    : [[3, 2], [2, 3], [-3, 2], [-2, 1], [-3, 1], [-1, 2], [5, 2], [4, 1]];
  const [p, q] = r.pick(options);
  const m = r.int(5, 6);
  const c = r.int(1, q === 1 ? (Math.abs(p) >= 4 ? 3 : 6) : level === 3 ? 3 : 7) * (level === 3 ? sign(r, 0.2) : 1);
  const a0 = c * q ** m;
  const w = ratioWords(p, q);
  return ints("seq.geom", "geom.const", [a0], m, (k, prev) => (prev[k - 1] * p) / q,
    (t) => { const { ans, last } = ends(t); return `each term is the last ${w}; next is ${num(last)} ${w} = ${num(ans)}`; },
    (t) => {
      const { ans, last, prev } = ends(t);
      return [-ans, last + (last - prev), (ans * p) / q, (last * (p + q)) / q, (last * (p - q)) / q, ans + 1, ans - 1];
    });
};

const geomAlt: Maker = (r, level) => {
  const pairs: [number, number][] = level === 3 ? [[3, 4], [-2, 3], [2, -3], [4, 3], [2, 5]] : [[2, 3], [3, 2], [2, 4], [2, 5], [4, 2]];
  const [a, b] = r.pick(pairs);
  const a0 = r.int(1, level === 3 ? 3 : 4);
  const op = (j: number) => (j % 2 === 0 ? a : b);
  return ints("seq.geom", "geom.alt", [a0], r.int(6, 7), (k, p) => p[k - 1] * op(k - 1),
    (t) => {
      const { ans, last } = ends(t);
      const k = t.length - 1;
      return `multiply by ${arg(a)} and by ${arg(b)} in turn; the last step was × ${arg(op(k - 2))}, so next is ${num(last)} × ${arg(op(k - 1))} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last, prev } = ends(t);
      const k = t.length - 1;
      return [last * op(k - 2), last * a * b, last * (op(k - 1) + 1), last + (last - prev), -ans, ans + 1];
    });
};

const geomGrowing: Maker = (r, level) => {
  const r0 = level === 3 ? r.pick([1, 2, 3]) : r.pick([1, 2]);
  const a0 = r.int(1, level === 3 ? 4 : 5) * (level === 3 ? sign(r, 0.2) : 1);
  return ints("seq.geom", "geom.growing", [a0], r.int(5, 6), (k, p) => p[k - 1] * (r0 + k - 1),
    (t) => {
      const { ans, last } = ends(t);
      const n = t.length - 1;
      const rs = Array.from({ length: n - 1 }, (_, j) => r0 + j).join(", ");
      return `multiplied by ${rs} in turn; next is × ${r0 + n - 1}: ${num(last)} × ${r0 + n - 1} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last } = ends(t);
      const rn = r0 + t.length - 2;
      return [last * (rn - 1), last * (rn + 1), ans + last, ans - last, ans + 1, ans - 1];
    });
};

const geomAffine: Maker = (r, level) => {
  const p = level === 3 ? r.pick([2, 3, -2, 4]) : r.pick([2, 3]);
  const q = (level === 3 ? r.int(1, 9) : r.int(1, 4)) * sign(r);
  const a0 = r.int(1, 6);
  if (a0 * (1 - p) === q) return null; // a fixed point: the same number forever
  return ints("seq.geom", "geom.affine", [a0], r.int(5, 6), (k, prev) => p * prev[k - 1] + q,
    (t) => { const { ans, last } = ends(t); return `each term is the last × ${arg(p)}, then ${plus(q)}; next is ${num(last)} × ${arg(p)} ${plus(q)} = ${num(ans)}`; },
    (t) => { const { ans, last, prev } = ends(t); return [p * last, p * last - q, p * last + 2 * q, last + (last - prev), ans + 1, ans - 1]; });
};

// ---- seq.alt

type Op = { k: "+" | "×" | "÷"; v: number };
const apply = (o: Op, x: number) => (o.k === "+" ? x + o.v : o.k === "×" ? x * o.v : x / o.v);
const opWords = (o: Op) => (o.k === "+" ? plus(o.v) : `${o.k} ${arg(o.v)}`);
const add = (v: number): Op => ({ k: "+", v });
const mul = (v: number): Op => ({ k: "×", v });

const altTwo: Maker = (r, level) => {
  const k = () => r.int(level === 1 ? 1 : 2, level === 1 ? 9 : level === 2 ? 15 : 25);
  const pairs: (() => [Op, Op])[] =
    level === 1
      ? [() => [mul(2), add(k())], () => [mul(2), add(-k())], () => { const b = r.int(2, 8); return [add(b + r.int(1, 6)), add(-b)]; }, () => [add(k()), mul(2)]]
      : level === 2
        ? [() => [mul(3), add(-k())], () => [mul(2), add(k())], () => [mul(3), add(k())], () => [add(k()), mul(2)], () => [mul(4), { k: "÷", v: 2 }], () => [add(-k()), mul(3)], () => [mul(2), add(-k())]]
        : [() => [mul(3), add(-k())], () => [mul(-2), add(k())], () => [mul(4), { k: "÷", v: 2 }], () => [mul(6), { k: "÷", v: 3 }], () => [add(k()), mul(3)], () => [mul(2), add(-k() - 10)], () => [mul(3), { k: "÷", v: 2 }]];
  let [A, B] = r.pick(pairs)();
  let start = r.int(level === 1 ? 1 : 2, level === 1 ? 9 : 12);
  // A ÷ only ever follows the × that makes it exact; if it comes first, the start must divide.
  if (r.chance(0.5)) {
    [A, B] = [B, A];
    if (A.k === "÷") start *= A.v;
  }
  const op = (j: number) => (j % 2 === 0 ? A : B);
  const m = level === 1 ? 6 : level === 2 ? r.int(6, 7) : r.int(7, 8);
  const g = ints("seq.alt", "alt.two", [start], m, (kk, p) => apply(op(kk - 1), p[kk - 1]),
    (t) => {
      const { ans, last } = ends(t);
      const n = t.length - 1;
      return `two steps take turns: ${opWords(A)}, then ${opWords(B)}; the last step was ${opWords(op(n - 2))}, so next is ${num(last)} ${opWords(op(n - 1))} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last, prev } = ends(t);
      const n = t.length - 1;
      const o = op(n - 1);
      return [apply(op(n - 2), last), apply(B, apply(A, last)), apply({ ...o, v: o.v + 1 }, last), last + (last - prev), ans + 1, ans - 1];
    });
  if (g && new Set(g.terms.map((t) => t.n)).size < g.terms.length - 1) return null; // stalls
  return g;
};

const altGrowing: Maker = (r, level) => {
  const A = level === 3 ? r.pick([mul(2), mul(3), mul(-2)]) : mul(2);
  const b0 = r.int(1, 5) * (level === 3 ? sign(r, 0.3) : 1);
  const s = r.int(1, 3);
  const aFirst = r.chance(0.5);
  const start = r.int(1, 5);
  const isA = (j: number) => (j % 2 === 0) === aFirst;
  const bAt = (j: number) => b0 + Math.floor(j / 2) * s;
  const opAt = (j: number): Op => (isA(j) ? A : add(bAt(j)));
  const g = ints("seq.alt", "alt.growing", [start], r.int(7, 8), (k, p) => apply(opAt(k - 1), p[k - 1]),
    (t) => {
      const { ans, last } = ends(t);
      const n = t.length - 1;
      const adds = `${plus(b0)}, ${plus(b0 + s)}, ${plus(b0 + 2 * s)}, …`;
      const turns = aFirst ? `${opWords(A)} and ${adds}` : `${adds} and ${opWords(A)}`;
      return `${turns} take turns; next is ${num(last)} ${opWords(opAt(n - 1))} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last, prev } = ends(t);
      const n = t.length - 1;
      const o = opAt(n - 1);
      const w = o.k === "+" ? [last + o.v - s, last + o.v + s, apply(A, last)] : [last + bAt(n - 2), last + bAt(n - 2) + s];
      return [...w, last + (last - prev), ans + 1, ans - 1];
    });
  // A start that comes straight back (5, 10, 5, 10, …) looks like a repeat, not a rule;
  // so does a "+ 0" step.
  if (g && new Set(g.terms.map((t) => t.n)).size < g.terms.length - 1) return null;
  if (g && g.terms.some((_, j) => j < g.terms.length - 1 && !isA(j) && bAt(j) === 0)) return null;
  return g;
};

const altThree: Maker = (r) => {
  const up = r.int(1, 9);
  // + k then − k would undo each other and repeat numbers (3, 9, 18, 9, 27, 36, 27, …).
  const down = r.pick([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => v !== up));
  const ops = r.shuffle([add(up), mul(r.pick([2, 3])), add(-down)]);
  const start = r.int(1, 9);
  const op = (j: number) => ops[j % 3];
  const g = ints("seq.alt", "alt.three", [start], r.int(7, 8), (k, p) => apply(op(k - 1), p[k - 1]),
    (t) => {
      const { ans, last } = ends(t);
      const n = t.length - 1;
      return `three steps repeat: ${ops.map(opWords).join(", ")}; next is ${opWords(op(n - 1))}: ${num(last)} ${opWords(op(n - 1))} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last, prev } = ends(t);
      const n = t.length - 1;
      return [apply(op(n), last), apply(op(n + 1), last), last + (last - prev), ans + 1, ans - 1];
    });
  if (g && new Set(g.terms.map((t) => t.n)).size < g.terms.length - 1) return null;
  return g;
};

// ---- seq.inter

/** One of two series: its j-th term, its description, and wrong steps. */
type Series = { at(j: number): number; words: (shown: number) => string; kind: string };

function series(r: Rng, kind: "step" | "grow" | "geom", level: number): Series {
  if (kind === "step") {
    const d = r.int(level === 1 ? 2 : 3, level === 1 ? 9 : level === 2 ? 15 : 25) * sign(r, 0.4);
    let a = r.int(1, 40) + (d < 0 ? 60 : 0);
    // Three terms d, 2d, 3d also read as "the sum of the two before" (6, 12, 18 → 30).
    if (a === d) a += 1;
    return { kind, at: (j) => a + j * d, words: () => step(d) };
  }
  if (kind === "grow") {
    const e0 = r.int(1, 6);
    const c = r.int(1, level === 3 ? 3 : 2) * (level === 3 ? sign(r, 0.25) : 1);
    const a = r.int(1, 40) + (c < 0 ? 30 : 0);
    const at = (j: number) => a + j * e0 + (c * j * (j - 1)) / 2;
    return { kind, at, words: (shown) => steps(Array.from({ length: shown - 1 }, (_, j) => e0 + j * c)) };
  }
  const ratio = r.pick([2, 3, -2]);
  const a = r.int(1, ratio === 3 ? 4 : 6);
  return { kind, at: (j) => a * ratio ** j, words: () => `× ${arg(ratio)}` };
}

const interTwo: Maker = (r, level) => {
  const kinds: ["step" | "grow" | "geom", "step" | "grow" | "geom"] =
    level === 1 ? ["step", "step"]
    : level === 2 ? ["step", r.pick(["grow", "geom"] as const)]
    : [r.pick(["grow", "geom", "step"] as const), r.pick(["grow", "geom"] as const)];
  const [ka, kb] = r.chance(0.5) ? kinds : [kinds[1], kinds[0]];
  const E = series(r, ka, level);
  const O = series(r, kb, level);
  let m = level === 1 ? r.int(6, 7) : r.int(7, 8);
  // The series that makes the answer must be confirmed. Three terms confirm a
  // constant step, but not a growing step or a ratio: 1, 2, 4 could go on to
  // 7 or 8, and 5, 8, 13 to 20 or 21. Those need four, so the even series
  // (m = 8) decides.
  if ((m % 2 === 0 ? E : O).kind !== "step" && Math.floor(m / 2) < 4) m = 8;
  const at = (k: number) => (k % 2 === 0 ? E.at(k / 2) : O.at((k - 1) / 2));
  // The rule from the terms before: the same series' last term, stepped on.
  const next = (k: number, p: readonly number[]) => p[k - 2] + (at(k) - at(k - 2));
  const seeds = [at(0), at(1)];
  const g = ints("seq.inter", "inter.two", seeds, m, next,
    (t) => {
      const { ans } = ends(t);
      const shown = t.slice(0, -1);
      const ev = shown.filter((_, i) => i % 2 === 0);
      const od = shown.filter((_, i) => i % 2 === 1);
      const [S, half] = m % 2 === 0 ? [E, ev] : [O, od];
      const before = half[half.length - 1];
      const d = ans - before;
      const how = S.kind === "geom" ? `${num(before)} × ${arg(ans / before)}` : `${num(before)} ${plus(d)}`;
      return `two series: ${list(ev)} (${E.words(ev.length)}) and ${list(od)} (${O.words(od.length)}); next is ${how} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last, prev } = ends(t);
      const k = t.length - 1;
      const before = t[k - 2];
      const d = ans - before;
      const dPrev = before - t[k - 4];
      const other = at(k + 1);
      return [other, last + (last - prev), before + dPrev, ans + (d - dPrev), ans + 1, ans - 1, before + (at(k + 1) - at(k - 1))];
    });
  // Series that keep landing on each other's numbers (7, 23, 15, 31, 23, 39, 31)
  // read as some other pattern; a series that stands still (+ 2, + 0) or two
  // equal neighbours (17, 17, 19, 28, …) look like a slip.
  if (g && new Set(g.terms.map((t) => t.n)).size < g.terms.length - 1) return null;
  if (g && g.terms.some((t, k) => k >= 1 && (t.n === g.terms[k - 1].n || (k >= 2 && t.n === g.terms[k - 2].n)))) return null;
  return g;
};

const interDep: Maker = (r) => {
  const minus = r.chance(0.6);
  const s0 = r.int(3, 40);
  const e = r.int(2, 12) * sign(r, 0.3);
  const B0 = minus ? r.int(120, 260) : r.int(2, 30);
  const sAt = (j: number) => s0 + j * e;
  // m = 7 asks for the steady series' next term; m = 8 for the one made from
  // the two before it (with three of those shown, so the rule is confirmed).
  const m = r.int(7, 8);
  const next = (k: number, p: readonly number[]) => (k % 2 === 1 ? p[k - 2] + e : minus ? p[k - 2] - p[k - 1] : p[k - 2] + p[k - 1]);
  const g = ints("seq.inter", "inter.dep", [B0, s0], m, next,
    (t) => {
      const { ans, last, prev } = ends(t);
      const shown = t.slice(0, -1);
      const smalls = shown.filter((_, i) => i % 2 === 1);
      const o = minus ? MINUS : "+";
      const how = m % 2 === 1 ? `${num(t[m - 2])} ${plus(e)}` : `${num(prev)} ${o} ${arg(last)}`;
      return `two series: ${list(smalls)} (${step(e)}), and each other term is the one two back ${minus ? "minus" : "plus"} the one before (${num(t[0])} ${o} ${arg(t[1])} = ${num(t[2])}); next is ${how} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last, prev } = ends(t);
      const k = t.length - 1;
      // k odd: the answer is on the steady series; even: it is made from the two before.
      const w = k % 2 === 1 ? [ans + e, minus ? last - prev : last + prev, ans + 2 * e] : [sAt(k / 2), minus ? prev - last - e : prev + last + e, ans + e, ans - e, prev];
      return [...w, last + (last - prev), ans + 1, ans - 1];
    });
  if (g && g.terms.some((t) => t.n <= 0)) return null;
  return g;
};

// ---- seq.rec

function recWords(p: number, q: number, c: number, a: number, b: number): string {
  // a is two back, b is the one before.
  const tail = c === 0 ? "" : ` ${plus(c)}`;
  if (p === 1 && q === 1) return `each term is the sum of the two before${c ? `, ${c > 0 ? "plus" : "minus"} ${Math.abs(c)}` : ""}: ${num(b)} + ${arg(a)}${tail}`;
  if (p === -1 && q === 1) return `each term is the one two back minus the one before: ${num(a)} ${MINUS} ${arg(b)}`;
  if (p === 1) return `each term is the one before plus ${q} × the one before that: ${num(b)} + ${q} × ${arg(a)}`;
  if (q === 1) return `each term is ${p} × the one before plus the one before that: ${p} × ${arg(b)} + ${arg(a)}`;
  if (p === -1) return `each term is ${q} × the one two back minus the one before: ${q} × ${arg(a)} ${MINUS} ${arg(b)}`;
  return `each term is ${p} × the one before + ${q} × the one before that: ${p} × ${arg(b)} + ${q} × ${arg(a)}`;
}

function recMaker(family: Family, pick: (r: Rng, level: number) => { p: number; q: number; c: number; seeds: [number, number]; m: number }): Maker {
  return (r, level) => {
    const { p, q, c, seeds, m } = pick(r, level);
    const g = ints("seq.rec", family, seeds, m, (k, t) => p * t[k - 1] + q * t[k - 2] + c,
      (t) => { const { ans, last, prev } = ends(t); return `${recWords(p, q, c, prev, last)} = ${num(ans)}`; },
      (t) => {
        const { ans, last, prev } = ends(t);
        return [last + prev, q * last + p * prev + c, last + (last - prev), ans - c, (p + 1) * last + q * prev + c, p * last + (q + 1) * prev + c, ans + 1, ans - 1];
      });
    if (g && new Set(g.terms.map((t) => t.n)).size < g.terms.length - 1) return null;
    return g;
  };
}

const recFib = recMaker("rec.fib", (r, level) => ({
  p: 1, q: 1, c: 0, seeds: [r.int(1, 9) * (level === 3 ? sign(r, 0.2) : 1), r.int(1, 12)], m: r.int(5, 6),
}));

const recLinear = recMaker("rec.linear", (r, level) => {
  const [p, q] = r.pick(level === 3 ? [[1, 3], [3, 1], [2, 3], [3, 2], [-1, 1], [2, 2], [-1, 2]] : [[1, 2], [2, 1], [1, 3], [-1, 1]]);
  const lo = level === 3 ? -3 : 1;
  let a = r.int(lo, 6);
  const b = r.int(lo, 7);
  if (a === 0 && b === 0) a = 1;
  return { p, q, c: 0, seeds: [a, b], m: r.int(6, 7) };
});

const recShift = recMaker("rec.shift", (r) => ({ p: 1, q: 1, c: r.int(1, 4) * sign(r), seeds: [r.int(1, 9), r.int(1, 9)], m: 7 }));

const recProduct: Maker = (r, level) => {
  const seeds = r.pick<[number, number]>(
    level === 3
      ? [[1, 2], [2, 1], [1, 3], [-1, 2], [2, -1], [1, -2], [3, 1], [2, 3], [3, 2], [-1, 3], [1, 4]]
      : [[1, 2], [2, 1], [1, 3], [3, 1], [2, 2], [2, 3], [3, 2], [1, 4], [4, 1]],
  );
  const m = r.int(5, 6);
  const g = ints("seq.rec", "rec.product", seeds, m, (k, t) => t[k - 1] * t[k - 2],
    (t) => { const { ans, last, prev } = ends(t); return `each term is the product of the two before: ${num(prev)} × ${arg(last)} = ${num(ans)}`; },
    (t) => { const { ans, last, prev } = ends(t); return [last * last, last + prev, 2 * last, last * prev * 2, -ans, ans + 1, ans - 1]; });
  return g;
};

// ---- seq.frac

/** A fraction sequence of m shown terms plus the answer. */
function fracs(
  family: Family,
  shape: Shape,
  seeds: readonly Term[],
  m: number,
  next: (k: number, prev: readonly Term[]) => Term,
  explain: (t: readonly Term[]) => string,
  wrong: (t: readonly Term[]) => Term[],
): Gen | null {
  const t = [...seeds];
  for (let k = seeds.length; k <= m; k++) t.push(next(k, t));
  const ok = (x: Term) => Number.isSafeInteger(x.n) && Number.isSafeInteger(x.d) && x.d >= 1 && Math.abs(x.n) <= FRAC_LIMIT && x.d <= FRAC_LIMIT;
  if (!t.every(ok)) return null;
  return {
    skill: "seq.frac",
    family,
    shape,
    terms: t,
    seeds: seeds.length,
    rule: next,
    explain: explain(t),
    wrong: wrong(t).filter((x) => Number.isSafeInteger(x.n) && Number.isSafeInteger(x.d) && x.d >= 1),
  };
}

/** One of the two halves of a written fraction: its k-th value and its words. */
type Part = { at(k: number): number; words: (shown: number) => string };

function part(r: Rng, kind: "step" | "alt" | "double" | "square" | "prime", lo: number, hi: number): Part {
  if (kind === "step") {
    const d = r.int(1, 6);
    const a = r.int(lo, hi);
    return { at: (k) => a + k * d, words: () => `${step(d)} each` };
  }
  if (kind === "alt") {
    const [x, y] = r.shuffle([r.int(1, 2), r.int(3, 4)]);
    const a = r.int(lo, hi);
    return { at: (k) => a + Math.ceil(k / 2) * x + Math.floor(k / 2) * y, words: () => `${step(x)}, ${step(y)} in turn` };
  }
  if (kind === "double") {
    const a = r.int(1, 3);
    return { at: (k) => a * 2 ** k, words: () => "× 2 each" };
  }
  if (kind === "square") {
    const s = r.int(1, 4);
    return { at: (k) => (s + k) ** 2, words: () => "squares" };
  }
  const i = r.int(0, 4);
  return { at: (k) => PRIMES[i + k], words: () => "the primes" };
}

function partsGen(family: Family, N: Part, D: Part, m: number): Gen | null {
  const at = (k: number) => frac(N.at(k), D.at(k));
  // Written fractions that are whole numbers (4/1, 14/14, 16/4) read oddly.
  for (let k = 0; k <= m; k++) if (at(k).n % at(k).d === 0) return null;
  return fracs(family, "raw", [], m, (k) => at(k),
    (t) => {
      const n = t.length - 1;
      const ns = t.slice(0, n).map((x) => x.n);
      const ds = t.slice(0, n).map((x) => x.d);
      return `numerators ${list(ns)} (${N.words(n)}), denominators ${list(ds)} (${D.words(n)}); next is ${showFrac(t[n])}`;
    },
    (t) => {
      const n = t.length - 1;
      const a = t[n];
      const l = t[n - 1];
      const dn = a.n - l.n;
      const dd = a.d - l.d;
      return [frac(a.n, a.d + (dd || 1)), frac(a.n + (dn || 1), a.d), frac(a.d, a.n), frac(a.n, l.d), frac(l.n, a.d), frac(a.n + 1, a.d + 1), frac(a.n, a.d - 1), frac(a.n - 1, a.d)];
    });
}

const fracSimple: Maker = (r) => {
  const n0 = r.int(1, 5);
  const N = part(r, "step", n0, n0);
  const D = part(r, "step", n0 + 1, n0 + 5);
  return partsGen("frac.simple", N, D, 5);
};

const fracMixed: Maker = (r) => {
  const [nk, dk] = r.pick<["step" | "double", "alt" | "step" | "double"]>([["step", "alt"], ["double", "step"], ["step", "double"], ["double", "alt"]]);
  const N = part(r, nk, 1, 7);
  const D = part(r, dk, 2, 9);
  return partsGen("frac.mixed", N, D, r.int(5, 6));
};

const fracNamed: Maker = (r) => {
  const [nk, dk] = r.pick<["square" | "step", "prime" | "double" | "step"]>([["square", "prime"], ["square", "step"], ["step", "prime"], ["square", "double"]]);
  const N = part(r, nk, 1, 5);
  const D = part(r, dk, 2, 7);
  return partsGen("frac.named", N, D, r.int(5, 6));
};

/** Equal steps of a fraction, so whole numbers turn up among the fractions. */
const fracValueStep: Maker = (r, level) => {
  const q = r.pick(level === 1 ? [2, 3, 4] : [2, 3, 4, 5, 6]);
  let s = level === 1 ? r.int(1, q - 1) : r.int(1, q + 2);
  if (s % q === 0) s += 1;
  const j = r.int(1, q);
  const m = r.int(5, 6);
  const at = (k: number) => frac(j + k * s, q);
  const stepT = lowest(frac(s, q));
  return fracs("frac.valuestep", "value", [], m, (k) => at(k),
    (t) => {
      const n = t.length - 1;
      return `each term is ${showFrac(stepT)} more than the last (written over ${q}: ${t.slice(0, n).map((x) => `${x.n}/${q}`).join(", ")}); next is ${showTerm(t[n - 1], "value")} + ${showFrac(stepT)} = ${showTerm(t[n], "value")}`;
    },
    (t) => {
      const n = t.length - 1;
      const a = t[n].n;
      return [frac(a + s, q), frac(a + 1, q), frac(a - 1, q), frac(q, a), frac(a, q + 1), frac(a + s, q + s)];
    });
};

/** A ratio that turns whole numbers into fractions: 16, 8, 4, 2, 1, 1/2. */
const fracValueGeom: Maker = (r, level) => {
  const [p, q] = r.pick<[number, number]>(level === 3 ? [[1, 2], [-1, 2], [2, 3], [1, 3], [3, 2]] : [[1, 2], [1, 3], [-1, 2]]);
  const m = r.int(5, 6);
  // Whole numbers up to term h, fractions after: start at c × q^h.
  const h = r.int(2, Math.min(4, m - 1));
  const a0 = r.int(1, 3) * q ** h;
  const at = (k: number) => lowest(frac(a0 * p ** k, q ** k));
  const w = ratioWords(p, q);
  return fracs("frac.valuegeom", "value", [], m, (k) => at(k),
    (t) => {
      const n = t.length - 1;
      return `each term is the last ${w}; next is ${showTerm(t[n - 1], "value")} ${w} = ${showTerm(t[n], "value")}`;
    },
    (t) => {
      const n = t.length - 1;
      const a = lowest(t[n]);
      const l = lowest(t[n - 1]);
      return [frac(-a.n, a.d), frac(a.n * p, a.d * q), frac(a.n * q, a.d * Math.abs(p)), frac(a.n, a.d + 1), frac(l.n - 1, l.d), frac(a.n + 1, a.d), frac(a.n, a.d * 2)];
    });
};

/** Whole numbers on one series, fractions on the other: 2, 1/2, 4, 1/4, 8, …; */
const fracInterleaved: Maker = (r) => {
  const variant = r.int(0, 2);
  const m = r.int(6, 7);
  const firstWhole = r.chance(0.5);
  let W: (j: number) => number, F: (j: number) => Term, wWords: string, fWords: string;
  if (variant === 0) {
    const a = r.int(2, 3);
    const ratio = r.pick([2, 3]);
    W = (j) => a * ratio ** j;
    F = (j) => frac(1, a * ratio ** j);
    wWords = `× ${ratio}`;
    fWords = "one over each of those";
  } else if (variant === 1) {
    const d = r.int(2, 6);
    let a = r.int(1, 9);
    if (a === d) a += 1; // d, 2d, 3d also reads as "the sum of the two before"
    const b = r.int(2, 5);
    const dd = r.int(1, 3);
    W = (j) => a + j * d;
    F = (j) => frac(1, b + j * dd);
    wWords = step(d);
    fWords = `1 over ${b}, ${b + dd}, ${b + 2 * dd}, …`;
  } else {
    const a = r.int(25, 40);
    const d = r.int(2, 7);
    const dn = r.int(1, 3);
    let n0 = r.int(1, 4);
    if (n0 === dn) n0 += 1; // numerators 1, 2, 3 also read as "the sum of the two before"
    const k0 = r.int(n0 + 1, n0 + 4);
    const dk = r.int(1, 3);
    W = (j) => a - j * d;
    F = (j) => frac(n0 + j * dn, k0 + j * dk);
    wWords = step(-d);
    fWords = `numerators ${step(dn)}, denominators ${step(dk)}`;
  }
  const at = (k: number): Term => {
    const whole = (k % 2 === 0) === firstWhole;
    const j = Math.floor(k / 2);
    return whole ? int(W(j)) : F(j);
  };
  // A written fraction that is a whole number (6/6, 8/4) reads oddly.
  for (let k = 0; k <= m; k++) if (at(k).d !== 1 && at(k).n % at(k).d === 0) return null;
  return fracs("frac.interleaved", "raw", [], m, (k) => at(k),
    (t) => {
      const n = t.length - 1;
      const shown = t.slice(0, n);
      const ws = shown.filter((x) => x.d === 1);
      const fs = shown.filter((x) => x.d !== 1);
      return `two series: ${terms(ws, "raw")} (${wWords}) and ${terms(fs, "raw")} (${fWords}); next is ${showFrac(t[n])}`;
    },
    (t) => {
      const n = t.length - 1;
      const a = t[n];
      const other = at(n + 1);
      const sameSeriesPrev = t[n - 2];
      return [other, a.d === 1 ? frac(1, a.n) : int(a.d), sameSeriesPrev, frac(a.n + 1, a.d), frac(a.n, a.d + 1), a.d === 1 ? int(a.n + (a.n - sameSeriesPrev.n)) : frac(a.n, a.d * 2)];
    });
};

// ---- seq.poly

type Closed = { f(n: number): number; label(n: number): string; name: string };
const CLOSED: Record<string, Closed> = {
  sq1: { f: (n) => n * n + 1, label: (n) => `${n}² + 1`, name: "one more than a square" },
  sqm1: { f: (n) => n * n - 1, label: (n) => `${n}² ${MINUS} 1`, name: "one less than a square" },
  sq2: { f: (n) => n * n + 2, label: (n) => `${n}² + 2`, name: "two more than a square" },
  tri: { f: (n) => (n * (n + 1)) / 2, label: (n) => `${n} × ${n + 1} ÷ 2`, name: "triangular numbers" },
  cube: { f: (n) => n ** 3, label: (n) => `${n}³`, name: "cubes" },
  pron: { f: (n) => n * (n + 1), label: (n) => `${n} × ${n + 1}`, name: "n × (n + 1)" },
  twosq: { f: (n) => 2 * n * n, label: (n) => `2 × ${n}²`, name: "twice the squares" },
  cube1: { f: (n) => n ** 3 + 1, label: (n) => `${n}³ + 1`, name: "one more than a cube" },
  cubem1: { f: (n) => n ** 3 - 1, label: (n) => `${n}³ ${MINUS} 1`, name: "one less than a cube" },
  cuben: { f: (n) => n ** 3 - n, label: (n) => `${n}³ ${MINUS} ${n}`, name: "n³ − n" },
  sqn1: { f: (n) => n * n + n + 1, label: (n) => `${n}² + ${n} + 1`, name: "n² + n + 1" },
};

const polySquares: Maker = (r, level) => {
  const s = level === 1 ? r.int(1, 9) : r.int(6, 20);
  return ints("seq.poly", "poly.squares", [], 5, (k) => (s + k) ** 2,
    (t) => { const n = t.length - 1; return `the squares ${s}², ${s + 1}², …, ${s + n - 1}²; next is ${s + n}² = ${num(t[n])}`; },
    (t) => {
      const { ans, last } = ends(t);
      const n = s + t.length - 1;
      return [ans + 1, ans - 1, last + (last - t[t.length - 3]), (n + 1) ** 2, ans + 2, ans - 2];
    });
};

const polyClosed: Maker = (r, level) => {
  const keys = level === 1 ? ["sq1", "sqm1", "tri", "cube", "twosq"] : level === 2 ? ["cube", "pron", "sq2", "cube1", "tri", "sq1"] : ["cuben", "sqn1", "cubem1", "cube1", "pron", "cube"];
  const c = CLOSED[r.pick(keys)];
  const s = level === 1 ? r.int(1, 6) : r.int(2, 9);
  return ints("seq.poly", "poly.closed", [], r.int(5, 6), (k) => c.f(s + k),
    (t) => {
      const n = t.length - 1;
      return `${c.name}: ${c.label(s)} = ${num(t[0])}, ${c.label(s + 1)} = ${num(t[1])}, …; next is ${c.label(s + n)} = ${num(t[n])}`;
    },
    (t) => {
      const { ans, last, prev } = ends(t);
      const n = s + t.length - 1;
      return [ans + 1, ans - 1, last + (last - prev), c.f(n + 1), ans + 2, ans - 2];
    });
};

const polyPrimes: Maker = (r, level) => {
  const i0 = level === 3 ? r.int(8, 25) : r.int(2, 12);
  return ints("seq.poly", "poly.primes", [], r.int(5, 6), (k) => PRIMES[i0 + k],
    (t) => { const { ans, last } = ends(t); return `the primes in order; the next prime after ${num(last)} is ${num(ans)}`; },
    (t) => {
      const { ans, last, prev } = ends(t);
      const odd = [];
      for (let x = last + 2; x < PRIMES[i0 + t.length] + 4; x += 2) if (!PRIME_INDEX.has(x)) odd.push(x);
      return [...odd.slice(0, 3), PRIMES[i0 + t.length], last + (last - prev), ans + 2];
    });
};

const polyPrimeDiff: Maker = (r) => {
  const i0 = r.int(0, 3);
  const a0 = r.int(1, 20);
  return ints("seq.poly", "poly.primediff", [a0], r.int(5, 6), (k, p) => p[k - 1] + PRIMES[i0 + k - 1],
    (t) => {
      const { ans, last } = ends(t);
      const d = diffsOf(t);
      return `differences ${list(d.slice(0, -1))} are the primes; next difference is ${d[d.length - 1]}, so ${num(last)} + ${d[d.length - 1]} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last } = ends(t);
      const d = diffsOf(t);
      const ld = d[d.length - 2];
      return [last + ld + 2, last + ld + 1, ans + 2, last + ld + (ld - d[d.length - 3]), ans + 1, ans - 1];
    });
};

const polySquareDiff: Maker = (r) => {
  const s = r.int(1, 4);
  const a0 = r.int(1, 10);
  return ints("seq.poly", "poly.squarediff", [a0], 6, (k, p) => p[k - 1] + (s + k - 1) ** 2,
    (t) => {
      const { ans, last } = ends(t);
      const d = diffsOf(t);
      const n = s + d.length - 1;
      return `differences ${list(d.slice(0, -1))} are the squares; next difference is ${n}² = ${n * n}, so ${num(last)} + ${n * n} = ${num(ans)}`;
    },
    (t) => {
      const { ans, last } = ends(t);
      const d = diffsOf(t);
      const ld = d[d.length - 2];
      return [last + ld + (ld - d[d.length - 3]), ans + 1, ans - 1, ans + 2 * (s + d.length - 1) + 1, last + ld];
    });
};

const polyPrimeSquares: Maker = (r) => {
  const i0 = r.int(0, 3);
  return ints("seq.poly", "poly.primesq", [], 5, (k) => PRIMES[i0 + k] ** 2,
    (t) => { const n = t.length - 1; return `squares of the primes ${PRIMES.slice(i0, i0 + n).join(", ")}; next is ${PRIMES[i0 + n]}² = ${num(t[n])}`; },
    (t) => {
      const n = t.length - 1;
      const p = PRIMES[i0 + n];
      const { ans, last, prev } = ends(t);
      return [(p - 2) ** 2, (p + 2) ** 2, ans + 1, ans - 1, last + (last - prev), (p - 1) ** 2];
    });
};

/** Every maker by skill, with the levels it is used at and a weight. */
const MAKERS: Record<SeqSkill, { make: Maker; lo: number; hi: number; w: number }[]> = {
  "seq.arith": [
    { make: arithConst, lo: 1, hi: 2, w: 1 },
    { make: arithSecond, lo: 1, hi: 3, w: 2 },
    { make: arithGeomDiff, lo: 2, hi: 3, w: 1.5 },
    { make: arithThird, lo: 3, hi: 3, w: 1.5 },
  ],
  "seq.geom": [
    { make: geomConst, lo: 1, hi: 3, w: 2 },
    { make: geomAlt, lo: 2, hi: 3, w: 1.5 },
    { make: geomGrowing, lo: 2, hi: 3, w: 1 },
    { make: geomAffine, lo: 2, hi: 3, w: 1.5 },
  ],
  "seq.alt": [
    { make: altTwo, lo: 1, hi: 3, w: 3 },
    { make: altGrowing, lo: 2, hi: 3, w: 1.5 },
    { make: altThree, lo: 3, hi: 3, w: 1.5 },
  ],
  "seq.inter": [
    { make: interTwo, lo: 1, hi: 3, w: 3 },
    { make: interDep, lo: 3, hi: 3, w: 1.5 },
  ],
  "seq.rec": [
    { make: recFib, lo: 1, hi: 2, w: 2 },
    { make: recLinear, lo: 2, hi: 3, w: 3 },
    { make: recShift, lo: 2, hi: 3, w: 1 },
    { make: recProduct, lo: 2, hi: 3, w: 1 },
  ],
  "seq.frac": [
    { make: fracSimple, lo: 1, hi: 1, w: 2 },
    { make: fracValueStep, lo: 1, hi: 3, w: 1.5 },
    { make: fracMixed, lo: 2, hi: 3, w: 2 },
    { make: fracValueGeom, lo: 2, hi: 3, w: 1 },
    { make: fracInterleaved, lo: 3, hi: 3, w: 1.5 },
    { make: fracNamed, lo: 3, hi: 3, w: 1.5 },
  ],
  "seq.poly": [
    { make: polySquares, lo: 1, hi: 2, w: 1.5 },
    { make: polyClosed, lo: 1, hi: 3, w: 2 },
    { make: polyPrimes, lo: 2, hi: 3, w: 1.5 },
    { make: polyPrimeDiff, lo: 2, hi: 3, w: 1.5 },
    { make: polySquareDiff, lo: 3, hi: 3, w: 1 },
    { make: polyPrimeSquares, lo: 3, hi: 3, w: 1 },
  ],
};

/** NumberLogic leans on two series, alternating steps, recurrences, fractions. */
const OPTIVER_WEIGHTS: Record<SeqSkill, number> = {
  "seq.arith": 1.5,
  "seq.geom": 1.5,
  "seq.alt": 3,
  "seq.inter": 3,
  "seq.rec": 2,
  "seq.frac": 2,
  "seq.poly": 1,
};

function weighted<T>(r: Rng, items: readonly T[], w: (t: T) => number): T {
  const total = items.reduce((s, t) => s + w(t), 0);
  let x = r.next() * total;
  for (const t of items) {
    x -= w(t);
    if (x < 0) return t;
  }
  return items[items.length - 1];
}

// ---------------------------------------------------------------- questions

/** The question made from a sequence, or null if it is not clear enough (or
 * its numbers are bigger than `cap`). */
function pose(g: Gen, r: Rng, choices: number, cap: number): Question | null {
  const m = g.terms.length - 1;
  if (m < 5 || m > 8) return null;
  if (g.shape === "int" && g.terms.some((t) => Math.abs(t.n) > cap)) return null;
  const shown = g.terms.slice(0, m);
  const answer = g.terms[m];
  const av = valueOf(answer);
  // An answer that repeats the last term (57 + 0 = 57) looks like a slip.
  if (same(av, valueOf(shown[m - 1]))) return null;
  // A rule that collapses into a plain step or ratio (1, 2, 4, 8, … from
  // "the one before plus twice the one before that"; two series that make
  // 94, 93, 92, …) is a different, easier skill than the one it is tagged with.
  const vs = g.terms.map(valueOf);
  if (g.skill !== "seq.arith" && g.skill !== "seq.frac" && allSame(diffsOf(vs))) return null;
  if (g.skill !== "seq.geom" && g.skill !== "seq.frac" && vs.every((v) => v !== 0) && allSame(vs.slice(1).map((v, i) => v / vs[i]))) return null;
  const alts = alternatives(shown, g.shape);
  if (!clear(alts, av)) return null;
  const prompt = `${terms(shown, g.shape)}, …\nwhat comes next?`;
  const ansText = showTerm(answer, g.shape);
  const explain = g.explain;
  const tag = TAGS[g.family];
  if (choices === 0 && g.shape === "int") {
    const q: NumberQ = { kind: "number", skill: g.skill, tag, prompt, explain, answer: answer.n };
    return q;
  }
  const want = choices === 0 ? 4 : choices;
  const taken = alts.filter((f) => f.conf >= 1).map((f) => f.next);
  const positive = shown.every((t) => valueOf(t) > 0) && av > 0;
  // Among fractions, a whole-valued wrong choice like 32/32 stands out.
  const fractional = g.shape !== "int" && shown.every((t) => t.n % t.d !== 0);
  const picked: Term[] = [];
  const texts = new Set([ansText]);
  const tryAdd = (t: Term) => {
    if (picked.length >= want - 1) return;
    if (!Number.isSafeInteger(t.n) || !Number.isSafeInteger(t.d) || t.d < 1) return;
    const v = valueOf(t);
    if (!Number.isFinite(v) || same(v, av)) return;
    if (positive && v <= 0) return;
    if (fractional && t.n % t.d === 0) return;
    // Nor a written fraction that is a whole number (8/8) among written fractions.
    if (g.shape === "raw" && t.d !== 1 && t.n % t.d === 0) return;
    if (g.shape === "int" ? Math.abs(t.n) > LIMIT : Math.abs(t.n) > FRAC_LIMIT || t.d > FRAC_LIMIT) return;
    if (taken.some((x) => same(x, v))) return;
    if (picked.some((p) => same(valueOf(p), v))) return;
    const text = showTerm(t, g.shape);
    if (texts.has(text)) return;
    texts.add(text);
    picked.push(t);
  };
  for (const t of g.wrong) tryAdd(g.shape === "int" ? int(t.n) : t);
  // Near misses to fill up.
  if (g.shape === "int") {
    const a = answer.n;
    const last = shown[m - 1].n;
    const gap = Math.max(1, Math.abs(a - last));
    for (const x of [a + 2, a - 2, a + 10, a - 10, a + gap, a - gap, a + 3, a - 3, a + 5, a - 5]) tryAdd(int(x));
    for (let j = 4; picked.length < want - 1 && j < 400; j++) tryAdd(int(a + (j % 2 ? j : -j)));
  } else {
    const a = g.shape === "value" ? lowest(answer) : answer;
    for (const t of [frac(a.n + 1, a.d), frac(a.n, a.d + 1), frac(a.n - 1, a.d), frac(a.n, a.d + 2), frac(a.n + 2, a.d), frac(a.n * 2, a.d), frac(a.n, a.d * 2)]) tryAdd(t);
    for (let j = 3; picked.length < want - 1 && j < 400; j++) tryAdd(frac(a.n + j, a.d + (j % 3)));
  }
  if (picked.length < want - 1) return null;
  const order = r.shuffle([answer, ...picked]);
  const q: ChoiceQ = {
    kind: "choice",
    skill: g.skill,
    tag,
    prompt,
    explain,
    choices: order.map((t) => showTerm(t, g.shape)),
    answer: order.indexOf(answer),
  };
  return q;
}

/** The biggest whole number a level shows. */
const CAP = { 1: 999, 2: 9999, 3: LIMIT } as const;

const clampLevel = (x: unknown): 1 | 2 | 3 => (x === 1 || x === 3 ? x : 2);

/** A question for one skill, with the sequence it came from (for the verify
 * script). Tries fresh sequences until one is clear. */
export function makeSequence(r: Rng, skill: SeqSkill, level: 1 | 2 | 3, choices: number): { q: Question; gen: Gen } | null {
  const makers = MAKERS[skill].filter((x) => x.lo <= level && level <= x.hi);
  for (let tries = 0; tries < 60; tries++) {
    const maker = weighted(r, makers, (x) => x.w);
    const g = maker.make(r, level);
    if (!g) continue;
    const q = pose(g, r, choices, CAP[level]);
    if (q) return { q, gen: g };
  }
  return null;
}

function chooseSkill(r: Rng, options: EngineOptions): SeqSkill {
  const wanted = (options.skills ?? []).filter((s): s is SeqSkill => (SEQ_SKILLS as readonly string[]).includes(s));
  const pool = wanted.length > 0 ? wanted : [...SEQ_SKILLS];
  return options.style === "optiver" ? weighted(r, pool, (s) => OPTIVER_WEIGHTS[s]) : r.pick(pool);
}

/** The engine's make, with the sequence behind the question. */
export function sequenceQuestion(r: Rng, i: number, options: EngineOptions): { q: Question; gen: Gen | null } {
  void i;
  const raw = options.choices;
  const choices = typeof raw === "number" && Number.isFinite(raw) ? (raw <= 0 ? 0 : Math.max(2, Math.min(8, Math.round(raw)))) : 4;
  try {
    const skill = chooseSkill(r, options);
    const level = options.level !== undefined ? clampLevel(options.level) : options.style === "optiver" ? (r.chance(0.5) ? 2 : 3) : 2;
    const made = makeSequence(r, skill, level, choices) ?? makeSequence(r, skill, 1, choices) ?? makeSequence(r, "seq.arith", 1, choices);
    if (made) return made;
  } catch {
    // fall through to the plain question below
  }
  return { q: fallback(choices), gen: null };
}

/** Never needed in practice: a constant step, which is always clear (so its
 * kind is arithConst's). */
function fallback(choices: number): Question {
  const t = [3, 10, 17, 24, 31];
  const prompt = `${list(t)}, …\nwhat comes next?`;
  const explain = "the same step, +7, each time; next is 31 + 7 = 38";
  const tag = TAGS["arith.const"];
  if (choices === 0) return { kind: "number", skill: "seq.arith", tag, prompt, explain, answer: 38 };
  const all = ["38", "37", "39", "45", "36", "40", "48", "28"].slice(0, Math.max(2, choices || 4));
  return { kind: "choice", skill: "seq.arith", tag, prompt, explain, choices: all, answer: 0 };
}

export const sequenceEngine: Engine = {
  id: "sequence",
  skills: SEQ_SKILLS,
  make: (r, i, options) => sequenceQuestion(r, i, options).q,
};

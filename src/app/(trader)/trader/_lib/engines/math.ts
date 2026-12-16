import type { Engine, EngineOptions, Question, Rng } from "../questions.ts";

/* Mental arithmetic, the way the firms' math tests ask it: Optiver's 80 in 8,
 * and the like at Flow Traders, All Options, Akuna, Maven and Da Vinci.
 *
 * What those tests look like, from candidate reports and the prep sites
 * (tradermath, everythingquant, quantvault, roadtooffer, quantt,
 * tradinginterview), which agree on the shape if not on every number:
 * - optiver: 80 multiple-choice questions in 8 minutes, 4 choices, negative
 *   marking. "a ∘ b = ?" mixed with missing operands (0.55 + ? = 0.69,
 *   1125 × ? = 90, 66 × ? = 138.6, ? ÷ 9 = 6), integers, decimals
 *   (11.6 × 0.25, 0.33 − 0.025), simple fractions (2/3 − ? = 1/4) and squares
 *   (6.5 × 6.5).
 * - flow: 60 in 6 (some report 80 in 8), 4 choices: decimals (23.8 × 16.7),
 *   chains with powers of ten (0.7 × 6000 × 60), unlike fractions
 *   (? − 1/12 = 5/6), percentages (94% of 250), 735 − 486.
 * - allopts: 80 in 8, 4 choices: integers (49 × 6), decimals (3.6 × 0.25),
 *   fractions (3/8 of 240).
 * - akuna: 80 in 8, typed: the four operations on integers and decimals.
 * - maven: 50 in 5, typed: mostly 4-digit additions and subtractions, then
 *   products, exact divisions, a few decimals and percentages, one missing
 *   operand.
 * - davinci: a short numerical quiz heavy on decimals, squares and roots.
 *
 * Distractors are the slips people make under the clock: the decimal point one
 * place off (0.14 / 0.014), a carry or the last digit off (249 / 239 / 247), the
 * wrong operation (1221 for 735 − 486), tops and bottoms added (8/20 for
 * 3/8 + 5/12), near misses (13/18 for 11/18). Every number is an exact fraction
 * until it is written out, so there is no float noise, and every answer and
 * every distractor is computed. scripts/verify-trader-math.mts checks each one
 * against its own reading of the prompt.
 *
 * A question's skill follows one rule, first match wins, judged on the prompt
 * with its answer filled in: a fraction anywhere is math.frac; a decimal is
 * math.dec; a percentage is math.pct; a square, cube, power or root (or the same
 * number times itself) is math.sq; a product of two numbers that are both 11 or
 * more is math.big; an unknown left of "=" is math.missing; otherwise the
 * operation (math.add, .sub, .mul, .div).
 *
 * Each question also carries a tag, the kind it is within its skill, for the
 * stats (kinds/math.ts names them): the sizes of the numbers for the four
 * operations and big products ("3d-2d"; "table" for a times-table fact, both
 * factors 12 or less; "teens" for teen × teen), and the kind of decimal,
 * fraction, percentage, power or missing operand otherwise. */

export const MATH_SKILLS = [
  "math.add",
  "math.sub",
  "math.mul",
  "math.div",
  "math.dec",
  "math.frac",
  "math.pct",
  "math.sq",
  "math.big",
  "math.missing",
] as const;
export type MathSkill = (typeof MATH_SKILLS)[number];

type DecKind = "addsub" | "friendly" | "pow10" | "chain" | "fit" | "div" | "half" | "hard";

/** A firm's mix. More can be added; an unknown style gets `mix`. */
export type MathStyle = {
  /** What it is modelled on. */
  about: string;
  /** How often each skill comes up, relative to the others. One left out never
   * does, unless a focus drill asks for it. */
  mix: Partial<Record<MathSkill, number>>;
  /** Chance a decimal, fraction, percentage or big product is asked with an
   * operand missing (a ∘ ? = c) rather than the result. Integer missing-operand
   * questions are their own skill (math.missing), weighted in `mix`. */
  missing: number;
  /** Bigger numbers for some skills: added to the level (1 easy … 4). */
  size?: Partial<Record<MathSkill, number>>;
  /** The kinds of decimal question, relative, over the defaults. */
  decimals?: Partial<Record<DecKind, number>>;
};

export const MATH_STYLES: Record<string, MathStyle> = {
  optiver: {
    about: "optiver 80 in 8: a ∘ b = ? and a ∘ ? = c, integers, decimals, simple fractions, squares",
    mix: { "math.add": 9, "math.sub": 9, "math.mul": 10, "math.div": 6, "math.missing": 16, "math.dec": 24, "math.frac": 12, "math.sq": 6, "math.big": 6, "math.pct": 2 },
    missing: 0.45,
    decimals: { half: 2, fit: 2 },
  },
  flow: {
    about: "flow traders 60 in 6: decimals, powers of ten, unlike fractions, percentages",
    mix: { "math.add": 6, "math.sub": 10, "math.mul": 5, "math.div": 4, "math.missing": 8, "math.dec": 26, "math.frac": 14, "math.pct": 12, "math.big": 9, "math.sq": 3 },
    missing: 0.25,
    decimals: { chain: 1.5, hard: 1.5 },
  },
  allopts: {
    about: "all options 80 in 8: integers, decimals, fractions",
    mix: { "math.add": 10, "math.sub": 10, "math.mul": 14, "math.div": 8, "math.missing": 6, "math.dec": 22, "math.frac": 18, "math.pct": 3, "math.big": 6, "math.sq": 3 },
    missing: 0.15,
  },
  akuna: {
    about: "akuna 80 in 8: the four operations on integers and decimals, typed",
    mix: { "math.add": 16, "math.sub": 16, "math.mul": 16, "math.div": 12, "math.big": 14, "math.dec": 16, "math.missing": 4, "math.pct": 3, "math.sq": 3 },
    missing: 0.1,
  },
  maven: {
    about: "maven 50 in 5: 4-digit additions and subtractions, then products, divisions, decimals, percentages",
    mix: { "math.add": 15, "math.sub": 15, "math.mul": 4, "math.big": 4, "math.div": 4, "math.dec": 4, "math.pct": 3, "math.missing": 1 },
    missing: 0.1,
    size: { "math.add": 1, "math.sub": 1 },
  },
  davinci: {
    about: "da vinci numerical quiz: decimals, squares and roots, products, percentages",
    mix: { "math.dec": 22, "math.sq": 18, "math.big": 14, "math.frac": 12, "math.pct": 10, "math.div": 8, "math.mul": 6, "math.add": 5, "math.sub": 5 },
    missing: 0.15,
    size: { "math.sq": 1 },
    decimals: { half: 3, hard: 1 },
  },
  mix: {
    about: "a balanced mix of every kind",
    mix: Object.fromEntries(MATH_SKILLS.map((s) => [s, 1])),
    missing: 0.3,
  },
};

/** For scripts/verify-trader-math.mts: `fallbacks` (the stock question) should
 * never happen; `filler` counts questions where a choice had to be made up by
 * stepping off the answer, for want of a likelier slip. */
export const mathDebug = { fallbacks: 0, filler: 0, fillerBy: {} as Record<string, number> };

// ---------------------------------------------------------------- exact numbers

/** n/d in lowest terms, d > 0. */
type Rat = { n: number; d: number };

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

function rat(n: number, d = 1): Rat {
  // Anything outside the safe integers would be float noise: draw again.
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0) throw new Error(`math: ${n}/${d}`);
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1;
  return { n: n / g + 0, d: d / g };
}
const I = (n: number) => rat(n);
const Is = (...ns: number[]) => ns.map(I);
const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Rat, b: Rat) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
const div = (a: Rat, b: Rat) => rat(a.n * b.d, a.d * b.n);
const same = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
const less = (a: Rat, b: Rat) => a.n * b.d < b.n * a.d;
const value = (a: Rat) => a.n / a.d;
/** 10 to the k, for any whole k. */
const ten = (k: number) => (k >= 0 ? rat(10 ** k) : rat(1, 10 ** -k));

/** Decimal places a number needs, or −1 if its decimal never ends. */
function places(a: Rat): number {
  let d = a.d;
  let twos = 0;
  let fives = 0;
  while (d % 2 === 0) {
    d /= 2;
    twos++;
  }
  while (d % 5 === 0) {
    d /= 5;
    fives++;
  }
  return d === 1 ? Math.max(twos, fives) : -1;
}

/** As a decimal, with at least `pad` places: 0.305, 42.25, 0.330. */
function S(a: Rat, pad = 0): string {
  const own = places(a);
  if (own < 0) throw new Error(`math: ${a.n}/${a.d} has no decimal`);
  const k = Math.max(own, pad);
  const digits = Math.abs(a.n) * (10 ** k / a.d);
  if (!Number.isSafeInteger(digits)) throw new Error("math: too many digits");
  let s = String(digits);
  if (k > 0) {
    s = s.padStart(k + 1, "0");
    s = `${s.slice(0, -k)}.${s.slice(-k)}`;
  }
  return (a.n < 0 ? "−" : "") + s;
}

/** As a fraction in lowest terms: 3/4, 11/8; a whole number as itself. */
const F = (a: Rat): string => (a.d === 1 ? S(a) : `${a.n < 0 ? "−" : ""}${Math.abs(a.n)}/${a.d}`);

/** Scaled to a whole number: digits(0.305, 3) = 305. */
const digits = (a: Rat, k: number) => value(mul(a, ten(k)));

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).replace(/\d/g, (c) => SUP[Number(c)]);

const UNIT = ["ones", "tenths", "hundredths", "thousandths", "ten-thousandths", "hundred-thousandths", "millionths"];

// ---------------------------------------------------------------- questions

type Fmt = "dec" | "frac";

/** A question before its choices are drawn. */
type Made = {
  skill: MathSkill;
  /** The kind of question within the skill, for the stats: "3d-2d", "root".
   * Named in kinds/math.ts; stored with every answer, so never renamed. */
  tag: string;
  prompt: string;
  answer: Rat;
  /** How the answer and the choices are written: decimals (whole numbers
   * included) or fractions. */
  fmt: Fmt;
  /** Likely wrong answers, by kind of slip, the likeliest kind first. One of
   * each kind is drawn before a second of any. */
  slips: Rat[][];
  explain: string;
  /** Draw the choices as a square of point and digit: 0.14 / 0.16 / 0.014 /
   * 0.016, so the place of the point alone gives nothing away. */
  grid?: boolean;
  /** Whether a wrong answer could pass a glance: a sum below one of its terms
   * (0.096 for 0.5 + 0.46) is ruled out without working, so it is no choice. */
  fits?: (x: Rat) => boolean;
};

type Ctx = { lv: number; missing: number; decimals: Record<DecKind, number> };

const made = (
  skill: MathSkill,
  tag: string,
  prompt: string,
  answer: Rat,
  explain: string,
  slips: Rat[][],
  more: { fmt?: Fmt; grid?: boolean; fits?: (x: Rat) => boolean } = {},
): Made => ({ skill, tag, prompt, answer, explain, slips, fmt: more.fmt ?? "dec", grid: more.grid ?? false, fits: more.fits });

/** "a op b = c" with one of the three (0, 1 or 2) as "?". */
function line(a: string, op: string, b: string, c: string, hole: number): string {
  const xs = [a, b, c];
  xs[hole] = "?";
  return `${xs[0]} ${op} ${xs[1]} = ${xs[2]}`;
}

/** An integer in [lo, hi], or lo if the range is empty. */
const ri = (r: Rng, lo: number, hi: number) => (hi <= lo ? lo : r.int(lo, hi));

function weighted<T>(r: Rng, list: readonly (readonly [T, number])[]): T {
  const total = list.reduce((s, [, w]) => s + Math.max(0, w), 0);
  let x = r.next() * total;
  for (const [v, w] of list) {
    if (w <= 0) continue;
    x -= w;
    if (x < 0) return v;
  }
  return (list.find(([, w]) => w > 0) ?? list[0])[0];
}

/** The number one step away in its last decimal place, k steps on. */
function around(x: Rat, ...ks: number[]): Rat[] {
  const k = places(x);
  const step = k < 0 ? rat(1, x.d) : rat(1, 10 ** k);
  return ks.map((j) => add(x, mul(step, I(j))));
}
const shifts = (x: Rat, by = 10) => [mul(x, I(by)), div(x, I(by))];

/** Fractions with the same denominator and a numerator a little off: 13/18 for 11/18. */
function nearFrac(x: Rat): Rat[] {
  const out: Rat[] = [];
  for (const k of [-2, -1, 1, 2, -3, 3, -4, 4]) {
    const n = x.n + k;
    if (n > 0 && gcd(n, x.d) === 1) out.push(rat(n, x.d));
  }
  return out;
}

/** A numerator a little off over the denominator the working was done in (L, a
 * multiple of x's): 1/6 or 1/4 for 1/12 when working in twelfths. */
function nearOver(x: Rat, L: number): Rat[] {
  const top = x.n * (L / x.d);
  return [-1, 1, -2, 2, -3, 3].filter((k) => top + k > 0).map((k) => rat(top + k, L));
}

const digitsOf = (n: number) => String(n).split("").reverse().map(Number);

function carries(a: number, b: number): number {
  const x = digitsOf(a);
  const y = digitsOf(b);
  let carry = 0;
  let count = 0;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    carry = (x[i] ?? 0) + (y[i] ?? 0) + carry >= 10 ? 1 : 0;
    count += carry;
  }
  return count;
}

/** a + b added column by column with every carry dropped (the top column kept whole). */
function noCarry(a: number, b: number): number {
  const x = digitsOf(a);
  const y = digitsOf(b);
  const len = Math.max(x.length, y.length);
  let out = 0;
  for (let i = len - 1; i >= 0; i--) {
    const s = (x[i] ?? 0) + (y[i] ?? 0);
    out = i === len - 1 ? s : out * 10 + (s % 10);
  }
  return out;
}

function borrows(a: number, b: number): number {
  const x = digitsOf(a);
  const y = digitsOf(b);
  let borrow = 0;
  let count = 0;
  for (let i = 0; i < x.length; i++) {
    borrow = x[i] - (y[i] ?? 0) - borrow < 0 ? 1 : 0;
    count += borrow;
  }
  return count;
}

/** a − b taking the smaller digit from the larger in every column: the borrow slip. */
function noBorrow(a: number, b: number): number {
  const x = digitsOf(a);
  const y = digitsOf(b);
  let out = 0;
  for (let i = x.length - 1; i >= 0; i--) out = out * 10 + Math.abs(x[i] - (y[i] ?? 0));
  return out;
}

// ---------------------------------------------------------------- integers

/** The two numbers' sizes, bigger first: "3d-2d" for 735 − 48. A question's tag. */
const sizes = (a: number, b: number) => `${String(Math.max(a, b)).length}d-${String(Math.min(a, b)).length}d`;

function addPair(r: Rng, lv: number): [number, number] {
  if (lv <= 1) return [ri(r, 12, 89), ri(r, 12, 89)];
  if (lv === 2) return [ri(r, 100, 999), r.chance(0.5) ? ri(r, 12, 99) : ri(r, 100, 999)];
  if (lv === 3) return r.chance(0.5) ? [ri(r, 1000, 9999), ri(r, 100, 999)] : [ri(r, 300, 999), ri(r, 300, 999)];
  return [ri(r, 1000, 9999), ri(r, 1000, 9999)];
}

/** Two numbers to add, with at least one carry and no round ones. */
function addTerms(r: Rng, lv: number): [number, number] {
  let [a, b] = addPair(r, lv);
  for (let t = 0; t < 40 && !(a % 10 && b % 10 && carries(a, b) > 0); t++) [a, b] = addPair(r, lv);
  return r.chance(0.5) ? [a, b] : [b, a];
}

/** a − b, a > b, with at least one borrow. */
function subTerms(r: Rng, lv: number): [number, number] {
  let a = 0;
  let b = 0;
  for (let t = 0; t < 40; t++) {
    if (lv <= 1) {
      a = ri(r, 41, 99);
      b = ri(r, 12, a - 10);
    } else if (lv === 2) {
      a = ri(r, 200, 999);
      b = r.chance(0.4) ? ri(r, 12, 99) : ri(r, 101, a - 20);
    } else if (lv === 3) {
      a = ri(r, 1200, 9999);
      b = r.chance(0.5) ? ri(r, 101, 999) : ri(r, 1001, a - 100);
    } else {
      a = ri(r, 2000, 9999);
      b = ri(r, 1001, a - 100);
    }
    if (a % 10 && b % 10 && borrows(a, b) > 0) break;
  }
  return [a, b];
}

function addWay(a: number, b: number): string {
  const [x, y] = a >= b ? [a, b] : [b, a];
  const s = x + y;
  const u = y % 10;
  const up = y >= 100 && y % 100 >= 90 ? y + 100 - (y % 100) : u >= 7 ? y + 10 - u : 0;
  if (up) return `round ${y} up to ${up}: ${x} + ${up} − ${up - y} = ${x + up} − ${up - y} = ${s}`;
  const [hi, lo] = u ? [y - u, u] : [y - (y % 100), y % 100];
  if (!hi || !lo) return `${x} + ${y} = ${s}`;
  return `add ${hi}, then ${lo}: ${x} + ${hi} + ${lo} = ${x + hi} + ${lo} = ${s}`;
}

function subWay(a: number, b: number): string {
  const d = a - b;
  const up = Math.ceil(b / 100) * 100;
  if (b >= 100 && b < 1000 && b % 100 !== 0 && up < a) {
    return `count up from ${b}: ${up} − ${b} = ${up - b}, ${a} − ${up} = ${a - up}, ${up - b} + ${a - up} = ${d}`;
  }
  const u = b % 10;
  if (b < 100 && u >= 6) {
    const B = b + 10 - u;
    return `take ${B}, give back ${B - b}: ${a} − ${B} + ${B - b} = ${a - B} + ${B - b} = ${d}`;
  }
  const [hi, lo] = b >= 100 ? [b - (b % 100), b % 100] : [b - u, u];
  if (!hi || !lo) return `${a} − ${b} = ${d}`;
  return `take ${hi}, then ${lo}: ${a} − ${hi} − ${lo} = ${a - hi} − ${lo} = ${d}`;
}

/** a × b, b a single digit. */
function mulWay(a: number, b: number): string {
  const p = a * b;
  if (a <= 10) return `a table to know cold: ${a} × ${b} = ${p}`;
  if (a < 20) return `${a} × ${b} = 10 × ${b} + ${a - 10} × ${b} = ${10 * b} + ${(a - 10) * b} = ${p}`;
  const base = a < 100 ? 10 : 100;
  const rest = a % base;
  const hi = a - rest;
  if (base === 100 ? rest >= 80 : rest >= 8) {
    const top = hi + base;
    return `${a} × ${b} = ${top} × ${b} − ${top - a} × ${b} = ${top * b} − ${(top - a) * b} = ${p}`;
  }
  if (!rest) return `${a} × ${b} = ${p}`;
  return `${a} × ${b} = ${hi} × ${b} + ${rest} × ${b} = ${hi * b} + ${rest * b} = ${p}`;
}

/** a ÷ b = q, exactly. */
function divWay(a: number, b: number, q: number): string {
  if (q <= 12 && b <= 15) return `${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}`;
  if (b <= 9) {
    const base = q >= 100 ? 100 : 10;
    const lo = q % base;
    const hi = q - lo;
    if (!lo || !hi) return `${b} × ${q} = ${a}`;
    return `split ${a} into ${b * hi} + ${b * lo}: ${b * hi} ÷ ${b} = ${hi}, ${b * lo} ÷ ${b} = ${lo}, ${hi} + ${lo} = ${q}`;
  }
  for (let f = 2; f <= 9; f++) {
    if (b % f === 0 && b / f >= 2 && b / f <= 9) {
      return `${b} = ${f} × ${b / f}: ${a} ÷ ${f} ÷ ${b / f} = ${a / f} ÷ ${b / f} = ${q}`;
    }
  }
  const lo = q % 10;
  const hi = q - lo;
  if (!lo || !hi) return `${b} × ${q} = ${a}`;
  return `${b} × ${hi} = ${b * hi}, ${a} − ${b * hi} = ${b * lo} = ${b} × ${lo}, so ${hi} + ${lo} = ${q}`;
}

/** a × b, both 11 or more. */
function bigWay(a: number, b: number): string {
  const p = a * b;
  if ((a + b) % 2 === 0) {
    const m = (a + b) / 2;
    const k = Math.abs(a - b) / 2;
    if (k >= 1 && k <= 9 && (m % 5 === 0 || m <= 20)) {
      return `around ${m}: ${a} × ${b} = ${m}² − ${k}² = ${m * m} − ${k * k} = ${p}`;
    }
  }
  // Round up whichever factor is nearer the next ten: 33 × 98 = 33 × 100 − 33 × 2.
  const short = (f: number) => (f % 10 >= 7 ? 10 - (f % 10) : 99);
  const [f, g] = short(Math.max(a, b)) < short(Math.min(a, b)) ? [Math.max(a, b), Math.min(a, b)] : [Math.min(a, b), Math.max(a, b)];
  if (short(f) < 99) {
    const up = f + short(f);
    return `${g} × ${f} = ${g} × ${up} − ${g} × ${up - f} = ${g * up} − ${g * (up - f)} = ${p}`;
  }
  const [x, y] = a >= b ? [a, b] : [b, a];
  const u = y % 10;
  if (!u) return `${x} × ${y / 10} = ${(x * y) / 10}, so ${x} × ${y} = ${p}`;
  return `${x} × ${y} = ${x} × ${y - u} + ${x} × ${u} = ${x * (y - u)} + ${x * u} = ${p}`;
}

function genAdd(r: Rng, c: Ctx): Made {
  const [a, b] = addTerms(r, c.lv);
  const s = a + b;
  return made("math.add", sizes(a, b), `${a} + ${b} = ?`, I(s), addWay(a, b), [
    Is(s - 10, s + 10),
    Is(s - 2, s + 2, s - 1, s + 1),
    Is(noCarry(a, b), s - 100, s + 100),
  ]);
}

function genSub(r: Rng, c: Ctx): Made {
  const [a, b] = subTerms(r, c.lv);
  const d = a - b;
  return made("math.sub", sizes(a, b), `${a} − ${b} = ?`, I(d), subWay(a, b), [
    Is(d - 10, d + 10),
    Is(d - 2, d + 2, d - 1, d + 1),
    Is(a + b, noBorrow(a, b)),
    Is(d - 100, d + 100),
  ]);
}

function genMul(r: Rng, c: Ctx): Made {
  const kind = c.lv <= 1 ? "table" : c.lv === 2 ? weighted(r, [["table", 4], ["3", 4], ["4", 2]] as const) : c.lv === 3 ? r.pick(["3", "4"]) : "4";
  let a = 12;
  let b = 7;
  for (let t = 0; t < 40; t++) {
    b = ri(r, 3, 9);
    a = kind === "table" ? (c.lv <= 1 ? ri(r, 3, 12) : ri(r, 6, 15)) : kind === "3" ? ri(r, 101, 999) : ri(r, 1001, 9999);
    if (a !== b && a % 10 !== 0) break;
  }
  const p = a * b;
  const prompt = r.chance(0.7) ? `${a} × ${b} = ?` : `${b} × ${a} = ?`;
  const slips =
    a <= 15
      ? [Is(a * (b - 1), a * (b + 1)), Is((a - 1) * b, (a + 1) * b), Is(p - 10, p + 10), Is(p - 2, p + 2)]
      : [Is(p - 10, p + 10, p - 20, p + 20), Is(p - 100, p + 100), Is(a * (b - 1), a * (b + 1)), Is(p - 2, p + 2)];
  return made("math.mul", a <= 12 ? "table" : sizes(a, b), prompt, I(p), mulWay(a, b), slips);
}

function genDiv(r: Rng, c: Ctx): Made {
  let b = 7;
  let q = 8;
  for (let t = 0; t < 40; t++) {
    if (c.lv <= 1) {
      b = ri(r, 2, 9);
      q = ri(r, 3, 12);
    } else if (c.lv === 2) {
      if (r.chance(0.6)) {
        b = ri(r, 3, 9);
        q = ri(r, 12, 99);
      } else {
        b = ri(r, 11, 15);
        q = ri(r, 3, 12);
      }
    } else if (c.lv === 3 && r.chance(0.5)) {
      b = ri(r, 3, 9);
      q = ri(r, 101, 999);
    } else {
      b = ri(r, 12, c.lv === 3 ? 49 : 99);
      q = ri(r, 12, c.lv === 3 ? 60 : 99);
    }
    if (q % 10 !== 0 && b % 10 !== 0) break;
  }
  const a = b * q;
  // ±10 is a slip in a long division; in a table fact the slip is a neighbour.
  const far = q > 12 ? Is(q - 10, q + 10) : Is(q - 3, q + 3);
  const tag = b <= 12 && q <= 12 ? "table" : sizes(a, b);
  return made("math.div", tag, `${a} ÷ ${b} = ?`, I(q), divWay(a, b, q), [Is(q - 1, q + 1), far, Is(q - 2, q + 2)]);
}

function genBig(r: Rng, c: Ctx): Made {
  let a = 13;
  let b = 17;
  for (let t = 0; t < 40; t++) {
    if (c.lv <= 1) [a, b] = [ri(r, 11, 19), ri(r, 11, 19)];
    else if (c.lv === 2) [a, b] = [ri(r, 11, 99), ri(r, 21, 99)];
    else if (c.lv === 3 && r.chance(0.5)) [a, b] = [ri(r, 31, 99), ri(r, 31, 99)];
    else [a, b] = [ri(r, 101, 999), ri(r, 11, 99)];
    if (a !== b && a % 10 !== 0 && b % 10 !== 0) break;
  }
  if (r.chance(0.5)) [a, b] = [b, a];
  const p = a * b;
  if (r.chance(c.missing * 0.5)) {
    // ? × b = p: the unknown is a factor, both factors still 11 or more.
    const left = r.chance(0.5);
    const [x, shown] = left ? [a, b] : [b, a];
    return made(
      "math.big",
      "missing",
      left ? `? × ${shown} = ${p}` : `${shown} × ? = ${p}`,
      I(x),
      `? = ${p} ÷ ${shown}: ${divWay(p, shown, x)}`,
      [Is(x - 1, x + 1), Is(x - 10, x + 10), Is(x - 2, x + 2)],
    );
  }
  const [x, y] = a >= b ? [a, b] : [b, a];
  return made("math.big", Math.max(a, b) <= 19 ? "teens" : sizes(a, b), `${a} × ${b} = ?`, I(p), bigWay(a, b), [
    Is(p - 10, p + 10),
    Is(p - 100, p + 100),
    Is(x * (y - 1), x * (y + 1)),
    Is(p - 20, p + 20),
  ]);
}

function genMissing(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 3);
  const form = weighted(r, [["add", 3], ["sub", 3], ["mul", 3], ["div", 2]] as const);
  if (form === "add") {
    const [a, b] = addTerms(r, Math.min(lv, 2));
    const s = a + b;
    const first = r.chance(0.5);
    const [x, shown] = first ? [b, a] : [a, b];
    return made(
      "math.missing",
      "add",
      first ? `${a} + ? = ${s}` : `? + ${b} = ${s}`,
      I(x),
      `? = ${s} − ${shown} = ${x}`,
      [Is(x - 10, x + 10), Is(x - 2, x + 2, x - 1, x + 1), Is(s + shown)],
    );
  }
  if (form === "sub") {
    const [a, b] = subTerms(r, Math.min(lv, 2));
    const d = a - b;
    if (r.chance(0.5)) {
      return made("math.missing", "sub", `${a} − ? = ${d}`, I(b), `? = ${a} − ${d} = ${b}`, [
        Is(b - 10, b + 10),
        Is(b - 2, b + 2, b - 1, b + 1),
        Is(a + d),
      ]);
    }
    return made("math.missing", "sub", `? − ${b} = ${d}`, I(a), `? = ${d} + ${b} = ${a}`, [
      Is(a - 10, a + 10),
      Is(a - 2, a + 2, a - 1, a + 1),
      Is(Math.abs(d - b)),
    ]);
  }
  if (form === "mul") {
    // One factor at most 10, so it stays a table fact: two factors of 11 or
    // more would make it math.big, and two equal ones math.sq.
    let f = 7;
    let g = 8;
    for (let t = 0; t < 40; t++) {
      f = ri(r, 3, 9);
      g = lv <= 1 ? ri(r, 2, 12) : lv === 2 ? ri(r, 3, 15) : ri(r, 101, 999);
      if (f !== g && g % 10 !== 0) break;
    }
    const p = f * g;
    const [x, shown] = r.chance(0.5) ? [f, g] : [g, f];
    const prompt = r.chance(0.5) ? `? × ${shown} = ${p}` : `${shown} × ? = ${p}`;
    const far = x > 12 ? Is(x - 10, x + 10) : Is(x - 3, x + 3);
    return made("math.missing", "mul", prompt, I(x), `? = ${p} ÷ ${shown} = ${x}`, [Is(x - 1, x + 1), Is(x - 2, x + 2), far]);
  }
  let b = 9;
  let q = 6;
  for (let t = 0; t < 40; t++) {
    b = ri(r, 3, 9);
    q = lv <= 2 ? ri(r, 3, 12) : ri(r, 12, 99);
    if (b !== q) break;
  }
  const a = b * q;
  if (r.chance(0.6)) {
    return made("math.missing", "div", `? ÷ ${b} = ${q}`, I(a), `? = ${q} × ${b} = ${a}`, [Is(a - b, a + b), Is(a - 10, a + 10), Is(a - 2, a + 2)]);
  }
  return made("math.missing", "div", `${a} ÷ ? = ${q}`, I(b), `? = ${a} ÷ ${q} = ${b}`, [Is(b - 1, b + 1), Is(b - 2, b + 2), Is(b - 3, b + 3)]);
}

// ---------------------------------------------------------------- decimals

/** A number in (lo, hi) with exactly k decimal places. */
function randDec(r: Rng, k: number, lo: number, hi: number): Rat {
  const s = 10 ** k;
  let n = ri(r, lo * s + 1, hi * s - 1);
  for (let t = 0; t < 20 && k > 0 && n % 10 === 0; t++) n = ri(r, lo * s + 1, hi * s - 1);
  if (k > 0 && n % 10 === 0) n += 1;
  return rat(n, s);
}

/** 0.33 − 0.025, 18.6 − 7.85, 0.55 + ? = 0.69. */
function genDecAddSub(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 3);
  let a = rat(33, 100);
  let b = rat(25, 1000);
  let plus = false;
  let res = sub(a, b);
  for (let t = 0; t < 40; t++) {
    const pa = r.pick(lv <= 1 ? [1, 2] : [1, 2, 2, 3]);
    const pb = r.chance(0.6) ? r.pick([1, 2, 3].filter((k) => k !== pa)) : pa;
    const top = lv <= 1 ? 1 : lv === 2 ? r.pick([1, 1, 20]) : r.pick([1, 30, 100]);
    a = randDec(r, pa, 0, top);
    b = randDec(r, pb, 0, top);
    plus = r.chance(0.45);
    if (!plus && less(a, b)) [a, b] = [b, a];
    res = plus ? add(a, b) : sub(a, b);
    // 0.3 + 0.2 is no test of the point, and leaves no slips that pass a glance.
    const tenths = places(a) === 1 && places(b) === 1 && less(a, I(1)) && less(b, I(1));
    if (res.n > 0 && res.d > 1 && !same(a, b) && !tenths) break;
  }
  const op = plus ? "+" : "−";
  const hole = r.chance(c.missing) ? r.pick([0, 1]) : 2;
  const x = [a, b, res][hole];
  // x = p op2 q
  const [p, op2, q]: [Rat, string, Rat] =
    hole === 2 ? [a, op, b] : plus ? [res, "−", hole === 1 ? a : b] : hole === 1 ? [a, "−", res] : [res, "+", b];
  const k = Math.max(places(p), places(q), places(x));
  const raw = (v: Rat) => digits(v, places(v));
  const mis = [p, q].map((v) => rat(op2 === "+" ? raw(p) + raw(q) : raw(p) - raw(q), 10 ** places(v)));
  // Where the answer must lie, so no choice is out at a glance: a sum is more
  // than either term and less than twice the larger, a difference less than
  // what it is taken from. (0.55 + ? = 0.69 is 0.14 or 0.014, never 1.4.)
  const big = less(a, b) ? b : a;
  const fits: (v: Rat) => boolean =
    hole === 2
      ? plus
        ? (v) => less(big, v) && less(v, mul(big, I(2)))
        : (v) => less(v, a)
      : plus
        ? (v) => less(v, res)
        : hole === 1
          ? (v) => less(v, a)
          : (v) => less(b, v) && less(res, v) && less(v, mul(x, I(2)));
  return made(
    "math.dec",
    "add-sub",
    line(S(a), op, S(b), S(res), hole),
    x,
    `${hole === 2 ? "" : "? = "}${S(p, k)} ${op2} ${S(q, k)} = ${S(x)}: in ${UNIT[k]}, ${digits(p, k)} ${op2} ${digits(q, k)} = ${digits(x, k)}`,
    [around(x, -1, 1, -2, 2), mis, around(x, -10, 10)],
    { grid: true, fits },
  );
}

/** Multipliers with a quick way: × 0.25 is ÷ 4. As [top, bottom]. */
const FRIENDLY: readonly [number, number][] = [
  [1, 2],
  [1, 4],
  [1, 5],
  [3, 2],
  [1, 8],
  [3, 4],
  [2, 5],
  [5, 4],
  [5, 2],
  [3, 8],
];

function friendlyWay(x: Rat, top: number, bottom: number): string {
  const f = rat(top, bottom);
  const y = mul(x, f);
  if (top === 1) return `×${S(f)} is ÷${bottom}: ${S(x)} ÷ ${bottom} = ${S(y)}`;
  if (top === bottom + 1) {
    return `${S(x)} × ${S(f)} = ${S(x)} + ${S(x)} ÷ ${bottom} = ${S(x)} + ${S(div(x, I(bottom)))} = ${S(y)}`;
  }
  return `×${S(f)} is ×${top} ÷${bottom}: ${S(x)} × ${top} ÷ ${bottom} = ${S(mul(x, I(top)))} ÷ ${bottom} = ${S(y)}`;
}

/** 11.6 × 0.25, 2.4 × 0.75, 4.8 × 1.25, 3.6 × ? = 0.9. */
function genDecFriendly(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 3);
  const list = FRIENDLY.slice(0, lv <= 1 ? 4 : lv === 2 ? 9 : 10);
  const [top, bottom] = r.pick(list);
  const f = rat(top, bottom);
  const px = lv <= 1 ? r.pick([0, 1]) : lv === 2 ? r.pick([0, 1, 1, 1]) : r.pick([1, 2]);
  const s = 10 ** px;
  let t = 1;
  for (let i = 0; i < 20; i++) {
    t = ri(r, Math.ceil((2 * s) / bottom), Math.floor((99 * s) / bottom));
    if (t % 10 !== 0 && (px === 0 || (bottom * t) % 10 !== 0)) break;
  }
  const x = rat(bottom * t, s);
  const y = mul(x, f);
  const near = FRIENDLY.filter(([a, b]) => a !== top || b !== bottom)
    .map(([a, b]) => rat(a, b))
    .sort((u, v) => Math.abs(value(u) - value(f)) - Math.abs(value(v) - value(f)))
    .slice(0, 2);
  const way = friendlyWay(x, top, bottom);
  if (r.chance(c.missing)) {
    if (r.chance(0.5)) {
      return made("math.dec", "friendly", `${S(x)} × ? = ${S(y)}`, f, `? = ${S(y)} ÷ ${S(x)} = ${S(f)}, since ${way}`, [near, around(f, -1, 1)], {
        grid: true,
      });
    }
    const back =
      top === 1
        ? `? = ${S(y)} ÷ ${S(f)} = ${S(y)} × ${bottom} = ${S(x)}`
        : `? = ${S(y)} ÷ ${S(f)} = ${S(y)} × ${bottom} ÷ ${top} = ${S(mul(y, I(bottom)))} ÷ ${top} = ${S(x)}`;
    return made("math.dec", "friendly", `? × ${S(f)} = ${S(y)}`, x, back, [around(x, -1, 1, -2, 2), near.map((g) => div(y, g))], {
      grid: true,
    });
  }
  const prompt = r.chance(0.75) ? `${S(x)} × ${S(f)} = ?` : `${S(f)} × ${S(x)} = ?`;
  return made("math.dec", "friendly", prompt, y, way, [around(y, -1, 1, -2, 2), near.map((g) => mul(x, g))], { grid: true });
}

/** 0.7 × 60, 0.04 × 300, 0.12 × 0.3: digits first, then the point. */
function genDecPow10(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 3);
  const d1 = lv <= 1 || r.chance(0.7) ? ri(r, 2, 9) : r.pick([12, 15, 25, 35, 45]);
  const d2 = ri(r, 2, 9);
  const e1 = lv >= 3 ? r.pick([-1, -2, -3]) : r.pick([-1, -1, -2]);
  const e2 = r.pick(lv <= 1 ? [1, 2] : [-1, 0, 1, 2, 3]);
  const a = mul(I(d1), ten(e1));
  const b = mul(I(d2), ten(e2));
  const p = mul(a, b);
  const scale = div(p, I(d1 * d2));
  const facts = `${d1} × ${d2} = ${d1 * d2}`;
  if (r.chance(c.missing)) {
    if (r.chance(0.5)) {
      return made("math.dec", "pow10", `${S(a)} × ? = ${S(p)}`, b, `? = ${S(p)} ÷ ${S(a)} = ${S(b)}, since ${facts}`, [around(b, -1, 1), shifts(b, 100)], {
        grid: true,
      });
    }
    return made("math.dec", "pow10", `? × ${S(b)} = ${S(p)}`, a, `? = ${S(p)} ÷ ${S(b)} = ${S(a)}, since ${facts}`, [around(a, -1, 1), shifts(a, 100)], {
      grid: true,
    });
  }
  // A neighbouring table fact, never one with 1 or 10 in it (0.9 × 8000 is not 8000).
  const fact = (d: number, k: number) => d + k >= 2 && d + k !== 10 && (d > 9 || d + k <= 9);
  const table = [
    ...[-1, 1].filter((k) => fact(d1, k)).map((k) => mul(I((d1 + k) * d2), scale)),
    ...[-1, 1].filter((k) => fact(d2, k)).map((k) => mul(I(d1 * (d2 + k)), scale)),
  ];
  const asked = r.chance(0.7) ? `${S(a)} × ${S(b)}` : `${S(b)} × ${S(a)}`;
  return made(
    "math.dec",
    "pow10",
    `${asked} = ?`,
    p,
    `digits first, ${facts}, then place the point: ${asked} = ${S(p)}`,
    [table, shifts(p, 100)],
    { grid: true },
  );
}

/** 0.7 × 6000 × 60: digits, then count the zeros. */
function genDecChain(r: Rng): Made {
  const terms = r.shuffle([
    { d: ri(r, 2, 9), e: r.pick([-1, -2]) },
    { d: ri(r, 2, 9), e: ri(r, 1, 3) },
    { d: ri(r, 2, 9), e: ri(r, 1, 3) },
  ]);
  const vals = terms.map((t) => mul(I(t.d), ten(t.e)));
  const p = vals.reduce(mul);
  const dd = terms.reduce((s, t) => s * t.d, 1);
  const scale = div(p, I(dd));
  const shown = vals.map((v) => S(v)).join(" × ");
  return made(
    "math.dec",
    "chain",
    `${shown} = ?`,
    p,
    `${terms.map((t) => t.d).join(" × ")} = ${dd}, then the zeros: ${shown} = ${S(p)}`,
    [
      [mul(p, I(10))],
      [div(p, I(10))],
      [mul(I(dd + dd / terms[0].d), scale), mul(I(dd - dd / terms[0].d), scale)],
      shifts(p, 100),
    ],
  );
}

/** 1125 × ? = 90, 66 × ? = 138.6, ? × 0.08 = 90. */
function genDecFit(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 3);
  if (r.chance(0.6)) {
    const d = r.pick(lv >= 3 ? [2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 25] : [2, 3, 4, 5, 6, 8, 12, 15, 25]);
    const k = lv >= 3 ? r.pick([1, 2, 3]) : r.pick([1, 2]);
    const x = rat(d, 10 ** k);
    // a × x is whole when a is a multiple of this.
    const unit = 10 ** k / gcd(d, 10 ** k);
    const [lo, hi] = lv <= 1 ? [20, 400] : lv === 2 ? [100, 2500] : [100, 9999];
    let a = unit;
    for (let t = 0; t < 20; t++) {
      a = unit * ri(r, Math.ceil(lo / unit), Math.max(Math.ceil(lo / unit), Math.floor(hi / unit)));
      if (a % 10 !== 0) break;
    }
    const cc = mul(I(a), x);
    if (r.chance(0.6)) {
      return made(
        "math.dec",
        "fit",
        `${a} × ? = ${S(cc)}`,
        x,
        `? = ${S(cc)} ÷ ${a}: ${a} × ${d} = ${a * d}, so ${a} × ${S(x)} = ${S(cc)}`,
        [[rat(d - 1, 10 ** k), rat(d + 1, 10 ** k)], around(x, -2, 2)],
        { grid: true },
      );
    }
    return made(
      "math.dec",
      "fit",
      `? × ${S(x)} = ${S(cc)}`,
      I(a),
      `? = ${S(cc)} ÷ ${S(x)} = ${S(mul(cc, ten(k)))} ÷ ${d} = ${a}`,
      [around(I(a), -1, 1, -2, 2), [I(a - unit), I(a + unit)]],
      { grid: true },
    );
  }
  let a = 66;
  let m = 21;
  for (let t = 0; t < 20; t++) {
    a = ri(r, 12, 99);
    m = ri(r, 11, lv >= 3 ? 99 : 49);
    if (a % 10 !== 0 && m % 10 !== 0) break;
  }
  const x = rat(m, 10);
  const cc = mul(I(a), x);
  if (r.chance(0.6)) {
    const whole = Math.floor(m / 10);
    const part = rat(m % 10, 10);
    return made(
      "math.dec",
      "fit",
      `${a} × ? = ${S(cc)}`,
      x,
      `? = ${S(cc)} ÷ ${a} = ${S(x)}: ${a} × ${whole} = ${a * whole}, ${a} × ${S(part)} = ${S(mul(I(a), part))}, ${a * whole} + ${S(mul(I(a), part))} = ${S(cc)}`,
      [around(x, -1, 1, -2, 2), around(x, -10, 10)],
      { grid: true },
    );
  }
  return made(
    "math.dec",
    "fit",
    `? × ${S(x)} = ${S(cc)}`,
    I(a),
    `? = ${S(cc)} ÷ ${S(x)} = ${S(mul(cc, I(10)))} ÷ ${m} = ${a}`,
    [around(I(a), -1, 1, -2, 2), around(I(a), -10, 10)],
    { grid: true },
  );
}

/** 14.4 ÷ 0.6, 2.7 ÷ 9, 8 ÷ 0.4, 0.56 ÷ 0.08, and their missing forms. */
function genDecDiv(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 3);
  const form = r.pick(lv <= 1 ? [1, 2, 3] : [1, 1, 2, 3, 4]);
  let b: Rat;
  let q: Rat;
  if (form === 1) {
    const m = lv >= 3 ? r.pick([11, 12, 13, 14, 15, 16, 18, 24, 25]) : ri(r, 2, 9);
    b = rat(m, 10);
    q = I(lv <= 1 ? ri(r, 2, 12) : lv === 2 ? ri(r, 3, 30) : ri(r, 12, 60));
  } else if (form === 2) {
    b = I(ri(r, 2, 9));
    let n = 3;
    for (let t = 0; t < 20; t++) {
      n = lv <= 1 ? ri(r, 2, 9) : ri(r, 11, 99);
      if (n % 10 !== 0) break;
    }
    q = rat(n, lv >= 3 && r.chance(0.5) ? 100 : 10);
  } else if (form === 3) {
    const m = ri(r, 2, 9);
    b = rat(m, 10);
    const step = 10 / gcd(m, 10);
    q = I(step * ri(r, 1, Math.floor(100 / step)));
    if (q.n < 2) q = I(step * 2);
  } else {
    b = rat(ri(r, 2, 9), 100);
    q = I(ri(r, 2, 12));
  }
  const a = mul(b, q);
  const hole = r.chance(c.missing) ? r.pick([0, 1]) : 2;
  const x = [a, b, q][hole];
  let explain: string;
  if (hole === 0) explain = `? = ${S(q)} × ${S(b)} = ${S(a)}`;
  else if (hole === 1) explain = `? = ${S(a)} ÷ ${S(q)} = ${S(b)}`;
  else {
    const k = Math.max(places(a), places(b));
    if (k === 0) explain = `${S(b)} × ${S(q)} = ${S(a)}, so ${S(a)} ÷ ${S(b)} = ${S(q)}`;
    else if (places(b) === 0) {
      explain = `${S(mul(a, ten(k)))} ÷ ${S(b)} = ${S(mul(q, ten(k)))}, so ${S(a)} ÷ ${S(b)} = ${S(q)}`;
    } else {
      explain = `move both points ${k} place${k > 1 ? "s" : ""}: ${S(a)} ÷ ${S(b)} = ${S(mul(a, ten(k)))} ÷ ${S(mul(b, ten(k)))} = ${S(q)}`;
    }
  }
  return made("math.dec", "div", line(S(a), "÷", S(b), S(q), hole), x, explain, [around(x, -1, 1), around(x, -2, 2), shifts(x, 100)], {
    grid: true,
  });
}

/** 6.5 × 6.5 and 1.3 × 1.3. */
function genDecHalf(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 3);
  const squared = r.chance(0.3);
  if (r.chance(0.7)) {
    const n = lv <= 1 ? ri(r, 1, 9) : lv === 2 ? ri(r, 2, 12) : ri(r, 5, 19);
    const x = rat(2 * n + 1, 2);
    const y = mul(x, x);
    const q = rat(1, 4);
    return made(
      "math.dec",
      "square",
      squared ? `${S(x)}² = ?` : `${S(x)} × ${S(x)} = ?`,
      y,
      `a half squared is the two whole numbers around it times each other, plus 0.25: ${n} × ${n + 1} + 0.25 = ${S(y)}`,
      [
        [add(I(n * (n + 1)), rat(1, 2)), add(I(n * n), q)],
        [sub(I(n * (n + 1)), q), add(I((n + 1) * (n + 1)), q)],
        [div(y, I(10))],
      ],
    );
  }
  let m = 13;
  for (let t = 0; t < 20; t++) {
    m = ri(r, 11, lv >= 3 ? 39 : 29);
    if (m % 5 !== 0) break;
  }
  const x = rat(m, 10);
  const y = mul(x, x);
  return made(
    "math.dec",
    "square",
    squared ? `${S(x)}² = ?` : `${S(x)} × ${S(x)} = ?`,
    y,
    `${m}² = ${m * m}, then two places: ${S(x)} × ${S(x)} = ${S(y)}`,
    [[rat(m * m - 10, 100), rat(m * m + 10, 100)], [mul(x, I(2))], around(y, -1, 1)],
    { grid: true },
  );
}

/** 23.8 × 16.7: the choices all end alike, so it has to be worked out. */
function genDecHard(r: Rng): Made {
  let m1 = 238;
  let m2 = 167;
  for (let t = 0; t < 20; t++) {
    m1 = ri(r, 101, 399);
    m2 = ri(r, 101, 299);
    // Two decimal places in the answer, as in the real ones (397.46).
    if ((m1 * m2) % 10 !== 0 && m1 !== m2) break;
  }
  const a = rat(m1, 10);
  const b = rat(m2, 10);
  const p = mul(a, b);
  const whole = Math.floor(m2 / 10);
  const part = rat(m2 % 10, 10);
  // Off by tenths, so every choice ends in the same digit.
  const one = (k: number) => [add(p, rat(k, 10)), sub(p, rat(k, 10))];
  return made(
    "math.dec",
    "long-mul",
    `${S(a)} × ${S(b)} = ?`,
    p,
    `${S(a)} × ${whole} = ${S(mul(a, I(whole)))}, ${S(a)} × ${S(part)} = ${S(mul(a, part))}, ${S(mul(a, I(whole)))} + ${S(mul(a, part))} = ${S(p)}`,
    [[...one(1), ...one(2)], [...one(3), ...one(5)], [add(p, I(1)), sub(p, I(1))]],
  );
}

const DEC_GEN: Record<DecKind, (r: Rng, c: Ctx) => Made> = {
  addsub: genDecAddSub,
  friendly: genDecFriendly,
  pow10: genDecPow10,
  chain: genDecChain,
  fit: genDecFit,
  div: genDecDiv,
  half: genDecHalf,
  hard: genDecHard,
};

function genDec(r: Rng, c: Ctx): Made {
  const kind = weighted(r, Object.entries(c.decimals) as [DecKind, number][]);
  return DEC_GEN[kind](r, c);
}

// ---------------------------------------------------------------- fractions

const DENS = [
  [2, 3, 4, 5, 6, 8, 10, 12],
  [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24],
  [3, 4, 5, 6, 7, 8, 9, 12, 14, 15, 16, 18, 20, 21, 24, 25, 30],
];
const LCM_MAX = [24, 48, 90];

function properFrac(r: Rng, q: number, improper = false): Rat {
  for (let t = 0; t < 30; t++) {
    const p = ri(r, 1, improper && r.chance(0.3) ? 2 * q - 1 : q - 1);
    if (gcd(p, q) === 1) return rat(p, q);
  }
  return rat(1, q);
}

/** Two fractions, usually with unlike denominators that share a small multiple. */
function fracPair(r: Rng, lv: number): [Rat, Rat] {
  const i = Math.min(lv, 3) - 1;
  for (let t = 0; t < 40; t++) {
    const q1 = r.pick(DENS[i]);
    const q2 = r.pick(DENS[i]);
    if (lcm(q1, q2) > LCM_MAX[i] || (q1 === q2 && r.chance(0.85))) continue;
    return [properFrac(r, q1, lv >= 3), properFrac(r, q2)];
  }
  return [rat(1, 3), rat(1, 4)];
}

/** "3/8 + 5/12 = 9/24 + 10/24 = 19/24". */
function fracWay(a: Rat, op: "+" | "−", b: Rat): string {
  const L = lcm(a.d, b.d);
  const A = a.n * (L / a.d);
  const B = b.n * (L / b.d);
  const N = op === "+" ? A + B : A - B;
  const res = rat(N, L);
  const tail = res.n === N && res.d === L ? "" : ` = ${F(res)}`;
  return `${F(a)} ${op} ${F(b)} = ${A}/${L} ${op} ${B}/${L} = ${N}/${L}${tail}`;
}

/** Tops and bottoms added (or taken away) straight across: 8/20 for 3/8 + 5/12. */
function acrossSlip(a: Rat, op: "+" | "−", b: Rat): Rat[] {
  const n = op === "+" ? a.n + b.n : a.n - b.n;
  const d = op === "+" ? a.d + b.d : a.d - b.d;
  return n > 0 && d > 0 ? [rat(n, d)] : [];
}

function genFracAddSub(r: Rng, c: Ctx): Made {
  let a = rat(3, 8);
  let b = rat(5, 12);
  let plus = true;
  let res = add(a, b);
  for (let t = 0; t < 40; t++) {
    [a, b] = fracPair(r, c.lv);
    plus = r.chance(0.5);
    if (!plus && less(a, b)) [a, b] = [b, a];
    res = plus ? add(a, b) : sub(a, b);
    if (!same(a, b) && res.n > 0 && res.d > 1) break;
  }
  const op = plus ? "+" : "−";
  return made(
    "math.frac",
    plus ? "add" : "sub",
    `${F(a)} ${op} ${F(b)} = ?`,
    res,
    `common denominator ${lcm(a.d, b.d)}: ${fracWay(a, op, b)}`,
    [nearFrac(res), acrossSlip(a, op, b), nearOver(res, lcm(a.d, b.d)), [plus ? sub(less(a, b) ? b : a, less(a, b) ? a : b) : add(a, b)]],
    { fmt: "frac" },
  );
}

/** 2/3 − ? = 1/4, ? − 1/12 = 5/6, 1/4 + ? = 5/6. */
function genFracMissing(r: Rng, c: Ctx): Made {
  const lim = LCM_MAX[Math.min(c.lv, 3) - 1];
  for (let t = 0; t < 40; t++) {
    const [u, v] = fracPair(r, c.lv);
    if (same(u, v)) continue;
    const [lo, hi] = less(u, v) ? [u, v] : [v, u];
    const form = r.int(0, 3);
    let prompt: string;
    let x: Rat;
    let explain: string;
    let slips: Rat[][];
    if (form === 0) {
      x = sub(hi, lo);
      prompt = `${F(hi)} − ? = ${F(lo)}`;
      explain = `? = ${fracWay(hi, "−", lo)}`;
      slips = [nearFrac(x), [add(hi, lo)], acrossSlip(hi, "−", lo), nearOver(x, lcm(u.d, v.d))];
    } else if (form === 1) {
      x = add(u, v);
      prompt = `? − ${F(u)} = ${F(v)}`;
      explain = `? = ${fracWay(v, "+", u)}`;
      slips = [nearFrac(x), [sub(hi, lo)], acrossSlip(v, "+", u), nearOver(x, lcm(u.d, v.d))];
    } else {
      x = sub(hi, lo);
      prompt = form === 2 ? `${F(lo)} + ? = ${F(hi)}` : `? + ${F(lo)} = ${F(hi)}`;
      explain = `? = ${fracWay(hi, "−", lo)}`;
      slips = [nearFrac(x), [add(hi, lo)], acrossSlip(hi, "−", lo), nearOver(x, lcm(u.d, v.d))];
    }
    if (x.n > 0 && x.d > 1 && x.d <= lim) return made("math.frac", "missing", prompt, x, explain, slips, { fmt: "frac" });
  }
  return genFracAddSub(r, c);
}

/** 2/3 × 9/10, 3/4 ÷ (3/8). A fraction that divides is in brackets: read left
 * to right, "1/3 ÷ 1/4" could be 1/12, which is a choice (the flip forgotten). */
function genFracMulDiv(r: Rng, c: Ctx): Made {
  const dens = c.lv <= 1 ? [2, 3, 4, 5, 6, 8, 10] : [2, 3, 4, 5, 6, 8, 9, 10, 12];
  let a = rat(2, 3);
  let b = rat(9, 10);
  let times = true;
  let res = mul(a, b);
  for (let t = 0; t < 40; t++) {
    a = properFrac(r, r.pick(dens));
    b = properFrac(r, r.pick(dens));
    times = r.chance(0.6);
    res = times ? mul(a, b) : div(a, b);
    const cancels = gcd(a.n, b.d) > 1 || gcd(b.n, a.d) > 1;
    if (res.d > 1 && res.d <= 60 && !same(a, b) && (!times || cancels || r.chance(0.3))) break;
  }
  const flip = rat(res.d, res.n);
  if (times) {
    const raw = `${a.n * b.n}/${a.d * b.d}`;
    const tail = res.n === a.n * b.n && res.d === a.d * b.d ? "" : ` = ${F(res)}`;
    return made(
      "math.frac",
      "mul",
      `${F(a)} × ${F(b)} = ?`,
      res,
      `multiply across, then cancel: ${F(a)} × ${F(b)} = ${raw}${tail}`,
      [nearFrac(res), [div(a, b)], nearOver(res, a.d * b.d), [flip]],
      { fmt: "frac" },
    );
  }
  const raw = `${a.n * b.d}/${a.d * b.n}`;
  const tail = res.n === a.n * b.d && res.d === a.d * b.n ? "" : ` = ${F(res)}`;
  const turned = b.n === 1 ? `${b.d}` : `${b.d}/${b.n}`;
  return made(
    "math.frac",
    "div",
    `${F(a)} ÷ (${F(b)}) = ?`,
    res,
    `flip and multiply: ${F(a)} ÷ (${F(b)}) = ${F(a)} × ${turned} = ${raw}${tail}`,
    [[mul(a, b)], nearFrac(res), nearOver(res, a.d * b.n), [flip]],
    { fmt: "frac" },
  );
}

/** 3/8 of 240, and 3/4 of ? = 18: whole-number answers. */
function genFracOf(r: Rng, c: Ctx, missing: boolean): Made {
  const lv = Math.min(c.lv, 3);
  const q = r.pick(lv <= 1 ? [2, 3, 4, 5, 8, 10] : lv === 2 ? [3, 4, 5, 6, 8, 9, 12] : [6, 7, 8, 9, 12, 15, 16]);
  const f = properFrac(r, q);
  const p = f.n;
  const m = lv <= 1 ? ri(r, 2, 12) : lv === 2 ? ri(r, 5, 40) : ri(r, 12, 99);
  const N = q * m;
  const k = p * m;
  if (missing) {
    return made(
      "math.frac",
      "of-missing",
      `${F(f)} of ? = ${k}`,
      I(N),
      p === 1 ? `? = ${k} × ${q} = ${N}` : `one part is ${k} ÷ ${p} = ${m}, so ? = ${m} × ${q} = ${N}`,
      [Is(N - q, N + q), Is(N - 10, N + 10), Is(m * (q + 1), m * (q - 1))],
    );
  }
  return made(
    "math.frac",
    "of",
    `${F(f)} of ${N} = ?`,
    I(k),
    p === 1 ? `${N} ÷ ${q} = ${m}` : `${N} ÷ ${q} = ${m}, ${m} × ${p} = ${k}`,
    [Is(k - m, k + m), Is(k - 10, k + 10), Is(k - 2, k + 2, k - 1, k + 1)],
  );
}

/** 6 ÷ (3/4) = 8. */
function genFracIntDiv(r: Rng, c: Ctx): Made {
  const q = r.pick(c.lv <= 1 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 7, 8, 9]);
  const f = properFrac(r, q);
  const p = f.n;
  const m = ri(r, 2, c.lv <= 1 ? 6 : 12);
  const N = p * m;
  const ans = q * m;
  return made(
    "math.frac",
    "int-div",
    `${N} ÷ (${F(f)}) = ?`,
    I(ans),
    p === 1
      ? `÷ ${F(f)} is × ${q}: ${N} × ${q} = ${ans}`
      : `÷ ${F(f)} is × ${q}/${p}: ${N} × ${q}/${p} = ${N * q}/${p} = ${ans}`,
    [[mul(I(N), f)], Is(ans - m, ans + m), Is(ans - 2, ans + 2)],
  );
}

function genFrac(r: Rng, c: Ctx): Made {
  const m = c.missing;
  // Typed or not, the same mix: a typed fraction is typed as one ("19/24").
  const kind = weighted(r, [
    ["addsub", 3],
    ["muldiv", 1.5],
    ["of", 1.5],
    ["intdiv", 0.5],
    ["missing", 6 * m],
    ["ofMissing", m],
  ] as [string, number][]);
  if (kind === "of" || kind === "ofMissing") return genFracOf(r, c, kind === "ofMissing");
  if (kind === "intdiv") return genFracIntDiv(r, c);
  if (kind === "muldiv") return genFracMulDiv(r, c);
  if (kind === "missing") return genFracMissing(r, c);
  return genFracAddSub(r, c);
}

// ---------------------------------------------------------------- percentages

const PCT_COMMON = [4, 6, 8, 12, 15, 24, 35, 36, 45, 48, 64, 65, 72, 85, 88, 94, 96, 98];

function pctWay(p: number, N: number, k: number): string {
  // 25%, 75%, 40%: a quarter, three quarters, two fifths.
  const top = p / gcd(p, 100);
  const bottom = 100 / gcd(p, 100);
  if (p < 100 && bottom <= 5) {
    const part = N / bottom;
    return top === 1 ? `${p}% is 1/${bottom}: ${N} ÷ ${bottom} = ${k}` : `${p}% is ${top}/${bottom}: ${N} ÷ ${bottom} = ${part}, ${part} × ${top} = ${k}`;
  }
  if (p >= 85 && p < 100) {
    const x = N - k;
    return `${100 - p}% of ${N} = ${x}, so ${p}% of ${N} = ${N} − ${x} = ${k}`;
  }
  if (p > 100) {
    const x = k - N;
    return `${p - 100}% of ${N} = ${x}, so ${p}% of ${N} = ${N} + ${x} = ${k}`;
  }
  if (p % 5 === 0 && N % 20 === 0) {
    const T = N / 10;
    const j = Math.floor(p / 10);
    if (p % 10 === 0) return `10% of ${N} = ${T}, so ${p}% of ${N} = ${j} × ${T} = ${k}`;
    if (j === 0) return `10% of ${N} = ${T}, so 5% of ${N} = ${T} ÷ 2 = ${k}`;
    return `10% of ${N} = ${T}, 5% of ${N} = ${T / 2}, so ${p}% of ${N} = ${j} × ${T} + ${T / 2} = ${k}`;
  }
  if (N % 100 === 0) return `1% of ${N} = ${N / 100}, so ${p}% of ${N} = ${p} × ${N / 100} = ${k}`;
  if ([10, 20, 25, 50, 75].includes(N)) return `swap them: ${p}% of ${N} = ${N}% of ${p} = ${k}`;
  return `${p}% of ${N} = ${p} × ${N} ÷ 100 = ${p * N} ÷ 100 = ${k}`;
}

/** 94% of 250, 15% of 240; ?% of 80 = 12; 15% of ? = 36. Whole numbers only,
 * so a percentage question is never a decimal one. */
function genPct(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 3);
  let p = 15;
  let N = 240;
  for (let t = 0; t < 40; t++) {
    if (lv <= 1) {
      p = r.pick([5, 10, 15, 20, 25, 30, 40, 60, 75, 80, 90]);
      N = 20 * ri(r, 2, 20);
    } else {
      p = lv >= 3 && r.chance(0.4) ? ri(r, 101, 175) : r.chance(0.5) ? r.pick(PCT_COMMON) : ri(r, 2, 98);
      const unit = 100 / gcd(p, 100);
      const hi = lv >= 3 ? 4999 : 999;
      N = unit * ri(r, Math.ceil(20 / unit), Math.max(Math.ceil(20 / unit), Math.floor(hi / unit)));
    }
    // Nothing to work out in p% of 100.
    if (p !== 50 && p !== 100 && N !== 100 && (p * N) % 100 === 0) break;
  }
  const k = (p * N) / 100;
  const pct = (v: number) => rat(v * N, 100);
  if (r.chance(c.missing)) {
    if (r.chance(0.5)) {
      return made("math.pct", "find-pct", `?% of ${N} = ${k}`, I(p), `${k} ÷ ${N} = ${S(rat(k, N))}, so ? = ${p}`, [
        Is(p - 1, p + 1, p - 5, p + 5),
        shifts(I(p)),
        p < 100 ? Is(100 - p) : Is(p - 10, p + 10),
      ]);
    }
    return made(
      "math.pct",
      "find-whole",
      `${p}% of ? = ${k}`,
      I(N),
      `1% is ${k} ÷ ${p} = ${S(rat(k, p))}, so ? = ${S(rat(k, p))} × 100 = ${N}`,
      [Is(N - 10, N + 10, N - 20, N + 20), shifts(I(N)), Is(N - 100, N + 100)],
    );
  }
  // A neighbouring percentage: whole ones first, so the answer is not the only
  // whole number among the choices.
  const nearby = [p - 1, p + 1, p - 2, p + 2, p - 5, p + 5].map(pct);
  return made("math.pct", p > 100 ? "over-100" : "of", `${p}% of ${N} = ?`, I(k), pctWay(p, N, k), [
    nearby.filter((v) => v.d === 1),
    p > 50 && p < 100 ? [pct(100 - p)] : Is(k - 10, k + 10),
    shifts(I(k)),
    nearby.filter((v) => v.d !== 1),
    Is(k - 10, k + 10),
  ]);
}

// ---------------------------------------------------------------- squares and powers

function genSq(r: Rng, c: Ctx): Made {
  const lv = Math.min(c.lv, 4);
  const kind = weighted(r, [["five", 2], ["square", 4], ["cube", lv >= 2 ? 1.5 : 1], ["power", 1.5], ["root", lv >= 2 ? 2 : 1]] as const);
  const asProduct = r.chance(0.5);
  if (kind === "five") {
    const n = ri(r, 1, lv >= 3 ? 14 : 9);
    const x = 10 * n + 5;
    const s = x * x;
    return made(
      "math.sq",
      "ends-in-5",
      asProduct ? `${x} × ${x} = ?` : `${x}² = ?`,
      I(s),
      `ends in 5: ${n} × ${n + 1} = ${n * (n + 1)}, then 25 makes ${s}`,
      [Is(s - 100, s + 100), Is(n * n * 100 + 25), Is(s - 10, s + 10)],
    );
  }
  if (kind === "square") {
    let x = 23;
    for (let t = 0; t < 40; t++) {
      x =
        lv <= 1
          ? ri(r, 11, 25)
          : lv === 2
            ? r.chance(0.2)
              ? ri(r, 96, 104)
              : ri(r, 11, 60)
            : r.chance(0.25)
              ? ri(r, 91, 109)
              : ri(r, 11, 99);
      if (x % 10 !== 0 && x % 10 !== 5) break;
    }
    const s = x * x;
    const R = x >= 91 && x <= 109 ? 100 : x % 10 <= 4 ? x - (x % 10) : x + 10 - (x % 10);
    const k = Math.abs(x - R);
    const other = 2 * x - R;
    return made(
      "math.sq",
      R === 100 ? "near-100" : "square",
      asProduct ? `${x} × ${x} = ?` : `${x}² = ?`,
      I(s),
      `go to ${R}: ${x}² = ${R} × ${other} + ${k}² = ${R * other} + ${k * k} = ${s}`,
      [Is(s - 10, s + 10, s - 20, s + 20), Is((x - 1) * (x - 1), (x + 1) * (x + 1)), Is(s - 100, s + 100), Is(x * (x + 1), x * (x - 1))],
    );
  }
  if (kind === "cube") {
    let x = 7;
    for (let t = 0; t < 20; t++) {
      x = lv <= 1 ? ri(r, 2, 6) : lv === 2 ? ri(r, 3, 12) : ri(r, 6, 15);
      if (x !== 10) break;
    }
    const s = x ** 3;
    return made("math.sq", "cube", `${x}³ = ?`, I(s), `${x}³ = ${x} × ${x * x} = ${s}`, [
      Is((x - 1) ** 3, (x + 1) ** 3),
      Is(s + x * x, s - x * x),
      Is(s - 10, s + 10),
    ]);
  }
  if (kind === "power") {
    const base = weighted(r, [[2, 3], [3, 1], [5, lv >= 2 ? 0.5 : 0]] as const);
    const e =
      base === 2
        ? lv <= 1
          ? ri(r, 5, 10)
          : lv === 2
            ? ri(r, 6, 12)
            : ri(r, 8, 16)
        : base === 3
          ? ri(r, 3, lv >= 3 ? 8 : 6)
          : ri(r, 3, lv >= 3 ? 6 : 5);
    const s = base ** e;
    const way =
      e % 2 === 0
        ? `${base}${sup(e)} = ${base}${sup(e / 2)} × ${base}${sup(e / 2)} = ${base ** (e / 2)} × ${base ** (e / 2)} = ${s}`
        : `${base}${sup(e)} = ${base} × ${base}${sup(e - 1)} = ${base} × ${base ** (e - 1)} = ${s}`;
    return made("math.sq", "power", `${base}${sup(e)} = ?`, I(s), way, [
      Is(base ** (e - 1), base ** (e + 1)),
      Is(s - 10, s + 10, s - 20, s + 20),
      Is(s - base, s + base),
    ]);
  }
  let x = 36;
  for (let t = 0; t < 40; t++) {
    x = lv <= 1 ? ri(r, 11, 20) : lv === 2 ? ri(r, 11, 40) : ri(r, 21, 99);
    if (x % 10 !== 0) break;
  }
  const s = x * x;
  const T = x - (x % 10);
  const u = x % 10;
  const mirror = u === 5 ? [] : Is(T + 10 - u);
  return made(
    "math.sq",
    "root",
    `√${s} = ?`,
    I(x),
    `between ${T}² = ${T * T} and ${T + 10}² = ${(T + 10) ** 2}, ending in ${s % 10}: ${x}² = ${s}`,
    [Is(x - 1, x + 1), mirror, Is(x - 10, x + 10), Is(x - 2, x + 2)],
  );
}

// ---------------------------------------------------------------- the engine

const GEN: Record<MathSkill, (r: Rng, c: Ctx) => Made> = {
  "math.add": genAdd,
  "math.sub": genSub,
  "math.mul": genMul,
  "math.div": genDiv,
  "math.dec": genDec,
  "math.frac": genFrac,
  "math.pct": genPct,
  "math.sq": genSq,
  "math.big": genBig,
  "math.missing": genMissing,
};

function decimalMix(style: MathStyle, lv: number): Record<DecKind, number> {
  const out: Record<DecKind, number> = {
    addsub: 3,
    friendly: 3,
    pow10: 1.5,
    chain: lv >= 3 ? 0.5 : 0,
    fit: 1,
    div: 2,
    half: 1,
    hard: lv >= 3 ? 0.5 : 0,
    ...style.decimals,
  };
  // 1125 × ? = 90 is a missing operand or nothing.
  if (style.missing <= 0) out.fit = 0;
  return out;
}

function choiceCount(c: unknown): number {
  if (c === 0) return 0;
  if (typeof c !== "number" || !Number.isFinite(c)) return 4;
  return Math.min(8, Math.max(2, Math.round(c)));
}

function pickSkill(r: Rng, style: MathStyle, only: unknown): MathSkill {
  const asked = Array.isArray(only) ? only : [];
  const want = MATH_SKILLS.filter((s) => asked.includes(s));
  let list = MATH_SKILLS.filter((s) => (style.mix[s] ?? 0) > 0 && (!want.length || want.includes(s))).map(
    (s) => [s, style.mix[s] ?? 0] as const,
  );
  if (!list.length) list = (want.length ? want : MATH_SKILLS).map((s) => [s, 1] as const);
  return weighted(r, list);
}

/** The choices: the answer and n − 1 distinct, plausible wrong ones, shuffled. */
function choicesFor(r: Rng, m: Made, n: number): { choices: string[]; answer: number } {
  const want = n - 1;
  const right = m.fmt === "frac" ? F(m.answer) : S(m.answer);
  const seen = new Set([right]);
  /** The wrong answers so far, each with the kind of slip it came from. */
  const out: { s: string; x: Rat; g: number }[] = [];
  const text = (x: Rat): string | null => {
    if (x.n <= 0 || same(x, m.answer) || value(x) > 1e9) return null;
    // Far off is ruled out at a glance; a slip of the point by two places is as far as it goes.
    const ratio = value(x) / value(m.answer);
    if (ratio > 100.5 || ratio < 1 / 100.5) return null;
    if (m.fits && !m.fits(x)) return null;
    if (m.fmt === "frac") {
      if ((x.d === 1) !== (m.answer.d === 1) || x.d > 999) return null;
    } else {
      const k = places(x);
      if (k < 0 || k > 6) return null;
    }
    const s = m.fmt === "frac" ? F(x) : S(x);
    return seen.has(s) ? null : s;
  };
  /** Take all of xs or none. */
  const take = (g: number, ...xs: Rat[]): boolean => {
    const ss: string[] = [];
    for (const x of xs) {
      const s = text(x);
      if (s === null || ss.includes(s)) return false;
      ss.push(s);
    }
    if (out.length + ss.length > want) return false;
    ss.forEach((s, i) => {
      seen.add(s);
      out.push({ s, x: xs[i], g });
    });
    return true;
  };
  const groups = m.slips.map((g) => r.shuffle(g));
  let grid = false;
  if (m.grid && want >= 3) {
    for (const f of r.shuffle([rat(10), rat(1, 10)])) {
      if (!take(-1, mul(m.answer, f))) continue;
      grid = true;
      groups.some((g, gi) => g.some((x) => take(gi, x, mul(x, f))));
      break;
    }
  }
  while (out.length < want && groups.some((g) => g.length)) {
    groups.forEach((g, gi) => {
      while (g.length && out.length < want) if (take(gi, g.shift()!)) break;
    });
  }
  // Where the answer sits among the choices in size should give nothing away
  // either: slips like "the sum for the difference" are always bigger, which
  // would make the biggest choice never the answer. So pick its place, smallest
  // first, at random, and trade slips across to put it there. A grid is
  // already even (each pair has one each side of the other).
  if (!grid && out.length) {
    const pool: { s: string; x: Rat; g: number }[] = [];
    groups.forEach((g, gi) =>
      g.forEach((x) => {
        const s = text(x);
        if (s !== null && !pool.some((p) => p.s === s)) pool.push({ s, x, g: gi });
      }),
    );
    const place = r.int(0, out.length);
    for (let t = 0; t < out.length; t++) {
      const below = out.filter((o) => less(o.x, m.answer)).length;
      if (below === place) break;
      // Too many below: swap one below for one above (or the other way).
      const up = below > place;
      let at = -1;
      for (let i = out.length - 1; i >= 0 && at < 0; i--) if (less(out[i].x, m.answer) === up) at = i;
      const side = pool.filter((p) => less(m.answer, p.x) === up);
      const pick =
        side.find((p) => p.g === out[at].g) ?? side.find((p) => !out.some((o) => o.g === p.g)) ?? side[0];
      if (!pick) break;
      pool.splice(pool.indexOf(pick), 1);
      seen.add(pick.s);
      out[at] = pick;
    }
  }
  // Never short of choices: step away from the answer in its last place (or
  // by one over its denominator), then a place finer if that runs out of room.
  const unit = m.fmt === "frac" ? rat(1, m.answer.d) : around(m.answer, 1)[0];
  const last = m.fmt === "frac" ? unit : sub(unit, m.answer);
  for (let k = 1; out.length < want && k < 120; k++) {
    if (k === 1) {
      mathDebug.filler++;
      mathDebug.fillerBy[m.skill] = (mathDebug.fillerBy[m.skill] ?? 0) + 1;
    }
    const finer = k > 60 ? 10 : 1;
    const i = k > 60 ? k - 60 : k;
    const j = i % 2 ? (i + 1) / 2 + (finer > 1 ? 0 : 2) : -(i / 2) - (finer > 1 ? 0 : 2);
    take(-2, add(m.answer, mul(div(last, I(finer)), I(j))));
  }
  const all = [right, ...out.map((o) => o.s)];
  const order = r.shuffle(all.map((_, i) => i));
  return { choices: order.map((i) => all[i]), answer: order.indexOf(0) };
}

/** One question; of the given skill, or one the style and options pick. */
function build(r: Rng, options: EngineOptions, of?: MathSkill): Question {
  const style =
    typeof options.style === "string" && Object.hasOwn(MATH_STYLES, options.style) ? MATH_STYLES[options.style] : MATH_STYLES.mix;
  const level = options.level === 1 || options.level === 3 ? options.level : 2;
  const n = choiceCount(options.choices);
  const skill = of ?? pickSkill(r, style, options.skills);
  const lv = Math.min(4, Math.max(1, level + (style.size?.[skill] ?? 0)));
  const m = GEN[skill](r, { lv, missing: style.missing, decimals: decimalMix(style, lv) });
  const base = { skill: m.skill, tag: m.tag, prompt: m.prompt, explain: m.explain };
  // Typed when asked, fractions too: the answer box takes "19/24" (or "1 5/24"),
  // and grades it exactly.
  if (n === 0) return { kind: "number", ...base, answer: value(m.answer) };
  return { kind: "choice", ...base, ...choicesFor(r, m, n || 4) };
}

function one(r: Rng, options: EngineOptions, of?: MathSkill): Question {
  for (let t = 0; t < 6; t++) {
    try {
      return build(r, options, of);
    } catch {
      // A number outgrew exact arithmetic; draw again.
    }
  }
  mathDebug.fallbacks++;
  return { kind: "number", skill: "math.add", tag: "2d-2d", prompt: "48 + 37 = ?", answer: 85, explain: "round 37 up to 40: 48 + 40 − 3 = 88 − 3 = 85" };
}

/** The prompts a test has asked so far, by its random source: a test passes the
 * same one to every make(), and should not ask the same thing twice. */
const asked = new WeakMap<Rng, Set<string>>();

export const mathEngine: Engine = {
  id: "math",
  skills: MATH_SKILLS,
  make(r, i, options) {
    let seen = asked.get(r);
    if (!seen || i === 0) {
      seen = new Set();
      asked.set(r, seen);
    }
    let q = one(r, options ?? {});
    // Draw again in the same skill, so the mix stays as the style says. A small
    // pool (easy squares, say) can run dry: then a repeat is allowed.
    for (let t = 0; t < 20 && seen.has(q.prompt); t++) q = one(r, options ?? {}, q.skill as MathSkill);
    seen.add(q.prompt);
    return q;
  },
};

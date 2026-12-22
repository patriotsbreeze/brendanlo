import type { Engine, EngineOptions, IntervalQ, Rng } from "../questions.ts";

/* Interval estimates, as in Optiver's "Intervals" round: a lower and an upper
 * bound, 45 seconds a question, more points the tighter the bounds and none if
 * they miss. Four skills:
 *
 *   est.calc    a calculation too slow to do exactly (31 × 49, 1 ÷ 0.037, √5000)
 *   est.prob    a probability (at least one six in 5 dice, shared birthdays)
 *   est.growth  compounding, decay and doubling times
 *   est.fermi   facts with one right answer that has to be estimated (2²⁵,
 *               13!, seconds in 3 weeks, digits of 3⁴⁰, primes below 10,000)
 *
 * Every answer is computed here, from the numbers in the question; nothing is
 * looked up. Each question also comes with its spec (family and numbers), so
 * scripts/verify-trader-interval-rank.mts can work every answer out again its
 * own way. */

type Level = 1 | 2 | 3;

/** What a question was made from: its family and the numbers that went in. */
export type IntervalSpec = { family: string; args: number[] };
export type MadeInterval = { q: IntervalQ; spec: IntervalSpec };

type Family = { id: string; skill: string; make: (r: Rng, level: Level) => MadeInterval };

const SKILLS = ["est.calc", "est.prob", "est.growth", "est.fermi"] as const;

// ------------------------------------------------------------- formatting

const commas = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** 1234567.891 -> "1,234,567.89": up to `dp` decimals, trailing zeros dropped. */
export function fmt(n: number, dp = 2): string {
  if (!Number.isFinite(n)) return String(n);
  if (Math.abs(n) >= 1e21) return sci(n, 4);
  let s = Math.abs(n).toFixed(dp);
  if (s.includes(".")) s = s.replace(/\.?0+$/, "");
  const [whole, frac] = s.split(".");
  const out = commas(whole) + (frac ? "." + frac : "");
  return n < 0 && out !== "0" ? "−" + out : out;
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** 25 -> "²⁵". */
const sup = (n: number | string) => String(n).replace(/[0-9-]/g, (c) => (c === "-" ? "⁻" : SUP[Number(c)]));

const roundSig = (n: number, k: number) => Number(n.toPrecision(k));

/** 1 -> "1st", 22 -> "22nd", 13 -> "13th". */
const ordinal = (n: number) => n + (Math.floor(n / 10) % 10 === 1 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

function sci(n: number, k: number): string {
  const e = Math.floor(Math.log10(Math.abs(n)));
  let m = roundSig(n / 10 ** e, k);
  let exp = e;
  if (Math.abs(m) >= 10) {
    m /= 10;
    exp++;
  }
  return `${fmt(m, k - 1)} × 10${sup(exp)}`;
}

/** A number to k significant figures, the way it is said: "1.81 million". */
export function sig(n: number, k = 3): string {
  if (n === 0) return "0";
  const a = Math.abs(n);
  if (a >= 1e15 || a < 1e-4) return sci(n, k);
  for (const [v, word] of [
    [1e12, "trillion"],
    [1e9, "billion"],
    [1e6, "million"],
  ] as const) {
    if (a >= v * 0.9995) return `${plain(n / v, k)} ${word}`;
  }
  return plain(n, k);
}

function plain(n: number, k: number): string {
  const x = roundSig(n, k);
  const e = Math.floor(Math.log10(Math.abs(x)));
  return fmt(x, Math.max(0, k - 1 - e));
}

/** The exact value, as the review shows it: integers in full, others to a few places. */
function exact(n: number, money = false): string {
  if (money) return "$" + fmt(n, 2);
  if (Number.isInteger(n) && Math.abs(n) < 1e21) return fmt(n, 0);
  const e = Math.floor(Math.log10(Math.abs(n)));
  return fmt(n, Math.max(1, 3 - e));
}

/** A probability: 3 places, or 3 significant figures under 0.1. */
const prob = (p: number) => (p < 0.1 ? String(roundSig(p, 3)) : p.toFixed(3));

const pow = (base: string, e: number) => (Number.isInteger(e) && e >= 0 ? base + sup(e) : `${base}^${fmt(e, 2)}`);

/** Round to the nearest of 1, 1.2, 1.5, 2, 2.5, 3, 4, ... 9, 10 times a power of ten. */
const NICE = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10];
export function nice(x: number): number {
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  let best = NICE[0];
  for (const c of NICE) if (Math.abs(c - m) < Math.abs(best - m)) best = c;
  return roundSig(best * 10 ** e, 3);
}

/** "3% over" / "8% under" / "a hair over". */
function offBy(x: number, base: number): string {
  const p = (x / base - 1) * 100;
  const size = Math.abs(p) < 0.5 ? "under 1%" : `${Math.round(Math.abs(p))}%`;
  return `${size} ${p > 0 ? "over" : "under"}`;
}

// --------------------------------------------------------------- big numbers

const big = (n: number) => BigInt(n);
function factBig(n: number): bigint {
  let f = big(1);
  for (let k = 2; k <= n; k++) f *= big(k);
  return f;
}
function chooseBig(n: number, k: number): bigint {
  if (k < 0 || k > n) return big(0);
  let c = big(1);
  for (let j = 1; j <= k; j++) c = (c * big(n - k + j)) / big(j);
  return c;
}
const bigStr = (b: bigint) => commas(b.toString());

/** C(n, k) as a plain number (exact up to 2⁵³). */
function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let c = 1;
  for (let j = 1; j <= Math.min(k, n - k); j++) c = (c * (n - Math.min(k, n - k) + j)) / j;
  return Math.round(c);
}

// ------------------------------------------------------------------ helpers

/** An integer in [lo, hi] that is not a multiple of 10 (those are too easy). */
function unround(r: Rng, lo: number, hi: number, also: (n: number) => boolean = () => true): number {
  for (let t = 0; t < 50; t++) {
    const n = r.int(lo, hi);
    if (n % 10 !== 0 && also(n)) return n;
  }
  return lo % 10 === 0 ? lo + 1 : lo;
}

const product = (xs: number[]) => xs.reduce((a, b) => a * b, 1);

function q(
  skill: string,
  prompt: string,
  answer: number,
  explain: string,
  extra: Partial<Pick<IntervalQ, "scale" | "span" | "unit">> = {},
): IntervalQ {
  return { kind: "interval", skill, prompt, explain, answer, scale: extra.scale ?? "ratio", ...extra };
}

const calcQ = (expr: string, answer: number, explain: string) =>
  q("est.calc", `without working it out exactly, estimate ${expr}.`, answer, explain);

const probQ = (prompt: string, answer: number, explain: string) =>
  q("est.prob", prompt, answer, explain, { scale: "absolute", span: 0.5 });

/** The question's kind tag, from the family in its spec: "calc.mul2" -> "mul2",
 * "prob.doubleSix" -> "double-six", "fermi.gridSquares" -> "grid-squares".
 * Tags are stored with every answer, so a spec family is never renamed; each
 * one's name is in _lib/kinds/interval.ts. The n! fallback of fermi.digits
 * (all but never made) counts as "digits". */
function kindTag(family: string): string {
  if (family === "fermi.factorialDigits") return "digits";
  return family.slice(family.indexOf(".") + 1).replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
}

/** The families, each question tagged with its kind. */
function tagged(families: Family[]): Family[] {
  return families.map((f) => ({
    ...f,
    make(r, level) {
      const made = f.make(r, level);
      return { q: { ...made.q, tag: kindTag(made.spec.family) }, spec: made.spec };
    },
  }));
}

/** Round each factor to a nice number, multiply, then nudge by the percentages. */
function productExplain(factors: number[], answer: number): string {
  const rounded = factors.map(nice);
  const base = product(rounded);
  const notes: string[] = [];
  let net = 0;
  factors.forEach((f, i) => {
    if (f === rounded[i]) return;
    net += (f / rounded[i] - 1) * 100;
    notes.push(`${fmt(f)} is ${offBy(f, rounded[i])} ${fmt(rounded[i])}`);
  });
  const head = `${rounded.map((x) => fmt(x)).join(" × ")} = ${fmt(base)}`;
  const list = notes.length > 1 ? `${notes.slice(0, -1).join(", ")} and ${notes.at(-1)}` : notes[0];
  const move =
    Math.abs(net) < 0.5
      ? `, so it is about right: ≈ ${sig(base)}`
      : `, so ${net > 0 ? "up" : "down"} about ${Math.round(Math.abs(net))}%: ≈ ${sig(base * (1 + net / 100))}`;
  return `${head}${notes.length ? `; ${list}${move}` : ""}. exact: ${exact(answer)}.`;
}

/** "a 5 × 5", "an 8 × 8", "an 11 × 11". */
const an = (n: number) => (n === 11 || n === 18 || String(n).startsWith("8") ? "an" : "a");

/** The rule of 72, kept honest away from 8%: add 1 to the 72 for every 3
 * points the rate is above 8 (take 1 off for every 3 below). Plain 72 ÷ 30
 * says 2.4 years to double at 30% when it is 2.64, and over 15 doublings that
 * is a factor of 2.5 off; 79.3 ÷ 30 = 2.64. */
function doubling(rate: number, what: string): { per: number; text: string } {
  if (Math.abs(rate - 8) <= 3) {
    const per = 72 / rate;
    return { per, text: `72 ÷ ${fmt(rate)} ≈ ${fmt(per, per < 10 ? 2 : 1)} ${what} to double` };
  }
  const k = 72 + (rate - 8) / 3;
  const per = k / rate;
  const how = rate > 8 ? "add 1 to 72 for every 3 points above 8" : "take 1 off 72 for every 3 points below 8";
  return { per, text: `rule of 72 (${how}): ${fmt(k, 1)} ÷ ${fmt(rate)} ≈ ${fmt(per, per < 10 ? 2 : 1)} ${what} to double` };
}

/** How many doublings `steps` steps of r% growth make, by the rule of 72. */
function seventyTwo(rate: number, steps: number, what: string): { factor: number; text: string } {
  const d = doubling(rate, what);
  const doublings = steps / d.per;
  const factor = 2 ** doublings;
  return {
    factor,
    text: `${d.text}; ${steps} ${what} is ${fmt(doublings, 1)} doublings, ×${sig(factor, 2)}`,
  };
}

/** Standard normal upper tail, for the explanations (Abramowitz and Stegun 26.2.17). */
function upperTail(z: number): number {
  if (z < 0) return 1 - upperTail(-z);
  const t = 1 / (1 + 0.2316419 * z);
  const d = Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
  return d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
}

// ------------------------------------------------------------------ est.calc

const calc: Family[] = tagged([
  {
    id: "calc.mul2",
    skill: "est.calc",
    make(r, level) {
      const a = level === 3 ? unround(r, 101, 999) : unround(r, 12, 99);
      const b = level === 1 ? unround(r, 12, 99) : unround(r, 101, 999);
      const answer = a * b;
      return { q: calcQ(`${fmt(a)} × ${fmt(b)}`, answer, productExplain([a, b], answer)), spec: { family: "calc.mul2", args: [a, b] } };
    },
  },
  {
    id: "calc.muldec",
    skill: "est.calc",
    make(r, level) {
      const tenths = unround(r, 11, 99);
      const d = tenths / 10;
      const b = level === 1 ? unround(r, 12, 99) : level === 2 ? unround(r, 101, 999) : unround(r, 1001, 9999);
      const answer = (tenths * b) / 10;
      return {
        q: calcQ(`${fmt(d, 1)} × ${fmt(b)}`, answer, productExplain([d, b], answer)),
        spec: { family: "calc.muldec", args: [d, b] },
      };
    },
  },
  {
    id: "calc.mul3",
    skill: "est.calc",
    make(r, level) {
      const a = level === 1 ? r.int(3, 9) : unround(r, 12, 99);
      const b = unround(r, 12, 99);
      const c = unround(r, 12, 99);
      const answer = a * b * c;
      return {
        q: calcQ(`${a} × ${b} × ${c}`, answer, productExplain([a, b, c], answer)),
        spec: { family: "calc.mul3", args: [a, b, c] },
      };
    },
  },
  {
    id: "calc.recip",
    skill: "est.calc",
    make(r, level) {
      const m = unround(r, 11, 99, (n) => nice(n) !== n);
      const places = level + 1;
      const shown = "0." + "0".repeat(places - 2) + String(m);
      const scale = 10 ** places;
      const answer = scale / m;
      const M = nice(m);
      const base = scale / M;
      const p = (m / M - 1) * 100;
      const explain = `1 ÷ ${shown} = ${fmt(scale)} ÷ ${m}. ${fmt(scale)} ÷ ${M} = ${fmt(base)}, and ${m} is ${offBy(m, M)} ${M}, so about ${Math.round(Math.abs(p))}% ${p > 0 ? "less" : "more"}: ≈ ${sig(base * (1 - p / 100))}. exact: ${exact(answer)}.`;
      return { q: calcQ(`1 ÷ ${shown}`, answer, explain), spec: { family: "calc.recip", args: [m, places] } };
    },
  },
  {
    id: "calc.sqrt",
    skill: "est.calc",
    make(r, level) {
      let n = 0;
      for (let t = 0; t < 50; t++) {
        n =
          level === 1
            ? r.int(20, 999)
            : level === 2
              ? r.int(2, 99) * 10 ** r.int(2, 3)
              : r.int(101, 999) * 10 ** r.int(1, 3);
        if (Math.round(Math.sqrt(n)) ** 2 !== n) break;
      }
      if (Math.round(Math.sqrt(n)) ** 2 === n) n += 1;
      const answer = Math.sqrt(n);
      const k = Math.round(answer);
      const diff = n - k * k;
      const est = k + diff / (2 * k);
      const explain = `${k}² = ${fmt(k * k)}, so √${fmt(n)} ≈ ${k} ${diff >= 0 ? "+" : "−"} ${fmt(Math.abs(diff))} ÷ ${2 * k} ≈ ${sig(est, 4)}. exact: ${exact(answer)}.`;
      return { q: calcQ(`√${fmt(n)}`, answer, explain), spec: { family: "calc.sqrt", args: [n] } };
    },
  },
  {
    id: "calc.cube",
    skill: "est.calc",
    make(r, level) {
      const k = level === 1 ? r.int(11, 19) : level === 2 ? unround(r, 11, 39) : unround(r, 41, 99);
      const answer = k ** 3;
      const sq = k * k;
      const sq2 = roundSig(sq, 2);
      const explain = `${k}² = ${fmt(sq)}, and ${fmt(sq)} × ${k} ≈ ${fmt(sq2)} × ${k} = ${fmt(sq2 * k)}. exact: ${exact(answer)}.`;
      return { q: calcQ(`${k}³`, answer, explain), spec: { family: "calc.cube", args: [k] } };
    },
  },
  {
    id: "calc.div",
    skill: "est.calc",
    make(r, level) {
      const a = level === 1 ? r.int(1001, 9999) : level === 2 ? r.int(1001, 99999) : r.int(100001, 999999);
      const b = level === 1 ? r.int(3, 9) : level === 2 ? unround(r, 12, 99) : unround(r, 101, 999);
      const answer = a / b;
      const q1 = nice(answer);
      const p = roundSig(b * q1, 6);
      const pct = Math.round((a / p - 1) * 100);
      const est = q1 * (1 + pct / 100);
      const explain = `${b} × ${fmt(q1)} = ${fmt(p)}, and ${fmt(a)} is ${offBy(a, p)} that, so ≈ ${sig(est)}. exact: ${exact(answer)}.`;
      return { q: calcQ(`${fmt(a)} ÷ ${b}`, answer, explain), spec: { family: "calc.div", args: [a, b] } };
    },
  },
]);

// ------------------------------------------------------------------ est.prob

const CARD_KINDS: { good: number; one: string }[] = [
  { good: 4, one: "an ace" },
  { good: 13, one: "a heart" },
  { good: 12, one: "a face card (jack, queen or king)" },
];

const probability: Family[] = tagged([
  {
    id: "prob.sixes",
    skill: "est.prob",
    make(r, level) {
      const n = level === 1 ? r.int(2, 6) : level === 2 ? r.int(3, 12) : r.int(4, 20);
      const none = (5 / 6) ** n;
      const answer = 1 - none;
      const explain = `no six has chance (5/6)${sup(n)} ≈ ${prob(none)} (anchor: (5/6)⁶ ≈ 1/3), so at least one ≈ ${prob(answer)}. exact: ${prob(answer)}.`;
      return {
        q: probQ(`you roll ${n} fair dice. estimate the chance that at least one of them shows a six.`, answer, explain),
        spec: { family: "prob.sixes", args: [n] },
      };
    },
  },
  {
    id: "prob.doubleSix",
    skill: "est.prob",
    make(r, level) {
      const n = level === 1 ? r.int(6, 24) : level === 2 ? r.int(10, 50) : r.int(20, 80);
      const answer = 1 - (35 / 36) ** n;
      const e = Math.exp(-n / 36);
      const explain = `no double six in ${n} rolls: (35/36)${sup(n)} ≈ e^(−${n}/36) ≈ ${prob(e)}, so at least one ≈ ${prob(1 - e)}. exact: ${prob(answer)}.`;
      return {
        q: probQ(`you roll a pair of fair dice ${n} times. estimate the chance of at least one double six.`, answer, explain),
        spec: { family: "prob.doubleSix", args: [n] },
      };
    },
  },
  {
    id: "prob.birthday",
    skill: "est.prob",
    make(r, level) {
      const n = level === 1 ? r.int(10, 30) : level === 2 ? r.int(10, 50) : r.int(15, 60);
      let allDiff = 1;
      for (let i = 0; i < n; i++) allDiff *= (365 - i) / 365;
      const answer = 1 - allDiff;
      const x = (n * (n - 1)) / 730;
      const explain = `all different ≈ e^(−n(n−1)/730) = e^(−${fmt(x, 2)}) ≈ ${prob(Math.exp(-x))}, so a shared birthday ≈ ${prob(1 - Math.exp(-x))}. exact: ${prob(answer)}.`;
      return {
        q: probQ(
          `there are ${n} people in a room. estimate the chance that at least two of them share a birthday (365 equally likely days, no leap years).`,
          answer,
          explain,
        ),
        spec: { family: "prob.birthday", args: [n] },
      };
    },
  },
  {
    id: "prob.noCard",
    skill: "est.prob",
    make(r, level) {
      const kind = r.pick(CARD_KINDS);
      const k = level === 1 ? r.int(2, 5) : level === 2 ? r.int(3, 8) : r.int(4, 12);
      const some = r.chance(0.5);
      const bad = 52 - kind.good;
      let none = 1;
      for (let i = 0; i < k; i++) none *= (bad - i) / (52 - i);
      const answer = some ? 1 - none : none;
      const mid = (bad - (k - 1) / 2) / (52 - (k - 1) / 2);
      const est = mid ** k;
      const explain = `card by card, none: ${bad}/52 × ${bad - 1}/51 × … ≈ ${pow(`(${mid.toFixed(2)})`, k)} ≈ ${prob(est)}${
        some ? `, so at least one ≈ ${prob(1 - est)}` : ""
      }. exact: ${prob(answer)}.`;
      return {
        q: probQ(
          `you draw ${k} cards from a shuffled 52-card deck. estimate the chance that ${some ? "at least one" : "none"} of them is ${kind.one}.`,
          answer,
          explain,
        ),
        spec: { family: "prob.noCard", args: [kind.good, k, some ? 1 : 0] },
      };
    },
  },
  {
    id: "prob.coinHalf",
    skill: "est.prob",
    make(r, level) {
      const n = 2 * (level === 1 ? r.int(2, 5) : level === 2 ? r.int(3, 10) : r.int(5, 20));
      const answer = choose(n, n / 2) / 2 ** n;
      const est = Math.sqrt(2 / (Math.PI * n));
      const explain = `about 0.8 ÷ √${n} (that is √(2/(πn))) ≈ ${prob(est)}. exact: ${prob(answer)}.`;
      return {
        q: probQ(`you flip a fair coin ${n} times. estimate the chance of exactly ${n / 2} heads.`, answer, explain),
        spec: { family: "prob.coinHalf", args: [n] },
      };
    },
  },
  {
    id: "prob.coinTail",
    skill: "est.prob",
    make(r, level) {
      const n = level === 1 ? r.int(8, 12) : level === 2 ? r.int(10, 30) : r.int(20, 50);
      const tail = (k: number) => {
        let s = 0;
        for (let j = k; j <= n; j++) s += choose(n, j);
        return s / 2 ** n;
      };
      const ks: number[] = [];
      for (let k = Math.floor(n / 2) + 1; k <= n; k++) {
        const p = tail(k);
        if (p >= 0.05 && p <= 0.45) ks.push(k);
      }
      const k = ks.length ? r.pick(ks) : Math.floor(n / 2) + 1;
      const answer = tail(k);
      const sd = Math.sqrt(n) / 2;
      const z = (k - 0.5 - n / 2) / sd;
      const explain = `heads averages ${fmt(n / 2, 1)} with spread √${n}/2 ≈ ${fmt(sd, 2)}; ${k} or more is (${fmt(k - 0.5, 1)} − ${fmt(n / 2, 1)}) ÷ ${fmt(sd, 2)} ≈ ${fmt(z, 1)} spreads up, ≈ ${prob(upperTail(z))}. exact: ${prob(answer)}.`;
      return {
        q: probQ(`you flip a fair coin ${n} times. estimate the chance of at least ${k} heads.`, answer, explain),
        spec: { family: "prob.coinTail", args: [n, k] },
      };
    },
  },
  {
    id: "prob.allFaces",
    skill: "est.prob",
    make(r, level) {
      const n = level === 1 ? r.int(10, 16) : level === 2 ? r.int(10, 24) : r.int(8, 30);
      let answer = 0;
      for (let j = 0; j <= 6; j++) answer += (j % 2 ? -1 : 1) * choose(6, j) * ((6 - j) / 6) ** n;
      const est = 1 - 6 * (5 / 6) ** n + 15 * (4 / 6) ** n - 20 * (3 / 6) ** n;
      const explain = `inclusion–exclusion over the faces that never show: 1 − 6(5/6)${sup(n)} + 15(2/3)${sup(n)} − 20(1/2)${sup(n)} + … ≈ ${prob(est)}. exact: ${prob(answer)}.`;
      return {
        q: probQ(`you roll a fair die ${n} times. estimate the chance that every face, 1 to 6, comes up at least once.`, answer, explain),
        spec: { family: "prob.allFaces", args: [n] },
      };
    },
  },
  {
    id: "prob.derange",
    skill: "est.prob",
    make(r, level) {
      const n = level === 1 ? r.int(4, 6) : level === 2 ? r.int(5, 10) : r.int(6, 15);
      const some = r.chance(0.5);
      // D(n) / n! = sum of (−1)^j / j!, the share of shuffles that move everything.
      let none = 0;
      let f = 1;
      for (let j = 0; j <= n; j++) {
        if (j > 0) f *= j;
        none += (j % 2 ? -1 : 1) / f;
      }
      const answer = some ? 1 - none : none;
      const explain = `the chance that nobody does is 1 − 1 + 1/2! − 1/3! + … ≈ 1/e ≈ 0.368 for any group past 4${
        some ? `, so at least one ≈ 0.632` : ""
      }. exact: ${prob(answer)}.`;
      return {
        q: probQ(
          `${n} people each put a hat in a pile, then each takes one back at random. estimate the chance that ${
            some ? "at least one of them gets their own hat" : "nobody gets their own hat"
          }.`,
          answer,
          explain,
        ),
        spec: { family: "prob.derange", args: [n, some ? 1 : 0] },
      };
    },
  },
  {
    id: "prob.headRun",
    skill: "est.prob",
    make(r, level) {
      const runP = (n: number, L: number) => {
        // P(no run of L heads): track the current run of heads at the end.
        let dist = new Array<number>(L).fill(0);
        dist[0] = 1;
        for (let i = 0; i < n; i++) {
          const next = new Array<number>(L).fill(0);
          for (let j = 0; j < L; j++) {
            next[0] += dist[j] / 2;
            if (j + 1 < L) next[j + 1] += dist[j] / 2;
          }
          dist = next;
        }
        return 1 - dist.reduce((a, b) => a + b, 0);
      };
      let n = 20;
      let L = 5;
      for (let t = 0; t < 40; t++) {
        n = level === 1 ? r.int(10, 20) : level === 2 ? r.int(10, 40) : r.int(20, 60);
        L = r.int(4, 7);
        const p = runP(n, L);
        if (p >= 0.05 && p <= 0.8) break;
      }
      const answer = runP(n, L);
      // Expected runs (one may start at flip 1, else after a tail), then the
      // usual correction for runs, which cannot overlap: the chance of none
      // falls off a little faster than e^(−runs). Within 0.01 for these sizes.
      const lambda = 1 / 2 ** L + (n - L) / 2 ** (L + 1);
      const boost = 1 + (L + 1) / 2 ** (L + 1);
      const rate = lambda * boost;
      const explain = `a run starts at a given flip with chance about 1/2${sup(L + 1)} (a tail, then ${L} heads), so about ${fmt(lambda, 2)} runs are expected. runs cannot overlap, which makes "none" a bit less likely than e^(−${fmt(lambda, 2)}): scale by 1 + ${L + 1}/${2 ** (L + 1)} ≈ ${fmt(boost, 2)} to get ${fmt(rate, 2)}, and P ≈ 1 − e^(−${fmt(rate, 2)}) ≈ ${prob(1 - Math.exp(-rate))}. exact: ${prob(answer)}.`;
      return {
        q: probQ(`you flip a fair coin ${n} times. estimate the chance of ${L} or more heads in a row somewhere.`, answer, explain),
        spec: { family: "prob.headRun", args: [n, L] },
      };
    },
  },
]);

// ---------------------------------------------------------------- est.growth

const growth: Family[] = tagged([
  {
    id: "growth.seq",
    skill: "est.growth",
    make(r, level) {
      const start = r.int(50, 999);
      const rate = level === 1 ? r.pick([5, 8, 10, 12, 15, 20]) : level === 2 ? r.int(3, 25) : r.int(2, 30);
      const term = level === 1 ? r.int(6, 15) : level === 2 ? r.int(6, 20) : r.int(10, 40);
      const answer = start * (1 + rate / 100) ** (term - 1);
      const s = seventyTwo(rate, term - 1, "steps");
      const explain = `from term 1 to term ${term} is ${term - 1} steps. ${s.text}: ≈ ${sig(start * s.factor)}. exact: ${exact(answer)}.`;
      return {
        q: q(
          "est.growth",
          `term 1 of a sequence is ${start}, and each term is ${rate}% bigger than the one before. estimate term ${term}.`,
          answer,
          explain,
        ),
        spec: { family: "growth.seq", args: [start, rate, term] },
      };
    },
  },
  {
    id: "growth.compound",
    skill: "est.growth",
    make(r, level) {
      const principal = r.pick([1000, 2000, 5000, 10000, 25000]);
      const rate = level === 1 ? r.pick([4, 6, 8, 9, 12]) : r.int(2, 12);
      const years = level === 1 ? r.pick([10, 12, 18, 20, 24]) : r.int(5, 40);
      const answer = principal * (1 + rate / 100) ** years;
      const s = seventyTwo(rate, years, "years");
      const explain = `${s.text}: ≈ $${sig(principal * s.factor)}. exact: ${exact(answer, true)}.`;
      return {
        q: q(
          "est.growth",
          `$${fmt(principal)} earns ${rate}% a year, compounded yearly. estimate what it is worth after ${years} years.`,
          answer,
          explain,
          { unit: "$" },
        ),
        spec: { family: "growth.compound", args: [principal, rate, years] },
      };
    },
  },
  {
    id: "growth.decay",
    skill: "est.growth",
    make(r, level) {
      const value = r.int(5, 50) * 1000;
      const rate = level === 1 ? r.pick([10, 20, 25, 30]) : r.int(5, 30);
      const years = level === 1 ? r.int(2, 8) : r.int(3, 16);
      const keep = 1 - rate / 100;
      const answer = value * keep ** years;
      // Square repeatedly, keeping 3 figures each time, as on paper (2 figures
      // lose up to 15% by the 16th power).
      const powers: { e: number; v: number }[] = [{ e: 1, v: keep }];
      while (powers.at(-1)!.e * 2 <= years) {
        const last = powers.at(-1)!;
        powers.push({ e: last.e * 2, v: roundSig(last.v * last.v, 3) });
      }
      const used = powers.filter((p) => years & p.e);
      const k = fmt(keep, 2);
      const kp = (e: number) => (e === 1 ? k : pow(k, e));
      const two = (v: number) => String(roundSig(v, 3));
      const squares = powers.slice(1).map((p) => `${kp(p.e)} ≈ ${two(p.v)}`);
      const factor = used.reduce((a, p) => a * p.v, 1);
      const combo = used.length > 1 ? `; ${kp(years)} = ${used.map((p) => kp(p.e)).join(" × ")} ≈ ${two(factor)}` : "";
      const explain = `each year keeps ×${k}. square repeatedly: ${squares.join(", ")}${combo}, so ≈ $${sig(value * factor)}. exact: ${exact(answer, true)}.`;
      return {
        q: q(
          "est.growth",
          `a car bought for $${fmt(value)} loses ${rate}% of its value each year: every year it is worth ${rate}% less than the year before. estimate its value after ${years} years.`,
          answer,
          explain,
          { unit: "$" },
        ),
        spec: { family: "growth.decay", args: [value, rate, years] },
      };
    },
  },
  {
    id: "growth.halving",
    skill: "est.growth",
    make(r, level) {
      const dose = r.int(2, 20) * 50;
      let half = 6;
      let hours = 40;
      for (let t = 0; t < 40; t++) {
        half = r.int(2, 12);
        hours = r.int(Math.ceil(half * 2.2), Math.floor(half * (level === 1 ? 5 : 9)));
        if (hours % half !== 0) break;
      }
      const x = hours / half;
      const answer = dose * 2 ** -x;
      const whole = Math.floor(x);
      const part = Math.round(2 ** (x - whole) * 100) / 100;
      const div = 2 ** whole * part;
      const explain = `${hours} ÷ ${half} ≈ ${fmt(x, 2)} halvings; 2^${fmt(x, 2)} = 2${sup(whole)} × 2^${fmt(x - whole, 2)} ≈ ${fmt(2 ** whole)} × ${fmt(part, 2)} ≈ ${sig(div)}, so ≈ ${fmt(dose)} ÷ ${sig(div)} ≈ ${sig(dose / div)} mg. exact: ${exact(answer)} mg.`;
      return {
        q: q(
          "est.growth",
          `the amount of a drug in the blood halves every ${half} hours. after a dose of ${fmt(dose)} mg, estimate how many mg are left ${hours} hours later.`,
          answer,
          explain,
          { unit: "mg" },
        ),
        spec: { family: "growth.halving", args: [dose, half, hours] },
      };
    },
  },
  {
    id: "growth.toMultiple",
    skill: "est.growth",
    make(r, level) {
      const rate = level === 1 ? r.pick([6, 8, 9, 12, 18]) : r.int(3, 25);
      const times = level === 3 ? r.pick([3, 5, 10, 100]) : r.pick([2, 3, 4, 5, 10]);
      const answer = Math.log(times) / Math.log(1 + rate / 100);
      const d = doubling(rate, "years");
      const doublings = Math.log2(times);
      const explain =
        times === 2
          ? `${d.text}. exact: ${fmt(answer, 2)}.`
          : `${d.text}, and ×${times} is ${fmt(doublings, 2)} doublings (2^${fmt(doublings, 2)} ≈ ${times}), so ≈ ${fmt(d.per * doublings, 1)} years. exact: ${fmt(answer, 2)}.`;
      const g = fmt(1 + rate / 100, 2);
      return {
        q: q(
          "est.growth",
          `something grows ${rate}% a year. estimate how many years until it is ${times} times as big (the t with ${g}ᵗ = ${times}).`,
          answer,
          explain,
          { unit: "years" },
        ),
        spec: { family: "growth.toMultiple", args: [rate, times] },
      };
    },
  },
  {
    id: "growth.rateNeeded",
    skill: "est.growth",
    make(r) {
      let times = 2;
      let years = 10;
      for (let t = 0; t < 40; t++) {
        times = r.pick([2, 3, 4, 5, 10]);
        years = r.int(4, 40);
        const rate = (times ** (1 / years) - 1) * 100;
        if (rate >= 2 && rate <= 25) break;
      }
      const answer = (times ** (1 / years) - 1) * 100;
      const doublings = Math.log2(times);
      const per = times === 2 ? years : years / doublings;
      const first = 72 / per;
      // Far from 8% the 72 drifts: 72 + (r − 8)/3 does better, one pass is enough.
      const better = Math.abs(first - 8) > 3 ? (72 + (first - 8) / 3) / per : first;
      const fix =
        better === first
          ? ""
          : `; that far ${first > 8 ? "above" : "below"} 8% use ${fmt(72 + (first - 8) / 3, 1)} for the 72 (1 for every 3 points), ${fmt(72 + (first - 8) / 3, 1)} ÷ ${fmt(per, 1)} ≈ ${fmt(better, 1)}%`;
      const head =
        times === 2
          ? `rule of 72: doubling in ${years} years takes about 72 ÷ ${years} ≈ ${fmt(first, 1)}%`
          : `×${times} is ${fmt(doublings, 2)} doublings, one every ${years} ÷ ${fmt(doublings, 2)} ≈ ${fmt(per, 1)} years, and 72 ÷ ${fmt(per, 1)} ≈ ${fmt(first, 1)}%`;
      const explain = `${head}${fix}. exact: ${fmt(answer, 2)}%.`;
      return {
        q: q(
          "est.growth",
          `what yearly growth rate, compounded yearly, turns 100 into ${fmt(100 * times)} in ${years} years? estimate it in %.`,
          answer,
          explain,
          { unit: "%" },
        ),
        spec: { family: "growth.rateNeeded", args: [times, years] },
      };
    },
  },
  {
    id: "growth.monthly",
    skill: "est.growth",
    make(r) {
      const principal = r.pick([1000, 2000, 5000]);
      const rate = r.pick([0.5, 1, 1.5, 2, 2.5, 3]);
      const years = r.int(1, 5);
      const months = 12 * years;
      const answer = principal * (1 + rate / 100) ** months;
      const x = (rate / 100) * months;
      const explain = `(1 + r)ⁿ ≈ eʳⁿ for a small r: e^(${fmt(rate / 100, 3)} × ${months}) = e^${fmt(x, 2)} ≈ ${fmt(Math.exp(x), 2)}, so ≈ $${sig(principal * Math.exp(x))} (a little high: eʳⁿ runs over). exact: ${exact(answer, true)}.`;
      return {
        q: q(
          "est.growth",
          `a debt of $${fmt(principal)} grows ${fmt(rate, 1)}% a month, compounding monthly, and nothing is paid. estimate the debt after ${years} year${years > 1 ? "s" : ""}.`,
          answer,
          explain,
          { unit: "$" },
        ),
        spec: { family: "growth.monthly", args: [principal, rate, years] },
      };
    },
  },
]);

// ----------------------------------------------------------------- est.fermi

const SPANS: { what: string; per: number; unit: string; small: string; lo: number; hi: number }[] = [
  { what: "days", per: 86400, unit: "seconds", small: "a day is 86,400 s", lo: 2, hi: 30 },
  { what: "weeks", per: 604800, unit: "seconds", small: "a week is 604,800 s (7 × 86,400)", lo: 2, hi: 10 },
  { what: "weeks", per: 10080, unit: "minutes", small: "a week is 10,080 minutes (7 × 1,440)", lo: 2, hi: 20 },
  { what: "years of 365 days", per: 8760, unit: "hours", small: "a year is 8,760 hours (365 × 24)", lo: 2, hi: 40 },
  { what: "years of 365 days", per: 31536000, unit: "seconds", small: "a year is 365 × 86,400 s", lo: 2, hi: 10 },
];

let primeCounts: Map<number, number> | null = null;
/** The number of primes below n, by a sieve, kept once made. */
function primesBelow(n: number): number {
  primeCounts ??= new Map();
  const known = primeCounts.get(n);
  if (known !== undefined) return known;
  const composite = new Uint8Array(n);
  let count = 0;
  for (let i = 2; i < n; i++) {
    if (composite[i]) continue;
    count++;
    for (let j = i * i; j < n; j += i) composite[j] = 1;
  }
  primeCounts.set(n, count);
  return count;
}

function fibBig(n: number): bigint {
  let a = big(1);
  let b = big(1);
  for (let i = 3; i <= n; i++) [a, b] = [b, a + b];
  return n <= 2 ? big(1) : b;
}

const LOG10: Record<number, number> = { 2: 0.301, 3: 0.477, 7: 0.845 };

const fermi: Family[] = tagged([
  {
    id: "fermi.seconds",
    skill: "est.fermi",
    make(r) {
      const span = r.pick(SPANS);
      const n = r.int(span.lo, span.hi);
      const answer = n * span.per;
      const rounded = roundSig(span.per, span.per >= 1e7 ? 3 : 2);
      const explain = `${span.small} ≈ ${sig(rounded)}, so ≈ ${n} × ${sig(rounded)} ≈ ${sig(n * rounded)}. exact: ${exact(answer)}.`;
      return {
        q: q("est.fermi", `how many ${span.unit} are there in ${n} ${n === 1 ? span.what.replace(/^years/, "year") : span.what}?`, answer, explain, {
          unit: span.unit,
        }),
        spec: { family: "fermi.seconds", args: [n, span.per] },
      };
    },
  },
  {
    id: "fermi.pow2",
    skill: "est.fermi",
    make(r, level) {
      const n = level === 1 ? r.int(11, 30) : level === 2 ? r.int(20, 45) : r.int(30, 63);
      const answer = 2 ** n;
      const tens = Math.floor(n / 10);
      const rest = n - 10 * tens;
      const rough = 2 ** rest * 1000 ** tens;
      const nudge = 1.024 ** tens;
      const split = rest ? `2${sup(rest)} × (2¹⁰)${sup(tens)} ≈ ${fmt(2 ** rest)} × 10${sup(3 * tens)}` : `(2¹⁰)${sup(tens)} ≈ 10${sup(3 * tens)}`;
      const explain = `2¹⁰ = 1,024 ≈ 10³, so 2${sup(n)} = ${split}, and 1.024${sup(tens)} ≈ ${fmt(nudge, 2)} nudges it up: ≈ ${sig(rough * nudge)}. exact: ${bigStr(big(2) ** big(n))}.`;
      return { q: q("est.fermi", `estimate 2${sup(n)}.`, answer, explain), spec: { family: "fermi.pow2", args: [n] } };
    },
  },
  {
    id: "fermi.factorial",
    skill: "est.fermi",
    make(r, level) {
      const n = level === 1 ? r.int(7, 10) : level === 2 ? r.int(9, 15) : r.int(12, 20);
      const f = factBig(n);
      const answer = Number(f);
      let explain: string;
      if (n <= 10) {
        explain = `10! = 3,628,800 is worth knowing; ${n}! = 10! ÷ ${fmt(3628800 / answer)}. exact: ${bigStr(f)}.`;
        if (n === 10) explain = `10! = 3,628,800 is worth knowing (it is 7! = 5,040 × 720). exact: ${bigStr(f)}.`;
      } else if (n <= 15) {
        const tail = Number(factBig(n) / factBig(10));
        const top = n === 11 ? "11" : n === 12 ? "11 × 12" : `11 × … × ${n}`;
        explain = `10! = 3,628,800 ≈ 3.6 million, and ${top} = ${fmt(tail)}, so ≈ ${sig(3.6e6 * tail, 2)}. exact: ${bigStr(f)}.`;
      } else {
        const stirling = Math.sqrt(2 * Math.PI * n) * (n / Math.E) ** n;
        explain = `stirling: n! ≈ √(2πn)·(n/e)ⁿ ≈ ${sig(stirling)}. exact: ${bigStr(f)}.`;
      }
      return {
        q: q("est.fermi", `estimate ${n}! = ${n} × ${n - 1} × … × 2 × 1.`, answer, explain),
        spec: { family: "fermi.factorial", args: [n] },
      };
    },
  },
  {
    id: "fermi.digits",
    skill: "est.fermi",
    make(r, level) {
      // a^e, with an exponent where the rounded log gives the right count.
      for (let t = 0; t < 40; t++) {
        const base = level === 1 ? 2 : r.pick([2, 3, 7]);
        const e = base === 2 ? r.int(30, 150) : base === 3 ? r.int(20, 90) : r.int(10, 50);
        const digits = (big(base) ** big(e)).toString().length;
        const x = e * LOG10[base];
        if (Math.floor(x) + 1 !== digits) continue;
        const explain = `log₁₀${base} ≈ ${LOG10[base]}, and ${e} × ${LOG10[base]} = ${fmt(x, 2)}, so ${base}${sup(e)} ≈ 10^${fmt(x, 2)}: ${digits} digits.`;
        return {
          q: q("est.fermi", `how many digits does ${base}${sup(e)} have?`, digits, explain, { unit: "digits" }),
          spec: { family: "fermi.digits", args: [base, e] },
        };
      }
      // Digits of n!, by Stirling.
      const n = r.int(20, 50);
      const digits = factBig(n).toString().length;
      const x = n * Math.log10(n / Math.E) + Math.log10(2 * Math.PI * n) / 2;
      const explain = `log₁₀ n! ≈ n·log₁₀(n/e) + ½·log₁₀(2πn) ≈ ${fmt(x, 2)}, so ${digits} digits.`;
      return {
        q: q("est.fermi", `how many digits does ${n}! have?`, digits, explain, { unit: "digits" }),
        spec: { family: "fermi.factorialDigits", args: [n] },
      };
    },
  },
  {
    id: "fermi.choose",
    skill: "est.fermi",
    make(r, level) {
      const story = r.int(0, 2);
      let n: number;
      let k: number;
      let prompt: string;
      let unit: string;
      if (story === 0) {
        n = 52;
        k = level === 3 ? r.pick([5, 6, 7, 13]) : r.pick([3, 4, 5, 6, 7]);
        prompt = `how many different ${k}-card hands can be dealt from a 52-card deck?`;
        unit = "hands";
      } else if (story === 1) {
        n = r.int(30, 60);
        k = r.int(5, 7);
        prompt = `a lottery draws ${k} different numbers from 1 to ${n}. how many possible draws are there (order does not matter)?`;
        unit = "draws";
      } else {
        n = r.int(12, 40);
        k = r.int(3, 6);
        prompt = `in how many ways can a committee of ${k} be chosen from ${n} people?`;
        unit = "ways";
      }
      const c = chooseBig(n, k);
      const answer = Number(c);
      const mid = n - (k - 1) / 2;
      const kf = Number(factBig(k));
      const explain = `C(${n}, ${k}) = ${n} × … × ${n - k + 1} ÷ ${k}!; the top is about ${pow(fmt(mid, 1), k)} ≈ ${sig(mid ** k, 2)} and ${k}! = ${fmt(kf)}, so ≈ ${sig(mid ** k / kf, 2)}. exact: ${bigStr(c)}.`;
      return { q: q("est.fermi", prompt, answer, explain, { unit }), spec: { family: "fermi.choose", args: [n, k] } };
    },
  },
  {
    id: "fermi.grid",
    skill: "est.fermi",
    make(r, level) {
      if (r.chance(0.5)) {
        const n = level === 1 ? r.int(5, 10) : level === 2 ? r.int(8, 20) : r.int(12, 40);
        const answer = (n * (n + 1) * (2 * n + 1)) / 6;
        const explain = `squares of side s fit (${n} − s + 1)² ways, so it is 1² + 2² + … + ${n}² = n(n+1)(2n+1)/6 ≈ n³/3 + n²/2 ≈ ${sig(n ** 3 / 3 + n ** 2 / 2)}. exact: ${exact(answer)}.`;
        return {
          q: q("est.fermi", `how many squares of any size are there on ${an(n)} ${n} × ${n} grid of unit squares (like ${an(n)} ${n} × ${n} chessboard)?`, answer, explain, {
            unit: "squares",
          }),
          spec: { family: "fermi.gridSquares", args: [n] },
        };
      }
      const a = level === 1 ? r.int(3, 6) : r.int(4, 12);
      const b = level === 1 ? r.int(3, 8) : r.int(5, 20);
      const ca = (a * (a + 1)) / 2;
      const cb = (b * (b + 1)) / 2;
      const answer = ca * cb;
      const explain = `a rectangle is 2 of the ${a + 1} lines one way and 2 of the ${b + 1} the other: C(${a + 1}, 2) × C(${b + 1}, 2) = ${ca} × ${cb}. exact: ${exact(answer)}.`;
      return {
        q: q("est.fermi", `how many rectangles of any size (squares too) are there on ${an(a)} ${a} × ${b} grid of unit squares?`, answer, explain, {
          unit: "rectangles",
        }),
        spec: { family: "fermi.gridRects", args: [a, b] },
      };
    },
  },
  {
    id: "fermi.primes",
    skill: "est.fermi",
    make(r, level) {
      const n =
        level === 1 ? r.pick([1000, 2000, 5000]) : level === 2 ? r.pick([5000, 10000, 20000, 50000]) : r.pick([20000, 50000, 100000]);
      const answer = primesBelow(n);
      const ln = Math.log(n);
      const explain = `about n ÷ (ln n − 1): ln ${fmt(n)} ≈ ${fmt(ln, 1)}, so ≈ ${fmt(n)} ÷ ${fmt(ln - 1, 1)} ≈ ${sig(n / (ln - 1))} (plain n ÷ ln n ≈ ${sig(n / ln)} runs low). exact: ${exact(answer)}.`;
      return {
        q: q("est.fermi", `how many prime numbers are there below ${fmt(n)}?`, answer, explain, { unit: "primes" }),
        spec: { family: "fermi.primes", args: [n] },
      };
    },
  },
  {
    id: "fermi.fib",
    skill: "est.fermi",
    make(r, level) {
      const n = level === 1 ? r.int(15, 25) : level === 2 ? r.int(20, 40) : r.int(30, 70);
      const f = fibBig(n);
      const answer = Number(f);
      const phi = (1 + Math.sqrt(5)) / 2;
      const est = 6765 * 1.618 ** (n - 20);
      const explain = `F(20) = 6,765, and each term is about φ ≈ 1.618 times the last (φ¹⁰ ≈ 123), so F(${n}) ≈ 6,765 × ${pow("1.618", n - 20)} ≈ ${sig(est)}; or φ${sup(n)} ÷ √5 ≈ ${sig(phi ** n / Math.sqrt(5))}. exact: ${bigStr(f)}.`;
      return {
        q: q("est.fermi", `the fibonacci numbers go 1, 1, 2, 3, 5, 8, 13, … (each the sum of the two before). estimate the ${ordinal(n)}.`, answer, explain),
        spec: { family: "fermi.fib", args: [n] },
      };
    },
  },
]);

export const INTERVAL_FAMILIES: readonly Family[] = [...calc, ...probability, ...growth, ...fermi];

// -------------------------------------------------------------------- engine

/** Per test (per Rng): a shuffled bag of skills, so a test mixes them evenly,
 * and the last few families, so one does not come up twice running. */
const state = new WeakMap<Rng, { bag: string[]; recent: string[] }>();

function level(options: EngineOptions): Level {
  return options.level === 1 || options.level === 3 ? options.level : 2;
}

/** The i-th question and what it was made from. */
export function makeInterval(r: Rng, _i: number, options: EngineOptions = {}): MadeInterval {
  const wanted = (options.skills ?? []).filter((s) => (SKILLS as readonly string[]).includes(s));
  const skills = wanted.length ? wanted : [...SKILLS];
  let s = state.get(r);
  if (!s) {
    s = { bag: [], recent: [] };
    state.set(r, s);
  }
  if (!s.bag.length || s.bag.some((x) => !skills.includes(x))) s.bag = r.shuffle(skills);
  const skill = s.bag.pop()!;
  const families = INTERVAL_FAMILIES.filter((f) => f.skill === skill);
  let family = r.pick(families);
  for (let t = 0; t < 6 && s.recent.includes(family.id); t++) family = r.pick(families);
  s.recent = [family.id, ...s.recent].slice(0, 4);
  // A probability within 0.05 of 0 or 1 is a free point on a 0.5 span (a
  // 0.05-wide interval at the edge scores 0.9), so those are made again.
  let made = family.make(r, level(options));
  for (let t = 0; t < 20 && made.q.scale === "absolute" && (made.q.answer < 0.05 || made.q.answer > 0.95); t++) {
    made = family.make(r, level(options));
  }
  return made;
}

export const intervalEngine: Engine = {
  id: "interval",
  skills: SKILLS,
  make(r, i, options) {
    try {
      return makeInterval(r, i, options).q;
    } catch {
      return calc[0].make(r, 2).q;
    }
  },
};

// -------------------------------------------------------------------- input

/** A bound as typed: "1.2k", "3e5", "1,200", "$4m", "2.5 × 10^6", "45%",
 * "1/3", "12 1/2", and with the question's unit after it ("12 years", "40 mg").
 * A percent is a share (45% -> 0.45) unless the question is itself in %.
 * null if it is not a number. */
export function parseAmount(text: string, unit?: string): number | null {
  // A mixed number first: with its space gone, "12 1/2" would read as 121/2.
  const plain = text.replace(
    /(^|[^\d./])(\d{1,3}(?:[\s,_]\d{3})+|\d+)\s+([1-9]\d*)\s*\/\s*(\d+)(?![\d./])/,
    (_, before, w, n, d) => `${before}${Number(w.replace(/[\s,_]/g, "")) + Number(n) / Number(d)}`,
  );
  // One that is not plain ("2.5 1/2", "1 200 000/3") would still run together.
  if (/\d\s+\d[\d.,]*\s*\//.test(plain)) return null;
  // Commas only where they group thousands: "12,5" may mean 12.5, never 125.
  if (plain.replace(/\s/g, "").replace(/(^|[^\d.,])\d{1,3}(,\d{3})+(?![\d,])/g, "$1").includes(",")) return null;
  let s = plain
    .trim()
    .toLowerCase()
    .replace(/[\s,_$≈~]/g, "")
    .replace(/−/g, "-")
    .replace(/[×x*]10\^/, "e")
    .replace(/^10\^/, "1e");
  // The unit word, if typed: "12years", "40mg", "1.2mseconds", "1year".
  const word = (unit ?? "").toLowerCase();
  if (/^[a-z]{2,}$/.test(word)) {
    for (const w of [word, word.replace(/s$/, "")]) {
      if (w.length >= 2 && s.endsWith(w) && s.length > w.length) {
        s = s.slice(0, -w.length);
        break;
      }
    }
  }
  if (!s) return null;
  const fraction = /^(\d+\.?\d*)\/(\d+\.?\d*)$/.exec(s);
  if (fraction) {
    const v = Number(fraction[1]) / Number(fraction[2]);
    return Number.isFinite(v) ? v : null;
  }
  let scale = 1;
  if (s.endsWith("%")) {
    s = s.slice(0, -1);
    if (unit !== "%") scale = 0.01;
  } else {
    const words: [RegExp, number][] = [
      [/(trillion|tn|t)$/, 1e12],
      [/(billion|bn|b)$/, 1e9],
      [/(million|mn|mil|m)$/, 1e6],
      [/(thousand|k)$/, 1e3],
    ];
    for (const [re, v] of words) {
      if (re.test(s)) {
        s = s.replace(re, "");
        scale = v;
        break;
      }
    }
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(s)) return null;
  const n = Number(s) * scale;
  return Number.isFinite(n) ? n : null;
}

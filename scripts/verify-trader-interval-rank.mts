/* Checks the interval and likelihood-ranking engines of /trader: every answer
 * is worked out again here, by a different method (brute force enumeration
 * where it is small enough, otherwise another formula or a step-by-step
 * recurrence), and compared with the engine's.
 *
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/verify-trader-interval-rank.mts
 *
 * Interval: 3 seeds × 300 questions per skill, at levels 1 to 3. Answers are
 * finite (and positive on a ratio scale), the explanation's "exact" value is
 * the answer, a pinpoint scores 1, a 4× ratio (or a span-wide absolute
 * interval) scores 0, and a miss scores 0.
 *
 * Rank: 3 seeds × 300 questions. Every statement's probability is counted
 * again by brute force (every roll, every flip sequence, every hand; a walk
 * step by step), the order is a permutation, it is the order of those
 * probabilities, and neighbours are at least 0.02 apart.
 *
 * Kinds: every question of both engines has a tag matching KIND_TAG, its
 * "skill.tag" is named in _lib/kinds/interval.ts or _lib/kinds/rank.ts, and
 * every kind named there comes up. */

import { grade, intervalPoints, KIND_TAG, rng, type IntervalQ } from "../src/app/(trader)/trader/_lib/questions.ts";
import { SKILL_IDS } from "../src/app/(trader)/trader/_lib/skills.ts";
import { intervalEngine, makeInterval, parseAmount, type IntervalSpec } from "../src/app/(trader)/trader/_lib/engines/interval.ts";
import { makeRank, rankEngine, type RankEvent } from "../src/app/(trader)/trader/_lib/engines/rank.ts";
import { INTERVAL_KINDS } from "../src/app/(trader)/trader/_lib/kinds/interval.ts";
import { RANK_KINDS } from "../src/app/(trader)/trader/_lib/kinds/rank.ts";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  if (failures <= 30) console.error("FAIL", msg);
};

const SEEDS = [1, 2, 3];

/** The kinds seen, by "skill.tag". */
const kindsSeen = new Set<string>();
/** A question's tag is well formed and its kind is one `kinds` names. */
function checkKind(where: string, q: { skill: string; tag?: string }, kinds: Readonly<Record<string, string>>) {
  if (q.tag === undefined || !KIND_TAG.test(q.tag)) {
    fail(`${where}: tag ${JSON.stringify(q.tag)}`);
    return;
  }
  const id = `${q.skill}.${q.tag}`;
  kindsSeen.add(id);
  if (!Object.hasOwn(kinds, id)) fail(`${where}: kind ${id} has no name in _lib/kinds`);
}
const PER = 300;
const B = BigInt;

/** a / b for big integers, as a float good to ~1e-15. */
const ratio = (a: bigint, b: bigint) => Number((a * B(10) ** B(18)) / b) / 1e18;

const memo = new Map<string, number>();
function cached(key: string, f: () => number): number {
  const known = memo.get(key);
  if (known !== undefined) return known;
  const v = f();
  memo.set(key, v);
  return v;
}

function* tuples(n: number, faces: number): Generator<number[]> {
  const t = new Array<number>(n).fill(1);
  for (;;) {
    yield t;
    let i = n - 1;
    while (i >= 0 && t[i] === faces) t[i--] = 1;
    if (i < 0) return;
    t[i]++;
  }
}

function pascal(n: number, k: number): bigint {
  let row = [B(1)];
  for (let i = 1; i <= n; i++) {
    const next = [B(1)];
    for (let j = 1; j < i; j++) next.push(row[j - 1] + row[j]);
    next.push(B(1));
    row = next;
  }
  return k < 0 || k > n ? B(0) : row[k];
}

// ---------------------------------------------------------------- interval

function bisect(f: (x: number) => number, lo: number, hi: number): number {
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(lo) * f(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

function fib(n: number): bigint {
  // Fast doubling: F(2k) = F(k)(2F(k+1) − F(k)), F(2k+1) = F(k)² + F(k+1)².
  const go = (k: number): [bigint, bigint] => {
    if (k === 0) return [B(0), B(1)];
    const [a, b] = go(Math.floor(k / 2));
    const c = a * (B(2) * b - a);
    const d = a * a + b * b;
    return k % 2 ? [d, c + d] : [c, d];
  };
  return go(n)[0];
}

function digitsOf(x: bigint): number {
  let d = 1;
  let p = B(10);
  while (p <= x) {
    p *= B(10);
    d++;
  }
  return d;
}

function primeCount(n: number): number {
  return cached(`primes:${n}`, () => {
    let c = 0;
    for (let k = 2; k < n; k++) {
      let prime = true;
      for (let d = 2; d * d <= k; d++)
        if (k % d === 0) {
          prime = false;
          break;
        }
      if (prime) c++;
    }
    return c;
  });
}

const UNIT_PER: Record<string, Record<string, number>> = {
  seconds: { day: 86400, week: 604800, year: 31536000 },
  minutes: { day: 1440, week: 10080, year: 525600 },
  hours: { day: 24, week: 168, year: 8760 },
};

/** The answer, worked out without the engine. */
function recompute(spec: IntervalSpec, q: IntervalQ): number {
  const a = spec.args;
  switch (spec.family) {
    case "calc.mul2":
      return a[0] * a[1];
    case "calc.muldec":
      return Math.round(a[0] * 10) * a[1] / 10;
    case "calc.mul3":
      return a[0] * a[1] * a[2];
    case "calc.recip":
      return 1 / (a[0] / 10 ** a[1]);
    case "calc.sqrt":
      return a[0] ** 0.5;
    case "calc.cube":
      return a[0] * a[0] * a[0];
    case "calc.div":
      return a[0] / a[1];
    case "prob.sixes": {
      const n = a[0];
      if (n <= 7)
        return cached(`sixes:${n}`, () => {
          let hit = 0;
          let all = 0;
          for (const t of tuples(n, 6)) {
            all++;
            if (t.includes(6)) hit++;
          }
          return hit / all;
        });
      return 1 - ratio(B(5) ** B(n), B(6) ** B(n));
    }
    case "prob.doubleSix":
      return 1 - ratio(B(35) ** B(a[0]), B(36) ** B(a[0]));
    case "prob.birthday": {
      let top = B(1);
      for (let i = 0; i < a[0]; i++) top *= B(365 - i);
      return 1 - ratio(top, B(365) ** B(a[0]));
    }
    case "prob.noCard": {
      const [good, k, some] = a;
      const none = ratio(pascal(52 - good, k), pascal(52, k));
      return some ? 1 - none : none;
    }
    case "prob.coinHalf":
    case "prob.coinTail": {
      const n = a[0];
      const at = (h: number) => (spec.family === "prob.coinHalf" ? h === n / 2 : h >= a[1]);
      if (n <= 20) {
        let hit = 0;
        for (let m = 0; m < 2 ** n; m++) {
          let h = 0;
          for (let x = m; x; x >>= 1) h += x & 1;
          if (at(h)) hit++;
        }
        return hit / 2 ** n;
      }
      let s = B(0);
      for (let h = 0; h <= n; h++) if (at(h)) s += pascal(n, h);
      return ratio(s, B(2) ** B(n));
    }
    case "prob.allFaces": {
      const n = a[0];
      if (n <= 8)
        return cached(`allFaces:${n}`, () => {
          let hit = 0;
          let all = 0;
          for (const t of tuples(n, 6)) {
            all++;
            if (new Set(t).size === 6) hit++;
          }
          return hit / all;
        });
      // Over which faces have shown so far.
      let dist = new Array<number>(64).fill(0);
      dist[0] = 1;
      for (let i = 0; i < n; i++) {
        const next = new Array<number>(64).fill(0);
        dist.forEach((p, mask) => {
          for (let f = 0; f < 6; f++) next[mask | (1 << f)] += p / 6;
        });
        dist = next;
      }
      return dist[63];
    }
    case "prob.derange": {
      const [n, some] = a;
      let none: number;
      if (n <= 9) {
        none = cached(`derange:${n}`, () => {
          let hit = 0;
          let all = 0;
          const perm = Array.from({ length: n }, (_, i) => i);
          const go = (i: number) => {
            if (i === n) {
              all++;
              if (perm.every((v, j) => v !== j)) hit++;
              return;
            }
            for (let j = i; j < n; j++) {
              [perm[i], perm[j]] = [perm[j], perm[i]];
              go(i + 1);
              [perm[i], perm[j]] = [perm[j], perm[i]];
            }
          };
          go(0);
          return hit / all;
        });
      } else {
        let d0 = B(1);
        let d1 = B(0);
        let f = B(1);
        for (let k = 2; k <= n; k++) [d0, d1] = [d1, B(k - 1) * (d0 + d1)];
        for (let k = 2; k <= n; k++) f *= B(k);
        none = ratio(d1, f);
      }
      return some ? 1 - none : none;
    }
    case "prob.headRun": {
      const [n, L] = a;
      if (n <= 20)
        return cached(`run:${n}:${L}`, () => {
          let hit = 0;
          for (let m = 0; m < 2 ** n; m++) {
            let run = 0;
            let best = 0;
            for (let i = 0; i < n; i++) {
              run = (m >> i) & 1 ? run + 1 : 0;
              best = Math.max(best, run);
            }
            if (best >= L) hit++;
          }
          return hit / 2 ** n;
        });
      // No run of L: c(m) = c(m−1) + … + c(m−L), with c(m) = 2^m for m < L.
      const c: bigint[] = [];
      for (let m = 0; m <= n; m++) {
        if (m < L) c.push(B(2) ** B(m));
        else c.push(c.slice(m - L, m).reduce((x, y) => x + y, B(0)));
      }
      return 1 - ratio(c[n], B(2) ** B(n));
    }
    case "growth.seq": {
      let v = a[0];
      for (let i = 1; i < a[2]; i++) v *= 1 + a[1] / 100;
      return v;
    }
    case "growth.compound": {
      let v = a[0];
      for (let i = 0; i < a[2]; i++) v *= 1 + a[1] / 100;
      return v;
    }
    case "growth.decay": {
      let v = a[0];
      for (let i = 0; i < a[2]; i++) v *= 1 - a[1] / 100;
      return v;
    }
    case "growth.halving":
      return a[0] * Math.exp((-a[2] / a[1]) * Math.LN2);
    case "growth.toMultiple":
      return bisect((t) => (1 + a[0] / 100) ** t - a[1], 0, 1000);
    case "growth.rateNeeded":
      return bisect((p) => (1 + p / 100) ** a[1] - a[0], 0, 1000);
    case "growth.monthly": {
      let v = a[0];
      for (let i = 0; i < 12 * a[2]; i++) v *= 1 + a[1] / 100;
      return v;
    }
    case "fermi.seconds": {
      // From the words of the question, not the engine's numbers.
      const m = /how many (seconds|minutes|hours) are there in (\d+) (day|week|year)/i.exec(q.prompt);
      if (!m) return NaN;
      return Number(m[2]) * UNIT_PER[m[1]][m[3]];
    }
    case "fermi.pow2":
      return Number(B(2) ** B(a[0]));
    case "fermi.factorial": {
      let f = B(1);
      for (let k = 1; k <= a[0]; k++) f *= B(k);
      return Number(f);
    }
    case "fermi.digits":
      return digitsOf(B(a[0]) ** B(a[1]));
    case "fermi.factorialDigits": {
      let f = B(1);
      for (let k = 1; k <= a[0]; k++) f *= B(k);
      return digitsOf(f);
    }
    case "fermi.choose":
      return Number(pascal(a[0], a[1]));
    case "fermi.gridSquares": {
      let s = 0;
      for (let side = 1; side <= a[0]; side++) s += (a[0] - side + 1) ** 2;
      return s;
    }
    case "fermi.gridRects": {
      let s = 0;
      for (let x1 = 0; x1 <= a[0]; x1++)
        for (let x2 = x1 + 1; x2 <= a[0]; x2++)
          for (let y1 = 0; y1 <= a[1]; y1++) for (let y2 = y1 + 1; y2 <= a[1]; y2++) s++;
      return s;
    }
    case "fermi.primes":
      return primeCount(a[0]);
    case "fermi.fib":
      return Number(fib(a[0]));
  }
  return NaN;
}

/** Which of a family's numbers the question shows (the rest are codes). */
const SHOWN: Record<string, number[]> = {
  "calc.mul2": [0, 1],
  "calc.muldec": [0, 1],
  "calc.mul3": [0, 1, 2],
  "calc.sqrt": [0],
  "calc.div": [0, 1],
  "prob.sixes": [0],
  "prob.doubleSix": [0],
  "prob.birthday": [0],
  "prob.noCard": [1],
  "prob.coinHalf": [0],
  "prob.coinTail": [0, 1],
  "prob.allFaces": [0],
  "prob.derange": [0],
  "prob.headRun": [0, 1],
  "growth.seq": [0, 1, 2],
  "growth.compound": [0, 1, 2],
  "growth.decay": [0, 1, 2],
  "growth.halving": [0, 1, 2],
  "growth.toMultiple": [0, 1],
  "growth.rateNeeded": [1],
  "growth.monthly": [0, 1, 2],
  "fermi.seconds": [0],
  "fermi.choose": [1],
  "fermi.gridSquares": [0],
  "fermi.gridRects": [0, 1],
  "fermi.primes": [0],
  "fermi.fib": [0],
  "fermi.factorialDigits": [0],
  "fermi.factorial": [0],
};

const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const forms = (n: number) => {
  const s = String(n);
  return [s, s.replace(/\B(?=(\d{3})+(?!\d))/g, ","), s.replace(/[0-9]/g, (c) => SUPS[Number(c)])];
};

/** The number after "exact:" (or before " digits"), as the review shows it. */
/** The last "≈ x" (or "= x") the explanation reaches before "exact:". */
function quickEstimate(explain: string): number | null {
  const before = explain.split("exact:")[0];
  const all = [...before.matchAll(/(?:≈|=) \$?(−?[\d,]*\.?\d+)( (?:million|billion|trillion))?( × 10([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?![\d^])/g)];
  const last = all.at(-1);
  if (!last || !explain.includes("exact:")) return null;
  let v = Number(last[1].replace(/,/g, "").replace("−", "-"));
  if (last[2]) v *= { " million": 1e6, " billion": 1e9, " trillion": 1e12 }[last[2]]!;
  if (last[4]) v *= 10 ** Number([...last[4]].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join(""));
  return v;
}

function shownExact(explain: string): number | null {
  const m = /exact: \$?([−\d,.]+)/.exec(explain) ?? /: (\d+) digits\.$/.exec(explain);
  return m ? Number(m[1].replace(/,/g, "").replace(/\.$/, "")) : null;
}

const families = new Map<string, Set<string>>();
let intervalCount = 0;
const times: number[] = [];

for (const skill of intervalEngine.skills) {
  families.set(skill, new Set());
  for (const seed of SEEDS) {
    const r = rng(seed);
    const again = rng(seed);
    for (let i = 0; i < PER; i++) {
      const level = ([1, 2, 3] as const)[i % 3];
      const options = { skills: [skill], level, style: "optiver" };
      const t0 = performance.now();
      const { q, spec } = makeInterval(r, i, options);
      times.push(performance.now() - t0);
      intervalCount++;
      families.get(skill)!.add(spec.family);
      const where = `${spec.family}(${spec.args.join(", ")}) seed ${seed} #${i}`;
      const served = intervalEngine.make(again, i, options);
      if (JSON.stringify(served) !== JSON.stringify(q)) fail(`${where}: the engine served a different question for the same seed`);
      if (q.kind !== "interval") {
        fail(`${where}: kind ${q.kind}`);
        continue;
      }
      if (q.skill !== skill || !SKILL_IDS.has(q.skill)) fail(`${where}: skill ${q.skill}`);
      checkKind(where, q, INTERVAL_KINDS);
      // The tag is the family that made it ("prob.doubleSix" -> "double-six").
      const family = spec.family === "fermi.factorialDigits" ? "fermi.digits" : spec.family;
      if (q.tag !== family.split(".")[1].replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())) fail(`${where}: tag ${q.tag}`);
      if (!q.prompt || !q.explain || /NaN|undefined|Infinity|null/.test(q.prompt + q.explain)) fail(`${where}: text "${q.prompt}" / "${q.explain}"`);
      const a = q.answer;
      if (!Number.isFinite(a)) fail(`${where}: answer ${a}`);
      if (q.scale === "ratio" && !(a > 0)) fail(`${where}: ratio answer ${a} is not positive`);
      if ((q.scale === "absolute") !== (skill === "est.prob")) fail(`${where}: scale ${q.scale}`);
      if (q.scale === "absolute" && (q.span !== 0.5 || a < 0 || a > 1)) fail(`${where}: absolute answer ${a}, span ${q.span}`);
      // Within 0.05 of 0 or 1 a probability is a free point on a 0.5 span.
      if (q.scale === "absolute" && (a < 0.05 || a > 0.95)) fail(`${where}: probability ${a} is too near 0 or 1`);
      if (/^[A-Z]/.test(q.prompt) || /^[A-Z][a-z]/.test(q.explain)) fail(`${where}: text is not lowercase: "${q.prompt}"`);
      if (/\ba (8|11|18)/.test(q.prompt)) fail(`${where}: "a 8": ${q.prompt}`);
      // The quick way the explanation teaches lands near the answer: within
      // 10% on a ratio scale, 0.03 on a probability (the plain rule of 72 at
      // 30% was a factor of 2.5 off over 36 steps; plain Poisson for runs of
      // heads was 0.057 low).
      const quick = quickEstimate(q.explain);
      if (quick !== null && (spec.family.startsWith("growth.") || spec.family.startsWith("prob."))) {
        const off = q.scale === "absolute" ? Math.abs(quick - a) : Math.abs(Math.log(quick / a));
        if (!(off <= (q.scale === "absolute" ? 0.03 : Math.log(1.1)))) fail(`${where}: the explanation lands on ${quick}, answer ${a}: "${q.explain}"`);
      }
      // Worked out again.
      const check = recompute(spec, q);
      if (!(Math.abs(check - a) <= 1e-9 * Math.max(1, Math.abs(a)))) fail(`${where}: answer ${a}, worked out again ${check}`);
      // The numbers the answer used are the ones in the question.
      for (const idx of SHOWN[spec.family] ?? []) {
        if (!forms(spec.args[idx]).some((f) => q.prompt.includes(f))) fail(`${where}: ${spec.args[idx]} is not in "${q.prompt}"`);
      }
      // The explanation's exact value is the answer.
      const shown = shownExact(q.explain);
      if (shown === null) fail(`${where}: no exact value in "${q.explain}"`);
      else if (!(Math.abs(shown - a) <= Math.max(6e-4, 5e-3 * Math.abs(a)))) fail(`${where}: explanation says ${shown}, answer ${a}`);
      // Scoring.
      if (intervalPoints(q, a, a) !== 1) fail(`${where}: a pinpoint scores ${intervalPoints(q, a, a)}`);
      if (!grade(q, { kind: "interval", lo: a, hi: a }).right) fail(`${where}: a pinpoint is not right`);
      if (q.scale === "ratio") {
        if (intervalPoints(q, a / 2, a * 2) !== 0) fail(`${where}: a 4× ratio scores ${intervalPoints(q, a / 2, a * 2)}`);
        const tight = intervalPoints(q, a / 1.05, a * 1.05);
        if (!(tight > 0.9 && tight < 1)) fail(`${where}: ±5% scores ${tight}`);
        if (intervalPoints(q, a * 1.01, a * 1.5) !== 0) fail(`${where}: a miss above scores`);
        if (intervalPoints(q, a * 0.5, a * 0.99) !== 0) fail(`${where}: a miss below scores`);
      } else {
        if (intervalPoints(q, a - 0.25, a + 0.25) !== 0) fail(`${where}: a span-wide interval scores ${intervalPoints(q, a - 0.25, a + 0.25)}`);
        if (intervalPoints(q, a + 0.001, a + 0.1) !== 0) fail(`${where}: a miss scores`);
      }
    }
  }
}

// Typed bounds.
const PARSE: [string, string | undefined, number | null][] = [
  ["1.2k", undefined, 1200],
  ["3e5", undefined, 300000],
  ["45%", undefined, 0.45],
  ["45%", "%", 45],
  ["11.5", "%", 11.5],
  ["1,200", undefined, 1200],
  ["$4m", "$", 4e6],
  ["1.5bn", undefined, 1.5e9],
  ["2 trillion", undefined, 2e12],
  ["2.5×10^6", undefined, 2.5e6],
  ["10^5", undefined, 1e5],
  [".37", undefined, 0.37],
  ["−3", undefined, -3],
  ["", undefined, null],
  ["abc", undefined, null],
  ["1.2.3", undefined, null],
  ["5kk", undefined, null],
  ["1/3", undefined, 1 / 3],
  ["12 years", "years", 12],
  ["1 year", "years", 1],
  ["40mg", "mg", 40],
  ["2.5m", "mg", 2.5e6],
  ["2.6m hands", "hands", 2.6e6],
  ["3,000 seconds", "seconds", 3000],
  ["12 1/2", undefined, 12.5],
  ["12 1/2 years", "years", 12.5],
  ["1,200 1/2", undefined, 1200.5],
  ["1,000 1/2", undefined, 1000.5],
  ["10 050 1/2", undefined, 10050.5],
  ["12 1/2.", undefined, null],
  ["2.5 1/2", undefined, null],
  ["1 200 000/3", undefined, null],
  ["−1 1/2", undefined, -1.5],
  ["12 1/0", undefined, null],
  ["1/2 1/3", undefined, null],
  ["9/20", undefined, 0.45],
  ["1 200", undefined, 1200],
  ["$1,200.5", "$", 1200.5],
  ["2,000,000", undefined, 2e6],
  ["1,200/3,000", undefined, 0.4],
  ["12,5", undefined, null],
  ["1,2000", undefined, null],
  ["1234,567", undefined, null],
  ["0.1,200", undefined, null],
];
for (const [text, unit, want] of PARSE) {
  const got = parseAmount(text, unit);
  if (want === null ? got !== null : got === null || Math.abs(got - want) > 1e-9 * Math.abs(want)) fail(`parseAmount("${text}", ${unit}) = ${got}, want ${want}`);
}

// --------------------------------------------------------------------- rank

type Card = { rank: number; suit: number };
const DECK: Card[] = Array.from({ length: 52 }, (_, c) => ({ rank: c % 13, suit: Math.floor(c / 13) }));

function holds(op: string, x: number, k: number): boolean {
  return op === "eq" ? x === k : op === "ge" ? x >= k : x <= k;
}

/** Every hand of n cards, tallied by what the statements look at. */
const handTallies = new Map<number, Map<string, number>>();
function hands(n: number): Map<string, number> {
  const known = handTallies.get(n);
  if (known) return known;
  const tally = new Map<string, number>();
  const pick: number[] = [];
  const go = (from: number) => {
    if (pick.length === n) {
      const cards = pick.map((c) => DECK[c]);
      const ranks = new Map<number, number>();
      for (const c of cards) ranks.set(c.rank, (ranks.get(c.rank) ?? 0) + 1);
      const f = {
        aces: cards.filter((c) => c.rank === 0).length,
        hearts: cards.filter((c) => c.suit === 0).length,
        faces: cards.filter((c) => c.rank >= 10).length,
        reds: cards.filter((c) => c.suit <= 1).length,
        suits: new Set(cards.map((c) => c.suit)).size,
        colours: new Set(cards.map((c) => (c.suit <= 1 ? 0 : 1))).size,
        shape: [...ranks.values()].sort((a, b) => b - a).join(""),
      };
      const key = JSON.stringify(f);
      tally.set(key, (tally.get(key) ?? 0) + 1);
      return;
    }
    for (let c = from; c < 52; c++) {
      pick.push(c);
      go(c + 1);
      pick.pop();
    }
  };
  go(0);
  handTallies.set(n, tally);
  return tally;
}

function brute(e: RankEvent): number {
  return cached(JSON.stringify(e), () => {
    if (e.exp === "dice") {
      let hit = 0;
      let all = 0;
      for (const t of tuples(e.n, 6)) {
        all++;
        const ev = e.ev;
        const sum = t.reduce((a, b) => a + b, 0);
        const counts = new Map<number, number>();
        for (const v of t) counts.set(v, (counts.get(v) ?? 0) + 1);
        const shape = [...counts.values()].sort((a, b) => b - a).join("");
        let ok: boolean;
        switch (ev.t) {
          case "sum":
            ok = holds(ev.op, sum, ev.k);
            break;
          case "sixes":
            ok = holds(ev.op, t.filter((v) => v === 6).length, ev.k);
            break;
          case "distinct":
            ok = counts.size === e.n;
            break;
          case "same":
            ok = counts.size === 1;
            break;
          case "onePair":
            ok = shape === "2" + "1".repeat(e.n - 2);
            break;
          case "max":
            ok = holds(ev.op, Math.max(...t), ev.k);
            break;
          case "min":
            ok = holds(ev.op, Math.min(...t), ev.k);
            break;
          case "prodEven":
            ok = t.reduce((a, b) => a * b, 1) % 2 === 0;
            break;
          case "sumEven":
            ok = sum % 2 === 0;
            break;
          case "diff":
            ok = e.n === 2 && holds(ev.op, Math.abs(t[0] - t[1]), ev.k);
            break;
        }
        if (ok) hit++;
      }
      return hit / all;
    }
    if (e.exp === "coins") {
      let hit = 0;
      const n = e.n;
      for (let m = 0; m < 2 ** n; m++) {
        let s = "";
        for (let i = 0; i < n; i++) s += (m >> i) & 1 ? "H" : "T";
        const heads = s.split("H").length - 1;
        const ev = e.ev;
        let ok: boolean;
        switch (ev.t) {
          case "heads":
            ok = holds(ev.op, heads, ev.k);
            break;
          case "pattern":
            ok = s.includes(ev.s) !== ev.not;
            break;
          case "firstHead":
            ok = s.indexOf("H") === ev.k - 1;
            break;
          case "endsMatch":
            ok = s[0] === s[n - 1];
            break;
          case "more":
            ok = heads > n - heads;
            break;
          case "alternate":
            ok = [...s].every((c, i) => i === 0 || c !== s[i - 1]);
            break;
        }
        if (ok) hit++;
      }
      return hit / 2 ** n;
    }
    if (e.exp === "cards") {
      let hit = 0;
      let all = 0;
      for (const [key, count] of hands(e.n)) {
        const f = JSON.parse(key) as { aces: number; hearts: number; faces: number; reds: number; suits: number; colours: number; shape: string };
        const ev = e.ev;
        let ok: boolean;
        switch (ev.t) {
          case "aces":
          case "hearts":
          case "faces":
          case "reds":
            ok = holds(ev.op, f[ev.t], ev.k);
            break;
          case "sameSuit":
            ok = f.suits === 1;
            break;
          case "sameColour":
            ok = f.colours === 1;
            break;
          case "diffSuits":
            ok = f.suits === e.n;
            break;
          case "diffRanks":
            ok = f.shape === "1".repeat(e.n);
            break;
          case "onePair":
            ok = f.shape === "2" + "1".repeat(e.n - 2);
            break;
          case "twoPair":
            ok = f.shape === "22" + "1".repeat(e.n - 4);
            break;
          case "trips":
            ok = f.shape === "3" + "1".repeat(e.n - 3);
            break;
        }
        all += count;
        if (ok) hit += count;
      }
      return hit / all;
    }
    if (e.exp === "trials") {
      // Successes so far, one try at a time.
      const p = { six: 1 / 6, doubleSix: 1 / 36, head: 1 / 2 }[e.what];
      let dist = [1];
      for (let i = 0; i < e.n; i++) {
        const next = new Array<number>(dist.length + 1).fill(0);
        dist.forEach((q, j) => {
          next[j] += q * (1 - p);
          next[j + 1] += q * p;
        });
        dist = next;
      }
      return dist.reduce((s, q, j) => (holds(e.op, j, e.k) ? s + q : s), 0);
    }
    // A walk, one step at a time.
    let v = new Array<number>(e.nodes).fill(0);
    v[e.start] = 1;
    for (let s = 0; s < e.steps; s++) {
      const next = new Array<number>(e.nodes).fill(0);
      for (let u = 0; u < e.nodes; u++) {
        const out = e.edges.filter(([from]) => from === u).map(([, to]) => to);
        for (const w of out) next[w] += v[u] / out.length;
      }
      v = next;
    }
    return v[e.at];
  });
}

const rankFamilies = new Map<string, number>();
let rankCount = 0;
let walkPeriodic = 0;
for (const seed of SEEDS) {
  const r = rng(seed);
  const again = rng(seed);
  for (let i = 0; i < PER; i++) {
    const level = ([1, 2, 3] as const)[i % 3];
    const options = { level, style: "optiver" };
    const t0 = performance.now();
    const { q, events, probs } = makeRank(r, i, options);
    times.push(performance.now() - t0);
    rankCount++;
    const where = `rank seed ${seed} #${i} "${q.prompt.slice(0, 60)}"`;
    const first = events[0];
    const fam = first.exp === "dice" ? (first.n <= 3 ? `dice${first.n}` : "sixes") : first.exp === "cards" ? `cards${first.n}` : first.exp;
    rankFamilies.set(fam, (rankFamilies.get(fam) ?? 0) + 1);
    const served = rankEngine.make(again, i, options);
    if (JSON.stringify(served) !== JSON.stringify(q)) fail(`${where}: the engine served a different question for the same seed`);
    if (q.kind !== "rank" || q.skill !== "rank.prob") fail(`${where}: ${q.kind} ${q.skill}`);
    checkKind(where, q, RANK_KINDS);
    if (q.tag !== fam.replace(/^cards\d$/, "cards")) fail(`${where}: tag ${q.tag} for ${fam}`);
    if (!q.prompt || !q.explain || /NaN|undefined|Infinity/.test(q.prompt + q.explain + q.items.join(""))) fail(`${where}: text`);
    const n = q.items.length;
    if (n < 3 || n > 4) fail(`${where}: ${n} items`);
    if (new Set(q.items).size !== n) fail(`${where}: repeated items`);
    if (events.length !== n || probs.length !== n) fail(`${where}: ${events.length} events for ${n} items`);
    if (new Set(events.map((e) => e.exp)).size !== 1) fail(`${where}: mixed experiments`);
    const perm = [...q.order].sort((a, b) => a - b);
    if (q.order.length !== n || perm.some((v, j) => v !== j)) fail(`${where}: order ${q.order} is not a permutation`);
    if (q.order.every((v, j) => v === j)) fail(`${where}: shown already in the right order`);
    if (/^[A-Z]/.test(q.prompt) || /^[A-Z][a-z]/.test(q.explain)) fail(`${where}: text is not lowercase`);
    // "differ by at most 3" leaves open whether a double counts, and the
    // answer turns on it; the items say "at most 3 apart (a double is 0 apart)".
    if (q.items.some((t) => /differ by at most/.test(t))) fail(`${where}: "differ by at most" is ambiguous`);
    // Counted again by brute force.
    const truth = events.map(brute);
    // Past level 1, nothing all but certain or all but impossible (it always
    // goes at an end), except a walk's node it cannot be on, which is the point.
    if (level > 1 && first.exp !== "walk" && truth.some((p) => p < 0.01 - 1e-12 || p > 0.97 + 1e-12))
      fail(`${where}: level ${level} has a statement at ${truth.map((p) => p.toFixed(4)).join(", ")}`);
    truth.forEach((p, j) => {
      if (!(Math.abs(p - probs[j]) <= 1e-9)) fail(`${where}: "${q.items[j]}" engine ${probs[j]}, brute force ${p}`);
    });
    for (let j = 1; j < n; j++) {
      const hi = truth[q.order[j - 1]];
      const lo = truth[q.order[j]];
      if (!(hi - lo >= 0.02 - 1e-12)) fail(`${where}: "${q.items[q.order[j - 1]]}" ${hi} then "${q.items[q.order[j]]}" ${lo}`);
    }
    if (!grade(q, { kind: "rank", order: q.order }).right) fail(`${where}: the right order is not right`);
    const swapped = [...q.order];
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    if (grade(q, { kind: "rank", order: swapped }).right) fail(`${where}: a swapped order is right`);
    // The explanation lists them in the right order.
    const said = q.explain.slice(q.explain.indexOf("in order:"));
    const at = q.order.map((j) => said.indexOf(q.items[j].replace(/ \(.*\)$/, "")));
    if (at.some((x) => x < 0) || at.some((x, j) => j > 0 && x <= at[j - 1])) fail(`${where}: explanation order "${said}"`);
    if (events[0].exp === "walk" && truth.some((p) => p === 0)) walkPeriodic++;
  }
}

// ----------------------------------------------------------------- report

for (const id of Object.keys({ ...INTERVAL_KINDS, ...RANK_KINDS })) {
  if (!kindsSeen.has(id)) fail(`kind ${id} is named in _lib/kinds but never came up`);
}

times.sort((a, b) => a - b);
const p99 = times[Math.floor(times.length * 0.99)];
if (p99 > 5) fail(`making a question takes ${p99.toFixed(2)} ms at the 99th percentile`);

for (const [skill, fams] of families) console.log(`${skill}: ${[...fams].sort().join(", ")}`);
console.log(`rank.prob: ${[...rankFamilies].map(([f, c]) => `${f} ×${c}`).join(", ")} (${walkPeriodic} walks with a node it cannot be on)`);
console.log(`kinds: ${kindsSeen.size} seen, ${Object.keys(INTERVAL_KINDS).length} interval and ${Object.keys(RANK_KINDS).length} rank named`);
console.log(
  `${intervalCount} interval and ${rankCount} rank questions; make() median ${times[Math.floor(times.length / 2)].toFixed(3)} ms, p99 ${p99.toFixed(2)} ms, max ${times.at(-1)!.toFixed(2)} ms`,
);
if (failures) {
  console.error(`${failures} failures`);
  process.exit(1);
}
console.log("all good");

/* Checks the /trader sequence engine (NumberLogic and the seq.* drills).
 *
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/verify-trader-sequence.mts
 *
 * For 3 seeds × every skill × 400 questions (every level, typed and multiple
 * choice), plus Optiver-style mixed tests:
 *   - the prompt is parsed back into terms, and the engine's own rule, run on
 *     those parsed terms, reproduces every shown term and the marked answer;
 *   - the answer is recomputed independently: a brute-force search over a
 *     family of rules (differences up to 4th order, ratios, ratios that grow,
 *     x -> px + q, steps that cycle with period 2, 3 or 4, two interleaved
 *     series, linear recurrences with small whole coefficients, products,
 *     sums of three, primes), in exact rational arithmetic, must find a rule
 *     with at least one confirming term that gives it, and every rule that
 *     gives something else must be weaker and have under two confirming terms;
 *   - no wrong choice is what any rule with a confirming term gives;
 *   - choices are distinct, the count is right, every "a op b = c" in the
 *     explanation is true, and nothing reads NaN or undefined;
 *   - it reads right: no written fraction that is a whole number (6/6), no
 *     answer that repeats the last term, no rule that collapses into a plain
 *     step or ratio under another skill's name, no stalls or repeats in the
 *     alternating and two-series families, and the series that decides a
 *     two-series answer shows four terms unless it is a constant step;
 *   - every question (odd options and the fallback too) has a kind tag that
 *     matches KIND_TAG, and its `${skill}.${tag}` is named in
 *     _lib/kinds/sequence.ts; each maker always gives the same tag and no two
 *     makers share one; and every named kind turns up. */

import { KIND_TAG, rng } from "../src/app/(trader)/trader/_lib/questions.ts";
import type { Question } from "../src/app/(trader)/trader/_lib/questions.ts";
import { SKILL_IDS, skillsIn } from "../src/app/(trader)/trader/_lib/skills.ts";
import { ENGINES } from "../src/app/(trader)/trader/_lib/engines/index.ts";
import { SEQUENCE_KINDS } from "../src/app/(trader)/trader/_lib/kinds/sequence.ts";
import { makeSequence, sequenceEngine, sequenceQuestion, showTerm } from "../src/app/(trader)/trader/_lib/engines/sequence.ts";
import type { Gen, Term } from "../src/app/(trader)/trader/_lib/engines/sequence.ts";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  if (failures <= 40) console.error("FAIL", msg);
};

// ---------------------------------------------------------------- exact rationals

type Q = { n: bigint; d: bigint };
const babs = (x: bigint) => (x < 0n ? -x : x);
const bgcd = (a: bigint, b: bigint): bigint => {
  a = babs(a);
  b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};
const Q = (n: bigint | number, d: bigint | number = 1n): Q => {
  let N = BigInt(n);
  let D = BigInt(d);
  if (D === 0n) throw new Error("zero denominator");
  if (D < 0n) [N, D] = [-N, -D];
  const g = bgcd(N, D) || 1n;
  return { n: N / g, d: D / g };
};
const ZERO = Q(0);
const qadd = (a: Q, b: Q) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
const qsub = (a: Q, b: Q) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
const qmul = (a: Q, b: Q) => Q(a.n * b.n, a.d * b.d);
const qdiv = (a: Q, b: Q) => Q(a.n * b.d, a.d * b.n);
const qeq = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
const qzero = (a: Q) => a.n === 0n;
const qint = (a: Q) => a.d === 1n;
const qstr = (a: Q) => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);
const qk = (k: number) => Q(k);

// ---------------------------------------------------------------- the rule family

/** A rule that fits: what it gives next, its confirming terms beyond the ones
 * that pin it down, and (`own`) that count for the part that makes the next
 * term. For a plain rule own = conf; for two series or cycling steps it is the
 * next half's or next step's alone, which is what the next term rests on. */
type Alt = { next: Q; conf: number; how: string; own?: number };
const ownOf = (a: Alt) => a.own ?? a.conf;

const diff = (t: Q[]) => t.slice(1).map((x, i) => qsub(x, t[i]));
const constant = (t: Q[]) => t.length > 0 && t.every((x) => qeq(x, t[0]));

const PRIMES: number[] = [];
for (let x = 2; PRIMES.length < 400; x++) if (PRIMES.every((p) => p * p > x || x % p !== 0)) PRIMES.push(x);

const FAMOUS: [string, bigint[]][] = [
  ["squares", Array.from({ length: 400 }, (_, n) => BigInt(n) ** 2n)],
  ["cubes", Array.from({ length: 60 }, (_, n) => BigInt(n) ** 3n)],
  ["triangular", Array.from({ length: 500 }, (_, n) => BigInt((n * (n + 1)) / 2))],
  ["n(n+1)", Array.from({ length: 400 }, (_, n) => BigInt(n * (n + 1)))],
  ["factorials", Array.from({ length: 12 }, (_, n) => { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; return f; })],
];

function primeRun(t: Q[]): number {
  if (!t.every(qint)) return -1;
  const i = PRIMES.indexOf(Number(t[0].n));
  if (i < 0 || i + t.length >= PRIMES.length) return -1;
  return t.every((x, j) => Number(x.n) === PRIMES[i + j]) ? i : -1;
}

function isqrt(x: Q): Q | null {
  if (!qint(x) || x.n < 0n) return null;
  const r = BigInt(Math.round(Math.sqrt(Number(x.n))));
  return r * r === x.n ? Q(r) : null;
}

/** Rules on one run of numbers. */
function plain(t: Q[]): Alt[] {
  const out: Alt[] = [];
  const m = t.length;
  if (m < 2) return out;
  // Polynomial: k-th differences constant.
  const table = [t];
  for (let k = 1; k <= 4 && table[k - 1].length >= 2; k++) {
    table.push(diff(table[k - 1]));
    if (constant(table[k])) {
      let next = ZERO;
      for (const row of table) next = qadd(next, row[row.length - 1]);
      out.push({ next, conf: table[k].length - 1, how: `diff${k}` });
    }
  }
  if (t.every((x) => !qzero(x))) {
    const r = t.slice(1).map((x, i) => qdiv(x, t[i]));
    if (constant(r)) out.push({ next: qmul(t[m - 1], r[0]), conf: m - 2, how: "ratio" });
    if (r.length >= 2) {
      const dr = diff(r);
      if (constant(dr)) out.push({ next: qmul(t[m - 1], qadd(r[r.length - 1], dr[0])), conf: m - 3, how: "ratio+step" });
      if (r.every((x) => !qzero(x))) {
        const rr = r.slice(1).map((x, i) => qdiv(x, r[i]));
        if (constant(rr)) out.push({ next: qmul(t[m - 1], qmul(r[r.length - 1], rr[0])), conf: m - 3, how: "ratio×ratio" });
      }
    }
  }
  // x -> p x + q.
  if (m >= 3 && !qeq(t[0], t[1])) {
    const p = qdiv(qsub(t[2], t[1]), qsub(t[1], t[0]));
    const q = qsub(t[1], qmul(p, t[0]));
    const f = (x: Q) => qadd(qmul(p, x), q);
    if (t.every((x, i) => i === 0 || qeq(x, f(t[i - 1])))) out.push({ next: f(t[m - 1]), conf: m - 3, how: "affine" });
  }
  // t(n) = p t(n-1) + q t(n-2) [+ c], p and q whole in [-6, 6].
  if (m >= 4) {
    for (let p = -6; p <= 6; p++) {
      for (let q = -6; q <= 6; q++) {
        if (p === 0 && q === 0) continue;
        const P = qk(p);
        const R = qk(q);
        const lin = (i: number) => qadd(qmul(P, t[i - 1]), qmul(R, t[i - 2]));
        const c = qsub(t[2], lin(2));
        let ok = true;
        for (let i = 3; i < m && ok; i++) ok = qeq(t[i], qadd(lin(i), c));
        if (!ok) continue;
        const next = qadd(qadd(qmul(P, t[m - 1]), qmul(R, t[m - 2])), c);
        // The plain sum of the two before needs no coefficients found (2, 3, 5, 8 is Fibonacci-like).
        const fib = p === 1 && q === 1 && qzero(c);
        out.push({ next, conf: m - 2 - (fib ? 1 : qzero(c) ? 2 : 3), how: `rec(${p},${q},${qstr(c)})` });
      }
    }
  }
  // Sum of the three before.
  if (m >= 5 && t.every((x, i) => i < 3 || qeq(x, qadd(qadd(t[i - 1], t[i - 2]), t[i - 3])))) {
    out.push({ next: qadd(qadd(t[m - 1], t[m - 2]), t[m - 3]), conf: m - 3, how: "trib" });
  }
  // Product of the two before.
  if (m >= 3 && t.every((x, i) => i < 2 || qeq(x, qmul(t[i - 1], t[i - 2])))) {
    out.push({ next: qmul(t[m - 1], t[m - 2]), conf: m - 2, how: "product" });
  }
  // Primes.
  const i = primeRun(t);
  if (i >= 0) out.push({ next: qk(PRIMES[i + m]), conf: m - 1, how: "primes" });
  // One off the primes (6, 10, 12, 16, 18 = primes less 1).
  for (const c of [-1, 1]) {
    const k = primeRun(t.map((x) => qsub(x, qk(c))));
    if (k >= 0) out.push({ next: qk(PRIMES[k + m] + c), conf: m - 2, how: `primes${c > 0 ? "+" : "−"}1` });
  }
  // Famous numbers in a row: squares, cubes, triangular, n(n + 1), factorials.
  if (t.every(qint)) {
    for (const [name, K] of FAMOUS) {
      for (let s = 0; s + m < K.length; s++) {
        if (t.every((x, j) => x.n === K[s + j])) out.push({ next: Q(K[s + m]), conf: m - 2, how: name });
      }
    }
  }
  const d = diff(t);
  const j = primeRun(d);
  if (j >= 0) out.push({ next: qadd(t[m - 1], qk(PRIMES[j + d.length])), conf: d.length - 1, how: "prime diffs" });
  const roots = t.map(isqrt);
  if (roots.every((x): x is Q => x !== null)) {
    const k = primeRun(roots);
    if (k >= 0) out.push({ next: qk(PRIMES[k + m] ** 2), conf: m - 1, how: "prime squares" });
  }
  return out;
}

/** The step from each term to the next cycles with period P. */
function cycles(t: Q[], P: number): Alt[] {
  const m = t.length;
  if (m - 1 < P + 1) return [];
  const pairs: [Q, Q][][] = Array.from({ length: P }, () => []);
  for (let j = 0; j + 1 < m; j++) pairs[j % P].push([t[j], t[j + 1]]);
  const x = t[m - 1];
  const models = pairs.map((ps) => {
    const n = ps.length;
    const res: Alt[] = [];
    const adds = ps.map(([a, b]) => qsub(b, a));
    if (constant(adds)) res.push({ next: qadd(x, adds[0]), conf: n - 1, how: "add" });
    const muls = ps.every(([a]) => !qzero(a)) ? ps.map(([a, b]) => qdiv(b, a)) : null;
    if (muls && constant(muls)) res.push({ next: qmul(x, muls[0]), conf: n - 1, how: "mul" });
    if (n >= 2) {
      const da = diff(adds);
      if (constant(da)) res.push({ next: qadd(x, qadd(adds[n - 1], da[0])), conf: n - 2, how: "add+step" });
      if (adds.every((a) => !qzero(a))) {
        const ra = adds.slice(1).map((a, i) => qdiv(a, adds[i]));
        if (constant(ra)) res.push({ next: qadd(x, qmul(adds[n - 1], ra[0])), conf: n - 2, how: "add×step" });
      }
      if (muls) {
        const dm = diff(muls);
        if (constant(dm)) res.push({ next: qmul(x, qadd(muls[n - 1], dm[0])), conf: n - 2, how: "mul+step" });
      }
      const k = ps.findIndex(([a]) => !qeq(a, ps[0][0]));
      if (k > 0) {
        const p = qdiv(qsub(ps[k][1], ps[0][1]), qsub(ps[k][0], ps[0][0]));
        const q = qsub(ps[0][1], qmul(p, ps[0][0]));
        if (ps.every(([a, b]) => qeq(b, qadd(qmul(p, a), q)))) res.push({ next: qadd(qmul(p, x), q), conf: n - 2, how: "affine" });
      }
    }
    return res;
  });
  const nc = (m - 1) % P;
  let rest = 0;
  for (let c = 0; c < P; c++) {
    if (c === nc) continue;
    if (models[c].length === 0) return [];
    rest += Math.max(...models[c].map((a) => a.conf));
  }
  return models[nc].map((a) => ({ next: a.next, conf: a.conf + rest, own: a.conf, how: `cycle${P}:${a.how}` }));
}

/** Two series on alternate terms; a term may also be made from the two just before it. */
function interleaved(t: Q[]): Alt[] {
  const m = t.length;
  if (m < 5) return [];
  const models = [0, 1].map((par) => {
    const res = plain(t.filter((_, i) => i % 2 === par)).filter((a) => a.conf >= 0);
    const at: number[] = [];
    for (let n = 2; n < m; n++) if (n % 2 === par) at.push(n);
    if (at.length >= 2) {
      for (let a = -3; a <= 3; a++) {
        for (let b = -3; b <= 3; b++) {
          if (a === 0) continue;
          const f = (n: number) => qadd(qmul(qk(a), t[n - 1]), qmul(qk(b), t[n - 2]));
          if (at.every((n) => qeq(t[n], f(n)))) res.push({ next: f(m), conf: at.length - 2, how: `dep(${a},${b})` });
        }
      }
    }
    return res.filter((x) => x.conf >= 0);
  });
  const np = m % 2;
  if (models[1 - np].length === 0) return [];
  const rest = Math.max(...models[1 - np].map((a) => a.conf));
  return models[np].map((a) => ({ next: a.next, conf: a.conf + rest, own: ownOf(a), how: `inter:${a.how}` }));
}

function family(t: Q[]): Alt[] {
  return [...plain(t), ...cycles(t, 2), ...cycles(t, 3), ...cycles(t, 4), ...interleaved(t)].filter((a) => a.conf >= 0);
}

// ---------------------------------------------------------------- parsing what the player sees

type Shown = { n: bigint; d: bigint; v: Q; text: string };

function parseTerm(text: string): Shown | null {
  const s = text.trim().replace(/−/g, "-");
  const m = /^(-?\d+)(?:\/(\d+))?$/.exec(s);
  if (!m) return null;
  const n = BigInt(m[1]);
  const d = m[2] ? BigInt(m[2]) : 1n;
  if (d === 0n) return null;
  return { n, d, v: Q(n, d), text: text.trim() };
}

function parsePrompt(prompt: string): Shown[] | null {
  const [line, ask] = prompt.split("\n");
  if (ask !== "what comes next?" || !line.endsWith(", …")) return null;
  const parts = line.slice(0, -3).split(", ").map(parseTerm);
  return parts.every((p): p is Shown => p !== null) ? parts : null;
}

/** Every continuation some rule gives: on the values, and for fractions also
 * on the numerators and denominators as written. */
function alternativesOf(shown: Shown[]): Alt[] {
  const out = family(shown.map((s) => s.v));
  if (shown.some((s) => s.d !== 1n)) {
    const nums = family(shown.map((s) => Q(s.n))).filter((a) => a.conf >= 1);
    const dens = family(shown.map((s) => Q(s.d))).filter((a) => a.conf >= 1 && !qzero(a.next));
    for (const a of nums) for (const b of dens) out.push({ next: qdiv(a.next, b.next), conf: a.conf + b.conf, own: Math.min(ownOf(a), ownOf(b)), how: `n:${a.how} d:${b.how}` });
  }
  return out;
}

// ---------------------------------------------------------------- checking the explanation's arithmetic

function evaluate(expr: string): Q | null {
  const toks = expr.replace(/\s+/g, "").match(/\d+|[()+−×÷/²³]/g);
  if (!toks || toks.join("") !== expr.replace(/\s+/g, "")) return null;
  let i = 0;
  const peek = () => toks[i];
  const factor = (): Q => {
    const t = toks[i++];
    let v: Q;
    if (t === "−") return qsub(ZERO, factor());
    if (t === "(") {
      v = sum();
      if (toks[i++] !== ")") throw new Error("paren");
    } else if (/^\d+$/.test(t)) v = Q(BigInt(t));
    else throw new Error(`token ${t}`);
    while (peek() === "²" || peek() === "³") v = toks[i++] === "²" ? qmul(v, v) : qmul(v, qmul(v, v));
    return v;
  };
  const product = (): Q => {
    let v = factor();
    while (peek() === "×" || peek() === "÷" || peek() === "/") {
      const op = toks[i++];
      const w = factor();
      v = op === "×" ? qmul(v, w) : qdiv(v, w);
    }
    return v;
  };
  const sum = (): Q => {
    let v = product();
    while (peek() === "+" || peek() === "−") {
      const op = toks[i++];
      const w = product();
      v = op === "+" ? qadd(v, w) : qsub(v, w);
    }
    return v;
  };
  try {
    const v = sum();
    return i === toks.length ? v : null;
  } catch {
    return null;
  }
}

/** Every "expression = number" in a line of text, checked. Returns how many. */
function checkEquations(text: string, where: string): number {
  let count = 0;
  const allowed = new Set("0123456789/²³()+−×÷ ");
  for (let at = text.indexOf(" = "); at >= 0; at = text.indexOf(" = ", at + 1)) {
    let s = at;
    while (s > 0 && allowed.has(text[s - 1])) s--;
    let lhs = text.slice(s, at).trim();
    while ((lhs.match(/\(/g)?.length ?? 0) > (lhs.match(/\)/g)?.length ?? 0) && lhs.startsWith("(")) lhs = lhs.slice(1).trim();
    const rhsM = /^−?\d+(?:\/\d+)?/.exec(text.slice(at + 3));
    if (!lhs || !rhsM) {
      fail(`${where}: cannot read equation near "${text.slice(Math.max(0, at - 20), at + 15)}"`);
      continue;
    }
    const want = evaluate(rhsM[0]);
    const got = evaluate(lhs);
    count++;
    if (!want || !got || !qeq(want, got)) fail(`${where}: "${lhs} = ${rhsM[0]}" is ${got ? qstr(got) : "unreadable"}`);
  }
  return count;
}

// ---------------------------------------------------------------- kind tags

const seenKinds = new Set<string>();

/** The question's kind, `${skill}.${tag}`: the tag well formed and the kind named. */
function checkTag(q: Question, where: string): string {
  const kind = `${q.skill}.${q.tag}`;
  if (typeof q.tag !== "string" || !KIND_TAG.test(q.tag)) fail(`${where}: bad tag ${JSON.stringify(q.tag)}`);
  else if (!Object.prototype.hasOwnProperty.call(SEQUENCE_KINDS, kind)) fail(`${where}: kind ${kind} is not in SEQUENCE_KINDS`);
  else seenKinds.add(kind);
  return kind;
}

// ---------------------------------------------------------------- one question

const termOf = (s: Shown): Term => ({ n: Number(s.n), d: Number(s.d) });
const qOfTerm = (t: Term) => Q(t.n, t.d);

type Tally = {
  questions: number;
  typed: number;
  equations: number;
  support: Record<number, number>;
  families: Map<string, number>;
  /** Each maker's kind, "seq.arith arith.second" -> "seq.arith.second". */
  kindOf: Map<string, string>;
  worstMs: number;
  strongCompetitors: number;
};

function check(q: Question, gen: Gen | null, want: number, where: string, tally: Tally) {
  tally.questions++;
  const kind = checkTag(q, where);
  if (!gen) return fail(`${where}: fell back to the fixed question`);
  const fam = `${gen.skill} ${gen.family}`;
  tally.families.set(fam, (tally.families.get(fam) ?? 0) + 1);
  const had = tally.kindOf.get(fam);
  if (had === undefined) tally.kindOf.set(fam, kind);
  else if (had !== kind) fail(`${where}: ${fam} tagged both ${had} and ${kind}`);
  if (!SKILL_IDS.has(q.skill) || q.skill !== gen.skill || !q.skill.startsWith("seq.")) fail(`${where}: bad skill ${q.skill}`);
  const all = [q.prompt, q.explain, ...(q.kind === "choice" ? q.choices : [])].join(" | ");
  if (/NaN|undefined|Infinity|null|\[object/.test(all)) fail(`${where}: bad text ${all}`);
  if (/[A-Z]/.test(q.explain[0] ?? "") || !q.explain) fail(`${where}: explain should be lowercase and present: ${q.explain}`);

  const shown = parsePrompt(q.prompt);
  if (!shown) return fail(`${where}: cannot parse prompt ${JSON.stringify(q.prompt)}`);
  const m = shown.length;
  if (m < 5 || m > 8) fail(`${where}: ${m} terms shown`);

  // The marked answer.
  let answer: Shown | null;
  let choices: Shown[] = [];
  if (q.kind === "number") {
    tally.typed++;
    if (want !== 0) fail(`${where}: typed question when ${want} choices were asked for`);
    if (!Number.isSafeInteger(q.answer)) fail(`${where}: typed answer ${q.answer} is not a whole number`);
    answer = parseTerm(String(q.answer).replace("-", "−"));
  } else if (q.kind === "choice") {
    const count = want === 0 ? 4 : want;
    if (q.choices.length !== count) fail(`${where}: ${q.choices.length} choices, wanted ${count}`);
    if (want === 0 && gen.shape === "int") fail(`${where}: whole-number question not typed`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) return fail(`${where}: answer index ${q.answer}`);
    if (new Set(q.choices).size !== q.choices.length) fail(`${where}: repeated choice ${q.choices.join(", ")}`);
    const parsed = q.choices.map(parseTerm);
    if (!parsed.every((p): p is Shown => p !== null)) return fail(`${where}: unreadable choice in ${q.choices.join(", ")}`);
    choices = parsed;
    for (let i = 0; i < choices.length; i++) {
      for (let j = i + 1; j < choices.length; j++) if (qeq(choices[i].v, choices[j].v)) fail(`${where}: choices ${choices[i].text} and ${choices[j].text} are equal`);
    }
    answer = choices[q.answer];
  } else return fail(`${where}: kind ${q.kind}`);
  if (!answer) return fail(`${where}: no answer`);

  // 1. The engine's own rule, run on the terms as the player sees them.
  if (gen.terms.length !== m + 1) fail(`${where}: gen has ${gen.terms.length} terms for ${m} shown`);
  const seen = [...shown, answer].map(termOf);
  for (let k = gen.seeds; k <= m; k++) {
    const made = gen.rule(k, seen.slice(0, k));
    const ok = gen.shape === "raw" ? made.n === seen[k].n && made.d === seen[k].d : qeq(qOfTerm(made), qOfTerm(seen[k]));
    if (!ok) fail(`${where}: rule gives ${made.n}/${made.d} for term ${k}, shown ${seen[k].n}/${seen[k].d} (${q.prompt.split("\n")[0]})`);
  }
  if (showTerm(gen.terms[m], gen.shape) !== answer.text) fail(`${where}: marked ${answer.text}, rule's answer ${showTerm(gen.terms[m], gen.shape)}`);
  for (let k = 0; k < m; k++) if (showTerm(gen.terms[k], gen.shape) !== shown[k].text) fail(`${where}: term ${k} shown ${shown[k].text}`);

  // 2. Independently: the brute-force family must find the answer, and only it.
  const alts = alternativesOf(shown);
  // Only rules whose deciding part is itself confirmed weigh on which answer is right.
  const strong = alts.filter((a) => ownOf(a) >= 1);
  let support = 0;
  for (const a of strong) if (qeq(a.next, answer.v)) support = Math.max(support, a.conf);
  tally.support[Math.min(support, 6)] = (tally.support[Math.min(support, 6)] ?? 0) + 1;
  const line = q.prompt.split("\n")[0];
  if (support < 1) fail(`${where}: no rule in the family gives ${answer.text} for ${line} (${gen.family})`);
  for (const a of strong) {
    if (qeq(a.next, answer.v)) continue;
    if (a.conf >= 2 || a.conf >= support) {
      fail(`${where}: ${line} → ${answer.text} (support ${support}), but ${a.how} gives ${qstr(a.next)} with ${a.conf} (${gen.family})`);
      tally.strongCompetitors++;
      break;
    }
  }

  // 3. No wrong choice is what a fitting rule gives.
  const positive = shown.every((s) => s.v.n > 0n) && answer.v.n > 0n;
  for (const c of choices) {
    if (c === answer) continue;
    const hit = alts.find((a) => a.conf >= 1 && qeq(a.next, c.v));
    if (hit) fail(`${where}: wrong choice ${c.text} for ${line} is what ${hit.how} gives (conf ${hit.conf})`);
    if (positive && c.v.n <= 0n) fail(`${where}: non-positive choice ${c.text} among positive terms`);
    if (gen.shape === "int" && c.d !== 1n) fail(`${where}: fraction choice ${c.text} for whole numbers`);
  }

  // 4. How it reads: no written fraction that is a whole number (6/6) among
  // written fractions, no answer that repeats the last term, no rule that is
  // really a plain step or ratio under another skill's name, and the series
  // that decides a two-series answer is confirmed (four terms unless it is a
  // constant step: 1, 2, 4 could go on 7 or 8).
  if (gen.shape === "raw") for (const s of [...shown, ...choices]) if (s.d !== 1n && s.n % s.d === 0n) fail(`${where}: written fraction ${s.text} is a whole number in ${line}`);
  if (qeq(answer.v, shown[m - 1].v)) fail(`${where}: the answer repeats the last term in ${line}`);
  const vals = [...shown.map((s) => s.v), answer.v];
  if (gen.skill !== "seq.arith" && gen.skill !== "seq.frac" && constant(diff(vals))) fail(`${where}: ${line} is a constant step, tagged ${gen.skill}`);
  if (gen.skill !== "seq.geom" && gen.skill !== "seq.frac" && vals.every((v) => !qzero(v)) && constant(vals.slice(1).map((v, i) => qdiv(v, vals[i])))) {
    fail(`${where}: ${line} is a constant ratio, tagged ${gen.skill}`);
  }
  if (gen.family === "inter.two") {
    const half = shown.filter((_, i) => i % 2 === m % 2).map((s) => s.v);
    if (half.length < 4 && !constant(diff(half))) fail(`${where}: the deciding series of ${line} has only ${half.length} terms`);
  }
  if (["alt.two", "alt.growing", "alt.three", "inter.two"].includes(gen.family) && new Set(vals.map(qstr)).size < vals.length - 1) fail(`${where}: ${line} repeats numbers`);
  if (gen.family === "inter.two" && vals.some((v, k) => (k >= 1 && qeq(v, vals[k - 1])) || (k >= 2 && qeq(v, vals[k - 2])))) fail(`${where}: ${line} stands still`);

  // 5. The explanation names the answer and its arithmetic is right.
  if (!q.explain.includes(answer.text)) fail(`${where}: explain does not name ${answer.text}: ${q.explain}`);
  tally.equations += checkEquations(q.explain, where);
}

// ---------------------------------------------------------------- run

const SEEDS = [1, 2026, 777777];
const PER = 400;
const skills = skillsIn("seq").map((s) => s.id);
if (JSON.stringify([...sequenceEngine.skills].sort()) !== JSON.stringify([...skills].sort())) fail(`engine skills ${sequenceEngine.skills.join(",")} != ${skills.join(",")}`);
if (ENGINES.sequence !== sequenceEngine) fail("ENGINES.sequence is not this engine");

const tally: Tally = { questions: 0, typed: 0, equations: 0, support: {}, families: new Map(), kindOf: new Map(), worstMs: 0, strongCompetitors: 0 };
const timeOf = (f: () => void) => {
  const t0 = performance.now();
  f();
  return performance.now() - t0;
};

const bySkill = new Map<string, number>();
for (const seed of SEEDS) {
  for (const skill of skills) {
    const r = rng(seed * 1000 + skills.indexOf(skill));
    for (let i = 0; i < PER; i++) {
      const level = ((i % 3) + 1) as 1 | 2 | 3;
      const choices = [5, 0, 4][Math.floor(i / 3) % 3];
      let made!: ReturnType<typeof sequenceQuestion>;
      const ms = timeOf(() => (made = sequenceQuestion(r, i, { skills: [skill], level, choices })));
      tally.worstMs = Math.max(tally.worstMs, ms);
      check(made.q, made.gen, choices, `seed ${seed} ${skill} L${level} #${i}`, tally);
      if (made.q.skill !== skill) fail(`asked for ${skill}, got ${made.q.skill}`);
      bySkill.set(skill, (bySkill.get(skill) ?? 0) + 1);
    }
  }
  // An Optiver NumberLogic test: mixed skills, 5 choices.
  const r = rng(seed);
  const mix = new Map<string, number>();
  for (let i = 0; i < PER; i++) {
    let made!: ReturnType<typeof sequenceQuestion>;
    const ms = timeOf(() => (made = sequenceQuestion(r, i, { style: "optiver", choices: 5 })));
    tally.worstMs = Math.max(tally.worstMs, ms);
    check(made.q, made.gen, 5, `seed ${seed} optiver #${i}`, tally);
    mix.set(made.q.skill, (mix.get(made.q.skill) ?? 0) + 1);
  }
  if (mix.size !== skills.length) fail(`optiver mix covers only ${[...mix.keys()].join(", ")}`);
}

// Every maker turns up, and no skill or level ever runs out of tries.
const FAMILIES = [
  "seq.arith arith.const", "seq.arith arith.second", "seq.arith arith.geomdiff", "seq.arith arith.third",
  "seq.geom geom.const", "seq.geom geom.alt", "seq.geom geom.growing", "seq.geom geom.affine",
  "seq.alt alt.two", "seq.alt alt.growing", "seq.alt alt.three",
  "seq.inter inter.two", "seq.inter inter.dep",
  "seq.rec rec.fib", "seq.rec rec.linear", "seq.rec rec.shift", "seq.rec rec.product",
  "seq.frac frac.simple", "seq.frac frac.valuestep", "seq.frac frac.mixed", "seq.frac frac.valuegeom", "seq.frac frac.interleaved", "seq.frac frac.named",
  "seq.poly poly.squares", "seq.poly poly.closed", "seq.poly poly.primes", "seq.poly poly.primediff", "seq.poly poly.squarediff", "seq.poly poly.primesq",
];
for (const f of FAMILIES) if (!tally.families.has(f)) fail(`family ${f} never made a question`);
for (const f of tally.families.keys()) if (!FAMILIES.includes(f)) fail(`unexpected family ${f}`);
// One kind per maker, and every named kind is one a question carried.
{
  const byKind = new Map<string, string>();
  for (const [fam, kind] of tally.kindOf) {
    if (byKind.has(kind)) fail(`makers ${byKind.get(kind)} and ${fam} share the kind ${kind}`);
    byKind.set(kind, fam);
  }
  for (const kind of Object.keys(SEQUENCE_KINDS)) if (!seenKinds.has(kind)) fail(`kind ${kind} is named but no question carried it`);
}
for (const skill of skills) {
  for (const level of [1, 2, 3] as const) {
    const r = rng(31 * level + skills.indexOf(skill));
    for (let i = 0; i < 300; i++) if (!makeSequence(r, skill as Parameters<typeof makeSequence>[1], level, 5)) fail(`${skill} L${level} ran out of tries`);
  }
}

// Same seed, same test.
{
  const a = Array.from({ length: 30 }, (_, i) => sequenceEngine.make(rng(5), i, { style: "optiver", choices: 5 }));
  const b = Array.from({ length: 30 }, (_, i) => sequenceEngine.make(rng(5), i, { style: "optiver", choices: 5 }));
  if (JSON.stringify(a) !== JSON.stringify(b)) fail("not deterministic for a seed");
}

// Odd options never throw and still make a sensible question.
{
  const odd = [
    {},
    { choices: 1 },
    { choices: 99 },
    { choices: Number.NaN },
    { choices: -3 },
    { level: 7 as unknown as 1 },
    { skills: ["bogus"] },
    { skills: ["math.add", "seq.frac"], choices: 0 },
    { style: "nope", level: 1 as const },
  ];
  const r = rng(99);
  for (const o of odd) {
    for (let i = 0; i < 40; i++) {
      try {
        const q = sequenceEngine.make(r, i, o);
        checkTag(q, `options ${JSON.stringify(o)}`);
        if (!q.prompt || !q.explain) fail(`options ${JSON.stringify(o)}: empty question`);
        if (q.kind === "choice" && (q.choices.length < 2 || q.answer < 0 || q.answer >= q.choices.length)) fail(`options ${JSON.stringify(o)}: bad choices`);
      } catch (e) {
        fail(`options ${JSON.stringify(o)} threw ${e}`);
      }
    }
  }
}

console.log(`${tally.questions} questions (${tally.typed} typed), ${tally.equations} explanation equations checked, slowest ${tally.worstMs.toFixed(2)} ms`);
console.log(`support for the answer (confirming terms beyond the rule's own): ${Object.entries(tally.support).map(([k, v]) => `${k === "6" ? "6+" : k}: ${v}`).join(", ")}`);
console.log(`families (${seenKinds.size} of ${Object.keys(SEQUENCE_KINDS).length} kinds seen):`);
for (const [k, v] of [...tally.families.entries()].sort()) console.log(`  ${k.padEnd(28)} ${String(v).padStart(4)}  ${tally.kindOf.get(k)}`);
if (failures > 0) {
  console.error(`${failures} failures`);
  process.exit(1);
}
console.log("ok");

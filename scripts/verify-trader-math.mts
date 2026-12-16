/* Checks every kind of question the /trader math engine makes, by reading the
 * prompt back with a parser of its own (exact fractions, in BigInt) and never
 * the engine's own numbers:
 *
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/verify-trader-math.mts
 *
 * For 3 seeds × every style × every skill (and no filter) × every level × typed,
 * 4 and 5 choices × 300 questions, each question must:
 * - have exactly one "?" and one "=", in plain unicode (−, ×, ÷), nothing else;
 * - be tagged with the skill the rule in engines/math.ts gives, and one the
 *   drill asked for;
 * - carry a kind tag (KIND_TAG) whose "skill.tag" is named in kinds/math.ts,
 *   and over all of them, every kind named there comes up;
 * - multiple choice: the marked choice makes the equation true, exactly; no
 *   other choice does, nor fits the prompt read strictly left to right (a/b
 *   as a ÷ b, which is why a fraction that divides is in brackets); choices
 *   are distinct, written cleanly (0.305, 3/4 in lowest terms), alike in
 *   kind, within reach of the answer, and for a decimal sum or difference not
 *   out of range at a glance (0.096 for 0.5 + 0.46);
 * - typed: the answer, written out (as a fraction if its decimal never ends),
 *   makes the equation true exactly;
 * - over all of them, the answer is as often the smallest choice as the
 *   biggest, and so on between;
 * - explain: every "x = y = z" written in it is true;
 * - be made in under 5 ms.
 * Exits 1 on any failure. */

import { performance } from "node:perf_hooks";
import { MATH_SKILLS, MATH_STYLES, mathDebug, mathEngine } from "../src/app/(trader)/trader/_lib/engines/math.ts";
import { MATH_KINDS } from "../src/app/(trader)/trader/_lib/kinds/math.ts";
import { grade, KIND_TAG, rng, type EngineOptions, type Question } from "../src/app/(trader)/trader/_lib/questions.ts";
import { SKILL_IDS } from "../src/app/(trader)/trader/_lib/skills.ts";

let failures = 0;
const failed: Record<string, number> = {};
function fail(kind: string, msg: string) {
  failures++;
  failed[kind] = (failed[kind] ?? 0) + 1;
  if (failed[kind] <= 5) console.error(`FAIL [${kind}] ${msg}`);
}

// ---------------------------------------------------------------- exact numbers

type Q = { n: bigint; d: bigint };
const babs = (x: bigint) => (x < 0n ? -x : x);
function bgcd(a: bigint, b: bigint): bigint {
  a = babs(a);
  b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
function q(n: bigint, d = 1n): Q {
  if (d === 0n) throw new Error("divide by zero");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = bgcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}
const qadd = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d);
const qsub = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d);
const qmul = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d);
const qdiv = (a: Q, b: Q) => (b.n === 0n ? null : q(a.n * b.d, a.d * b.n));
const qeq = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
const qnum = (a: Q) => Number(a.n) / Number(a.d);
function isqrt(x: bigint): bigint | null {
  if (x < 0n) return null;
  if (x < 2n) return x;
  let y = BigInt(Math.floor(Math.sqrt(Number(x))));
  while (y * y > x) y--;
  while ((y + 1n) * (y + 1n) <= x) y++;
  return y * y === x ? y : null;
}
function qsqrt(a: Q): Q | null {
  const n = isqrt(a.n);
  const d = isqrt(a.d);
  return n === null || d === null ? null : q(n, d);
}
function qpow(a: Q, e: number): Q {
  let out = q(1n);
  for (let i = 0; i < e; i++) out = qmul(out, a);
  return out;
}

/** "12", "0.305", "3/4", "15%". */
function literal(s: string): Q | null {
  const m = /^(\d+)(?:\.(\d+))?(?:\/(\d+))?(%)?$/.exec(s);
  if (!m) return null;
  const [, whole, frac, den, pct] = m;
  if (frac !== undefined && den !== undefined) return null;
  let v = q(BigInt(whole + (frac ?? "")), 10n ** BigInt(frac?.length ?? 0));
  if (den !== undefined) {
    if (BigInt(den) === 0n) return null;
    v = q(v.n, BigInt(den));
  }
  return pct ? qmul(v, q(1n, 100n)) : v;
}

// ---------------------------------------------------------------- parser

const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
type Tok = { t: "num"; v: Q } | { t: "op"; v: string } | { t: "sup"; v: number };

function tokenize(s: string): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === " ") {
      i++;
      continue;
    }
    const m = /^\d+(?:\.\d+)?(?:\/\d+)?%?/.exec(s.slice(i));
    if (m) {
      const v = literal(m[0]);
      if (!v) return null;
      out.push({ t: "num", v });
      i += m[0].length;
      continue;
    }
    if ("+−×÷()√".includes(ch)) {
      out.push({ t: "op", v: ch });
      i++;
      continue;
    }
    if (s.startsWith("of", i)) {
      out.push({ t: "op", v: "of" });
      i += 2;
      continue;
    }
    if (SUPS.includes(ch)) {
      let j = i;
      while (j < s.length && SUPS.includes(s[j])) j++;
      out.push({ t: "sup", v: Number([...s.slice(i, j)].map((c) => SUPS.indexOf(c)).join("")) });
      i = j;
      continue;
    }
    return null;
  }
  return out;
}

/** The value of an expression: + − below × ÷ "of", then √ and powers. */
function evaluate(s: string): Q | null {
  const toks = tokenize(s);
  if (!toks || !toks.length) return null;
  let i = 0;
  const isOp = (...ops: string[]) => {
    const t = toks[i];
    return t !== undefined && t.t === "op" && ops.includes(t.v);
  };
  function atom(): Q | null {
    const t = toks[i];
    if (!t) return null;
    if (t.t === "num") {
      i++;
      return t.v;
    }
    if (isOp("(")) {
      i++;
      const v = expr();
      if (!v || !isOp(")")) return null;
      i++;
      return v;
    }
    return null;
  }
  function post(): Q | null {
    let v = atom();
    while (v) {
      const t = toks[i];
      if (!t || t.t !== "sup") break;
      i++;
      v = qpow(v, t.v);
    }
    return v;
  }
  function unary(): Q | null {
    if (isOp("√")) {
      i++;
      const v = unary();
      return v ? qsqrt(v) : null;
    }
    return post();
  }
  function term(): Q | null {
    let v = unary();
    while (v && isOp("×", "÷", "of")) {
      const op = (toks[i++] as { v: string }).v;
      const w = unary();
      if (!w) return null;
      v = op === "÷" ? qdiv(v, w) : qmul(v, w);
    }
    return v;
  }
  function expr(): Q | null {
    let v = term();
    while (v && isOp("+", "−")) {
      const op = (toks[i++] as { v: string }).v;
      const w = term();
      if (!w) return null;
      v = op === "+" ? qadd(v, w) : qsub(v, w);
    }
    return v;
  }
  const v = expr();
  return v && i === toks.length ? v : null;
}

/** Whether the prompt is true with `fill` in place of "?"; null if it cannot be read. */
function holds(prompt: string, fill: string): boolean | null {
  const sides = prompt.replace("?", fill).split("=");
  if (sides.length !== 2) return null;
  const l = evaluate(sides[0]);
  const r = evaluate(sides[1]);
  return l && r ? qeq(l, r) : null;
}

const OPS: Record<string, string> = { "+": "math.add", "−": "math.sub", "×": "math.mul", "÷": "math.div" };

/** The tag rule, as engines/math.ts states it, judged on the prompt with its answer in. */
function expectedSkill(prompt: string, fill: string): string {
  const full = prompt.replace("?", fill);
  const nums = full.match(/\d+(?:\.\d+)?(?:\/\d+)?/g) ?? [];
  if (nums.some((t) => t.includes("/"))) return "math.frac";
  if (nums.some((t) => t.includes("."))) return "math.dec";
  if (full.includes("%")) return "math.pct";
  if (/[√⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(full) || /^(\S+) × \1 = /.test(full)) return "math.sq";
  const prod = /^(\d+) × (\d+) = \d+$/.exec(full);
  if (prod && Number(prod[1]) >= 11 && Number(prod[2]) >= 11) return "math.big";
  if (prompt.indexOf("?") < prompt.indexOf("=")) return "math.missing";
  const op = /^\d+ ([+−×÷]) \d+ = \d+$/.exec(full)?.[1];
  return op ? OPS[op] : "unknown";
}

const CANON_DEC = /^(0|[1-9]\d*)(\.\d*[1-9])?$/;
function canonical(s: string): boolean {
  if (CANON_DEC.test(s)) return true;
  const m = /^([1-9]\d*)\/([1-9]\d*)$/.exec(s);
  return !!m && BigInt(m[2]) > 1n && bgcd(BigInt(m[1]), BigInt(m[2])) === 1n;
}

const RUN = /(?:\d+(?:\.\d+)?(?:\/\d+)?%?|[√⁰¹²³⁴⁵⁶⁷⁸⁹+−×÷()=]|\bof\b| )+/g;
let chains = 0;
/** Every "a = b = c" in an explanation must be true. */
function checkExplain(where: string, text: string) {
  for (const [run] of text.matchAll(RUN)) {
    if (!run.includes("=")) continue;
    const sides = run.split("=").map((s) => s.trim());
    if (sides[0] === "") sides.shift();
    if (sides.at(-1) === "") sides.pop();
    const vals: Q[] = [];
    for (const side of sides) {
      const v = evaluate(side);
      if (!v) {
        fail("explain-unreadable", `${where}: "${side}" in "${text}"`);
        return;
      }
      vals.push(v);
    }
    if (vals.length < 2) continue;
    chains++;
    if (!vals.every((v) => qeq(v, vals[0]))) fail("explain-wrong", `${where}: "${run.trim()}" in "${text}"`);
  }
}

// ---------------------------------------------------------------- one question

const PROMPT_CHARS = /^[\d .\/%?=+−×÷√⁰¹²³⁴⁵⁶⁷⁸⁹()of]+$/;
let checked = 0;
const bySkill: Record<string, number> = {};
/** How often each "skill.tag" came up. */
const byKind: Record<string, number> = {};
const positions: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
/** Where the answer ranks by size among 4 choices, smallest first, by skill. */
const ranks: Record<string, number[]> = {};
let choiceQs = 0;

function check(question: Question, options: EngineOptions, where: string) {
  checked++;
  const qq = question;
  bySkill[qq.skill] = (bySkill[qq.skill] ?? 0) + 1;
  const at = `${where} "${qq.prompt}"`;
  if (!SKILL_IDS.has(qq.skill) || !(MATH_SKILLS as readonly string[]).includes(qq.skill)) fail("skill-unknown", `${at}: ${qq.skill}`);
  const asked = (options.skills ?? []).filter((s) => (MATH_SKILLS as readonly string[]).includes(s));
  if (asked.length && !asked.includes(qq.skill)) fail("skill-not-asked", `${at}: ${qq.skill} not in ${asked}`);
  const kind = `${qq.skill}.${qq.tag}`;
  if (typeof qq.tag !== "string" || !KIND_TAG.test(qq.tag)) fail("tag-format", `${at}: tag ${JSON.stringify(qq.tag)}`);
  else if (!Object.hasOwn(MATH_KINDS, kind)) fail("tag-unnamed", `${at}: ${kind} is not in kinds/math.ts`);
  else byKind[kind] = (byKind[kind] ?? 0) + 1;
  if ((qq.prompt.match(/\?/g) ?? []).length !== 1) fail("prompt-holes", at);
  if ((qq.prompt.match(/=/g) ?? []).length !== 1) fail("prompt-equals", at);
  if (!PROMPT_CHARS.test(qq.prompt) || /NaN|undefined|Infinity|e\+|-/.test(qq.prompt)) fail("prompt-chars", at);
  if (!qq.explain || /NaN|undefined|Infinity|e\+|e-\d/.test(qq.explain) || /^[A-Z]/.test(qq.explain)) fail("explain-text", `${at}: ${qq.explain}`);
  checkExplain(at, qq.explain);

  if (qq.kind === "choice") {
    choiceQs++;
    const n = qq.choices.length;
    const want = options.choices === 0 ? 4 : (options.choices ?? 4);
    if (n !== want) fail("choice-count", `${at}: ${n} choices, wanted ${want}`);
    if (!Number.isInteger(qq.answer) || qq.answer < 0 || qq.answer >= n) {
      fail("answer-index", `${at}: ${qq.answer}`);
      return;
    }
    positions[qq.answer]++;
    if (new Set(qq.choices).size !== n) fail("choices-distinct", `${at}: ${qq.choices}`);
    const vals = qq.choices.map(literal);
    for (let i = 0; i < n; i++) {
      const c = qq.choices[i];
      if (!canonical(c) || !vals[i]) fail("choice-format", `${at}: "${c}"`);
      for (let j = 0; j < i; j++) if (vals[i] && vals[j] && qeq(vals[i]!, vals[j]!)) fail("choices-equal", `${at}: ${c} = ${qq.choices[j]}`);
    }
    const right = qq.choices[qq.answer];
    const ok = holds(qq.prompt, right);
    if (ok === null) fail("unreadable", `${at} with ${right}`);
    else if (!ok) fail("key-wrong", `${at}: marked ${right} of ${qq.choices}`);
    qq.choices.forEach((c, i) => {
      if (i !== qq.answer && holds(qq.prompt, c) === true) fail("two-right", `${at}: ${c} is right too (marked ${right})`);
    });
    const skill = expectedSkill(qq.prompt, right);
    if (skill !== qq.skill) fail("skill-rule", `${at} = ${right}: tagged ${qq.skill}, rule says ${skill}`);
    // Alike in kind and within reach of the answer.
    const frac = right.includes("/");
    const rv = vals[qq.answer];
    qq.choices.forEach((c, i) => {
      if (c.includes("/") !== frac) fail("choice-kind", `${at}: ${c} beside ${right}`);
      const v = vals[i];
      if (rv && v) {
        const ratio = qnum(v) / qnum(rv);
        if (!(ratio > 0.0099 && ratio < 101)) fail("choice-far", `${at}: ${c} beside ${right}`);
      }
    });
    if (grade(qq, { kind: "choice", index: qq.answer }).right !== true) fail("grade", at);
    // Read strictly left to right, "1/3 ÷ 1/4" is 1/12: no choice may fit that reading.
    if (qq.prompt.includes("÷") && /\d\/\d/.test(qq.prompt)) {
      const strict = qq.prompt.replace(/(\d+)\/(\d+)/g, "$1 ÷ $2");
      qq.choices.forEach((c, i) => {
        if (i !== qq.answer && holds(strict, c) === true) fail("two-readings", `${at}: ${c} fits "${strict}"`);
      });
    }
    // A decimal sum or difference: every choice in the range the answer must be in.
    const sum = /^([\d.?]+) ([+−]) ([\d.?]+) = ([\d.?]+)$/.exec(qq.prompt);
    if (sum && qq.prompt.includes(".")) {
      const [, A, op, B, C] = sum;
      const at0 = (t: string) => (t === "?" ? null : qnum(literal(t)!));
      const [a, b, c] = [at0(A), at0(B), at0(C)];
      qq.choices.forEach((ch, i) => {
        const x = qnum(vals[i] ?? q(0n));
        const ok =
          c === null
            ? op === "+"
              ? x > Math.max(a!, b!) && x < 2 * Math.max(a!, b!)
              : x < a!
            : op === "+"
              ? x < c
              : a === null
                ? x > Math.max(b!, c)
                : x < a;
        if (!ok) fail("out-at-a-glance", `${at}: ${ch} of ${qq.choices}`);
      });
    }
    if (n === 4 && vals.every(Boolean)) {
      const rank = vals.filter((v) => qnum(v!) < qnum(vals[qq.answer]!)).length;
      (ranks[qq.skill] ??= [0, 0, 0, 0])[rank]++;
    }
    if (grade(qq, { kind: "choice", index: (qq.answer + 1) % n }).right !== false) fail("grade", at);
  } else if (qq.kind === "number") {
    if (options.choices !== 0) fail("typed-unasked", at);
    // As typed: the decimal, or n/d (smallest d) if the decimal never ends.
    let s = String(qq.answer);
    const exactDec = CANON_DEC.test(s) && (s.split(".")[1]?.length ?? 0) <= 9;
    if (!exactDec) {
      s = "";
      for (let d = 2; d <= 5000 && !s; d++) {
        const top = Math.round(qq.answer * d);
        if (top > 0 && top / d === qq.answer) s = `${top}/${d}`;
      }
    }
    if (!Number.isFinite(qq.answer) || !s) {
      fail("typed-format", `${at}: ${qq.answer}`);
      return;
    }
    const ok = holds(qq.prompt, s);
    if (ok === null) fail("unreadable", `${at} with ${s}`);
    else if (!ok) fail("key-wrong", `${at}: typed answer ${s}`);
    if (qq.tolerance !== undefined) fail("typed-tolerance", at);
    const skill = expectedSkill(qq.prompt, s);
    if (skill !== qq.skill) fail("skill-rule", `${at} = ${s}: tagged ${qq.skill}, rule says ${skill}`);
    // As the answer box reads it: "1/6" is 1 ÷ 6.
    const typed = s.includes("/") ? Number(s.split("/")[0]) / Number(s.split("/")[1]) : Number(s);
    if (grade(qq, { kind: "number", value: typed }).right !== true) fail("grade", at);
    if (s.includes("/")) {
      const [top, d] = s.split("/").map(Number);
      if (grade(qq, { kind: "number", value: (top + 1) / d }).right !== false) fail("grade", `${at}: off by one counted right`);
      // Rounded to 4 places is not the answer.
      if (grade(qq, { kind: "number", value: Math.round(qq.answer * 1e4) / 1e4 }).right !== false) fail("grade", `${at}: 4 places counted right`);
    } else {
      const places = s.split(".")[1]?.length ?? 0;
      if (grade(qq, { kind: "number", value: qq.answer + 10 ** -places }).right !== false) fail("grade", `${at}: off by one counted right`);
    }
  } else {
    fail("kind", `${at}: ${(qq as Question).kind}`);
  }
}

// ---------------------------------------------------------------- the run

const seedOf = (...xs: number[]) => xs.reduce((h, x) => (Math.imul(h ^ x, 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x12345);
const timeOf = (seed: number, options: EngineOptions) => {
  let best = Infinity;
  for (let k = 0; k < 3; k++) {
    const r = rng(seed);
    const t0 = performance.now();
    mathEngine.make(r, 0, options);
    best = Math.min(best, performance.now() - t0);
  }
  return best;
};

// Warm up, so the first calls' compiling is not counted as slowness.
for (let i = 0; i < 3000; i++) mathEngine.make(rng(i), i, { style: "optiver" });

const STYLES = Object.keys(MATH_STYLES);
const SKILL_SETS: (string[] | undefined)[] = [undefined, ...MATH_SKILLS.map((s) => [s])];
const MODES = [4, 0, 5];
const PER = 300;
let slowest = 0;
let slowCalls = 0;
const times: number[] = [];
const started = performance.now();
for (let seed = 1; seed <= 3; seed++) {
  for (const [si, style] of STYLES.entries()) {
    for (const [ki, skills] of SKILL_SETS.entries()) {
      for (const level of [1, 2, 3] as const) {
        for (const choices of MODES) {
          const options: EngineOptions = { style, level, choices, ...(skills ? { skills } : {}) };
          const where = `[${style} ${skills?.[0] ?? "all"} L${level} c${choices} seed ${seed}]`;
          for (let i = 0; i < PER; i++) {
            const s = seedOf(seed, si, ki, level, choices, i);
            const t0 = performance.now();
            const question = mathEngine.make(rng(s), i, options);
            const ms = performance.now() - t0;
            times.push(ms);
            if (ms > 5) {
              const again = timeOf(s, options);
              if (again > 5) slowCalls++;
              slowest = Math.max(slowest, again);
            } else slowest = Math.max(slowest, ms);
            check(question, options, where);
          }
        }
      }
    }
  }
}
if (slowCalls) fail("slow", `${slowCalls} calls over 5 ms (slowest ${slowest.toFixed(2)} ms)`);

// A real test shares one random source across its questions: run the firm
// drills that way, and check the mix comes out near what each style says.
for (const style of STYLES) {
  const r = rng(seedOf(99, STYLES.indexOf(style)));
  const counts: Record<string, number> = {};
  const N = 4000;
  for (let i = 0; i < N; i++) {
    // 50 tests of 80, one after another on the same random source.
    const question = mathEngine.make(r, i % 80, { style, choices: 4 });
    check(question, { style, choices: 4 }, `[${style} shared rng]`);
    counts[question.skill] = (counts[question.skill] ?? 0) + 1;
  }
  const mix = MATH_STYLES[style].mix;
  const total = Object.values(mix).reduce((s, w) => s + (w ?? 0), 0);
  for (const skill of MATH_SKILLS) {
    const expect = ((mix[skill] ?? 0) / total) * N;
    const got = counts[skill] ?? 0;
    if (expect === 0 ? got > 0 : Math.abs(got - expect) > 5 * Math.sqrt(expect) + 10) {
      fail("mix", `${style}: ${skill} came up ${got} times in ${N}, expected about ${expect.toFixed(0)}`);
    }
  }
}

// A test must not ask the same question twice: whole firm tests, and every
// focus drill (12 questions) at every level, typed and multiple choice.
const runs: [EngineOptions, number][] = [
  ...STYLES.map((style) => [{ style, choices: 4 }, 80] as [EngineOptions, number]),
  ...MATH_SKILLS.flatMap((skill) =>
    ([1, 2, 3] as const).flatMap((level) => [0, 4].map((choices) => [{ skills: [skill], level, choices }, 12] as [EngineOptions, number])),
  ),
];
for (const [options, length] of runs) {
  let repeats = 0;
  for (let t = 0; t < 200; t++) {
    const r = rng(seedOf(31, t, runs.findIndex(([o]) => o === options)));
    const prompts = new Set<string>();
    for (let i = 0; i < length; i++) {
      const question = mathEngine.make(r, i, options);
      check(question, options, `[repeat run ${JSON.stringify(options)}]`);
      if (prompts.has(question.prompt)) repeats++;
      prompts.add(question.prompt);
    }
  }
  if (repeats) fail("repeats", `${JSON.stringify(options)}: ${repeats} repeated questions in 200 tests of ${length}`);
}

// Options it was never meant to get must still make a sound question.
const odd: EngineOptions[] = [
  {},
  { choices: 1 },
  { choices: 2 },
  { choices: 8 },
  { choices: 9 },
  { choices: -3 },
  { choices: Number.NaN },
  { level: 7 as 1 },
  { skills: [] },
  { skills: ["prob.ev"] },
  { skills: ["math.frac", "nope"] },
  { style: "nope" },
  { style: "toString" },
  { style: "__proto__" },
  { skills: ["math.big"], style: "maven", choices: 0 },
  { skills: ["math.frac"], choices: 0, level: 1 },
];
for (const options of odd) {
  for (let i = 0; i < 400; i++) {
    let question: Question;
    try {
      question = mathEngine.make(rng(seedOf(7, i, odd.indexOf(options))), i, options);
    } catch (e) {
      fail("threw", `${JSON.stringify(options)}: ${e}`);
      continue;
    }
    const n = typeof options.choices === "number" && Number.isFinite(options.choices) && options.choices !== 0
      ? Math.min(8, Math.max(2, Math.round(options.choices)))
      : options.choices === 0
        ? 0
        : 4;
    check(question, { ...options, choices: n }, `[odd ${JSON.stringify(options)}]`);
  }
}

if (mathDebug.fallbacks) fail("fallback", `${mathDebug.fallbacks} questions fell back to the stock one`);

// Every kind the stats can name is one the engine makes, and named plainly.
for (const [kind, name] of Object.entries(MATH_KINDS)) {
  if (!byKind[kind]) fail("kind-unseen", `${kind} never came up`);
  if (!name || name.length > 40 || name !== name.toLowerCase()) fail("kind-name", `${kind}: "${name}"`);
}

// Nor where it ranks by size: no skill's answer may be mostly the middle one,
// or never the biggest.
for (const [skill, counts] of Object.entries(ranks)) {
  const total = counts.reduce((s, x) => s + x, 0);
  if (total > 400 && counts.some((x) => x / total < 0.15 || x / total > 0.35)) fail("ranks", `${skill}: answer ranks ${counts}`);
}

// Where the right answer sits should not be guessable.
const fours = positions.slice(0, 4);
const sum4 = fours.reduce((s, x) => s + x, 0);
if (fours.some((x) => x / sum4 < 0.2 || x / sum4 > 0.3)) fail("positions", `answer positions ${fours}`);

const secs = ((performance.now() - started) / 1000).toFixed(1);
console.log(`checked ${checked} questions (${choiceQs} multiple choice) in ${secs} s`);
console.log(`by skill: ${MATH_SKILLS.map((s) => `${s.slice(5)} ${bySkill[s] ?? 0}`).join(", ")}`);
console.log(`explanations: ${chains} equations checked`);
const rarest = Object.entries(byKind).sort((x, y) => x[1] - y[1]).slice(0, 3).map(([k, n]) => `${k} ${n}`);
console.log(`kinds: ${Object.keys(byKind).length} of ${Object.keys(MATH_KINDS).length} seen; rarest ${rarest.join(", ")}`);
console.log(`answer positions (of 4+): ${fours.join(" / ")}`);
console.log(`answer rank by size among 4, smallest first: ${Object.entries(ranks).map(([k, v]) => `${k.slice(5)} ${v.join("/")}`).join(", ")}`);
times.sort((a, b) => a - b);
const pct = (p: number) => times[Math.min(times.length - 1, Math.floor(p * times.length))].toFixed(3);
console.log(`make(): median ${pct(0.5)} ms, 99.9% under ${pct(0.999)} ms, slowest ${slowest.toFixed(2)} ms (over 5 ms is timed again, best of 3)`);
console.log(`filler distractors used in ${mathDebug.filler} questions ${JSON.stringify(mathDebug.fillerBy)}`);

// A few of each style, to read.
for (const style of STYLES) {
  const r = rng(seedOf(5, STYLES.indexOf(style)));
  console.log(`\n${style}:`);
  for (let i = 0; i < 6; i++) {
    const question = mathEngine.make(r, i, { style, choices: 4 });
    const shown = question.kind === "choice" ? question.choices.map((c, j) => (j === question.answer ? `[${c}]` : c)).join("  ") : String(question.answer);
    console.log(`  ${question.prompt.padEnd(26)} ${shown.padEnd(40)} ${question.skill}  |  ${question.explain}`);
  }
}

if (failures) {
  console.error(`\n${failures} failures: ${JSON.stringify(failed)}`);
  process.exit(1);
}
console.log("\nok");

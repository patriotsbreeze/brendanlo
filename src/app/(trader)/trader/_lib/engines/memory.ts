import type { ChoiceQ, Engine, EngineOptions, NumberQ, Question, RecallQ, Rng } from "../questions.ts";

/* The cognitive games (Optiver's Zap-N and the like), as questions:
 *
 *   cog.memory  a code or a string of digits is shown for a moment, then typed
 *               back: as it was, reversed, or in order (RecallQ)
 *   cog.speed   which of these codes is exactly this one, among lookalikes
 *               (O/0, I/1, S/5, ...) and swapped neighbours
 *   cog.target  which expression makes the target from four numbers, or what
 *               number goes in the box of (□ + 5) × 7 − 9 = 40
 *   cog.switch  answer a run of items by a rule that changes with a cue:
 *               "in a box: is it odd? not: is it more than 5?"
 *
 * Every answer is worked out here from what the question shows, with exact
 * fractions for arithmetic; scripts/verify-trader-orderbook-memory.mts works
 * each one out again from the question's text alone.
 *
 * Each question's tag (its kind, named in _lib/kinds/memory.ts) is the
 * variant it was drawn as: the order and characters of a recall, picked or
 * counted for speed, an expression or a box for target, and boxes or pairs,
 * picked or counted, for switch. */

export const MEMORY_SKILLS = ["cog.memory", "cog.speed", "cog.target", "cog.switch"] as const;

type Level = 1 | 2 | 3;

const shuffleInto = <T>(r: Rng, right: T, wrong: T[]): { choices: T[]; answer: number } => {
  const choices = r.shuffle([right, ...wrong]);
  return { choices, answer: choices.indexOf(right) };
};

const listOf = (xs: readonly (string | number)[]) =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;

/* ------------------------------------------------------------ cog.memory */

/** No I, O, Q, 0 or 1: this game tests memory, not telling them apart. */
const CODE_LETTERS = "ABCDEFGHJKLMNPRSTUVWXYZ";
const CODE_DIGITS = "23456789";

/** "K7DQ4" as "K7-DQ4": two chunks, the first the shorter. */
const dashed = (chars: readonly string[]) => {
  const cut = Math.floor(chars.length / 2);
  return `${chars.slice(0, cut).join("")}-${chars.slice(cut).join("")}`;
};

function recall(r: Rng, level: Level): RecallQ {
  const mode = r.pick(
    level === 1 ? (["forward", "forward", "reverse", "up"] as const) : (["forward", "reverse", "reverse", "up", "down"] as const),
  );
  const len = level === 1 ? r.int(4, 5) : level === 2 ? r.int(5, 6) : r.int(6, 8);
  const digitsOnly = mode === "up" || mode === "down" || r.chance(0.35);
  let chars: string[];
  if (mode === "up" || mode === "down") {
    // Different digits, so "in order" has one meaning.
    chars = r.shuffle("0123456789".split("")).slice(0, len);
  } else if (digitsOnly) {
    chars = [];
    while (chars.length < len) {
      const d = String(r.int(0, 9));
      if (chars.length >= 2 && chars.at(-1) === d && chars.at(-2) === d) continue;
      chars.push(d);
    }
  } else {
    chars = Array.from({ length: len }, () => (r.chance(0.55) ? r.pick([...CODE_LETTERS]) : r.pick([...CODE_DIGITS])));
    if (!chars.some((c) => /\d/.test(c))) chars[r.int(0, len - 1)] = r.pick([...CODE_DIGITS]);
    if (!chars.some((c) => /[A-Z]/.test(c))) chars[r.int(0, len - 1)] = r.pick([...CODE_LETTERS]);
  }
  const show = digitsOnly ? chars.join("") : dashed(chars);
  const answer =
    mode === "forward"
      ? chars.join("")
      : mode === "reverse"
        ? [...chars].reverse().join("")
        : [...chars].sort((a, b) => (mode === "up" ? Number(a) - Number(b) : Number(b) - Number(a))).join("");
  const showMs = Math.round(Math.min(4000, Math.max(1500, 700 + 420 * len - (level - 2) * 300)) / 100) * 100;

  const what = digitsOnly ? "the digits" : "the code";
  const dash = digitsOnly ? "" : " the dash does not count.";
  const prompt =
    mode === "forward"
      ? `remember ${what}, then type ${digitsOnly ? "them" : "it"} back.${dash}`
      : mode === "reverse"
        ? `remember ${what}, then type ${digitsOnly ? "them" : "it"} back in reverse, last first.${dash}`
        : `remember the digits, then type them back from ${mode === "up" ? "smallest to largest" : "largest to smallest"}.`;

  const chunks = show.includes("-") ? show.split("-") : [chars.slice(0, Math.ceil(len / 2)).join(""), chars.slice(Math.ceil(len / 2)).join("")];
  const explain =
    mode === "forward"
      ? `it was ${show}. hold it as two chunks (${chunks.join(", ")}) rather than ${len} separate characters.`
      : mode === "reverse"
        ? `it was ${show}, so reversed it is ${answer}: reverse each chunk and swap their order (${chunks
            .map((c) => `${c} → ${[...c].reverse().join("")}`)
            .reverse()
            .join(", ")}).`
        : `it was ${show}, so in order it is ${answer}: run through the digits ${mode === "up" ? "from 0 up to 9" : "from 9 down to 0"} and type each one you saw.`;
  const tag = mode === "up" || mode === "down" ? `sorted-${mode}` : `${mode}-${digitsOnly ? "digits" : "code"}`;
  return { kind: "recall", skill: "cog.memory", tag, prompt, explain, show, showMs, answer };
}

/* ------------------------------------------------------------- cog.speed */

/** Characters that are easy to take for one another at a glance. */
const LOOKALIKE: Record<string, string> = {
  O: "0QD",
  "0": "O",
  Q: "O",
  D: "O",
  I: "1L",
  "1": "I7",
  L: "I",
  "7": "1",
  S: "5",
  "5": "S",
  B: "8",
  "8": "B",
  Z: "2",
  "2": "Z",
  G: "6C",
  "6": "G",
  C: "G",
  U: "V",
  V: "U",
  M: "N",
  N: "M",
  E: "F",
  F: "E",
  P: "R",
  R: "P",
};
const PLAIN = "AHKTWXY349";

/** A near miss, and what was changed, e.g. "1 for I" or "KI for IK". */
type Change = { chars: string[]; what: string };

function changes(target: readonly string[]): { look: Change[]; swap: Change[] } {
  const look: Change[] = [];
  const swap: Change[] = [];
  target.forEach((c, i) => {
    for (const alt of LOOKALIKE[c] ?? "") {
      const chars = [...target];
      chars[i] = alt;
      look.push({ chars, what: `${alt} for ${c}` });
    }
  });
  for (let i = 0; i + 1 < target.length; i++) {
    if (target[i] === target[i + 1]) continue;
    const chars = [...target];
    [chars[i], chars[i + 1]] = [chars[i + 1], chars[i]];
    swap.push({ chars, what: `${target[i + 1]}${target[i]} for ${target[i]}${target[i + 1]}` });
  }
  return { look, swap };
}

function speedCode(r: Rng, level: Level): string[] {
  const len = level === 1 ? 5 : level === 2 ? 6 : r.int(7, 8);
  const tricky = Object.keys(LOOKALIKE);
  const chars = Array.from({ length: len }, () => (r.chance(0.6) ? r.pick(tricky) : r.pick([...PLAIN])));
  // At least three characters with a lookalike, so the near misses are near.
  const plainAt = chars.map((c, i) => (c in LOOKALIKE ? -1 : i)).filter((i) => i >= 0);
  for (const i of r.shuffle(plainAt)) {
    if (chars.filter((c) => c in LOOKALIKE).length >= 3) break;
    chars[i] = r.pick(tricky);
  }
  return chars;
}

function speed(r: Rng, level: Level, n: number, typed: boolean): ChoiceQ | NumberQ {
  const target = speedCode(r, level);
  const shown = dashed(target);
  const { look, swap } = changes(target);
  // Two lookalikes to every swapped pair, as long as both last.
  const ls = r.shuffle(look);
  const ss = r.shuffle(swap);
  const mixed: Change[] = [];
  while (ls.length > 0 || ss.length > 0) {
    for (const c of [ls.shift(), ls.shift(), ss.shift()]) if (c) mixed.push(c);
  }
  const seen = new Set([shown]);
  const near: Change[] = [];
  for (const c of mixed) {
    const s = dashed(c.chars);
    if (seen.has(s)) continue;
    seen.add(s);
    near.push(c);
  }

  if (typed) {
    const count = level === 1 ? 4 : level === 2 ? 5 : 6;
    const rows: string[] = [];
    let wrongAt = 0;
    for (let i = 0; i < count; i++) {
      if (r.chance(0.4) || near.length === 0) rows.push(shown);
      else rows.push(dashed(near[wrongAt++ % near.length].chars));
    }
    const right = rows.filter((s) => s === shown).length;
    const off = rows.filter((s) => s !== shown);
    return {
      kind: "number",
      skill: "cog.speed",
      tag: "count-matches",
      prompt: `how many of these are exactly ${shown}?\n${rows.join("   ")}`,
      answer: right,
      explain: `${right} of the ${count} ${right === 1 ? "is" : "are"} ${shown}${off.length > 0 ? `; ${listOf(off)} ${off.length === 1 ? "is" : "are"} not` : ""}. compare a chunk of two or three characters at a time, and look hardest at the ones with lookalikes (O and 0, I and 1, S and 5).`,
    };
  }

  const wrong = near.slice(0, Math.max(1, n - 1));
  const { choices, answer } = shuffleInto(
    r,
    shown,
    wrong.map((c) => dashed(c.chars)),
  );
  return {
    kind: "choice",
    skill: "cog.speed",
    tag: "pick-match",
    prompt: `which of these is exactly ${shown}?`,
    choices,
    answer,
    explain: `each of the others changes one thing: ${wrong.map((c) => `${dashed(c.chars)} has ${c.what}`).join("; ")}. compare a chunk of two or three characters at a time.`,
  };
}

/* ------------------------------------------------------------ cog.target */

type Op = "+" | "−" | "×" | "÷";
type Frac = { n: number; d: number };
type Ex = { k: "n"; v: number } | { k: "box" } | { k: "op"; op: Op; l: Ex; r: Ex };

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};

const frac = (n: number, d = 1): Frac => {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
};

function apply(op: Op, a: Frac, b: Frac): Frac | null {
  switch (op) {
    case "+":
      return frac(a.n * b.d + b.n * a.d, a.d * b.d);
    case "−":
      return frac(a.n * b.d - b.n * a.d, a.d * b.d);
    case "×":
      return frac(a.n * b.n, a.d * b.d);
    case "÷":
      return b.n === 0 ? null : frac(a.n * b.d, a.d * b.n);
  }
}

/** The exact value, or null on a division by zero. With `whole`, also null if
 * any step is negative or not a whole number. */
function value(e: Ex, box: number, whole: boolean): Frac | null {
  if (e.k === "n") return frac(e.v);
  if (e.k === "box") return frac(box);
  const l = value(e.l, box, whole);
  const r = value(e.r, box, whole);
  if (!l || !r) return null;
  const v = apply(e.op, l, r);
  if (!v || (whole && (v.d !== 1 || v.n < 0))) return null;
  return v;
}

const showFrac = (f: Frac) => `${f.n < 0 ? "−" : ""}${Math.abs(f.n)}${f.d === 1 ? "" : `/${f.d}`}`;
const prec = (e: Ex) => (e.k !== "op" ? 3 : e.op === "+" || e.op === "−" ? 1 : 2);

/** With the brackets standard precedence needs, and no others. */
function show(e: Ex): string {
  if (e.k === "n") return String(e.v);
  if (e.k === "box") return "□";
  const p = prec(e);
  const l = show(e.l);
  const r = show(e.r);
  // A quotient inside a product or quotient keeps its brackets: (a ÷ b) × c
  // and a × (b ÷ c), never a ÷ b × c, which the usual rules read right but
  // people often read as a ÷ (b × c).
  const quotient = (x: Ex) => p === 2 && x.k === "op" && x.op === "÷";
  const lb = prec(e.l) < p || quotient(e.l) ? `(${l})` : l;
  const rb = prec(e.r) < p || (prec(e.r) === p && (e.op === "−" || e.op === "÷")) || quotient(e.r) ? `(${r})` : r;
  return `${lb} ${e.op} ${rb}`;
}

function tree(r: Rng, leaves: Ex[], ops: readonly Op[]): Ex {
  if (leaves.length === 1) return leaves[0];
  const cut = r.int(1, leaves.length - 1);
  return { k: "op", op: r.pick(ops), l: tree(r, leaves.slice(0, cut), ops), r: tree(r, leaves.slice(cut), ops) };
}

const opsOf = (e: Ex): Op[] => (e.k === "op" ? [...opsOf(e.l), e.op, ...opsOf(e.r)] : []);

function makes(r: Rng, level: Level, n: number): ChoiceQ | null {
  const ops: Op[] = level === 1 ? ["+", "−", "×"] : ["+", "−", "×", "÷"];
  const [lo, hi] = level === 1 ? [10, 60] : level === 2 ? [12, 99] : [12, 150];
  const want = n - 1;
  const draw = (nums: number[]) =>
    tree(
      r,
      r.shuffle(nums).map((v) => ({ k: "n", v }) as Ex),
      ops,
    );
  const multiplies = (e: Ex) => opsOf(e).some((op) => op === "×" || op === "÷");
  for (let tries = 0; tries < 300; tries++) {
    const nums = Array.from({ length: 4 }, () => r.int(2, level === 3 ? 13 : 9));
    const right = draw(nums);
    const t = value(right, 0, level < 3);
    if (!t || t.d !== 1 || t.n < lo || t.n > hi) continue;
    if (!multiplies(right)) continue;
    const target = t.n;
    const text = show(right);

    // The wrong choices are other ways of putting the same four numbers
    // together, drawn the way the right one was rather than made from it by
    // one change each: a set of one-step edits of the answer has the answer
    // in the middle, where it can be picked without working anything out.
    const seen = new Set([text]);
    const pool: { text: string; v: Frac; rank: number }[] = [];
    let near = 0;
    for (let k = 0; k < 300 && near < want + 3 && pool.length < 60; k++) {
      const e = draw(nums);
      if (!multiplies(e)) continue;
      const s = show(e);
      const v = value(e, 0, false);
      if (!v || v.n <= 0 || seen.has(s) || (v.n === target && v.d === 1)) continue;
      seen.add(s);
      const off = Math.abs(v.n / v.d - target);
      const rank = v.d !== 1 ? 3 : off <= Math.max(3, target * 0.15) ? 0 : off <= Math.max(8, target * 0.5) ? 1 : 2;
      pool.push({ text: s, v, rank });
      if (rank <= 1) near++;
    }
    // Enough near misses that the wrong ones cannot all be ruled out by size.
    if (pool.length < want || near < Math.min(want, 2)) continue;
    // Nearest first (whole and within 15% or 3, then within half), in random
    // order within each, and different values where there are enough, so that
    // working one out does not rule out another that is the same sum written
    // the other way round.
    const ranked = r.shuffle(pool).sort((a, b) => a.rank - b.rank);
    const wrong: typeof pool = [];
    const worth = new Set<string>();
    for (const w of ranked) {
      if (wrong.length < want && !worth.has(showFrac(w.v))) {
        worth.add(showFrac(w.v));
        wrong.push(w);
      }
    }
    for (const w of ranked) if (wrong.length < want && !wrong.includes(w)) wrong.push(w);
    const { choices, answer } = shuffleInto(
      r,
      text,
      wrong.map((w) => w.text),
    );
    const given = r.shuffle(nums);
    return {
      kind: "choice",
      skill: "cog.target",
      tag: "make-target",
      prompt: `which of these makes ${target}, using ${listOf(given)} once each?`,
      choices,
      answer,
      explain: `${text} = ${target}. the others miss: ${wrong.map((w) => `${w.text} = ${showFrac(w.v)}`).join("; ")}. find the product or quotient that lands near ${target} first, then fix it up with what is left.`,
    };
  }
  return null;
}

type Step = { kind: "add" | "sub" | "rsub" | "mul" | "div"; c: number };

function box(r: Rng, level: Level): NumberQ {
  const x = r.int(2, level === 3 ? 15 : 12);
  const count = level === 1 ? 2 : level === 2 ? r.int(2, 3) : r.int(3, 4);
  for (let tries = 0; ; tries++) {
    let e: Ex = { k: "box" };
    let v = x;
    const steps: Step[] = [];
    const values = [x];
    for (let s = 0; s < count; s++) {
      const kinds: Step["kind"][] = ["add", "mul"];
      if (v >= 3) kinds.push("sub");
      kinds.push("rsub");
      if ([2, 3, 4, 5, 6, 7, 8, 9].some((c) => v % c === 0 && v / c >= 2)) kinds.push("div");
      const last = steps.at(-1)?.kind;
      const kind = r.pick(kinds.filter((k) => k !== last || tries > 50));
      let c: number;
      if (kind === "add") {
        c = r.int(2, 20);
        e = r.chance(0.5) ? { k: "op", op: "+", l: e, r: { k: "n", v: c } } : { k: "op", op: "+", l: { k: "n", v: c }, r: e };
        v += c;
      } else if (kind === "sub") {
        c = r.int(1, v - 2);
        e = { k: "op", op: "−", l: e, r: { k: "n", v: c } };
        v -= c;
      } else if (kind === "rsub") {
        c = v + r.int(2, 20);
        e = { k: "op", op: "−", l: { k: "n", v: c }, r: e };
        v = c - v;
      } else if (kind === "mul") {
        c = r.int(2, level === 1 ? 6 : 9);
        e = r.chance(0.5) ? { k: "op", op: "×", l: e, r: { k: "n", v: c } } : { k: "op", op: "×", l: { k: "n", v: c }, r: e };
        v *= c;
      } else {
        c = r.pick([2, 3, 4, 5, 6, 7, 8, 9].filter((d) => v % d === 0 && v / d >= 2));
        e = { k: "op", op: "÷", l: e, r: { k: "n", v: c } };
        v /= c;
      }
      steps.push({ kind, c });
      values.push(v);
    }
    const interesting = steps.some((s) => s.kind === "mul" || s.kind === "div");
    // No steps that just take back earlier ones, like □ × 7 ÷ 7 or
    // 23 − (10 + 13 − □): the working never comes back to a value it had.
    const idle = new Set(values).size !== values.length;
    if ((!interesting || idle || v > 500) && tries < 200) continue;
    const check = value(e, x, true);
    if (!check || check.d !== 1 || check.n !== v) continue;

    // Work back from the target, undoing the last step first.
    const back: string[] = [];
    let u = v;
    for (const s of [...steps].reverse()) {
      const before =
        s.kind === "add" ? u - s.c : s.kind === "sub" ? u + s.c : s.kind === "rsub" ? s.c - u : s.kind === "mul" ? u / s.c : u * s.c;
      const how =
        s.kind === "add"
          ? `${u} − ${s.c}`
          : s.kind === "sub"
            ? `${u} + ${s.c}`
            : s.kind === "rsub"
              ? `${s.c} − ${u}`
              : s.kind === "mul"
                ? `${u} ÷ ${s.c}`
                : `${u} × ${s.c}`;
      back.push(`${how} = ${before}`);
      u = before;
    }
    return {
      kind: "number",
      skill: "cog.target",
      tag: "fill-box",
      prompt: `what number goes in the box?\n${show(e)} = ${v}`,
      answer: x,
      explain: `work back from ${v}, undoing the last step first: ${back.join(", ")}.`,
    };
  }
}

/* ------------------------------------------------------------ cog.switch */

type Rule = { ask: string; test: (n: number, letter: string) => boolean };

const NUMBER_RULES: Record<string, Rule> = {
  odd: { ask: "is it odd?", test: (n) => n % 2 === 1 },
  even: { ask: "is it even?", test: (n) => n % 2 === 0 },
  big: { ask: "is it more than 5?", test: (n) => n > 5 },
  small: { ask: "is it less than 5?", test: (n) => n < 5 },
};
const VOWEL: Rule = { ask: "is the letter a vowel?", test: (_n, l) => "AEIOU".includes(l) };

function switching(r: Rng, level: Level, n: number, typed: boolean): ChoiceQ | NumberQ {
  const len = level === 1 ? 3 : level === 2 ? 4 : 5;
  const pairs = r.chance(0.5);
  // Two rules that can disagree: one on parity and one on size (boxes), or
  // one on the letter and one on the number (pairs).
  const parity = NUMBER_RULES[r.pick(["odd", "even"])];
  const size = NUMBER_RULES[r.pick(["big", "small"])];
  const onNumber = r.chance(0.5) ? parity : size;
  const rules: [Rule, Rule] = pairs
    ? [VOWEL, { ask: onNumber.ask.replace("is it", "is the number"), test: onNumber.test }]
    : r.chance(0.5)
      ? [parity, size]
      : [size, parity];

  type Item = { cue: 0 | 1; n: number; letter: string };
  let items: Item[] = [];
  for (let tries = 0; tries < 200; tries++) {
    items = Array.from({ length: len }, () => ({
      cue: r.int(0, 1) as 0 | 1,
      n: r.pick([1, 2, 3, 4, 6, 7, 8, 9]),
      letter: r.pick([..."AEIOUBDGKMRST"]),
    }));
    const switches = items.filter((it, i) => i > 0 && it.cue !== items[i - 1].cue);
    const disagree = (it: Item) => rules[0].test(it.n, it.letter) !== rules[1].test(it.n, it.letter);
    if (switches.length >= (len >= 4 ? 2 : 1) && switches.some(disagree)) break;
  }

  const yes = (b: boolean) => (b ? "yes" : "no");
  const truth = items.map((it) => rules[it.cue].test(it.n, it.letter));
  const shown = items.map((it) => (pairs ? `${it.cue === 0 ? "↑" : "↓"}${it.letter}${it.n}` : it.cue === 0 ? `[${it.n}]` : String(it.n)));
  const ruleLine = pairs
    ? `rule: after ↑, ${rules[0].ask} after ↓, ${rules[1].ask}`
    : `rule: if the number is in a box, ${rules[0].ask} if it is not, ${rules[1].ask}`;
  const steps = items.map((it, i) => `${shown[i]}: ${rules[it.cue].ask} ${yes(truth[i])}`);

  if (typed) {
    const count = truth.filter(Boolean).length;
    return {
      kind: "number",
      skill: "cog.switch",
      tag: `${pairs ? "pairs" : "boxes"}-count`,
      prompt: `${ruleLine}\nhow many of these are a yes?\n${shown.join("   ")}`,
      answer: count,
      explain: `${steps.join("; ")}. that is ${count} ${count === 1 ? "yes" : "yeses"}. say the rule to yourself each time the cue changes: the slips come right after a switch.`,
    };
  }

  const pattern = (bs: boolean[]) => bs.map(yes).join(", ");
  const right = pattern(truth);
  // Keeping the last item's rule after a switch: the classic switching slip.
  const stuck = items.map((it, i) => rules[i > 0 ? items[i - 1].cue : it.cue].test(it.n, it.letter));
  // Using the wrong rule throughout.
  const other = items.map((it) => rules[1 - it.cue].test(it.n, it.letter));
  // Every other yes/no pattern (at most 2^5 of them).
  const pool: boolean[][] = [];
  for (let k = 0; k < 1 << len; k++) {
    const bs = truth.map((_, j) => ((k >> j) & 1) === 1);
    if (pattern(bs) !== right) pool.push(bs);
  }
  const want = Math.min(Math.max(1, n - 1), pool.length);
  // Wrong choices that are all the right one with one answer flipped leave
  // the right one in the middle of the rest, to be found without reading the
  // items. So the set is drawn again until the right one sits at a random
  // place in "how far from the others", with the slips above kept in.
  const apart = (a: boolean[], b: boolean[]) => a.filter((x, j) => x !== b[j]).length;
  const place = r.int(0, want);
  let wrong: boolean[][] = [];
  for (let tries = 0; tries < 100; tries++) {
    const pick: boolean[][] = [];
    const add = (bs: boolean[]) => {
      if (pick.length < want && pattern(bs) !== right && !pick.some((p) => pattern(p) === pattern(bs))) pick.push(bs);
    };
    if (r.chance(0.8)) add(stuck);
    if (r.chance(0.4)) add(other);
    for (const bs of r.shuffle(pool)) add(bs);
    wrong = pick;
    const set = [truth, ...pick];
    const far = set.map((a) => set.reduce((sum, b) => sum + apart(a, b), 0));
    const nearer = far.filter((f) => f < far[0]).length;
    const level = far.filter((f) => f === far[0]).length;
    if (place >= nearer && place < nearer + level) break;
  }
  const { choices, answer } = shuffleInto(r, right, wrong.map(pattern));
  return {
    kind: "choice",
    skill: "cog.switch",
    tag: `${pairs ? "pairs" : "boxes"}-pick`,
    prompt: `${ruleLine}\nanswer each in turn:\n${shown.join("   ")}`,
    choices,
    answer,
    explain: `${steps.join("; ")}. say the rule to yourself each time the cue changes: the slips come right after a switch.`,
  };
}

/* ----------------------------------------------------------------- engine */

function pickSkill(r: Rng, options: EngineOptions): string {
  const wanted = (options.skills ?? []).filter((s) => (MEMORY_SKILLS as readonly string[]).includes(s));
  return r.pick(wanted.length > 0 ? wanted : MEMORY_SKILLS);
}

/** One question for `skill`. */
export function makeMemory(r: Rng, skill: string, options: EngineOptions): Question {
  const level: Level = (options.level ?? 2) <= 1 ? 1 : (options.level ?? 2) >= 3 ? 3 : 2;
  const typed = options.choices === 0;
  const n = Number.isFinite(options.choices) ? Math.min(6, Math.max(2, Math.round(options.choices as number))) : 4;
  switch (skill) {
    case "cog.speed":
      return speed(r, level, n, typed);
    case "cog.target":
      return (!typed && r.chance(0.6) && makes(r, level, n)) || box(r, level);
    case "cog.switch":
      return switching(r, level, n, typed);
    default:
      return recall(r, level);
  }
}

export const memoryEngine: Engine = {
  id: "memory",
  skills: MEMORY_SKILLS,
  make(r, _i, options) {
    return makeMemory(r, pickSkill(r, options), options);
  },
};

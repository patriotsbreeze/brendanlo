/* Checks the orderbook and memory engines of /trader from the outside: every
 * answer key is worked out again here, from what the question shows, without
 * the engines' own helpers.
 *
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/verify-trader-orderbook-memory.mts
 *
 * Orderbooks, 3 seeds × 300 puzzles per skill (levels 1–3 in turn):
 *  - 3 to 6 cards, distinct names, whole prices, ask > bid ≥ 1, maxUnits 6;
 *  - the example passes checkArbitrage and grade(), is worked out again here
 *    (fruit cancels exactly, profit 1–5), and uses at most 3 units a card;
 *  - the fair values the engine built the quotes on prove that every
 *    arbitrage trades the mispriced card on its moved side;
 *  - a search over every set of fewer cards than the example uses finds no
 *    arbitrage (so arb.chain never has a two-card one), and over sets of the
 *    example's size finds at least one;
 *  - a brute force over every card at once (±6 units with up to 4 cards, ±2
 *    with more) finds only arbitrages that trade that card on that side.
 * Memory, 3 seeds × 300 questions per skill, choices 4 / 5 / typed:
 *  - recall: the answer is the shown code forward, reversed or sorted, as the
 *    prompt says; shown 1.5–4 s; 4–8 characters;
 *  - speed: exactly one choice is the code, every other is one lookalike or
 *    one swapped pair away; typed: the count of exact matches;
 *  - target: every expression is parsed and worked out in exact fractions,
 *    uses the four numbers once each, and exactly one makes the target; a box
 *    puzzle has exactly one whole number from −300 to 300 that fits;
 *  - switch: the rule is read back from the prompt and each item judged;
 *  - every choice question has exactly the choices asked for;
 *  - no answer can be had without doing the task: the choice most like the
 *    others (target, switch) is the answer no more often than by chance, and
 *    the tightest spread does not point at the mispriced orderbook card;
 *  - no "a ÷ b × c" to misread, and no box step that takes back the last.
 * Both, every question above and from any options: a tag matching KIND_TAG
 * whose "skill.tag" is a key of ORDERBOOK_KINDS or MEMORY_KINDS, and every
 * key of those maps made at least once. */

import { checkArbitrage, grade, KIND_TAG, rng, type Card, type Question } from "../src/app/(trader)/trader/_lib/questions.ts";
import { SKILL_IDS } from "../src/app/(trader)/trader/_lib/skills.ts";
import { MEMORY_KINDS } from "../src/app/(trader)/trader/_lib/kinds/memory.ts";
import { ORDERBOOK_KINDS } from "../src/app/(trader)/trader/_lib/kinds/orderbook.ts";
import { buildOrderbook, orderbookEngine } from "../src/app/(trader)/trader/_lib/engines/orderbook.ts";
import { makeMemory, memoryEngine } from "../src/app/(trader)/trader/_lib/engines/memory.ts";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  if (failures <= 30) console.error("FAIL", msg);
};

/** How often each kind ("skill.tag") was made, by map; checked at the end. */
const kindsSeen = new Map<Readonly<Record<string, string>>, Record<string, number>>([
  [ORDERBOOK_KINDS, {}],
  [MEMORY_KINDS, {}],
]);
/** The question has a tag of the right form that `kinds` names. */
function checkKind(q: Question, kinds: Readonly<Record<string, string>>, where: string) {
  if (typeof q.tag !== "string" || !KIND_TAG.test(q.tag)) return fail(`${where}: tag ${JSON.stringify(q.tag)}`);
  const id = `${q.skill}.${q.tag}`;
  if (!Object.hasOwn(kinds, id)) return fail(`${where}: kind ${id} has no name`);
  const seen = kindsSeen.get(kinds)!;
  seen[id] = (seen[id] ?? 0) + 1;
}

const SEEDS = [1, 20261215, 987654321];
const PER_SKILL = 300;
let slowest = 0;
const timed = <T,>(f: () => T): T => {
  const t = performance.now();
  const out = f();
  slowest = Math.max(slowest, performance.now() - t);
  return out;
};

/* -------------------------------------------------------------- orderbook */

/** Shortcuts that would find the answer without doing the task, added up
 * over every question and checked at the end. */
const tells = {
  puzzles: 0,
  spreadHit: 0,
  spreadChance: 0,
  bundles: 0,
  partMispriced: 0,
  alike: {} as Record<string, { hit: number; chance: number; n: number }>,
};

/** Edit distance, for "the choice most like the others". */
function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

type Trade = number[]; // + buy, − sell, per card

function cashOf(cards: readonly Card[], t: Trade): number {
  return cards.reduce((sum, c, i) => sum + (t[i] < 0 ? -t[i] * c.bid : -t[i] * c.ask), 0);
}

function netOf(cards: readonly Card[], t: Trade): Record<string, number> {
  const net: Record<string, number> = {};
  cards.forEach((c, i) => {
    for (const [f, n] of Object.entries(c.holds)) net[f] = (net[f] ?? 0) + t[i] * n;
  });
  return net;
}

const isArb = (cards: readonly Card[], t: Trade) =>
  t.some((x) => x !== 0) && cashOf(cards, t) > 1e-9 && Object.values(netOf(cards, t)).every((n) => n >= 0);

/** Calls `visit` with every trade that sets each card in `idx` to a value in
 * `values` (other cards 0). Stops when visit returns true. */
function each(n: number, idx: readonly number[], values: readonly number[], visit: (t: Trade) => boolean): boolean {
  const t = new Array<number>(n).fill(0);
  const go = (j: number): boolean => {
    if (j === idx.length) return visit(t);
    for (const v of values) {
      t[idx[j]] = v;
      if (go(j + 1)) return true;
    }
    t[idx[j]] = 0;
    return false;
  };
  return go(0);
}

const range = (lo: number, hi: number, skipZero: boolean) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => !skipZero || v !== 0);

function subsets(n: number, size: number): number[][] {
  const out: number[][] = [];
  const go = (from: number, cur: number[]) => {
    if (cur.length === size) return void out.push([...cur]);
    for (let i = from; i < n; i++) go(i + 1, [...cur, i]);
  };
  go(0, []);
  return out;
}

/** Whether some trade that uses exactly `size` cards (each ±1..max) is an arbitrage. */
function arbOfSize(cards: readonly Card[], size: number, max: number): Trade | null {
  const nonzero = range(-max, max, true);
  let found: Trade | null = null;
  for (const idx of subsets(cards.length, size)) {
    if (each(cards.length, idx, nonzero, (t) => (isArb(cards, t) ? ((found = [...t]), true) : false))) break;
  }
  return found;
}

let puzzles = 0;
let bruteTrades = 0;
const sizes: Record<string, Record<number, number>> = { "arb.bundle": {}, "arb.chain": {} };
const profits: Record<number, number> = {};
let maxTries = 0;

for (const seed of SEEDS) {
  for (const skill of ["arb.bundle", "arb.chain"]) {
    const r1 = rng(seed);
    const r2 = rng(seed);
    for (let i = 0; i < PER_SKILL; i++) {
      const level = ((i % 3) + 1) as 1 | 2 | 3;
      const q = timed(() => orderbookEngine.make(r1, i, { skills: [skill], level }));
      // The same draws through buildOrderbook, to get the fair values.
      r2.pick([skill]);
      const built = buildOrderbook(r2, skill, level);
      const where = `${skill} seed ${seed} #${i}`;
      puzzles++;
      maxTries = Math.max(maxTries, built.tries);
      if (JSON.stringify(built.q) !== JSON.stringify(q)) {
        fail(`${where}: make() and buildOrderbook() disagree`);
        continue;
      }
      if (q.kind !== "orderbook") {
        fail(`${where}: kind ${q.kind}`);
        continue;
      }
      if (q.skill !== skill) fail(`${where}: skill ${q.skill}`);
      checkKind(q, ORDERBOOK_KINDS, where);
      const { cards, example, maxUnits } = q;
      const n = cards.length;
      if (n < 3 || n > 6) fail(`${where}: ${n} cards`);
      if (maxUnits !== 6) fail(`${where}: maxUnits ${maxUnits}`);
      if (new Set(cards.map((c) => c.name)).size !== n) fail(`${where}: two cards share a name`);
      if (new Set(cards.map((c) => JSON.stringify(Object.entries(c.holds).sort()))).size !== n) fail(`${where}: two cards hold the same`);
      for (const c of cards) {
        if (!Number.isInteger(c.bid) || !Number.isInteger(c.ask)) fail(`${where}: ${c.name} ${c.bid}/${c.ask} not whole`);
        if (!(c.ask > c.bid)) fail(`${where}: ${c.name} ask ${c.ask} not above bid ${c.bid}`);
        if (c.bid < 1) fail(`${where}: ${c.name} bid ${c.bid}`);
        const hs = Object.values(c.holds);
        if (hs.length === 0 || hs.some((h) => !Number.isInteger(h) || h < 1 || h > 3)) fail(`${where}: ${c.name} holds ${JSON.stringify(c.holds)}`);
        // The name says what is in it.
        for (const [f, k] of Object.entries(c.holds)) {
          if (!c.name.includes(k === 1 ? f : `${k}× ${f}`)) fail(`${where}: "${c.name}" does not say ${k} ${f}`);
        }
      }

      // The example.
      const t: Trade = cards.map((_, j) => (example.buy[j] ?? 0) - (example.sell[j] ?? 0));
      if (example.buy.length !== n || example.sell.length !== n) fail(`${where}: example length`);
      for (const v of [...example.buy, ...example.sell]) {
        if (!Number.isInteger(v) || v < 0 || v > 3) fail(`${where}: example uses ${v} units of a card`);
      }
      if (example.buy.some((b, j) => b > 0 && example.sell[j] > 0)) fail(`${where}: example buys and sells one card`);
      const profit = cashOf(cards, t);
      if (!Number.isInteger(profit) || profit < 1 || profit > 5) fail(`${where}: example profit ${profit}`);
      profits[profit] = (profits[profit] ?? 0) + 1;
      if (Object.values(netOf(cards, t)).some((v) => v !== 0)) fail(`${where}: example's fruit does not cancel`);
      if (checkArbitrage(cards, example.buy, example.sell) !== profit) fail(`${where}: checkArbitrage says ${checkArbitrage(cards, example.buy, example.sell)}, not ${profit}`);
      if (!grade(q, { kind: "orderbook", buy: example.buy, sell: example.sell }).right) fail(`${where}: grade() rejects the example`);
      if (grade(q, { kind: "orderbook", buy: cards.map(() => 0), sell: cards.map(() => 0) }).right) fail(`${where}: grade() takes doing nothing`);
      if (!q.explain.includes(`= ${profit}.`) || !q.explain.startsWith("buy ")) fail(`${where}: explain "${q.explain}"`);
      const used = t.filter((v) => v !== 0).length;
      sizes[skill][used] = (sizes[skill][used] ?? 0) + 1;
      if (skill === "arb.chain" && used < 3) fail(`${where}: a chain of ${used} cards`);

      // The certificate: every card but one quoted around fair, that one on one side.
      const m = built.mispriced;
      const fairOf = (c: Card) => Object.entries(c.holds).reduce((s, [f, k]) => s + k * (built.fair[f] ?? NaN), 0);
      cards.forEach((c, j) => {
        const F = fairOf(c);
        if (!Number.isFinite(F) || Object.values(built.fair).some((v) => v < 0)) fail(`${where}: no fair value for ${c.name}`);
        if (j !== m && !(c.bid < F && F < c.ask)) fail(`${where}: ${c.name} ${c.bid}/${c.ask} does not straddle fair ${F}`);
        if (j === m && built.side === "bid" && !(F < c.ask && c.bid > F)) fail(`${where}: mispriced ${c.name} ${c.bid}/${c.ask}, fair ${F}`);
        if (j === m && built.side === "ask" && !(c.bid < F && c.ask < F)) fail(`${where}: mispriced ${c.name} ${c.bid}/${c.ask}, fair ${F}`);
      });
      if (built.side === "bid" ? !(t[m] < 0) : !(t[m] > 0)) fail(`${where}: the example does not trade the mispriced card on its side`);
      // The mispriced card's spread is drawn like any other card's (2–4 for a
      // single fruit, 2–6 for more), so it cannot be spotted by its spread.
      {
        const spreads = cards.map((c) => c.ask - c.bid);
        const single = Object.values(cards[m].holds).reduce((a, b) => a + b, 0) === 1;
        if (spreads[m] < 2 || spreads[m] > (single ? 4 : 6)) fail(`${where}: mispriced ${cards[m].name} has spread ${spreads[m]}`);
        const tight = Math.min(...spreads);
        const tied = spreads.filter((x) => x === tight).length;
        tells.spreadHit += spreads[m] === tight ? 1 / tied : 0;
        tells.spreadChance += 1 / n;
        tells.puzzles++;
        if (skill === "arb.bundle") {
          tells.bundles++;
          if (single) tells.partMispriced++;
        }
      }

      // Nothing smaller than the example; something its size.
      for (let size = 1; size < used; size++) {
        const smaller = arbOfSize(cards, size, maxUnits);
        if (smaller) fail(`${where}: a ${size}-card arbitrage ${JSON.stringify(smaller)} beside a ${used}-card example`);
      }
      if (!arbOfSize(cards, used, maxUnits)) fail(`${where}: the search finds no ${used}-card arbitrage`);

      // Everything at once.
      const max = n <= 4 ? maxUnits : 2;
      let found = 0;
      each(n, cards.map((_, j) => j), range(-max, max, false), (tt) => {
        bruteTrades++;
        if (!isArb(cards, tt)) return false;
        found++;
        if (built.side === "bid" ? !(tt[m] < 0) : !(tt[m] > 0)) {
          fail(`${where}: brute force found ${JSON.stringify(tt)}, which does not trade the mispriced card`);
          return true;
        }
        return false;
      });
      if (n <= 4 && found === 0) fail(`${where}: brute force found nothing`);
    }
  }
}

/* ----------------------------------------------------------------- memory */

/** Exact fractions in bigints, so nothing here shares the engine's arithmetic. */
type Frac = [bigint, bigint];
const bgcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
};
const norm = ([n, d]: Frac): Frac => {
  if (d < 0n) [n, d] = [-n, -d];
  const g = bgcd(n, d);
  return [n / g, d / g];
};

/** + − × ÷ with × ÷ first and left to right, brackets, whole numbers and □. */
function evaluate(text: string, box: bigint | null): { value: Frac | null; numbers: number[] } {
  const tokens = text.match(/\d+|□|[+−×÷()]|\S/g) ?? [];
  let at = 0;
  const numbers: number[] = [];
  let bad = false;
  const factor = (): Frac | null => {
    const tok = tokens[at++];
    if (tok === "(") {
      const v = expr();
      if (tokens[at++] !== ")") bad = true;
      return v;
    }
    if (tok === "□") {
      if (box === null) bad = true;
      return [box ?? 0n, 1n];
    }
    if (tok !== undefined && /^\d+$/.test(tok)) {
      numbers.push(Number(tok));
      return [BigInt(tok), 1n];
    }
    bad = true;
    return null;
  };
  const term = (): Frac | null => {
    let v = factor();
    while (tokens[at] === "×" || tokens[at] === "÷") {
      const op = tokens[at++];
      const w = factor();
      if (!v || !w) return null;
      if (op === "÷" && w[0] === 0n) return null;
      v = op === "×" ? norm([v[0] * w[0], v[1] * w[1]]) : norm([v[0] * w[1], v[1] * w[0]]);
    }
    return v;
  };
  const expr = (): Frac | null => {
    let v = term();
    while (tokens[at] === "+" || tokens[at] === "−") {
      const op = tokens[at++];
      const w = term();
      if (!v || !w) return null;
      v = norm(op === "+" ? [v[0] * w[1] + w[0] * v[1], v[1] * w[1]] : [v[0] * w[1] - w[0] * v[1], v[1] * w[1]]);
    }
    return v;
  };
  const value = expr();
  if (at !== tokens.length) bad = true;
  return { value: bad ? null : value, numbers };
}

const LOOKS = new Set(["O0", "OQ", "OD", "I1", "IL", "17", "S5", "B8", "Z2", "G6", "GC", "UV", "MN", "EF", "PR"]);
const looksAlike = (a: string, b: string) => LOOKS.has(a + b) || LOOKS.has(b + a);

/** Whether `s` is `target` with one lookalike swapped in or one neighbouring
 * pair swapped (the dash stays where it is). */
function nearMiss(target: string, s: string): boolean {
  if (s === target || s.indexOf("-") !== target.indexOf("-")) return false;
  const t = target.replace("-", "");
  const u = s.replace("-", "");
  if (u.length !== t.length) return false;
  const diff = [...u].map((c, i) => (c === t[i] ? -1 : i)).filter((i) => i >= 0);
  if (diff.length === 1) return looksAlike(u[diff[0]], t[diff[0]]);
  const [i, j] = diff;
  return diff.length === 2 && j === i + 1 && u[i] === t[j] && u[j] === t[i];
}

const SWITCH_RULES: Record<string, (n: number, letter: string) => boolean> = {
  "is it odd?": (n) => n % 2 === 1,
  "is it even?": (n) => n % 2 === 0,
  "is it more than 5?": (n) => n > 5,
  "is it less than 5?": (n) => n < 5,
  "is the number odd?": (n) => n % 2 === 1,
  "is the number even?": (n) => n % 2 === 0,
  "is the number more than 5?": (n) => n > 5,
  "is the number less than 5?": (n) => n < 5,
  "is the letter a vowel?": (_n, l) => "AEIOU".includes(l),
};

/** Whether "a ÷ b" is followed straight away by × or ÷ at the same depth:
 * right by the usual rules, but often misread. */
function quotientThenMore(text: string): boolean {
  const tokens = text.match(/\d+|□|[()+−×÷]/g) ?? [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] !== "÷") continue;
    let j = i + 1;
    if (tokens[j] === "(") {
      for (let depth = 0; j < tokens.length; j++) {
        if (tokens[j] === "(") depth++;
        if (tokens[j] === ")" && --depth === 0) break;
      }
    }
    if (tokens[j + 1] === "×" || tokens[j + 1] === "÷") return true;
  }
  return false;
}

const seenFamilies: Record<string, Record<string, number>> = {};
const family = (skill: string, name: string) => {
  seenFamilies[skill] ??= {};
  seenFamilies[skill][name] = (seenFamilies[skill][name] ?? 0) + 1;
};

function checkMemory(q: Question, where: string, wantChoices: number, exact = false) {
  if (!SKILL_IDS.has(q.skill)) fail(`${where}: unknown skill ${q.skill}`);
  checkKind(q, MEMORY_KINDS, where);
  if (!q.prompt || !q.explain) fail(`${where}: empty prompt or explain`);
  if (/NaN|undefined|Infinity|(^|[\s(,])-\d/.test(q.prompt + q.explain + JSON.stringify("choices" in q ? q.choices : ""))) fail(`${where}: bad text "${q.prompt}" / "${q.explain}"`);
  if (q.kind === "choice") {
    if (new Set(q.choices).size !== q.choices.length) fail(`${where}: repeated choice ${JSON.stringify(q.choices)}`);
    if (q.choices.length < 2 || q.choices.length > wantChoices || (exact && q.choices.length !== wantChoices)) fail(`${where}: ${q.choices.length} choices, asked for ${wantChoices}`);
    if (q.skill !== "cog.speed") {
      // The choice most like the others, by edit distance: a set of wrong
      // choices each one change from the answer would make it the answer.
      const far = q.choices.map((a) => q.choices.reduce((sum, b) => sum + editDistance(a, b), 0));
      const least = Math.min(...far);
      const tied = far.filter((f) => f === least).length;
      const t = (tells.alike[q.skill] ??= { hit: 0, chance: 0, n: 0 });
      t.hit += far[q.answer] === least ? 1 / tied : 0;
      t.chance += 1 / q.choices.length;
      t.n++;
    }
    if (!grade(q, { kind: "choice", index: q.answer }).right) fail(`${where}: grade() rejects its own answer`);
  }
  if (q.kind === "number" && !grade(q, { kind: "number", value: q.answer }).right) fail(`${where}: grade() rejects its own answer`);

  if (q.skill === "cog.memory") {
    if (q.kind !== "recall") return fail(`${where}: cog.memory as ${q.kind}`);
    const chars = q.show.replace(/-/g, "");
    if (!/^[0-9A-Z]{4,8}$/.test(chars)) fail(`${where}: shows "${q.show}"`);
    if (q.showMs < 1500 || q.showMs > 4000) fail(`${where}: shown for ${q.showMs} ms`);
    if (q.prompt.includes(chars) || q.prompt.includes(q.show)) fail(`${where}: the prompt gives it away`);
    let want: string;
    if (q.prompt.includes("in reverse")) {
      want = [...chars].reverse().join("");
      family(q.skill, "reversed");
    } else if (q.prompt.includes("smallest to largest")) {
      want = [...chars].sort().join("");
      family(q.skill, "sorted up");
    } else if (q.prompt.includes("largest to smallest")) {
      want = [...chars].sort().reverse().join("");
      family(q.skill, "sorted down");
    } else if (/type (it|them) back\./.test(q.prompt)) {
      want = chars;
      family(q.skill, "forward");
    } else return fail(`${where}: cannot tell the order from "${q.prompt}"`);
    if (/sorted|smallest|largest/.test(q.prompt) && new Set(chars).size !== chars.length) fail(`${where}: sorting repeated digits`);
    if (q.answer !== want) fail(`${where}: answer ${q.answer}, want ${want} for "${q.show}" (${q.prompt})`);
    if (!grade(q, { kind: "recall", text: ` ${want.toLowerCase().split("").join(" ")} ` }).right) fail(`${where}: grade() is fussy about case or spaces`);
    if (want.length > 1 && want !== [...want].reverse().join("") && grade(q, { kind: "recall", text: [...want].reverse().join("") }).right) fail(`${where}: grade() takes it backwards`);
    return;
  }

  if (q.skill === "cog.speed") {
    const target = /exactly (\S+)\?/.exec(q.prompt)?.[1];
    if (!target) return fail(`${where}: no code in "${q.prompt}"`);
    if (q.kind === "choice") {
      family(q.skill, "pick the match");
      const exact = q.choices.filter((c) => c === target).length;
      if (exact !== 1 || q.choices[q.answer] !== target) fail(`${where}: ${exact} exact matches of ${target} in ${JSON.stringify(q.choices)}`);
      for (const c of q.choices) if (c !== target && !nearMiss(target, c)) fail(`${where}: ${c} is not a near miss of ${target}`);
    } else if (q.kind === "number") {
      family(q.skill, "count the matches");
      const rows = q.prompt.split("\n")[1]?.split(/\s+/).filter(Boolean) ?? [];
      if (rows.length < 4) fail(`${where}: rows ${JSON.stringify(rows)}`);
      for (const c of rows) if (c !== target && !nearMiss(target, c)) fail(`${where}: ${c} is not a near miss of ${target}`);
      const count = rows.filter((c) => c === target).length;
      if (q.answer !== count) fail(`${where}: answer ${q.answer}, counted ${count}`);
    } else fail(`${where}: cog.speed as ${q.kind}`);
    return;
  }

  if (q.skill === "cog.target") {
    if (q.kind === "choice") {
      family(q.skill, "which expression makes it");
      const m = /makes (\d+), using ([\d, and]+) once each\?$/.exec(q.prompt);
      if (!m) return fail(`${where}: cannot read "${q.prompt}"`);
      const target = BigInt(m[1]);
      const given = m[2].split(/, | and /).map(Number).sort((a, b) => a - b);
      if (given.length !== 4) fail(`${where}: ${given.length} numbers`);
      let hits = 0;
      q.choices.forEach((c, i) => {
        const { value, numbers } = evaluate(c, null);
        if (JSON.stringify(numbers.sort((a, b) => a - b)) !== JSON.stringify(given)) fail(`${where}: "${c}" does not use ${given} once each`);
        const right = value !== null && value[1] === 1n && value[0] === target;
        if (right) hits++;
        if (right !== (i === q.answer)) fail(`${where}: "${c}" is ${value ? `${value[0]}/${value[1]}` : "undefined"}, target ${target}, answer ${q.answer}`);
      });
      if (hits !== 1) fail(`${where}: ${hits} choices make ${target}`);
      for (const c of q.choices) if (quotientThenMore(c)) fail(`${where}: "${c}" has a ÷ b × c or a ÷ b ÷ c without brackets`);
      // "the others miss: e = v; ...": each worked out again.
      const miss = /the others miss: (.+?)\. find/.exec(q.explain)?.[1].split("; ") ?? [];
      if (miss.length !== q.choices.length - 1) fail(`${where}: explain names ${miss.length} wrong choices`);
      for (const part of miss) {
        const mm = /^(.+) = (\d+)(?:\/(\d+))?$/.exec(part);
        const value = mm ? evaluate(mm[1], null).value : null;
        if (!mm || !value || value[0] !== BigInt(mm[2]) || value[1] !== BigInt(mm[3] ?? 1) || !q.choices.includes(mm[1])) fail(`${where}: explain says "${part}"`);
      }
    } else if (q.kind === "number") {
      family(q.skill, "fill the box");
      const m = /^what number goes in the box\?\n(.+) = (\d+)$/.exec(q.prompt);
      if (!m) return fail(`${where}: cannot read "${q.prompt}"`);
      const target = BigInt(m[2]);
      if (!Number.isInteger(q.answer)) fail(`${where}: answer ${q.answer}`);
      const fits: number[] = [];
      for (let y = -300; y <= 300; y++) {
        const { value } = evaluate(m[1], BigInt(y));
        if (value && value[1] === 1n && value[0] === target) fits.push(y);
      }
      if (fits.length !== 1 || fits[0] !== q.answer) fail(`${where}: "${q.prompt}" fits ${JSON.stringify(fits)}, answer ${q.answer}`);
      if ((m[1].match(/□/g) ?? []).length !== 1) fail(`${where}: not one box in "${m[1]}"`);
      if (quotientThenMore(m[1])) fail(`${where}: "${m[1]}" has a ÷ b × c or a ÷ b ÷ c without brackets`);
      // The working back, "a op b = c, ...": it never comes back to a value it
      // had, which would mean steps that take back earlier ones (□ × 7 ÷ 7).
      const chain = [Number(m[2]), ...[...q.explain.matchAll(/ = (\d+)(?=[,.])/g)].map((x) => Number(x[1]))];
      if (chain.at(-1) !== q.answer) fail(`${where}: working back ends at ${chain.at(-1)}, not ${q.answer}`);
      if (new Set(chain).size !== chain.length) fail(`${where}: steps that take back earlier ones: ${q.explain}`);
    } else fail(`${where}: cog.target as ${q.kind}`);
    return;
  }

  if (q.skill === "cog.switch") {
    const lines = q.prompt.split("\n");
    const boxes = /^rule: if the number is in a box, (.+\?) if it is not, (.+\?)$/.exec(lines[0]);
    const arrows = /^rule: after ↑, (.+\?) after ↓, (.+\?)$/.exec(lines[0]);
    const rule = boxes ?? arrows;
    if (!rule) return fail(`${where}: cannot read "${lines[0]}"`);
    const [a, b] = [SWITCH_RULES[rule[1]], SWITCH_RULES[rule[2]]];
    if (!a || !b) return fail(`${where}: unknown rule in "${lines[0]}"`);
    const items = (lines.at(-1) ?? "").split(/\s+/).filter(Boolean);
    const truth = items.map((s) => {
      const box = /^\[(\d)\]$/.exec(s);
      const plain = /^(\d)$/.exec(s);
      const pair = /^([↑↓])([A-Z])(\d)$/.exec(s);
      if (boxes && box) return a(Number(box[1]), "");
      if (boxes && plain) return b(Number(plain[1]), "");
      if (arrows && pair) return (pair[1] === "↑" ? a : b)(Number(pair[3]), pair[2]);
      fail(`${where}: cannot read item "${s}"`);
      return false;
    });
    if (items.length < 3) fail(`${where}: ${items.length} items`);
    if (q.kind === "choice") {
      family(q.skill, boxes ? "boxes, pick the answers" : "arrows, pick the answers");
      const want = truth.map((t) => (t ? "yes" : "no")).join(", ");
      if (q.choices[q.answer] !== want) fail(`${where}: answer "${q.choices[q.answer]}", want "${want}"`);
      if (q.choices.filter((c) => c === want).length !== 1) fail(`${where}: "${want}" twice`);
      for (const c of q.choices) if (c.split(", ").length !== items.length) fail(`${where}: choice "${c}" has the wrong length`);
    } else if (q.kind === "number") {
      family(q.skill, boxes ? "boxes, count the yeses" : "arrows, count the yeses");
      const count = truth.filter(Boolean).length;
      if (q.answer !== count) fail(`${where}: answer ${q.answer}, counted ${count}`);
    } else fail(`${where}: cog.switch as ${q.kind}`);
    return;
  }
  fail(`${where}: unexpected skill ${q.skill}`);
}

let memoryQs = 0;
for (const seed of SEEDS) {
  for (const skill of memoryEngine.skills) {
    const r = rng(seed);
    for (let i = 0; i < PER_SKILL; i++) {
      const level = ((i % 3) + 1) as 1 | 2 | 3;
      const choices = [4, 5, 0][Math.floor(i / 3) % 3];
      const q = timed(() => memoryEngine.make(r, i, { skills: [skill], level, choices }));
      memoryQs++;
      const where = `${skill} seed ${seed} #${i} (level ${level}, choices ${choices})`;
      if (q.skill !== skill) fail(`${where}: made ${q.skill}`);
      checkMemory(q, where, choices === 0 ? 6 : choices, choices !== 0);
    }
  }
}

/* ---------------------------------------------------- engines, any options */

for (const engine of [orderbookEngine, memoryEngine]) {
  for (const s of engine.skills) if (!SKILL_IDS.has(s)) fail(`${engine.id}: unknown skill ${s}`);
  const r = rng(7);
  const odd = [
    {},
    { style: "optiver" },
    { skills: ["math.add"] },
    { skills: [] },
    { level: 1 as const, choices: 2 },
    { level: 3 as const, choices: 6 },
    { choices: 0 },
    { choices: 99 },
    { level: 7 as unknown as 1 },
    { level: 0 as unknown as 1, choices: -3 },
  ];
  const made = new Set<string>();
  for (let i = 0; i < 600; i++) {
    const options = odd[i % odd.length];
    try {
      const q = timed(() => engine.make(r, i, options));
      made.add(q.skill);
      if (!engine.skills.includes(q.skill)) fail(`${engine.id} ${JSON.stringify(options)}: skill ${q.skill}`);
      if (engine.id === "memory") checkMemory(q, `${engine.id} ${JSON.stringify(options)} #${i}`, 6);
      else {
        if (q.kind !== "orderbook" || checkArbitrage(q.cards, q.example.buy, q.example.sell) === null) fail(`${engine.id} ${JSON.stringify(options)}: bad puzzle`);
        checkKind(q, ORDERBOOK_KINDS, `${engine.id} ${JSON.stringify(options)} #${i}`);
      }
    } catch (e) {
      fail(`${engine.id} ${JSON.stringify(options)} threw ${e}`);
    }
  }
  for (const s of engine.skills) if (!made.has(s)) fail(`${engine.id}: never made ${s} with mixed options`);
}

/* ------------------------------------------------ the checkers themselves */

// Each checker above has to catch what it is for, or passing means nothing.
{
  // Optiver's own example: grapes 8/11, cherries 8/11, 2× grapes + cherries 36/40.
  const cards: Card[] = [
    { name: "grapes", bid: 8, ask: 11, holds: { grapes: 1 } },
    { name: "cherries", bid: 8, ask: 11, holds: { cherries: 1 } },
    { name: "2× grapes + cherries", bid: 36, ask: 40, holds: { grapes: 2, cherries: 1 } },
  ];
  if (!arbOfSize(cards, 3, 6) || arbOfSize(cards, 2, 6)) fail("self-test: the orderbook search");
  if (cashOf(cards, [2, 1, -1]) !== 3 || !isArb(cards, [2, 1, -1])) fail("self-test: buy 2 grapes and a cherries, sell the bundle");
  if (isArb(cards, [1, 1, -1])) fail("self-test: short a grapes taken for an arbitrage");
  const pricey = cards.map((c) => (c.name === "grapes" ? { ...c, ask: 13 } : c));
  if (arbOfSize(pricey, 3, 6)) fail("self-test: an arbitrage found where there is none");
  const v = evaluate("8 ÷ (3 − 8 ÷ 3)", null).value;
  if (!v || v[0] !== 24n || v[1] !== 1n) fail("self-test: 8 ÷ (3 − 8 ÷ 3) = 24");
  if (evaluate("10 − 4 − 3", null).value?.[0] !== 3n || evaluate("2 + 3 × 4", null).value?.[0] !== 14n) fail("self-test: precedence");
  if (evaluate("(□ + 5) × 7 − 9", 2n).value?.[0] !== 40n) fail("self-test: the box");
  if (evaluate("3 + ", null).value !== null || evaluate("4 ÷ (2 − 2)", null).value !== null) fail("self-test: bad expressions");
  if (!quotientThenMore("12 ÷ 3 × 2") || !quotientThenMore("(□ + 1) ÷ (2 + 1) ÷ 2") || quotientThenMore("(12 ÷ 3) × 2") || quotientThenMore("12 × 3 ÷ 2")) fail("self-test: a ÷ b × c");
  if (editDistance("kitten", "sitting") !== 3 || editDistance("", "ab") !== 2) fail("self-test: edit distance");
  if (!nearMiss("K7-DQ4", "K7-DO4") || !nearMiss("K7-DQ4", "7K-DQ4") || !nearMiss("K7-DQ4", "KD-7Q4")) fail("self-test: near misses");
  if (nearMiss("K7-DQ4", "K7-DQ4") || nearMiss("K7-DQ4", "K7-DQ9") || nearMiss("K7-DQ4", "K7D-Q4") || nearMiss("K7-DQ4", "Q7-DK4")) fail("self-test: not near misses");
}

// makeMemory straight, for a skill it does not know: it still makes something of its own.
if (!memoryEngine.skills.includes(makeMemory(rng(3), "math.add", {}).skill)) fail("makeMemory: unknown skill");

console.log(
  `orderbook: ${puzzles} puzzles; cards per example: bundle ${JSON.stringify(sizes["arb.bundle"])}, chain ${JSON.stringify(sizes["arb.chain"])}; profits ${JSON.stringify(profits)}; most draws for one puzzle ${maxTries}; ${bruteTrades.toLocaleString("en")} brute-force trades`,
);
console.log(`memory: ${memoryQs} questions; families ${JSON.stringify(seenFamilies)}`);
for (const [kinds, seen] of kindsSeen) {
  for (const id of Object.keys(kinds)) if (!seen[id]) fail(`kind ${id} is never made`);
  console.log(`kinds: ${JSON.stringify(seen)}`);
}
{
  const spread = tells.spreadHit / tells.puzzles;
  const chance = tells.spreadChance / tells.puzzles;
  if (spread > chance + 0.08) fail(`the tightest spread is the mispriced card ${(spread * 100).toFixed(0)}% of the time (chance ${(chance * 100).toFixed(0)}%)`);
  const part = tells.partMispriced / tells.bundles;
  if (part < 0.25 || part > 0.75) fail(`a part, not the bundle, is the mispriced card in ${(part * 100).toFixed(0)}% of bundle puzzles`);
  const alike = Object.entries(tells.alike).map(([skill, t]) => {
    if (t.hit / t.n > t.chance / t.n + 0.08) fail(`${skill}: the choice most like the others is the answer ${((t.hit / t.n) * 100).toFixed(0)}% of the time (chance ${((t.chance / t.n) * 100).toFixed(0)}%)`);
    return `${skill} ${((t.hit / t.n) * 100).toFixed(0)}% (chance ${((t.chance / t.n) * 100).toFixed(0)}%)`;
  });
  console.log(
    `shortcuts: tightest spread is the mispriced card ${(spread * 100).toFixed(0)}% (chance ${(chance * 100).toFixed(0)}%); a part is mispriced in ${(part * 100).toFixed(0)}% of bundle puzzles; choice most like the others is the answer: ${alike.join(", ")}`,
  );
}
console.log(`slowest make(): ${slowest.toFixed(2)} ms`);
if (failures > 0) {
  console.error(`${failures} failure(s)`);
  process.exit(1);
}
console.log("ok");

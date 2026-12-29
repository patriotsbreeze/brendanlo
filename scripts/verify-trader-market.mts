/* Checks the market-making game (/trader, _lib/market.ts):
 *
 *   - every public fair value and every informed trader's value against brute
 *     force over the raw outcomes (all 2^20 coin sequences, every ordered deal of
 *     five cards, every roll) and against closed forms;
 *   - the fair value after trades against an independent enumeration, and
 *     against a simulation of the other side;
 *   - the other side never trades against itself (never buys at or above what
 *     it thinks it is worth, never sells at or below, never both);
 *   - every round score, quote quality and item is in [0, 1], the attempts it
 *     makes pass parseAttempt, and good quoting outscores bad.
 *
 *   node scripts/verify-trader-market.mts
 */

import { parseAttempt, stamp, type Attempt } from "../src/app/(trader)/trader/_lib/attempts.ts";
import { ALL_DRILLS, drillById } from "../src/app/(trader)/trader/_lib/drills.ts";
import {
  checkQuote,
  counterparty,
  fairValue,
  finishRound,
  fmt,
  GAMES,
  insiderValue,
  makeRounds,
  MARKET_DRILLS,
  noiseOdds,
  publicFair,
  quality,
  quoteStep,
  summarize,
  tradeAt,
  valuesText,
  type Game,
  type GameId,
  type Quote,
  type Round,
  type Step,
  type Trade,
} from "../src/app/(trader)/trader/_lib/market.ts";
import { rng } from "../src/app/(trader)/trader/_lib/questions.ts";
import { SKILL_IDS } from "../src/app/(trader)/trader/_lib/skills.ts";
import { TEST_ID } from "../src/app/(trader)/trader/_lib/attempts.ts";

let failures = 0;
let checks = 0;
const fail = (msg: string) => {
  failures++;
  if (failures <= 30) console.error("FAIL", msg);
};
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) fail(msg);
};
const near = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

/* ------------------------------------------------- raw outcomes, by hand */

type Raw = { parts: number[]; p: number; x: number };

/** Every raw outcome, written out without market.ts: the coin game from all
 * 2^20 flip sequences, the cards from every ordered deal. */
function raw(id: GameId): Raw[] {
  const out: Raw[] = [];
  if (id === "dice3") {
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) out.push({ parts: [a, b, c], p: 1 / 216, x: a + b + c });
  } else if (id === "dice2prod") {
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) out.push({ parts: [a, b], p: 1 / 36, x: a * b });
  } else if (id === "cards5") {
    for (let a = 1; a <= 10; a++)
      for (let b = 1; b <= 10; b++)
        for (let c = 1; c <= 10; c++)
          for (let d = 1; d <= 10; d++)
            for (let e = 1; e <= 10; e++) {
              if (new Set([a, b, c, d, e]).size < 5) continue;
              out.push({ parts: [a, b, c, d, e], p: 1 / 30240, x: a + b + c + d + e });
            }
  } else {
    for (let mask = 0; mask < 1 << 20; mask++) {
      const parts = [0, 0, 0, 0];
      for (let f = 0; f < 20; f++) if (mask & (1 << f)) parts[Math.floor(f / 5)]++;
      out.push({ parts, p: 1 / (1 << 20), x: parts[0] + parts[1] + parts[2] + parts[3] });
    }
  }
  return out;
}

type Avg = Map<string, { p: number; px: number }>;
const add = (m: Avg, k: string, p: number, x: number) => {
  const s = m.get(k);
  if (s) {
    s.p += p;
    s.px += p * x;
  } else m.set(k, { p, px: p * x });
};

/** Brute-force E[x | first d parts] and E[x | first d parts, last part], for every d. */
function bruteTables(id: GameId) {
  const game = GAMES[id];
  const n = game.parts.length;
  const pub: Avg[] = [];
  const ins: Avg[] = [];
  for (let d = 0; d < n; d++) {
    pub.push(new Map());
    ins.push(new Map());
  }
  let mass = 0;
  for (const o of raw(id)) {
    mass += o.p;
    for (let d = 0; d < n; d++) {
      const pre = o.parts.slice(0, d).join(",");
      add(pub[d], pre, o.p, o.x);
      add(ins[d], `${pre}|${o.parts[n - 1]}`, o.p, o.x);
    }
  }
  check(near(mass, 1, 1e-9), `${id}: chances add to ${mass}`);
  return { pub, ins };
}

/** Closed forms, for a second opinion. */
function closedPublic(id: GameId, shown: number[]): number {
  const s = shown.reduce((a, b) => a + b, 0);
  const d = shown.length;
  if (id === "dice3") return s + 3.5 * (3 - d);
  if (id === "flips20") return s + 2.5 * (4 - d);
  if (id === "cards5") return s + ((5 - d) * (55 - s)) / (10 - d);
  return d === 0 ? 12.25 : 3.5 * shown[0];
}
function closedInsider(id: GameId, shown: number[], last: number): number {
  const s = shown.reduce((a, b) => a + b, 0);
  const d = shown.length;
  if (id === "dice3") return s + last + 3.5 * (2 - d);
  if (id === "flips20") return s + last + 2.5 * (3 - d);
  if (id === "cards5") return s + last + ((4 - d) * (55 - s - last)) / (9 - d);
  return d === 0 ? 3.5 * last : shown[0] * last;
}

const brute = new Map<GameId, ReturnType<typeof bruteTables>>();
const ids = Object.keys(GAMES) as GameId[];
let tabled = 0;
for (const id of ids) {
  const game = GAMES[id];
  const t = bruteTables(id);
  brute.set(id, t);
  for (let d = 0; d < game.parts.length; d++) {
    for (const [k, s] of t.pub[d]) {
      const shown = k === "" ? [] : k.split(",").map(Number);
      const want = s.px / s.p;
      tabled++;
      check(near(publicFair(game, shown), want), `${id}: public fair given [${k}] is ${publicFair(game, shown)}, brute force ${want}`);
      check(near(closedPublic(id, shown), want), `${id}: closed form given [${k}] is ${closedPublic(id, shown)}, brute force ${want}`);
    }
    for (const [k, s] of t.ins[d]) {
      const [pre, lastText] = k.split("|");
      const shown = pre === "" ? [] : pre.split(",").map(Number);
      const last = Number(lastText);
      const want = s.px / s.p;
      tabled++;
      check(near(insiderValue(game, shown, last), want), `${id}: insider value given [${pre}] and last ${last} is ${insiderValue(game, shown, last)}, brute force ${want}`);
      check(near(closedInsider(id, shown, last), want), `${id}: insider closed form given [${pre}] and last ${last}`);
    }
  }
  check(game.shown.every((s) => s < game.parts.length), `${id}: the last part is shown before the end`);
  check(game.shown.every((s, i) => i === 0 || s > game.shown[i - 1]), `${id}: shown parts must grow`);
}
console.log(`${tabled} public and insider expectations match brute force and closed forms`);

/* ------------------------------------- fair after trades, independently */

/** E[x | shown, trades], straight from the raw outcomes and the brute-force tables. */
function bruteFair(id: GameId, told: number, shown: number[], history: { quote: Quote; trade: Trade }[]): number {
  const game = GAMES[id];
  const n = game.parts.length;
  const t = brute.get(id)!;
  const m = game.maxWidth / 2;
  let w = 0;
  let wx = 0;
  for (const o of rawCache(id)) {
    if (shown.some((v, i) => o.parts[i] !== v)) continue;
    let pInf = 1;
    let pNoise = 1;
    history.forEach((h, k) => {
      const pre = o.parts.slice(0, game.shown[k]);
      const pub = t.pub[pre.length].get(pre.join(","))!;
      const pf = pub.px / pub.p;
      const ins = t.ins[pre.length].get(`${pre.join(",")}|${o.parts[n - 1]}`)!;
      const v = ins.px / ins.p;
      // A price equal to its value is no trade; the slack is for adding up floats.
      const did: Trade = v > h.quote.ask + 1e-9 ? "buy" : v < h.quote.bid - 1e-9 ? "sell" : "none";
      if (did !== h.trade) pInf = 0;
      // A hunch uniform on [pf − m, pf + m): the chance it lands past each price.
      const up = Math.min(1, Math.max(0, (pf + m - h.quote.ask) / (2 * m)));
      const down = Math.min(1, Math.max(0, (h.quote.bid - pf + m) / (2 * m)));
      pNoise *= h.trade === "buy" ? up : h.trade === "sell" ? down : 1 - up - down;
    });
    const l = told * pInf + (1 - told) * pNoise;
    w += o.p * l;
    wx += o.p * l * o.x;
  }
  return wx / w;
}
const raws = new Map<GameId, Raw[]>();
const rawCache = (id: GameId) => {
  let r = raws.get(id);
  if (!r) {
    // The coin game by blocks here: 2^20 per call is too slow, and the blocks'
    // chances were checked against all 2^20 sequences above.
    r = id === "flips20" ? blocks() : raw(id);
    raws.set(id, r);
  }
  return r;
};
function blocks(): Raw[] {
  const c = [1, 5, 10, 10, 5, 1];
  const out: Raw[] = [];
  for (let a = 0; a <= 5; a++)
    for (let b = 0; b <= 5; b++)
      for (let d = 0; d <= 5; d++)
        for (let e = 0; e <= 5; e++) out.push({ parts: [a, b, d, e], p: (c[a] * c[b] * c[d] * c[e]) / (1 << 20), x: a + b + d + e });
  return out;
}

const r = rng(20261215);
let scenarios = 0;
for (const id of ids) {
  const game = GAMES[id];
  for (let i = 0; i < (id === "cards5" ? 150 : 400); i++) {
    const told = r.pick([0, 0.5, 1]);
    const round: Round = {
      game: id,
      parts: game.draw(r),
      informed: told === 1 ? true : told === 0 ? false : r.chance(0.5),
      told,
      hunch: game.shown.map(() => r.next() * 2 - 1),
    };
    const steps: Step[] = [];
    for (let k = 0; k < game.shown.length; k++) {
      const shown = round.parts.slice(0, game.shown[k]);
      const pf = publicFair(game, shown);
      // Quotes of every kind: centred, off, narrow, the full width, far away.
      const w = r.pick([0.25, 1, game.maxWidth / 2, game.maxWidth]);
      const c = pf + r.pick([0, 0.5, -1, 2, -3, 0.25]) * (r.chance(0.1) ? 10 : 1);
      const quote = { bid: c - w / 2, ask: c + w / 2 };
      const want = bruteFair(id, told, shown, steps);
      const got = fairValue(game, told, shown, steps);
      scenarios++;
      check(near(got, want, 1e-9), `${id}: fair after ${steps.map((s) => s.trade).join(",") || "nothing"} given [${shown}] told ${told}: ${got}, brute force ${want}`);
      const step = quoteStep(round, steps, quote, 1);
      check(near(step.fair, want, 1e-9), `${id}: quoteStep's fair ${step.fair} is not ${want}`);
      steps.push(step);
    }
  }
}
console.log(`${scenarios} fair values after trades match an independent enumeration`);

// A worked case to read: three dice, told the other side has seen die 3, it
// buys at 11.5 when nothing is shown: die 3 is 5 or 6, so fair is 7 + 5.5.
{
  const g = GAMES.dice3;
  const f = fairValue(g, 1, [], [{ quote: { bid: 9.5, ask: 11.5 }, trade: "buy" }]);
  check(near(f, 12.5), `three dice, informed buy at 11.5: fair ${f}, want 12.5`);
  // Even odds it has seen it: 4/7 informed, so 7 + (4/7)(5.5) + (3/7)(3.5).
  const half = fairValue(g, 0.5, [], [{ quote: { bid: 9.5, ask: 11.5 }, trade: "buy" }]);
  check(near(half, 7 + (4 / 7) * 5.5 + (3 / 7) * 3.5), `three dice, maybe-informed buy at 11.5: fair ${half}`);
  // Asked exactly what it is worth, the other side passes: 7 + 5 at 12.
  check(tradeAt(insiderValue(g, [], 5), { bid: 9, ask: 12 }) === "none", "bought at exactly its value");
  check(tradeAt(insiderValue(g, [], 2), { bid: 9, ask: 12 }) === "none", "sold at exactly its value");
  // So no trade at 9 at 12 leaves die 3 as 2 to 5: with die 1 a 3, fair is 3 + 3.5 + 3.5.
  const passed = fairValue(g, 1, [3], [{ quote: { bid: 9, ask: 12 }, trade: "none" }]);
  check(near(passed, 10), `three dice, informed pass at 9 at 12: fair ${passed}, want 10`);
  // A trade with no information moves nothing.
  check(near(fairValue(g, 0, [4], [{ quote: { bid: 9.5, ask: 11.5 }, trade: "sell" }]), 11), "a noise trade moved fair");
}

/* ------------------------------------------- simulation of the other side */

/** Play many rounds with a fixed quote at each step (public fair ± 1 off a
 * fixed lean), bucket them by what the player saw, and compare the average
 * hidden number in each bucket with fairValue. Checks the model of the other
 * side against what counterparty() actually does. */
function simulate(id: GameId, told: number, quotesSeen: number, runs: number, seed: number) {
  const game = GAMES[id];
  const s = rng(seed);
  const buckets = new Map<string, { n: number; sum: number; sq: number; shown: number[]; history: { quote: Quote; trade: Trade }[] }>();
  let traded = 0;
  for (let i = 0; i < runs; i++) {
    const round: Round = {
      game: id,
      parts: game.draw(s),
      informed: told === 1 ? true : told === 0 ? false : s.chance(told),
      told,
      hunch: game.shown.map(() => s.next() * 2 - 1),
    };
    const history: { quote: Quote; trade: Trade }[] = [];
    for (let k = 0; k < quotesSeen; k++) {
      const pf = publicFair(game, round.parts.slice(0, game.shown[k]));
      const quote = { bid: pf - 1 + 0.5 * k, ask: pf + 1 + 0.5 * k };
      const c = counterparty(round, k, quote);
      // Never against itself: a trade is always good for it by its own value.
      check(c.trade === tradeAt(c.theirs, quote), `${id}: traded ${c.trade} at ${quote.bid}/${quote.ask} valuing it ${c.theirs}`);
      if (c.trade === "buy") check(c.theirs > quote.ask, `${id}: bought at ${quote.ask}, valuing it ${c.theirs}`);
      if (c.trade === "sell") check(c.theirs < quote.bid, `${id}: sold at ${quote.bid}, valuing it ${c.theirs}`);
      if (c.trade === "none") check(c.theirs >= quote.bid && c.theirs <= quote.ask, `${id}: passed on a good trade`);
      const want = round.informed
        ? closedInsider(id, round.parts.slice(0, game.shown[k]), round.parts[round.parts.length - 1])
        : NaN;
      if (round.informed) check(near(c.theirs, want), `${id}: the informed side values it at ${c.theirs}, not ${want}`);
      else check(c.theirs >= pf - game.maxWidth / 2 && c.theirs < pf + game.maxWidth / 2, `${id}: a hunch out of range`);
      if (c.trade !== "none") traded++;
      history.push({ quote, trade: c.trade });
    }
    const shown = round.parts.slice(0, game.shown[quotesSeen]);
    const key = `${shown.join(",")}/${history.map((h) => h.trade).join(",")}`;
    const b = buckets.get(key) ?? { n: 0, sum: 0, sq: 0, shown, history };
    const x = game.value(round.parts);
    b.n++;
    b.sum += x;
    b.sq += x * x;
    buckets.set(key, b);
  }
  let compared = 0;
  let worst = 0;
  for (const [key, b] of buckets) {
    if (b.n < 1500) continue;
    const mean = b.sum / b.n;
    const sd = Math.sqrt(Math.max(0, b.sq / b.n - mean * mean));
    const se = sd / Math.sqrt(b.n);
    const f = fairValue(game, told, b.shown, b.history);
    const z = se > 0 ? Math.abs(f - mean) / se : Math.abs(f - mean) < 1e-9 ? 0 : Infinity;
    worst = Math.max(worst, z);
    compared++;
    check(z < 5, `${id} told ${told}: after ${key} simulation averages ${mean.toFixed(3)} ± ${se.toFixed(3)}, fairValue says ${f}`);
  }
  console.log(`  ${id}, told ${told}: ${runs} simulated rounds, ${traded} trades, ${compared} buckets, worst ${worst.toFixed(2)} standard errors`);
}
console.log("simulation against fairValue (and the other side never trading against itself):");
simulate("dice3", 0.5, 1, 200_000, 1);
simulate("dice3", 0.5, 2, 400_000, 2);
simulate("dice3", 1, 2, 200_000, 3);
simulate("dice3", 0, 1, 200_000, 4);
simulate("cards5", 1, 1, 200_000, 5);
simulate("dice2prod", 0.5, 1, 200_000, 6);
simulate("flips20", 0.5, 2, 300_000, 7);

/* ------------------------------------------------------------ scoring */

type Strategy = (game: Game, fair: number, pf: number, position: number, s: ReturnType<typeof rng>) => Quote;
const STRATEGIES: Record<string, Strategy> = {
  // Centred on the true fair, half the max width: what the game asks for.
  sharp: (g, fair) => ({ bid: fair - g.maxWidth / 4, ask: fair + g.maxWidth / 4 }),
  // The same, but never learning from trades: centred on the public fair.
  deaf: (g, _f, pf) => ({ bid: pf - g.maxWidth / 4, ask: pf + g.maxWidth / 4 }),
  // As wide as allowed, on the true fair.
  wide: (g, fair) => ({ bid: fair - g.maxWidth / 2, ask: fair + g.maxWidth / 2 }),
  // Anywhere near, any width.
  random: (g, _f, pf, _p, s) => {
    const w = Math.max(0.01, s.next() * g.maxWidth);
    const c = pf + (s.next() * 2 - 1) * g.maxWidth;
    return { bid: c - w / 2, ask: c + w / 2 };
  },
  // Nowhere near.
  absurd: (g, _f, _pf, _p, s) => (s.chance(0.5) ? { bid: 999, ask: 999 + g.maxWidth } : { bid: -999 - 0.5, ask: -999 }),
};

const means: Record<string, Record<string, number>> = {};
let rounds = 0;
for (const spec of MARKET_DRILLS) {
  for (const [name, play] of Object.entries(STRATEGIES)) {
    let sum = 0;
    let count = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = rng(seed * 7919);
      const list = makeRounds(spec, seed);
      check(list.length === spec.questions, `${spec.id}: ${list.length} rounds, not ${spec.questions}`);
      const results = list.map((round) => {
        const game = GAMES[round.game];
        const steps: Step[] = [];
        for (let k = 0; k < game.shown.length; k++) {
          const shown = round.parts.slice(0, game.shown[k]);
          const fair = fairValue(game, round.told, shown, steps);
          const quote = play(game, fair, publicFair(game, shown), steps.at(-1)?.position ?? 0, s);
          steps.push(quoteStep(round, steps, quote, s.int(500, 20000)));
        }
        const res = finishRound(round, steps);
        rounds++;
        check(res.score >= 0 && res.score <= 1, `${spec.id}: round score ${res.score}`);
        check(res.quality.every((q) => q >= 0 && q <= 1), `${spec.id}: quality ${res.quality}`);
        check([res.width, res.update, res.edgeScore].every((v) => v >= 0 && v <= 1), `${spec.id}: parts out of range`);
        // P&L by hand: what was sold, less what was bought, plus what is left at the value.
        let pnl = 0;
        let pos = 0;
        let edge = 0;
        for (const st of steps) {
          if (st.trade === "buy") {
            pnl += st.quote.ask;
            pos--;
            edge += st.quote.ask - st.worth;
          }
          if (st.trade === "sell") {
            pnl -= st.quote.bid;
            pos++;
            edge += st.worth - st.quote.bid;
          }
        }
        pnl += pos * game.value(round.parts);
        check(near(res.pnl, pnl, 1e-9), `${spec.id}: p&l ${res.pnl}, by hand ${pnl}`);
        check(near(res.edge, edge, 1e-9), `${spec.id}: edge ${res.edge}, by hand ${edge}`);
        check(res.coach.length > 20 && !/NaN|undefined|Infinity/.test(res.coach), `${spec.id}: coach line "${res.coach}"`);
        return res;
      });
      const { score, max, items } = summarize(spec, results);
      check(max === spec.questions && score >= 0 && score <= max, `${spec.id}: attempt ${score} / ${max}`);
      check(items.length === 3 * spec.questions, `${spec.id}: ${items.length} items`);
      for (const [skill, ms, outcome, points] of items) {
        check(SKILL_IDS.has(skill) && skill.startsWith("mm."), `${spec.id}: item skill ${skill}`);
        check(points >= 0 && points <= 1 && (outcome === 1 || outcome === 0) && ms >= 0, `${spec.id}: item ${skill} ${ms} ${outcome} ${points}`);
      }
      const attempt: Attempt = { ...stamp(), id: "0b5e1a52-3c1f-4c4e-9f7e-5d2a9b8c7d6e", test: spec.id, score, max, seconds: 300, items };
      check(parseAttempt(attempt) !== null, `${spec.id}: attempt does not parse`);
      // Ran out of time after two rounds: the rest count as out of time.
      const short = summarize(spec, results.slice(0, 2));
      check(short.items.length === 3 * spec.questions && short.items.slice(6).every((it) => it[2] === -1), `${spec.id}: unfinished rounds`);
      check(parseAttempt({ ...attempt, ...short }) !== null, `${spec.id}: short attempt does not parse`);
      sum += results.reduce((a, x) => a + x.score, 0);
      count += results.length;
    }
    (means[spec.id] ??= {})[name] = sum / count;
  }
  const m = means[spec.id];
  console.log(`  ${spec.id}: mean round score ${Object.entries(m).map(([k, v]) => `${k} ${v.toFixed(3)}`).join(", ")}`);
  check(m.sharp >= 0.8, `${spec.id}: sharp play only averages ${m.sharp}`);
  check(m.sharp > m.deaf && m.sharp > m.wide && m.sharp > m.random && m.random > m.absurd, `${spec.id}: scores out of order`);
  check(m.absurd < 0.2, `${spec.id}: absurd play averages ${m.absurd}`);
}
console.log(`${rounds} rounds scored, every score in [0, 1]`);

// Quote quality by hand.
{
  const g = GAMES.dice3;
  check(quality(g, 10.5, { bid: 9.5, ask: 11.5 }, 0) === 1, "centred and 2 wide is 1");
  check(near(quality(g, 10.5, { bid: 8.5, ask: 12.5 }, 0), 0.6), "centred and 4 wide is 0.6");
  check(near(quality(g, 10.5, { bid: 9, ask: 11 }, 0), 0.75), "off by 0.5 is 0.75");
  check(quality(g, 10.5, { bid: 11.5, ask: 13.5 }, 0) === 0, "off by 2 is 0");
  check(quality(g, 10.5, { bid: 9, ask: 11 }, 2) === 1, "long 2, leaning down 0.5 is fine");
  check(near(quality(g, 10.5, { bid: 9, ask: 11 }, -2), 0.75), "short 2, leaning down is not");
  check(quality(g, 10.5, { bid: 11, ask: 11 }, 0) === 0, "zero width is 0");
}

/* ---------------------------------------------------------- odds and ends */

// noiseOdds add to one and match the hunch.
for (const id of ids) {
  const g = GAMES[id];
  for (let i = 0; i < 200; i++) {
    const pf = r.next() * 30;
    const w = r.next() * g.maxWidth;
    const c = pf + (r.next() * 2 - 1) * g.maxWidth * 1.5;
    const o = noiseOdds(g, pf, { bid: c - w / 2, ask: c + w / 2 });
    check(near(o.buy + o.sell + o.none, 1) && o.buy >= 0 && o.sell >= 0 && o.none >= 0, `${id}: noise odds ${JSON.stringify(o)}`);
  }
}

// Typed quotes.
{
  const g = GAMES.dice3;
  const ok = (b: string, a: string) => "quote" in checkQuote(g, b, a);
  check(ok("9.5", "11.5") && ok("10", "14") && ok(" 9,5 ", "10") && ok(".5", "1"), "good quotes refused");
  check(!ok("10", "10") && !ok("11", "10") && !ok("9", "13.5") && !ok("", "10") && !ok("ten", "11") && !ok("1e3", "1001"), "bad quotes taken");
}

// Words.
check(valuesText([6]) === "6" && valuesText([5, 6]) === "5 or 6" && valuesText([3, 4, 5, 6]) === "3 to 6" && valuesText([1, 4, 6]) === "1, 4 or 6", "valuesText");
check(fmt(10.5) === "10.5" && fmt(-2) === "−2" && fmt(28.125) === "28.13" && fmt(-0.001) === "0", "fmt");

// Drills.
{
  const seen = new Set<string>();
  for (const spec of MARKET_DRILLS) {
    check(!seen.has(spec.id), `duplicate drill ${spec.id}`);
    seen.add(spec.id);
    check(TEST_ID.test(spec.id) && spec.id.startsWith("mm-"), `bad id ${spec.id}`);
    check(spec.engine === "market" && spec.firm === null, `${spec.id}: engine or firm`);
    check(spec.seconds >= 300 && spec.questions >= 3 && spec.target > 0 && spec.target < 1, `${spec.id}: clock or rounds`);
    check(drillById(spec.id) === spec, `${spec.id}: drillById does not find it`);
    check(JSON.stringify(makeRounds(spec, 99)) === JSON.stringify(makeRounds(spec, 99)), `${spec.id}: a seed does not fix the rounds`);
    const list = makeRounds(spec, 5);
    if (spec.options.style !== "mixed") {
      const informed = list.filter((x) => x.informed).length;
      check(Math.abs(informed - list.length / 2) <= 0.5, `${spec.id}: ${informed} informed of ${list.length}`);
      check(list.every((x) => x.told === (x.informed ? 1 : 0)), `${spec.id}: told does not match`);
    } else check(list.every((x) => x.told === 0.5), `${spec.id}: mixed should not tell`);
  }
  check(MARKET_DRILLS.every((d) => ALL_DRILLS().includes(d)), "ALL_DRILLS leaves a market drill out");
}

// Speed: the slowest fair value, once the tables are built.
{
  let slowest = 0;
  for (const id of ids) {
    const g = GAMES[id];
    for (let i = 0; i < 40; i++) {
      const parts = g.draw(r);
      const history = g.shown.slice(0, -1).map((_, k) => ({ quote: { bid: 20 - k, ask: 22 + k }, trade: r.pick<Trade>(["buy", "sell", "none"]) }));
      const t = performance.now();
      fairValue(g, 0.5, parts.slice(0, g.shown.at(-1)), history);
      slowest = Math.max(slowest, performance.now() - t);
    }
  }
  console.log(`slowest fair value: ${slowest.toFixed(2)} ms`);
  check(slowest < 50, `fair value took ${slowest} ms`);
}

console.log(failures === 0 ? `ok: ${checks} checks` : `${failures} of ${checks} checks failed`);
process.exit(failures === 0 ? 0 : 1);

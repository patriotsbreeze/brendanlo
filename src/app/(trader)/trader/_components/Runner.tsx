"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { stamp, type Attempt, type Item } from "../_lib/attempts";
import type { DrillSpec, Scoring } from "../_lib/drills";
import { ENGINES } from "../_lib/engines";
import { guardProgress } from "../_lib/inProgress";
import {
  checkArbitrage,
  grade,
  rng,
  type Engine,
  type EngineId,
  type EngineOptions,
  type Given,
  type Question,
  type Rng,
} from "../_lib/questions";
import { KIND_TAG, SKILL_IDS } from "../_lib/skills";
import { ChoiceInput, typing } from "./ChoiceInput";
import { IntervalInput } from "./IntervalInput";
import { NumberInput } from "./NumberInput";
import { OrderbookInput } from "./OrderbookInput";
import { RankInput } from "./RankInput";
import { RecallInput } from "./RecallInput";
import { Review, type Asked } from "./Review";
import { useTrader } from "./TraderProvider";

/* Runs any engine drill the way the real test runs: the rules, a countdown,
 * then one question at a time under the whole test's clock (and each
 * question's, if it has one), nothing marked until the end. Then it records the
 * attempt and shows the review.
 *
 * The questions are made during the countdown, so none is made while the
 * clock runs. Times are performance.now(), and every deadline is settled at the
 * moment it fell, not when a timer got round to it: a slowed-down background
 * tab gets no extra time, and an answer after a deadline does not count. */

// ------------------------------------------------------------ the questions

/** What is wrong with a question an engine made, or null if nothing. A wrong
 * answer key is the worst thing a trainer can have, so anything that does not
 * add up is thrown away and made again. */
export function flaw(q: Question): string | null {
  if (typeof q !== "object" || q === null) return "not a question";
  if (!SKILL_IDS.has(q.skill)) return `unknown skill "${q.skill}"`;
  if (typeof q.prompt !== "string" || !q.prompt.trim()) return "no prompt";
  switch (q.kind) {
    case "choice": {
      if (!Array.isArray(q.choices) || q.choices.length < 2) return "fewer than two choices";
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) return "the answer is not a choice";
      if (new Set(q.choices.map((c) => String(c).trim())).size !== q.choices.length) return "two choices read the same";
      return null;
    }
    case "number":
      if (!Number.isFinite(q.answer)) return "the answer is not a number";
      if (q.tolerance !== undefined && !(q.tolerance >= 0)) return "a bad tolerance";
      return null;
    case "interval":
      if (!Number.isFinite(q.answer)) return "the answer is not a number";
      if (q.scale === "ratio" && !(q.answer > 0)) return "a ratio scale needs a positive answer";
      if (q.scale === "absolute" && q.span !== undefined && !(q.span > 0)) return "a bad span";
      return null;
    case "rank": {
      const n = Array.isArray(q.items) ? q.items.length : 0;
      if (n < 2) return "fewer than two items";
      const ok =
        Array.isArray(q.order) &&
        q.order.length === n &&
        new Set(q.order).size === n &&
        q.order.every((v) => Number.isInteger(v) && v >= 0 && v < n);
      return ok ? null : "the order is not an ordering of the items";
    }
    case "orderbook": {
      const n = Array.isArray(q.cards) ? q.cards.length : 0;
      if (n < 1) return "no cards";
      const buy = q.example?.buy;
      const sell = q.example?.sell;
      if (!Array.isArray(buy) || !Array.isArray(sell) || buy.length !== n || sell.length !== n) {
        return "the example does not fit the cards";
      }
      if ([...buy, ...sell].some((v) => !Number.isInteger(v) || v < 0 || v > q.maxUnits)) {
        return "the example uses more units than allowed";
      }
      return checkArbitrage(q.cards, buy, sell) === null ? "the example is not an arbitrage" : null;
    }
    case "recall":
      if (typeof q.answer !== "string" || !q.answer.replace(/\s+/g, "")) return "nothing to recall";
      return q.showMs > 0 ? null : "a bad showMs";
    default:
      return `unknown kind "${(q as { kind?: unknown }).kind}"`;
  }
}

function makeOne(engine: Engine, r: Rng, i: number, options: EngineOptions): Question | null {
  for (let tries = 0; tries < 25; tries++) {
    let q: Question;
    try {
      q = engine.make(r, i, options);
    } catch (error) {
      console.error(`trader: the ${engine.id} engine threw on question ${i + 1}`, error);
      continue;
    }
    const problem = flaw(q);
    if (problem === null) return q;
    console.error(`trader: the ${engine.id} engine made a bad question (${problem}), so another is made`, q);
  }
  return null;
}

/** What makes two questions the same one. Some kinds ask in the same words every
 * time, so what they show counts too. The choices and the answer do not: the
 * same question can come back with its answer rounded another way. */
function sameness(q: Question): string {
  const shown =
    q.kind === "recall" ? q.show : q.kind === "rank" ? [...q.items].sort() : q.kind === "orderbook" ? q.cards : "";
  return JSON.stringify([q.kind, q.prompt, shown]);
}

/** Makes a test's questions in order from one seed, a slice at a time. */
function maker(spec: DrillSpec, engineId: EngineId, seed: number) {
  const engine = ENGINES[engineId];
  const r = rng(seed);
  const made: Question[] = [];
  const seen = new Set<string>();
  let i = 0;
  const one = () => {
    let q = makeOne(engine, r, i, spec.options);
    // One asked already is a free point or a doubled miss, so draw again. A
    // repeat still beats a short test, so not for ever.
    for (let tries = 0; q && seen.has(sameness(q)) && tries < 20; tries++) {
      q = makeOne(engine, r, i, spec.options) ?? q;
    }
    if (q) {
      seen.add(sameness(q));
      made.push(q);
    }
    i++;
  };
  return {
    done: () => i >= spec.questions,
    /** Make questions for about `budget` ms. */
    step(budget: number) {
      const until = performance.now() + budget;
      while (i < spec.questions && performance.now() < until) one();
    },
    all(): Question[] {
      while (i < spec.questions) one();
      return made;
    },
  };
}

// ---------------------------------------------------------------- the test

/** A question as the test goes. */
type Slot = {
  q: Question;
  /** Time on screen so far, over every visit. */
  ms: number;
  visits: number;
  given: Given | null;
  credit: number;
  misses: number;
  /** How it was left; null while to come, or on screen for the first time. */
  end: Asked["end"] | null;
};

type Live = {
  /** When the first question came up. */
  startedAt: number;
  slots: Slot[];
  /** Still to come after the one on screen, in order. */
  queue: number[];
  /** The one on screen. */
  cur: number;
  /** When it came up. */
  shownAt: number;
  over: boolean;
  endedAt: number;
};

type Clock = { startedAt: number; total: number; per: number | null };

function begin(questions: Question[], at: number): Live {
  return {
    startedAt: at,
    slots: questions.map((q, i) => ({ q, ms: 0, visits: i === 0 ? 1 : 0, given: null, credit: 0, misses: 0, end: null })),
    queue: questions.map((_, i) => i).slice(1),
    cur: 0,
    shownAt: at,
    over: false,
    endedAt: 0,
  };
}

function patched(s: Live, i: number, patch: Partial<Slot>): Slot[] {
  const slots = s.slots.slice();
  slots[i] = { ...slots[i], ...patch };
  return slots;
}

/** Leave the question on screen at `t`, and bring up the next if there is one. */
function leave(s: Live, t: number, end: Slot["end"], patch: Partial<Slot> = {}): Live {
  const slot = s.slots[s.cur];
  const slots = patched(s, s.cur, { ...patch, end, ms: slot.ms + Math.max(0, t - s.shownAt) });
  const queue = end === "returned" ? [...s.queue, s.cur] : s.queue.slice();
  const next = queue.shift();
  if (next === undefined) return { ...s, slots, queue, over: true, endedAt: t };
  slots[next] = { ...slots[next], visits: slots[next].visits + 1 };
  return { ...s, slots, queue, cur: next, shownAt: t };
}

/** End the test at `t`. The question on screen is not counted, unless it had
 * been skipped to come back to already, or had wrong tries (an orderbook). */
function stop(s: Live, t: number): Live {
  const slot = s.slots[s.cur];
  const end = slot.end ?? (slot.visits > 1 ? "returned" : slot.misses > 0 ? "time" : null);
  const slots = patched(s, s.cur, { end, ms: slot.ms + Math.max(0, t - s.shownAt) });
  return { ...s, slots, over: true, endedAt: t };
}

/** Every deadline that has passed by `t`, each at the moment it fell. */
function settle(s: Live, t: number, clock: Clock): Live {
  let out = s;
  const buzzer = clock.startedAt + clock.total;
  while (!out.over) {
    const due = clock.per === null ? Infinity : out.shownAt + clock.per;
    // A question whose own clock runs out with the test's had its full time,
    // so it ran out of time. Summed deadlines land a hair either side of the
    // buzzer, so a microsecond past it still counts.
    const own = Math.min(due, buzzer);
    if (due <= buzzer + 1e-3 && own <= t) out = leave(out, own, "time");
    else if (buzzer <= t) out = stop(out, buzzer);
    else break;
  }
  return out;
}

function scored(slot: Slot, scoring: Scoring): { outcome: 1 | 0 | -1; points: number } {
  if (slot.end === "right") return { outcome: 1, points: scoring.right * slot.credit };
  if (slot.end === "wrong") return { outcome: 0, points: scoring.wrong };
  // Skipped or out of time. An orderbook given up on after wrong tries was got
  // wrong, though it scores as a skip.
  return { outcome: slot.misses > 0 ? 0 : -1, points: scoring.skip };
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

function result(spec: DrillSpec, live: Live): { attempt: Attempt; asked: Asked[] } {
  const asked: Asked[] = live.slots.flatMap((slot, i) =>
    slot.end === null
      ? []
      : [
          {
            n: i + 1,
            q: slot.q,
            given: slot.given,
            end: slot.end,
            credit: slot.credit,
            misses: slot.misses,
            ms: Math.round(slot.ms),
            ...scored(slot, spec.scoring),
          },
        ],
  );
  // The skill with the question's kind after it, so the stats can say which
  // kind; a tag that is not one is left off rather than losing the attempt.
  const items: Item[] = asked.map((a) => [
    a.q.tag && KIND_TAG.test(a.q.tag) ? `${a.q.skill}.${a.q.tag}` : a.q.skill,
    Math.min(3_600_000, a.ms),
    a.outcome,
    round3(a.points),
  ]);
  const attempt: Attempt = {
    id: crypto.randomUUID(),
    ...stamp(),
    test: spec.id,
    score: round3(asked.reduce((sum, a) => sum + a.points, 0)),
    max: spec.questions * spec.scoring.right,
    seconds: Math.min(spec.seconds, Math.max(1, Math.round((live.endedAt - live.startedAt) / 1000))),
    items,
  };
  return { attempt, asked };
}

function shake(el: HTMLElement | null) {
  if (!el || typeof el.animate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-7px)" },
      { transform: "translateX(6px)" },
      { transform: "translateX(-3px)" },
      { transform: "translateX(0)" },
    ],
    { duration: 320, easing: "ease-out" },
  );
}

/** Whether a key went to the typed-answer box, which takes no letters. */
const numericField = (target: EventTarget | null) =>
  target instanceof HTMLInputElement && target.dataset.numeric !== undefined;

/** An empty interval bound box: a bound starts with a number, so an s there is
 * a skip. Past the number it may be a unit ("12 years"), so not then. */
const emptyBound = (target: EventTarget | null) =>
  target instanceof HTMLInputElement && target.dataset.bound !== undefined && target.value.trim() === "";

// ------------------------------------------------------------------ words

const MINUS = "−";
const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `${MINUS}${-v}` : "0");

/** 480 is "8 minutes", 90 is "90 seconds", 150 is "2 min 30 s". */
export function span(seconds: number): string {
  if (seconds < 120 && seconds % 60 !== 0) return `${seconds} seconds`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${s} s` : `${m} ${m === 1 ? "minute" : "minutes"}`;
}

const mmss = (ms: number) => {
  const all = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(all / 60)}:${String(all % 60).padStart(2, "0")}`;
};

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** How sure you must be for a guess to beat a skip: (skip − wrong) / (right −
 * wrong), as a fraction when the scores are whole. Null when a guess never
 * costs anything. */
export function breakEven(scoring: Scoring): string | null {
  const { right, wrong, skip } = scoring;
  if (wrong >= skip || right <= wrong) return null;
  const top = skip - wrong;
  const bottom = right - wrong;
  if (Number.isInteger(top) && Number.isInteger(bottom)) {
    const g = gcd(top, bottom);
    return `${top / g}/${bottom / g}`;
  }
  return `${Math.round((top / bottom) * 100)}%`;
}

function scoringRule(spec: DrillSpec): string {
  const { right, wrong, skip } = spec.scoring;
  switch (spec.engine) {
    case "interval":
      return `a lower and an upper bound that hold the answer score up to ${right}, more the tighter they are. bounds that miss, or are ×4 apart or more (0.5 apart on a probability), score ${signed(wrong)}.`;
    case "orderbook":
      return `a trade that locks in a profit scores ${signed(right)}. a wrong submit costs only time: the puzzle stays until you solve it${spec.skip === "none" ? "" : " or skip it"}.`;
    case "rank":
      return `only a fully right order scores (${signed(right)}). anything else scores ${signed(wrong)}.`;
    default: {
      // No way to skip, and no question clock to run out.
      const noSkip = spec.skip === "none" && !spec.perQuestion;
      if (wrong === 0 && (noSkip || skip === 0)) {
        return `${signed(right)} for a right answer, and nothing off for a wrong one${noSkip ? "" : " or a skip"}: a guess never costs points.`;
      }
      return noSkip
        ? `${signed(right)} for a right answer, ${signed(wrong)} for a wrong one.`
        : `${signed(right)} for a right answer, ${signed(wrong)} for a wrong one, ${signed(skip)} for a skip.`;
    }
  }
}

/** Seconds a question, as words: "6 seconds", "56 seconds", "3.5 minutes". */
function pace(seconds: number): string {
  if (seconds < 10) return `${Math.round(seconds * 10) / 10} seconds`;
  if (seconds < 90) return `${Math.round(seconds)} seconds`;
  return `${Math.round((seconds / 60) * 2) / 2} minutes`;
}

/** The rules, as the intro gives them. */
export function rules(spec: DrillSpec): string[] {
  const n = spec.questions;
  const out = [
    spec.perQuestion
      ? `${n} questions in ${span(spec.seconds)}, and at most ${span(spec.perQuestion)} on each: when a question's clock runs out it counts as skipped and the next one comes.`
      : `${n} questions in ${span(spec.seconds)}, about ${pace(spec.seconds / n)} a question.`,
    scoringRule(spec),
  ];
  const even = breakEven(spec.scoring);
  if (even && spec.engine !== "orderbook") {
    out.push(
      spec.skip === "none"
        ? `there is no skipping, and a wrong answer costs ${-spec.scoring.wrong / spec.scoring.right} times what a right one earns: be sure before you answer.`
        : `a guess pays only when you are more than ${even} sure of it. below that, skip.`,
    );
  }
  out.push(
    spec.skip === "none"
      ? spec.perQuestion
        ? "no skipping: answer to move on, or wait out the question's clock."
        : "no skipping: a question stays until you answer it."
      : spec.skip === "skip"
        ? `skip any question (s): it scores ${signed(spec.scoring.skip)} and does not come back.`
        : "skip a question (s) and it comes back after the last one, while the clock runs.",
    "it ends when the questions run out or the clock does. nothing is marked until the end.",
  );
  return out;
}

// ------------------------------------------------------------------ pieces

/** The top of the test: where you are, the whole test's clock, and each
 * question's, as thin bars. */
function Bar({
  label,
  clock,
  left,
  qLeft,
}: {
  label: string;
  clock: Clock;
  left: number;
  qLeft: number | null;
}) {
  return (
    <div className="runTop">
      <div className="status">
        <span>{label}</span>
        <span>
          {qLeft !== null && (
            <span className={qLeft <= 10_000 ? "runQClock low" : "runQClock"}>
              this one <b>{mmss(qLeft)}</b>
              {" · "}
            </span>
          )}
          <b>{mmss(left)}</b> left
        </span>
      </div>
      <div className="runBar" aria-hidden="true">
        <span style={{ transform: `scaleX(${1 - left / clock.total})` }} />
      </div>
      {clock.per !== null && (
        <div className={qLeft !== null && qLeft <= 10_000 ? "runBar per low" : "runBar per"} aria-hidden="true">
          <span style={{ transform: `scaleX(${qLeft === null ? 1 : qLeft / clock.per})` }} />
        </div>
      )}
    </div>
  );
}

const WHOLE_MARKS = [300, 60, 30, 10];
const EACH_MARKS = [30, 10];

/** The latest of `marks` (seconds left) that has been passed, as words; only
 * marks under the whole span count, so nothing is said at the start. */
function passed(marks: number[], leftMs: number, spanMs: number, what: string): string {
  const hit = marks.filter((m) => m * 1000 < spanMs && leftMs <= m * 1000);
  if (!hit.length) return "";
  const m = hit[hit.length - 1];
  return `${m >= 60 ? span(m) : `${m} seconds`} left${what}`;
}

/** The bar with its clocks running. Ticks on its own, so the question below it
 * is not drawn again ten times a second. */
function RunningBar({ label, clock, shownAt }: { label: string; clock: Clock; shownAt: number }) {
  const [now, setNow] = useState(shownAt);
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, clock.total - (now - clock.startedAt));
  const qLeft = clock.per === null ? null : Math.min(left, Math.max(0, clock.per - Math.max(0, now - shownAt)));
  return (
    <>
      <Bar label={label} clock={clock} left={left} qLeft={qLeft} />
      {/* Said at a few moments only, not every second. */}
      <p className="srOnly" aria-live="polite">
        {passed(WHOLE_MARKS, left, clock.total, "")}
      </p>
      <p className="srOnly" aria-live="polite">
        {clock.per !== null && qLeft !== null ? passed(EACH_MARKS, qLeft, clock.per, " on this question") : ""}
      </p>
    </>
  );
}

function InputFor({ q, onAnswer, locked }: { q: Question; onAnswer: (g: Given) => void; locked: boolean }) {
  switch (q.kind) {
    case "choice":
      return <ChoiceInput q={q} onAnswer={onAnswer} locked={locked} />;
    case "number":
      return <NumberInput q={q} onAnswer={onAnswer} locked={locked} />;
    case "interval":
      return <IntervalInput q={q} onAnswer={onAnswer} locked={locked} />;
    case "rank":
      return <RankInput q={q} onAnswer={onAnswer} locked={locked} />;
    case "orderbook":
      return <OrderbookInput q={q} onAnswer={onAnswer} locked={locked} />;
    case "recall":
      return <RecallInput q={q} onAnswer={onAnswer} locked={locked} />;
  }
}

/** Short prompts big, like zetamath's problems; word problems at reading size. */
const promptSize = (p: string) => (p.length <= 18 && !p.includes("\n") ? "big" : p.length <= 64 ? "mid" : "long");

function Countdown({
  spec,
  engine,
  seed,
  clock,
  onGo,
  onCancel,
}: {
  spec: DrillSpec;
  engine: EngineId;
  seed: number;
  clock: Clock;
  onGo: (questions: Question[], at: number) => void;
  onCancel: () => void;
}) {
  const [n, setN] = useState(3);
  const go = useRef(onGo);
  useEffect(() => {
    go.current = onGo;
  }, [onGo]);

  useEffect(() => {
    const make = maker(spec, engine, seed);
    let slice = 0;
    const build = () => {
      make.step(8);
      if (!make.done()) slice = window.setTimeout(build, 0);
    };
    slice = window.setTimeout(build, 0);
    const began = performance.now();
    const tick = window.setInterval(() => {
      const left = 3 - Math.floor((performance.now() - began) / 1000);
      if (left > 0) {
        setN(left);
        return;
      }
      window.clearInterval(tick);
      window.clearTimeout(slice);
      go.current(make.all(), performance.now());
    }, 50);
    return () => {
      window.clearTimeout(slice);
      window.clearInterval(tick);
    };
  }, [spec, engine, seed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <>
      <Bar label={`question 1 of ${spec.questions}`} clock={clock} left={clock.total} qLeft={clock.per} />
      <div className="runStage">
        <p className="runPrompt big runCount" aria-live="assertive">
          {n}
        </p>
      </div>
      <div className="runFoot">
        <button type="button" className="link quit" onClick={onCancel}>
          cancel (esc)
        </button>
      </div>
    </>
  );
}

function Test({
  spec,
  init,
  clock,
  onEnd,
  onQuit,
}: {
  spec: DrillSpec;
  init: Live;
  clock: Clock;
  onEnd: (live: Live) => void;
  onQuit: () => void;
}) {
  const [view, setView] = useState(init);
  const [quitting, setQuitting] = useState(false);
  const live = useRef(init);
  const ended = useRef(false);
  const end = useRef(onEnd);
  const stage = useRef<HTMLDivElement>(null);
  const shaker = useRef<HTMLDivElement>(null);
  const promptId = useId();

  useEffect(() => {
    end.current = onEnd;
  }, [onEnd]);

  const apply = useCallback((next: Live) => {
    if (ended.current || next === live.current) return;
    live.current = next;
    setView(next);
    if (next.over) {
      ended.current = true;
      end.current(next);
    }
  }, []);

  // The deadlines: looked at often, and at once when the tab is back (a hidden
  // tab's timers are slowed down, but its clock is not).
  useEffect(() => {
    const check = () => apply(settle(live.current, performance.now(), clock));
    const id = setInterval(check, 100);
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [apply, clock]);

  /** An answer to question `cur` on its `visit`-th showing. One that lands after
   * its deadline, or after the question has gone, does not count. */
  const answer = useCallback(
    (g: Given, cur: number, visit: number) => {
      const t = performance.now();
      const s = settle(live.current, t, clock);
      if (s.over || s.cur !== cur || s.slots[cur].visits !== visit) return apply(s);
      const slot = s.slots[cur];
      const { right, credit } = grade(slot.q, g);
      if (right) return apply(leave(s, t, "right", { given: g, credit }));
      if (slot.q.kind === "orderbook") {
        // Only a right answer or a skip moves on.
        apply({ ...s, slots: patched(s, cur, { given: g, misses: slot.misses + 1 }) });
        shake(shaker.current);
        return;
      }
      apply(leave(s, t, "wrong", { given: g, credit: 0 }));
    },
    [apply, clock],
  );

  const skip = useCallback(
    (cur: number, visit: number) => {
      if (spec.skip === "none") return;
      const t = performance.now();
      const s = settle(live.current, t, clock);
      if (s.over || s.cur !== cur || s.slots[cur].visits !== visit) return apply(s);
      apply(leave(s, t, spec.skip === "return" ? "returned" : "skip"));
    },
    [apply, clock, spec.skip],
  );

  const handIn = useCallback(() => {
    const t = performance.now();
    const s = settle(live.current, t, clock);
    apply(s.over ? s : stop(s, t));
  }, [apply, clock]);

  const slot = view.slots[view.cur];
  const cur = view.cur;
  const visit = slot.visits;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (quitting) onQuit();
        else setQuitting(true);
        return;
      }
      if (
        (e.key === "s" || e.key === "S") &&
        !e.repeat &&
        (!typing(e.target) || numericField(e.target) || emptyBound(e.target))
      ) {
        if (spec.skip === "none") return;
        e.preventDefault();
        skip(cur, visit);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cur, visit, quitting, onQuit, skip, spec.skip]);

  useEffect(() => {
    if (!quitting) return;
    const t = setTimeout(() => setQuitting(false), 2500);
    return () => clearTimeout(t);
  }, [quitting]);

  // Each new question gets the focus, unless its input has taken it already.
  useEffect(() => {
    const el = stage.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [cur, visit]);

  const back = view.slots.filter((s, i) => s.end === "returned" && i !== cur).length;
  const label = `question ${cur + 1} of ${view.slots.length}${visit > 1 ? ", again" : ""}${back ? ` · ${back} to come back to` : ""}`;

  return (
    <>
      <RunningBar label={label} clock={clock} shownAt={view.shownAt} />
      <div ref={stage} className="runStage" tabIndex={-1} role="group" aria-labelledby={promptId}>
        <p
          id={promptId}
          // A code to match is in the choices' font, or its O and 0 look alike.
          className={`runPrompt ${promptSize(slot.q.prompt)}${slot.q.skill === "cog.speed" ? " runChoiceMono" : ""}`}
        >
          {slot.q.prompt}
        </p>
        <div ref={shaker} className="runInput">
          <InputFor
            key={`${cur}.${visit}`}
            q={slot.q}
            locked={view.over}
            onAnswer={(g) => answer(g, cur, visit)}
          />
        </div>
        <p className="runNote" aria-live="polite">
          {slot.misses > 0 &&
            `not an arbitrage. ${slot.misses} wrong ${slot.misses === 1 ? "try" : "tries"}: fix it${spec.skip === "none" ? "" : " or skip"}.`}
        </p>
      </div>
      <div className="runFoot">
        {spec.skip !== "none" && (
          <button type="button" className="button small runSkip" aria-keyshortcuts="s" onClick={() => skip(cur, visit)}>
            {spec.skip === "return" ? "skip for now" : "skip"} <kbd>s</kbd>
          </button>
        )}
        {spec.skip === "return" && visit > 1 && (
          <button type="button" className="link" onClick={handIn}>
            hand in now
          </button>
        )}
        <button type="button" className="link quit" onClick={() => (quitting ? onQuit() : setQuitting(true))}>
          {quitting ? "quit? nothing is kept" : "quit"}
        </button>
        <span className="note" role="status">
          {quitting ? "esc or quit again to quit. nothing is kept." : ""}
        </span>
      </div>
    </>
  );
}

function Intro({ spec, engine, onStart }: { spec: DrillSpec; engine: EngineId; onStart: () => void }) {
  // Which inputs this drill asks with, from one test made with a fixed seed.
  // The options alone do not say: a typed sequences test still asks fraction
  // series as choices, and a mix takes its parts' options.
  const asks = useMemo(() => {
    const made = maker(spec, engine, 1).all();
    return {
      chosen: made.some((q) => q.kind === "choice"),
      typed: made.some((q) => q.kind === "number"),
      letters: made.some((q) => q.kind === "recall" && !/^\d+$/.test(q.answer)),
    };
  }, [spec, engine]);
  const keys = [
    asks.chosen ? "1–9 pick a choice" : "",
    asks.typed ? "enter sends a typed answer (3/8 and 25% are fine)" : "",
    spec.skip === "none" ? "" : asks.letters ? "s skips (but is a letter while you type a code)" : "s skips",
    "esc twice quits",
  ].filter(Boolean);
  return (
    <div className="runIntro">
      <h2>how it runs</h2>
      <ul>
        {rules(spec).map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="note">keys: {keys.join(", ")}.</p>
      <div className="startRow">
        <button type="button" className="button" onClick={onStart}>
          start
        </button>
        <p className="note">press start, s or enter. three seconds, then the first question.</p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ runner

type Phase =
  | { at: "intro" }
  | { at: "countdown"; seed: number }
  | { at: "test"; live: Live; clock: Clock }
  | { at: "review"; attempt: Attempt; asked: Asked[]; kept: boolean }
  | { at: "broken" };

export function Runner({ spec }: { spec: DrillSpec }) {
  const { record } = useTrader();
  const [phase, setPhase] = useState<Phase>({ at: "intro" });
  const box = useRef<HTMLElement>(null);
  const engine = spec.engine === "market" ? null : spec.engine;
  const at = phase.at;

  const start = useCallback(() => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    setPhase({ at: "countdown", seed });
    const el = box.current;
    if (el) {
      el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    }
  }, []);

  const total = spec.seconds * 1000;
  const per = spec.perQuestion ? spec.perQuestion * 1000 : null;

  const onGo = useCallback(
    (questions: Question[], startedAt: number) => {
      setPhase(
        questions.length
          ? { at: "test", live: begin(questions, startedAt), clock: { startedAt, total, per } }
          : { at: "broken" },
      );
    },
    [total, per],
  );

  const toIntro = useCallback(() => setPhase({ at: "intro" }), []);

  const finish = useCallback(
    (live: Live) => {
      const done = result(spec, live);
      // A test left to run out with nothing answered is not an attempt: a
      // question that only ran out of time was not touched.
      const kept = done.asked.some((a) => a.end !== "time" || a.misses > 0);
      if (kept) record(done.attempt);
      setPhase({ at: "review", ...done, kept });
      box.current?.scrollIntoView({ block: "start" });
    },
    [spec, record],
  );

  // s or enter starts, from anywhere on the page but a field.
  useEffect(() => {
    if (at !== "intro") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const s = (e.key === "s" || e.key === "S") && !typing(e.target);
      const enter = e.key === "Enter" && (e.target === document.body || e.target === box.current);
      if (!s && !enter) return;
      e.preventDefault();
      start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, start]);

  // A test in progress is lost if the tab closes or a link is followed, so ask
  // first. One guard for both: a new one could start while the last is still on
  // its way back from a cancelled leave, and take that for where the test is.
  const running = at === "countdown" || at === "test";
  useEffect(() => {
    if (running) return guardProgress();
  }, [running]);

  if (engine === null) {
    return <p className="note">this one is a game of its own, not a set of questions.</p>;
  }

  return (
    <section
      ref={box}
      className={`runner ${phase.at}`}
      tabIndex={-1}
      aria-label={running ? `${spec.name}, in progress` : spec.name}
    >
      {phase.at === "intro" && <Intro spec={spec} engine={engine} onStart={start} />}
      {phase.at === "countdown" && (
        <Countdown
          spec={spec}
          engine={engine}
          seed={phase.seed}
          clock={{ startedAt: 0, total, per }}
          onGo={onGo}
          onCancel={toIntro}
        />
      )}
      {phase.at === "test" && (
        <Test
          key={phase.clock.startedAt}
          spec={spec}
          init={phase.live}
          clock={phase.clock}
          onEnd={finish}
          onQuit={toIntro}
        />
      )}
      {phase.at === "review" && (
        <Review spec={spec} attempt={phase.attempt} asked={phase.asked} kept={phase.kept} onAgain={start} />
      )}
      {phase.at === "broken" && (
        <div className="runIntro">
          <p className="problemNote" role="alert">
            this drill could not make its questions. that is a bug on this end, not yours.
          </p>
          <button type="button" className="button" onClick={start}>
            try again
          </button>
        </div>
      )}
    </section>
  );
}

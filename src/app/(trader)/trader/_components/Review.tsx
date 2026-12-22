"use client";

import { useEffect, useRef, useState } from "react";
import { share, type Attempt } from "../_lib/attempts";
import type { DrillSpec } from "../_lib/drills";
import { checkArbitrage, holds, type Card, type Given, type Question } from "../_lib/questions";
import { TLink } from "./TLink";
import { useTrader } from "./TraderProvider";

/* After a test: the score against the target and your best, then every
 * question with your answer, the right one, your time and how to get it fast. */

/** A question as it went in the test, for the review. */
export type Asked = {
  /** Its number in the test, from 1. */
  n: number;
  q: Question;
  /** The last answer given, if any. */
  given: Given | null;
  /** How it was left. "returned" is skipped to come back to, and not come back to. */
  end: "right" | "wrong" | "skip" | "time" | "returned";
  /** Share of full credit, 0 to 1 (only an interval gets part). */
  credit: number;
  /** Wrong submits that did not move on (orderbooks). */
  misses: number;
  ms: number;
  outcome: 1 | 0 | -1;
  points: number;
};

const MINUS = "−";

/** A number as the page shows it: 1,125, −3, 0.55, and 1/3 ≈ 0.3333 for one
 * whose decimals do not stop. */
export function num(v: number): string {
  if (!Number.isFinite(v)) return String(v);
  const sign = v < 0 ? MINUS : "";
  const a = Math.abs(v);
  if (Number.isInteger(a)) return sign + a.toLocaleString("en-US");
  const r4 = Math.round(a * 1e4) / 1e4;
  if (Math.abs(r4 - a) <= 1e-12 * Math.max(1, a)) return sign + String(r4);
  const f = fraction(a);
  if (f) return `${sign}${f} ≈ ${sign}${r4}`;
  return sign + String(Number(a.toPrecision(6)));
}

/** a/b for a positive number with a small denominator, or null. */
function fraction(a: number): string | null {
  for (let den = 2; den <= 1000; den++) {
    const top = Math.round(a * den);
    if (top > 0 && Math.abs(top / den - a) <= 1e-9 * Math.max(1, a)) return `${top}/${den}`;
  }
  return null;
}

/** A score: whole, or to two places. */
export const pts = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return (r < 0 ? MINUS : "") + String(Math.abs(r));
};

const signed = (v: number) => (v > 0 ? `+${pts(v)}` : pts(v));
const pct = (v: number) => `${Math.round(v * 100)}%`;
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** A set of trades, in words: "buy 2 × grapes and 1 × cherries, sell 1 × the bundle". */
function trades(cards: readonly Card[], buy: readonly number[], sell: readonly number[]): string {
  const side = (counts: readonly number[]) =>
    cards.flatMap((c, i) => ((counts[i] ?? 0) > 0 ? [`${counts[i]} × ${c.name}`] : []));
  const b = side(buy);
  const s = side(sell);
  const parts = [b.length ? `buy ${b.join(" and ")}` : "", s.length ? `sell ${s.join(" and ")}` : ""].filter(Boolean);
  return parts.length ? parts.join(", ") : "no trades";
}

/** The right answer, in words. */
export function rightAnswer(q: Question): string {
  switch (q.kind) {
    case "choice":
      return q.choices[q.answer] ?? "?";
    case "number": {
      const tol = q.tolerance ?? 0;
      const loose = tol > 1e-9 * Math.max(1, Math.abs(q.answer));
      return loose ? `${num(q.answer)} (anything within ${num(tol)})` : num(q.answer);
    }
    case "interval":
      return `${num(q.answer)}${q.unit ? ` ${q.unit}` : ""}`;
    case "rank":
      return q.order.map((i) => q.items[i]).join(", then ");
    case "orderbook": {
      const profit = checkArbitrage(q.cards, q.example.buy, q.example.sell);
      return `${trades(q.cards, q.example.buy, q.example.sell)}${profit === null ? "" : `, for ${signed(profit)}`}`;
    }
    case "recall":
      return q.answer;
  }
}

/** What was given, in words. */
function yourAnswer(q: Question, g: Given): string {
  switch (g.kind) {
    case "choice":
      return q.kind === "choice" ? (q.choices[g.index] ?? "?") : "?";
    case "number":
      return num(g.value);
    case "interval":
      return `${num(g.lo)} to ${num(g.hi)}${q.kind === "interval" && q.unit ? ` ${q.unit}` : ""}`;
    case "rank":
      return q.kind === "rank" ? g.order.map((i) => q.items[i] ?? "?").join(", then ") : "?";
    case "orderbook":
      return q.kind === "orderbook" ? trades(q.cards, g.buy, g.sell) : "?";
    case "recall":
      return g.text.trim() || "nothing";
  }
}

/** Bounds that held the answer but were too wide to score. They are kept as
 * wrong (outcome 0), as they earned nothing, but they did not miss. */
const tooWide = (a: Asked) =>
  a.end === "wrong" && a.q.kind === "interval" && a.given?.kind === "interval" && holds(a.q, a.given.lo, a.given.hi);

function verdict(a: Asked): string {
  const tries = a.misses > 0 ? `${plural(a.misses, "wrong try", "wrong tries")}, then ` : "";
  switch (a.end) {
    case "right":
      return a.q.kind === "interval" ? `${signed(a.points)}` : `${tries}right`;
    case "wrong": {
      const word = a.q.kind !== "interval" ? "wrong" : tooWide(a) ? "held it, but too wide to score" : "missed it";
      return a.points !== 0 ? `${word}, ${signed(a.points)}` : word;
    }
    case "skip":
      return `${tries}skipped`;
    case "time":
      return `${tries}out of time`;
    case "returned":
      return `${tries}skipped, not come back to`;
  }
}

const missed = (a: Asked) => a.outcome !== 1;

export function Review({
  spec,
  attempt,
  asked,
  kept,
  onAgain,
}: {
  spec: DrillSpec;
  attempt: Attempt;
  asked: readonly Asked[];
  /** Whether it was recorded: not when nothing was answered. */
  kept: boolean;
  onAgain: () => void;
}) {
  const { status, username, attempts } = useTrader();
  const head = useRef<HTMLHeadingElement>(null);
  const [onlyMissed, setOnlyMissed] = useState(false);

  // To the result, not a button: whoever was mid-answer at the buzzer may still
  // press enter.
  useEffect(() => {
    head.current?.focus();
  }, [attempt.id]);

  const right = asked.filter((a) => a.outcome === 1).length;
  const wrong = asked.filter((a) => a.outcome === 0).length;
  const wide = asked.filter(tooWide).length;
  const skipped = asked.length - right - wrong;
  const unreached = Math.max(0, spec.questions - asked.length);
  const answered = right + wrong;
  const avg = asked.length ? asked.reduce((s, a) => s + a.ms, 0) / asked.length : 0;

  const mine = share(attempt);
  const goal = spec.target * attempt.max;
  const before = attempts.filter((a) => a.test === spec.id && !a.excluded && a.id !== attempt.id);
  const best = before.length ? Math.max(...before.map((a) => a.score)) : null;
  const list = onlyMissed ? asked.filter(missed) : asked;

  return (
    <div className="runReview">
      <h2 ref={head} tabIndex={-1} className="score">
        <b>{pts(attempt.score)}</b> out of {pts(attempt.max)} <span className="note">({pct(mine)})</span>
      </h2>
      <p className="lede">
        {[
          `${right} right`,
          `${wrong - wide} wrong`,
          ...(wide ? [`${wide} too wide to score`] : []),
          ...(skipped ? [`${skipped} skipped`] : []),
          ...(unreached ? [`${unreached} not reached`] : []),
        ].join(", ")}
        .{answered > 0 && ` ${pct(right / answered)} of your answers were right.`}
        {asked.length > 0 && ` ${secs(avg)} a question.`}
      </p>
      <p className="lede">
        {spec.firm ? "a strong score on the real test is about " : "the mark to aim for here is "}
        {pct(spec.target)} ({pts(goal)} of {pts(attempt.max)}).{" "}
        {attempt.score >= goal - 1e-9 ? "this clears it." : `${pts(goal - attempt.score)} short of it.`}
      </p>
      {/* With no earlier go loaded, "your first" may only mean they did not load. */}
      {(best !== null || status === "ready") && (
        <p className="lede">
          {best === null
            ? "your first go at this one."
            : `your best before this was ${pts(best)} (${pct(share({ score: best, max: attempt.max }))}), over ${plural(before.length, "go", "goes")}. ${
                attempt.score > best + 1e-9
                  ? "a new best."
                  : attempt.score >= best - 1e-9
                    ? "level with it."
                    : `${pts(best - attempt.score)} short of it.`
              }`}
        </p>
      )}

      <div className="startRow runActions">
        <button type="button" className="button" onClick={onAgain}>
          again
        </button>
        <TLink href={`/trader/stats/drills/${spec.id}`}>your stats on it</TLink>
        <TLink href="/trader/drills">back to drills</TLink>
      </div>

      {!kept && <p className="note runGuest">nothing was answered, so nothing was kept.</p>}
      {kept && status !== "loading" && !username && (
        <p className="note runGuest">
          you are not logged in, so this is kept in this browser only.{" "}
          <TLink href="/trader/account">log in</TLink> to keep it with your account.
        </p>
      )}

      {asked.length > 0 && (
        <section className="runQuestions" aria-label="every question">
          <div className="runQuestionsHead">
            <h2>every question</h2>
            {asked.some(missed) && asked.some((a) => !missed(a)) && (
              <label className="check note">
                <input type="checkbox" checked={onlyMissed} onChange={(e) => setOnlyMissed(e.target.checked)} />
                only the ones you missed
              </label>
            )}
          </div>
          <ol className="runList">
            {list.map((a) => {
              const kind = a.outcome === 1 ? "right" : a.outcome === 0 ? "miss" : "skipped";
              const partial = a.end === "right" && a.credit < 1;
              // The font the test had it in, where O and 0 differ.
              const mono = a.q.skill === "cog.speed" ? " runChoiceMono" : "";
              return (
                <li key={a.n} className={kind}>
                  <div className="runListHead">
                    <span>question {a.n}</span>
                    <span className="runVerdict">{verdict(a)}</span>
                    <span className="runTime">{secs(a.ms)}</span>
                  </div>
                  <p className={`runListPrompt${mono}`}>{a.q.prompt}</p>
                  {a.q.kind === "recall" && <p className="runListPrompt runShown">{a.q.show}</p>}
                  <dl className={`runAnswers${mono}`}>
                    {/* A full-credit answer is the answer: one line will do. */}
                    {(a.outcome !== 1 || partial) && (
                      <>
                        <dt>you</dt>
                        <dd className={a.outcome === 0 && a.given && !tooWide(a) ? "off" : a.given ? undefined : "none"}>
                          {a.given ? yourAnswer(a.q, a.given) : a.end === "time" ? "ran out of time" : "skipped"}
                          {partial && ` (${pts(a.credit)} of a point: tighter scores more)`}
                        </dd>
                      </>
                    )}
                    <dt>answer</dt>
                    <dd>{rightAnswer(a.q)}</dd>
                  </dl>
                  {a.q.explain && <p className={`note runExplain${mono}`}>{a.q.explain}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}

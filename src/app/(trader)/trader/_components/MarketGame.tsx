"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { stamp, type Attempt } from "../_lib/attempts";
import type { DrillSpec } from "../_lib/drills";
import { guardProgress } from "../_lib/inProgress";
import {
  checkQuote,
  finishRound,
  fmt,
  GAMES,
  gamesIn,
  makeRounds,
  positionText,
  quoteStep,
  sideAfter,
  sideText,
  signed,
  summarize,
  warmUp,
  WEIGHTS,
  type Game,
  type Round,
  type RoundResult,
  type Step,
} from "../_lib/market";
import { whenIdle } from "../../../(zetamath)/zetamath/_components/whenIdle";
import { noRepeat } from "./noRepeat";
import { TLink } from "./TLink";
import { useTrader } from "./TraderProvider";

/* The market-making game: "make me a market", round after round. Each round
 * has a hidden number; before each part of it comes out the player quotes a
 * bid and an ask, and the other side trades one lot at it if that is good for
 * them. After the last quote everything comes out, the position settles, and
 * the round is marked: fair at each step, the quotes, the trades, P&L, and one
 * line of coaching. At the end it records the attempt.
 *
 * All the arithmetic is in _lib/market.ts; this is only the page. */

/** "9:41". */
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const minutes = (seconds: number) => {
  const m = Math.round((seconds / 60) * 2) / 2;
  return `${m} minute${m === 1 ? "" : "s"}`;
};

const pct = (v: number) => `${Math.round(v * 100)}%`;

const tradeText = (s: Step) =>
  s.trade === "buy" ? `they bought at ${fmt(s.quote.ask)}` : s.trade === "sell" ? `they sold at ${fmt(s.quote.bid)}` : "no trade";

const quoteText = (s: Step) => `${fmt(s.quote.bid)} at ${fmt(s.quote.ask)}`;

/** The parts that came out after quote k, before the next one. */
function cameOut(game: Game, round: Round, k: number): string {
  const from = game.shown[k];
  const to = k + 1 < game.shown.length ? game.shown[k + 1] : from;
  const bits: string[] = [];
  for (let i = from; i < to; i++) bits.push(`${game.parts[i]} came up ${game.part(round.parts[i])}`);
  return bits.join(", ");
}

/** A game that is over. `kept` is whether it was recorded: not when nothing was
 * quoted. */
type Done = { at: "done"; attempt: Attempt; results: RoundResult[]; outOfTime: boolean; kept: boolean };

type Phase =
  | { at: "intro" }
  /** `saved` once the last round is in: it is recorded then, and the summary
   * waits for the player to read that round's review. */
  | { at: "play"; rounds: Round[]; startedAt: number; saved: Done | null }
  | Done;

export function MarketGame({ spec }: { spec: DrillSpec }) {
  const { record } = useTrader();
  const [phase, setPhase] = useState<Phase>({ at: "intro" });
  const box = useRef<HTMLElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  /** Back at the rules from a game, so the start button gets the focus. Not on
   * first load, which would take it from the page. */
  const quitted = useRef(false);
  const playing = phase.at === "play";
  const unsaved = phase.at === "play" && phase.saved === null;

  const start = useCallback(() => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    setPhase({ at: "play", rounds: makeRounds(spec, seed), startedAt: performance.now(), saved: null });
  }, [spec]);

  // Once the game is drawn: until then the page may be too short to scroll this far.
  useLayoutEffect(() => {
    if (playing) box.current?.scrollIntoView({ block: "start" });
    else if (quitted.current) startButton.current?.focus({ preventScroll: true });
    quitted.current = false;
  }, [playing]);

  const settle = useCallback(
    (results: RoundResult[], ms: number, outOfTime: boolean, kept: boolean): Done => {
      const { score, max, items } = summarize(spec, results);
      const attempt: Attempt = {
        ...stamp(),
        id: crypto.randomUUID(),
        test: spec.id,
        score,
        max,
        seconds: Math.min(7200, Math.max(1, Math.round(ms / 1000))),
        items,
      };
      if (kept) record(attempt);
      return { at: "done", attempt, results, outOfTime, kept };
    },
    [spec, record],
  );

  const show = useCallback((done: Done) => {
    setPhase(done);
    box.current?.scrollIntoView({ block: "start" });
  }, []);

  const outOfTime = useCallback(
    (results: RoundResult[], ms: number, quoted: boolean) => show(settle(results, ms, true, quoted)),
    [settle, show],
  );

  const complete = (results: RoundResult[], ms: number) => {
    const saved = settle(results, ms, false, true);
    setPhase((p) => (p.at === "play" ? { ...p, saved } : p));
  };

  const quit = useCallback(() => {
    quitted.current = true;
    setPhase({ at: "intro" });
  }, []);

  // A game in progress is lost if the tab closes or a link is followed, so ask
  // first.
  useEffect(() => {
    if (unsaved) return guardProgress();
  }, [unsaved]);

  return (
    <section ref={box} className={playing ? "mm playing" : "mm"} aria-label={playing ? `${spec.name}, in progress` : spec.name}>
      {phase.at === "intro" && <Intro spec={spec} onStart={start} button={startButton} />}
      {phase.at === "play" && (
        <Play
          key={phase.startedAt}
          spec={spec}
          rounds={phase.rounds}
          startedAt={phase.startedAt}
          onOutOfTime={outOfTime}
          onComplete={complete}
          onSummary={() => {
            if (phase.saved) show(phase.saved);
          }}
          onQuit={quit}
        />
      )}
      {phase.at === "done" && (
        <Summary
          spec={spec}
          attempt={phase.attempt}
          results={phase.results}
          outOfTime={phase.outOfTime}
          kept={phase.kept}
          onAgain={start}
        />
      )}
    </section>
  );
}

// ------------------------------------------------------------------- intro

function Intro({
  spec,
  onStart,
  button,
}: {
  spec: DrillSpec;
  onStart: () => void;
  button: React.RefObject<HTMLButtonElement | null>;
}) {
  const games = gamesIn(spec);
  // Five cards come out 30,240 ways. Listed while the rules are read, or the first
  // quote would wait for it. Starting before it is done only leaves the rest to do
  // then.
  useEffect(() => {
    const jobs = gamesIn(spec).flatMap((g) => (g.id === "cards5" ? warmUp(g) : []));
    let stop = () => {};
    const next = () => {
      const job = jobs.shift();
      if (!job) return;
      stop = whenIdle(() => {
        job();
        next();
      });
    };
    next();
    return () => stop();
  }, [spec]);
  const mixed = spec.options.style === "mixed";
  return (
    <div className="mmIntro">
      <h2>how it runs</h2>
      <ul>
        <li>
          {spec.questions} rounds in {minutes(spec.seconds)}. each round has a hidden number made of parts that come out one at a
          time.
        </li>
        <li>
          before each part comes out, quote a bid and an ask. the other side trades one lot at your price if it is good for them:
          it buys at your ask if it values the number above it, sells at your bid if below, and otherwise passes.
        </li>
        <li>
          {mixed
            ? "the other side has either seen the last part or seen nothing, at even odds, and you are not told which: its trades are your clue."
            : "in half the rounds the other side has seen the last part; in the rest it has seen nothing. each round says which."}{" "}
          seeing nothing, it trades on a hunch, never more than half the max width from fair on what is public.
        </li>
        <li>
          at the end the number comes out and whatever you hold settles at it. stay inside the position limit: once you are at
          it, lean or widen so that side can&apos;t trade.
        </li>
        <li>
          a round scores up to 1: {pct(WEIGHTS.quotes)} for quotes centred on fair (fair counts what their trades give away; up
          to half the max width wide is tight), {pct(WEIGHTS.edge)} for edge (your trades against what they were worth to whoever
          knew most, so luck does not count), {pct(WEIGHTS.limit)} for staying inside the limit. edge starts at half marks and
          moves with what your trades make or lose; a trader who has seen the last part never trades at a loss, so a round
          against one tops out at about {fmt(1 - WEIGHTS.edge / 2)}.
        </li>
      </ul>
      <div className="scroll">
        <table className="rows mmGames">
          <thead>
            <tr>
              <th scope="col">game</th>
              <th scope="col" className="right">
                quotes
              </th>
              <th scope="col" className="right">
                max width
              </th>
              <th scope="col" className="right">
                limit
              </th>
            </tr>
          </thead>
          <tbody>
            {games.map((g) => (
              <tr key={g.id}>
                <td>{g.name}</td>
                <td className="right">{g.shown.length}</td>
                <td className="right">{g.maxWidth}</td>
                <td className="right">
                  {g.limit} {g.limit === 1 ? "lot" : "lots"} either way
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="startRow">
        <button ref={button} type="button" className="button" onKeyDown={noRepeat} onClick={onStart}>
          start
        </button>
        <p className="note">prices can have decimals. enter in the bid box moves to the ask.</p>
      </div>
    </div>
  );
}

// -------------------------------------------------------------------- play

function Play({
  spec,
  rounds,
  startedAt,
  onOutOfTime,
  onComplete,
  onSummary,
  onQuit,
}: {
  spec: DrillSpec;
  rounds: Round[];
  startedAt: number;
  /** The clock ran out first. `quoted` is whether any quote was made. */
  onOutOfTime: (results: RoundResult[], ms: number, quoted: boolean) => void;
  /** Every round is played, with the last one's review still on screen. */
  onComplete: (results: RoundResult[], ms: number) => void;
  /** On from that review. */
  onSummary: () => void;
  onQuit: () => void;
}) {
  const total = spec.seconds * 1000;
  const [index, setIndex] = useState(0);
  const [steps, setSteps] = useState<Step[]>([]);
  const [review, setReview] = useState<RoundResult | null>(null);
  const [bid, setBid] = useState("");
  const [ask, setAsk] = useState("");
  const [error, setError] = useState("");
  const [left, setLeft] = useState(total);
  const [quitting, setQuitting] = useState(false);
  const results = useRef<RoundResult[]>([]);
  const stepFrom = useRef(startedAt);
  const quoted = useRef(false);
  const over = useRef(false);
  const bidBox = useRef<HTMLInputElement>(null);
  const askBox = useRef<HTMLInputElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);

  const round = rounds[index];
  const game = GAMES[round.game];

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    onOutOfTime(results.current, total, quoted.current);
  }, [onOutOfTime, total]);

  useEffect(() => {
    const tick = () => {
      // The last round is in: the clock stops there.
      if (over.current) return;
      const gone = performance.now() - startedAt;
      if (gone >= total) end();
      // To the second it shows, so that most ticks draw nothing.
      else setLeft(Math.ceil((total - gone) / 1000) * 1000);
    };
    const interval = setInterval(tick, 250);
    const buzzer = setTimeout(end, Math.max(0, total - (performance.now() - startedAt)));
    return () => {
      clearInterval(interval);
      clearTimeout(buzzer);
    };
  }, [end, startedAt, total]);

  /** After the last round it is kept already, so there is nothing to quit. */
  const canQuit = !(review && index + 1 >= rounds.length);

  // Two presses, as in every other drill, by the button or the key.
  const quit = useCallback(() => {
    if (quitting) onQuit();
    else setQuitting(true);
  }, [quitting, onQuit]);

  useEffect(() => {
    if (!quitting) return;
    const t = setTimeout(() => setQuitting(false), 2500);
    return () => clearTimeout(t);
  }, [quitting]);

  useEffect(() => {
    if (!canQuit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      quit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canQuit, quit]);

  // The box to type in next, or the button to go on.
  useEffect(() => {
    if (review) nextButton.current?.focus();
    else bidBox.current?.focus();
  }, [review, index, steps.length]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (over.current || review) return;
    if (performance.now() - startedAt >= total) {
      end();
      return;
    }
    const read = checkQuote(game, bid, ask);
    if ("error" in read) {
      setError(read.error);
      return;
    }
    const now = performance.now();
    const step = quoteStep(round, steps, read.quote, now - stepFrom.current);
    stepFrom.current = now;
    quoted.current = true;
    const next = [...steps, step];
    setSteps(next);
    setBid("");
    setAsk("");
    setError("");
    if (next.length === game.shown.length) {
      const res = finishRound(round, next);
      results.current = [...results.current, res];
      setReview(res);
      // Saved now, not from the button on this review: the player may leave
      // from here, or read it past the buzzer.
      if (index + 1 >= rounds.length) {
        over.current = true;
        onComplete(results.current, now - startedAt);
      }
    }
  };

  const nextRound = () => {
    if (index + 1 >= rounds.length) {
      onSummary();
      return;
    }
    setIndex(index + 1);
    setSteps([]);
    setReview(null);
    setError("");
    stepFrom.current = performance.now();
  };

  const last = steps.at(-1);
  const position = last?.position ?? 0;
  const cash = last?.cash ?? 0;
  const open = review ? game.parts.length : game.shown[steps.length];
  const typed = bid.trim() && ask.trim() ? checkQuote(game, bid, ask) : null;
  const help = error
    ? error
    : typed && "quote" in typed
      ? `centred on ${fmt((typed.quote.bid + typed.quote.ask) / 2)}, ${fmt(typed.quote.ask - typed.quote.bid)} wide`
      : "";

  return (
    <div className="mmPlay">
      <div className="status">
        <span>
          round <b>{index + 1}</b> of {rounds.length}
        </span>
        <span>
          <b>{mmss(left)}</b> left
        </span>
      </div>

      <p className="kicker mmGame">{game.name}</p>
      <p className="mmSetup">{game.setup}</p>
      <p className="note mmRules">
        {sideText(round)} · at most {game.maxWidth} wide · limit {game.limit} {game.limit === 1 ? "lot" : "lots"} either way
      </p>

      <ul className="mmParts" aria-label="the parts">
        {game.parts.map((name, i) => (
          <li key={name} className={i < open ? undefined : "mmHidden"}>
            <span>{name}</span>
            <b>{i < open ? game.part(round.parts[i]) : "?"}</b>
          </li>
        ))}
      </ul>

      <p className="mmBook" aria-live="polite">
        you are <b>{positionText(position)}</b> · cash <b>{signed(cash)}</b>
      </p>

      {steps.length > 0 && !review && (
        <ol className="mmLog">
          {steps.map((s, k) => {
            const came = cameOut(game, round, k);
            return (
              <li key={k}>
                {quoteText(s)}: {tradeText(s)}, {positionText(s.position)}
                {came && <span className="note">{` · then ${came}`}</span>}
              </li>
            );
          })}
        </ol>
      )}

      {review ? (
        <RoundReview
          game={game}
          round={round}
          result={review}
          last={index + 1 >= rounds.length}
          onNext={nextRound}
          button={nextButton}
        />
      ) : (
        <form className="mmQuote" onSubmit={submit} noValidate>
          <label>
            bid
            <input
              ref={bidBox}
              type="text"
              inputMode="decimal"
              // What enter does here: see onKeyDown.
              enterKeyHint={ask.trim() ? "go" : "next"}
              autoComplete="off"
              value={bid}
              onChange={(e) => {
                setBid(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !ask.trim()) {
                  e.preventDefault();
                  askBox.current?.focus();
                }
              }}
            />
          </label>
          <label>
            ask
            <input
              ref={askBox}
              type="text"
              inputMode="decimal"
              enterKeyHint="go"
              autoComplete="off"
              value={ask}
              onChange={(e) => {
                setAsk(e.target.value);
                setError("");
              }}
            />
          </label>
          <button type="submit" className="button">
            quote
          </button>
          <p className={error ? "mmHelp mmBad" : "mmHelp"} role={error ? "alert" : undefined}>
            {help}
          </p>
        </form>
      )}

      {canQuit && (
        <button type="button" className="link quit" onKeyDown={noRepeat} onClick={quit}>
          {quitting ? "quit? nothing is kept" : "quit (nothing is kept)"}
        </button>
      )}
      <span className="srOnly" role="status">
        {quitting ? "esc or quit again to quit. nothing is kept." : ""}
      </span>
    </div>
  );
}

function RoundReview({
  game,
  round,
  result,
  last,
  onNext,
  button,
}: {
  game: Game;
  round: Round;
  result: RoundResult;
  last: boolean;
  onNext: () => void;
  button: React.RefObject<HTMLButtonElement | null>;
}) {
  const end = result.steps.at(-1);
  return (
    <div className="mmReview" aria-live="polite">
      <p className="mmRoundScore">
        <b>{fmt(result.score)}</b> of 1 this round
      </p>
      <p>
        {game.noun} was <b>{fmt(result.value)}</b> ({round.parts.map(game.part).join(", ")}). {sideAfter(round)}.
      </p>
      <div className="scroll">
        <table className="rows mmSteps">
          <thead>
            <tr>
              <th scope="col">shown</th>
              <th scope="col" className="right">
                fair
              </th>
              <th scope="col" className="right">
                you
              </th>
              <th scope="col">trade</th>
              <th scope="col" className="right">
                position
              </th>
              <th scope="col" className="right">
                score
              </th>
            </tr>
          </thead>
          <tbody>
            {result.steps.map((s, k) => (
              <tr key={k}>
                <td>{s.shown ? round.parts.slice(0, s.shown).map(game.part).join(", ") : "nothing"}</td>
                <td className="right">{fmt(s.fair)}</td>
                <td className="right mono">{quoteText(s)}</td>
                <td>{tradeText(s)}</td>
                <td className="right">{positionText(s.position)}</td>
                <td className="right">{fmt(result.quality[k])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mmBook">
        p&amp;l <b>{signed(result.pnl)}</b>
        {end && end.position !== 0 && (
          <span className="note">
            {" "}
            (cash {signed(end.cash)}, {positionText(end.position)} settled at {fmt(result.value)})
          </span>
        )}{" "}
        · edge <b>{signed(result.edge)}</b> ·{" "}
        {result.risk ? `inside the limit of ${game.limit}` : `past the limit of ${game.limit}`}
      </p>
      <p className="callout mmCoach">{result.coach}</p>
      <div className="startRow">
        <button ref={button} type="button" className="button" onClick={onNext}>
          {last ? "see how it went" : "next round"}
        </button>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------- summary

function Summary({
  spec,
  attempt,
  results,
  outOfTime,
  kept,
  onAgain,
}: {
  spec: DrillSpec;
  attempt: Attempt;
  results: RoundResult[];
  outOfTime: boolean;
  /** Whether it was recorded: not when nothing was quoted. */
  kept: boolean;
  onAgain: () => void;
}) {
  const share = attempt.max > 0 ? Math.max(0, attempt.score) / attempt.max : 0;
  const n = results.length;
  const mean = (f: (r: RoundResult) => number) => (n ? results.reduce((a, r) => a + f(r), 0) / n : 0);
  const pnl = results.reduce((a, r) => a + r.pnl, 0);
  const edge = results.reduce((a, r) => a + r.edge, 0);
  return (
    <div className="result mmSummary">
      <p className="score">
        <b>{fmt(attempt.score)}</b> of {attempt.max}
      </p>
      <p className="note">
        {pct(share)} · a strong result is {pct(spec.target)} or better
        {outOfTime ? ` · the clock ran out after ${n} of ${attempt.max} rounds` : ""}
      </p>
      {!kept && <p className="note">nothing was quoted, so nothing was kept.</p>}

      <dl className="stats mmStats">
        <div>
          <dt>first quotes</dt>
          <dd>
            <b>{fmt(mean((r) => r.width))}</b>
            <span className="note">centred and tight, out of 1</span>
          </dd>
        </div>
        <div>
          <dt>re-quotes</dt>
          <dd>
            <b>{fmt(mean((r) => r.update))}</b>
            <span className="note">after trades and new parts</span>
          </dd>
        </div>
        <div>
          <dt>inside the limit</dt>
          <dd>
            <b>{results.filter((r) => r.risk).length}</b>
            <span className="note">of {n} rounds</span>
          </dd>
        </div>
        <div>
          <dt>p&amp;l</dt>
          <dd>
            <b>{signed(pnl)}</b>
            <span className="note">edge {signed(edge)}</span>
          </dd>
        </div>
      </dl>

      {n > 0 && (
        <div className="scroll">
          <table className="rows mmRounds">
            <thead>
              <tr>
                <th scope="col">round</th>
                <th scope="col">game</th>
                <th scope="col">other side</th>
                <th scope="col" className="right">
                  p&amp;l
                </th>
                <th scope="col" className="right">
                  score
                </th>
                <th scope="col">coaching</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => {
                const g = GAMES[r.round.game];
                return (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{g.name}</td>
                    <td>{r.round.informed ? `saw ${g.parts.at(-1)}` : "saw nothing"}</td>
                    <td className="right">{signed(r.pnl)}</td>
                    <td className="right">{fmt(r.score)}</td>
                    <td className="note">{r.coach}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="startRow">
        <button type="button" className="button" onClick={onAgain}>
          again
        </button>
        <TLink href={`/trader/stats/drills/${spec.id}`} className="link">
          your stats on it
        </TLink>
      </div>
    </div>
  );
}

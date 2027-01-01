"use client";

import { useSearchParams } from "next/navigation";
import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
} from "react";
import { describeKey, OP_NAME, OPS, STANDARD_KEY, type Op } from "../_lib/problems";
import { dayKey, dayToMs } from "../_lib/runs";
import {
  meanMs,
  missRate,
  periodOf,
  SPANS,
  stepTo,
  tally,
  weakSpots,
  within,
  type Span,
  type Stats as Tallied,
} from "../_lib/stats";
import { rankTricks } from "../_lib/tricks";
import { EnterForm } from "./Account";
import { KindTable } from "./KindTable";
import { OpTable } from "./OpTable";
import { ProblemList } from "./ProblemList";
import { ProblemMap } from "./ProblemMap";
import { ReloadWords } from "./ReloadWords";
import { useRuns } from "./RunsProvider";
import { Stat } from "./Stat";
import { WeakSpots } from "./WeakSpots";
import { whenIdle } from "./whenIdle";
import { paceNote, pct, periodLabel, secs, versusLabel } from "./statsKit";
import { useAnswers } from "./useAnswers";
import { ZLink } from "./ZLink";

const SPAN_WORDS: Record<Span, string> = { day: "day", week: "week", month: "month", all: "all time" };

const ALL_SETTINGS = "all";

/** Holds a figure's place while the answers that say it are not in. */
const BLANK = "\u00a0";

/** What the address says to show, checked, because anyone can type one. */
type View = { span: Span; day: string | null; settings: string; op: Op | null };

function readView(params: URLSearchParams): View {
  const span = SPANS.find((s) => s === params.get("span")) ?? "all";
  const day = params.get("day");
  // "2026-13-01" fits the pattern but is no date, and formatting it throws.
  const ms = day !== null && /^\d{4}-\d{2}-\d{2}$/.test(day) ? dayToMs(day) : NaN;
  const real = Number.isFinite(ms) && new Date(ms).toISOString().startsWith(day as string);
  return {
    span,
    day: real ? day : null,
    settings: params.get("settings") ?? ALL_SETTINGS,
    op: OPS.find((op) => op === params.get("op")) ?? null,
  };
}

export function Stats() {
  const { status, account, runs, loads, reload } = useRuns();
  const params = useSearchParams();
  const [today] = useState(() => dayKey(Date.now()));
  const view = useMemo(() => readView(params), [params]);
  // The view just picked, for the pickers alone: adding a period up can take a
  // moment, and the mark is not to wait for it. Everything else goes by the address.
  const [pick, setPick] = useOptimistic(view, (was: View, next: Partial<View>) => ({ ...was, ...next }));

  /** The address is the state, so a reload or a link lands on the same view. */
  const show = useCallback(
    (next: Partial<View>) =>
      startTransition(() => {
        setPick(next);
        // The address as it is now, or two quick presses would undo each other.
        const q = new URLSearchParams(window.location.search);
        for (const [key, value] of Object.entries(next)) {
          if (value === null || value === undefined) q.delete(key);
          else q.set(key, value);
        }
        window.history.replaceState(null, "", `?${q.toString()}`);
      }),
    [setPick],
  );
  const lookCloser = useCallback(
    (op: Op) => {
      show({ op });
      // Down to it, and focus too, so a keyboard carries on from there.
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("closer")?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
      document.getElementById("closer-kinds")?.focus({ preventScroll: true });
    },
    [show],
  );

  // Ahead of the answers, which it would otherwise hold up.
  useEffect(() => whenIdle(rankTricks), []);

  // The login form is gone once it works, so move to what took its place.
  const heading = useRef<HTMLHeadingElement>(null);
  const name = account?.username ?? null;
  const before = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (status === "loading") return;
    if (before.current !== undefined && before.current !== name) heading.current?.focus();
    before.current = name;
  }, [status, name]);

  const kinds = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of runs) if (!r.excluded) count.set(r.settings, (count.get(r.settings) ?? 0) + 1);
    return [...count.entries()].sort(([a, n], [b, m]) =>
      a === STANDARD_KEY ? -1 : b === STANDARD_KEY ? 1 : m - n,
    );
  }, [runs]);
  const known = (key: string) => (kinds.some(([k]) => k === key) ? key : ALL_SETTINGS);
  const settings = known(view.settings);

  // Left-out runs stay out here too: they were left out for a reason.
  const counted = useMemo(
    () => runs.filter((r) => !r.excluded && (settings === ALL_SETTINGS || r.settings === settings)),
    [runs, settings],
  );
  const played = useMemo(() => [...new Set(counted.map((r) => r.day))].sort(), [counted]);
  // Unless told otherwise, the last day played: today, if there was a run today.
  const anchor = view.day ?? played.at(-1) ?? today;
  const period = useMemo(() => periodOf(view.span, anchor), [view.span, anchor]);
  const shown = useMemo(() => counted.filter((r) => within(r.day, period)), [counted, period]);
  // Compared with the nearest period before that has runs, not an empty one.
  const prior = useMemo(() => stepTo(period, -1, played), [period, played]);
  const shownBefore = useMemo(
    () => (prior ? counted.filter((r) => within(r.day, prior)) : []),
    [counted, prior],
  );
  // The answers come apart from the runs, for these two periods alone.
  const now = useAnswers(name, loads, reload, period, shown);
  const then = useAnswers(name, loads, reload, prior, shownBefore);
  const inPeriod = now.runs;
  const stats = useMemo(() => tally(inPeriod), [inPeriod]);
  // The period before only gives comparisons. How fast it went comes with the runs,
  // so that is known before its answers are. Without them the one shown goes on alone.
  const thenFailed = then.state === "error";
  const priorStats = useMemo(
    () => (prior && !thenFailed ? tally(then.runs) : null),
    [prior, thenFailed, then.runs],
  );

  // What only answers can tell, from weak spots on down. While the next period's are
  // on their way, the last ones stay up, dimmed, so the page is never emptied under
  // whoever is reading it. By account: nobody sees what someone else's page showed.
  const [held, setHeld] = useState<{ who: string | null; stats: Tallied } | null>(null);
  if (now.state === "ready" && stats.runs > 0) {
    if (held?.stats !== stats || held.who !== name) setHeld({ who: name, stats });
  } else if (held && held.who !== name) setHeld(null);
  const waiting = now.state === "loading";
  const lower = now.state === "ready" ? stats : waiting && held?.who === name ? held.stats : null;
  const spots = useMemo(() => (lower ? weakSpots(lower) : []), [lower]);

  if (status === "loading") return <p className="lede holding roomy">loading runs…</p>;

  if (!account && status === "ready") {
    return (
      <div className="holding">
        <h1 ref={heading} tabIndex={-1}>
          log in to see your stats.
        </h1>
        <p className="lede">every account has its own, and nobody else can open them.</p>
        <EnterForm />
      </div>
    );
  }

  if (counted.length === 0) {
    // Settings only offer what has counted runs, so this is no runs, or every
    // one of them left out.
    const allOut = runs.length > 0 && status !== "error";
    return (
      <div className="holding">
        <h1 ref={heading} tabIndex={-1}>
          {status === "error" ? "couldn't load the runs." : allOut ? "every run is left out." : "no runs yet."}
        </h1>
        <p className="lede">
          {status === "error" ? (
            <>
              {"the database didn't answer. "}
              <ReloadWords />
            </>
          ) : allOut ? (
            <>
              put some back on the <ZLink href="/zetamath/graphs">graphs tab</ZLink> to see them here.
            </>
          ) : (
            <>
              finish one on the <ZLink href="/zetamath">play tab</ZLink> and its answers show up here.
            </>
          )}
        </p>
      </div>
    );
  }

  // Stepping lands on the day played, not the first of the week or month, so
  // a narrower span picked next still has runs in it.
  const earlierDay = played.findLast((d) => d < period.from);
  const laterDay = period.span === "all" ? undefined : played.find((d) => d > period.to);
  const earlier = earlierDay === undefined ? null : periodOf(view.span, earlierDay);
  const later = laterDay === undefined ? null : periodOf(view.span, laterDay);
  const total = stats.total;
  const pastTotal = priorStats?.total ?? null;
  const solved = inPeriod.reduce((n, r) => n + r.score, 0);
  // Typed in from a score sheet: a score, and no times at all.
  const untimed = inPeriod.filter((r) => r.score > 0 && Object.keys(r.ops).length === 0).length;
  const older = inPeriod.filter((r) => !r.answers && Object.keys(r.ops).length > 0).length;
  // How often a wrong digit went in is in the answers alone.
  const noMisses = waiting ? BLANK : now.state === "error" ? "–" : undefined;
  const priorMisses = then.state === "ready" && pastTotal ? missRate(pastTotal) : null;
  // Looked at closer: the one picked, or where the worst weak spot is, or the
  // slowest operation.
  const closerOps = OPS.filter((o) => lower?.answered[o]);
  const slowestOp = [...closerOps].sort(
    (a, b) => (meanMs(lower!.answered[b]!) ?? 0) - (meanMs(lower!.answered[a]!) ?? 0),
  )[0];
  const closer = (o: Op | null) =>
    o && closerOps.includes(o) ? o : (spots[0]?.kind.kind.op ?? slowestOp);
  const op = closer(view.op);

  /** One period back or on, from where the address is now: a second quick press
   * goes on from the first. */
  const step = (by: -1 | 1) => {
    const at = readView(new URLSearchParams(window.location.search));
    const from = periodOf(at.span, at.day ?? played.at(-1) ?? today);
    const day = by < 0 ? played.findLast((d) => d < from.from) : played.find((d) => d > from.to);
    if (day) show({ day });
  };

  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="srOnly">
        your stats
      </h1>
      {status === "error" && (
        <p role="status" className="note loadNote">
          couldn&rsquo;t load the recorded runs, so some may be missing. <ReloadWords />
        </p>
      )}

      <div className="filters">
        <div className="spans" role="group" aria-label="period">
          {SPANS.map((s) => (
            <button
              key={s}
              type="button"
              className="link"
              aria-pressed={pick.span === s}
              onClick={() => show({ span: s })}
            >
              {SPAN_WORDS[s]}
            </button>
          ))}
        </div>
        {kinds.length > 1 && (
          <label>
            <span className="srOnly">settings</span>
            <select value={known(pick.settings)} onChange={(e) => show({ settings: e.target.value })}>
              <option value={ALL_SETTINGS}>
                every setting ({kinds.reduce((n, [, m]) => n + m, 0)})
              </option>
              {kinds.map(([key, n]) => (
                <option key={key} value={key}>
                  {describeKey(key)} ({n})
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="periodRow">
        {period.span !== "all" && (
          <button
            type="button"
            className="link step"
            // Not disabled: that would drop the focus of whoever just stepped here.
            aria-disabled={!earlier}
            aria-label={earlier ? `back to ${periodLabel(earlier, today)}` : "nothing earlier"}
            onClick={() => step(-1)}
          >
            ‹
          </button>
        )}
        <h2 aria-live="polite">{periodLabel(period, today)}</h2>
        {period.span !== "all" && (
          <button
            type="button"
            className="link step"
            aria-disabled={!later}
            aria-label={later ? `on to ${periodLabel(later, today)}` : "nothing later"}
            onClick={() => step(1)}
          >
            ›
          </button>
        )}
        {period.span === "all" && played.length > 0 && (
          <span className="note">since {periodLabel(periodOf("day", played[0]), today)}</span>
        )}
      </div>

      {stats.runs === 0 ? (
        <p className="lede holding">
          no runs {view.span === "all" ? "yet" : `in this ${view.span}`}.{" "}
          {played.length > 0 && (
            <button type="button" className="link" onClick={() => show({ day: played.at(-1) })}>
              go to the last day played
            </button>
          )}
        </p>
      ) : (
        <>
          {thenFailed && prior && (
            <p role="status" className="note loadNote">
              couldn&rsquo;t load the answers for {versusLabel(prior, period)}, so nothing here is
              compared with it.{" "}
              <button type="button" className="link" onClick={then.retry}>
                try again
              </button>
            </p>
          )}
          <dl className="stats">
            <Stat
              label="solved"
              value={String(solved)}
              note={`in ${stats.runs} ${stats.runs === 1 ? "run" : "runs"}${stats.days > 1 ? ` over ${stats.days} days` : ""}`}
            />
            <Stat
              label="s a problem"
              value={secs(meanMs(total))}
              note={
                meanMs(total) === null
                  ? "no times for these runs"
                  : prior && pastTotal
                    ? paceNote(meanMs(total), meanMs(pastTotal), versusLabel(prior, period))
                    : ""
              }
            />
            <Stat
              label="wrong first"
              value={noMisses ?? pct(missRate(total))}
              note={
                noMisses
                  ? BLANK
                  : missRate(total) === null
                    ? "not kept for these runs"
                    : prior && priorMisses !== null
                      ? `${pct(priorMisses)} for ${versusLabel(prior, period)}`
                      : `of ${total.checked} answers`
              }
            />
            <Stat
              label="best run"
              value={String(Math.max(...inPeriod.map((r) => r.score)))}
              note={settings === ALL_SETTINGS && kinds.length > 1 ? "on any setting" : `of ${stats.runs}`}
            />
          </dl>

          <section className="statPart">
            <h2>by operation</h2>
            <OpTable stats={stats} before={priorStats} runs={inPeriod} period={period} noMisses={noMisses} />
            <p className="caption">
              wrong first is how often a wrong digit went in before the right answer.
              {prior && priorStats ? ` before is ${versusLabel(prior, period)}.` : ""}
              {!noMisses &&
                older > 0 &&
                ` ${older} of these runs ${older === 1 ? "is" : "are"} from before every answer was kept, so ${older === 1 ? "it counts" : "they count"} in the times above and nowhere below.`}
              {untimed > 0 &&
                ` ${untimed} ${untimed === 1 ? "was" : "were"} typed in by hand, with no times, so ${untimed === 1 ? "it counts" : "they count"} only in solved and best run.`}
            </p>
          </section>

          {now.state === "error" ? (
            <p role="status" className="lede holding">
              couldn&rsquo;t load the answers for these runs.{" "}
              <button type="button" className="link" onClick={now.retry}>
                try again
              </button>
            </p>
          ) : !lower ? (
            <p role="status" className="lede holding roomy">
              loading answers…
            </p>
          ) : (
            <div className="lower">
              <p role="status" className="note lowerNote">
                {waiting && "loading answers…"}
              </p>
              <div className={waiting ? "stale" : undefined} aria-busy={waiting}>
                <section className="statPart">
                  <h2>weak spots</h2>
                  <WeakSpots stats={lower} spots={spots} onPick={lookCloser} />
                  {spots.length > 0 && (
                    <p className="caption">
                      kinds of problem clearly slower than the rest of their operation, slowest first. a
                      kind needs a few answers to be listed, and would still be slow without its slowest
                      one, so a single bad answer can&rsquo;t put it here. what it costs is the time it
                      adds to an average run.
                    </p>
                  )}
                </section>

                {op && (
                  <div id="closer" className="closer">
                    <div className="closerBar">
                      <span className="note">look closer at</span>
                      <div className="spans" role="group" aria-label="operation to look closer at">
                        {closerOps.map((o) => (
                          <button
                            key={o}
                            type="button"
                            className="link"
                            aria-pressed={o === closer(pick.op)}
                            onClick={() => show({ op: o })}
                          >
                            {OP_NAME[o]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <section className="statPart">
                      <h2 id="closer-kinds" tabIndex={-1}>
                        {OP_NAME[op]}, by kind of problem
                      </h2>
                      <KindTable stats={lower} op={op} />
                      <p className="caption">
                        the line through the bars is the average for {OP_NAME[op]}. +18% is 18% slower than
                        that average. red is clearly slower, with enough answers to say so.
                      </p>
                    </section>

                    <section className="statPart">
                      <h2>where the time goes in {OP_NAME[op]}</h2>
                      <ProblemMap stats={lower} op={op} />
                      <p className="caption">
                        every problem in its place by the two numbers the game picked, and the seconds it
                        took on average. the darker, the slower.
                      </p>
                    </section>

                    <section className="statPart">
                      <h2>{OP_NAME[op]} problems, one by one</h2>
                      <ProblemList stats={lower} op={op} />
                      <p className="caption">
                        red marks a problem that came up more than once and took at least 1.5 times your
                        average for {OP_NAME[op]}.
                        wrong first counts its answers that had a wrong digit go in before the right one.
                      </p>
                    </section>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}

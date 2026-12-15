"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import {
  counted,
  DEFAULT_SPAN,
  drillSeries,
  inSpan,
  isSpan,
  pct,
  prettyFirm,
  RECENT,
  skillRows,
  SPAN_NAME,
  SPANS,
  STALE_DAYS,
  streak,
  summary,
  AIM,
  MIN_ANSWERS,
  type DrillSeries,
  type Span,
} from "../../_lib/stats";
import { TLink } from "../TLink";
import { useTrader } from "../TraderProvider";
import { ActivityStrip } from "./ActivityStrip";
import { DrillChart } from "./DrillChart";
import { FIRM_NAMES, pointsText, Stat, useToday } from "./kit";
import { NextUp } from "./NextUp";
import { ReadinessList } from "./ReadinessList";
import { SkillTable } from "./SkillTable";
import { WeakSpotList } from "./WeakSpotList";

/** The stats tab: what to do next, then for the period picked (kept in the
 * address as ?span=7d|30d|all) the totals, weak spots, skills and each test
 * over time; then firm readiness and practice, which have their own windows.
 * Logged out, it is this browser's attempts. */
export function TraderStats() {
  const { status, username, attempts } = useTrader();
  const params = useSearchParams();
  const today = useToday();
  const asked = params.get("span");
  const span: Span = isSpan(asked) ? asked : DEFAULT_SPAN;

  /** The address is the state, so a reload or a link lands on the same view. */
  const show = (next: Span) => {
    const q = new URLSearchParams(params.toString());
    q.set("span", next);
    window.history.replaceState(null, "", `?${q.toString()}`);
  };

  const all = useMemo(() => counted(attempts), [attempts]);
  const shown = useMemo(() => inSpan(attempts, span, today), [attempts, span, today]);
  const sum = useMemo(() => summary(shown), [shown]);
  const rows = useMemo(() => skillRows(shown, today, all), [shown, today, all]);
  const series = useMemo(() => drillSeries(shown), [shown]);
  const days = useMemo(() => [...new Set(all.map((a) => a.day))], [all]);

  if (status === "loading") return <p className="lede holding">loading attempts…</p>;

  const left = attempts.length - all.length;
  const whose = !username && (
    <p className="note tsWhose">
      these are the attempts on this browser. <TLink href="/trader/account">log in</TLink> to keep them, and
      see them anywhere.
    </p>
  );

  if (all.length === 0) {
    const allOut = attempts.length > 0;
    return (
      <div className="holding">
        <h1>{status === "error" ? "couldn't load your attempts." : allOut ? "every attempt is left out." : "no tests yet."}</h1>
        <p className="lede">
          {status === "error"
            ? "the server didn't answer. reload to try again."
            : allOut
              ? "left-out attempts don't count here."
              : "do a test and this fills in: your score on each test over time, how often you get each skill right and how fast, your weak spots, and how ready you are for each firm."}
        </p>
        <div className="tsEmptyNext">
          <NextUp attempts={attempts} />
        </div>
        {whose}
      </div>
    );
  }

  const run = streak(days, today);

  return (
    <>
      <h1 className="srOnly">your stats</h1>
      {status === "error" && (
        <p role="status" className="note loadNote">
          couldn&rsquo;t reach the server, so some attempts may be missing. reload to try again.
        </p>
      )}
      {whose}

      <NextUp attempts={attempts} />

      <div className="filters tsFilters">
        <div className="spans" role="group" aria-label="period">
          {SPANS.map((s) => (
            <button key={s} type="button" className="link" aria-pressed={span === s} onClick={() => show(s)}>
              {s === "all" ? SPAN_NAME[s] : `last ${SPAN_NAME[s]}`}
            </button>
          ))}
        </div>
        {left > 0 && (
          <span className="note">
            {left} left-out {left === 1 ? "attempt doesn't" : "attempts don't"} count
          </span>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="lede tsNone">
          nothing in the last {SPAN_NAME[span]}.{" "}
          <button type="button" className="link" onClick={() => show("all")}>
            see all time
          </button>
        </p>
      ) : (
        <>
          <dl className="stats">
            <Stat
              label="questions"
              value={String(sum.questions)}
              note={`in ${sum.attempts} ${sum.attempts === 1 ? "test" : "tests"}`}
            />
            <Stat
              label="right"
              value={pct(sum.accuracy)}
              note={sum.skipped ? `${sum.wrong} wrong, ${sum.skipped} skipped` : `${sum.wrong} wrong`}
            />
            <Stat
              label="minutes"
              value={String(Math.round(sum.minutes))}
              note={`over ${sum.days} ${sum.days === 1 ? "day" : "days"}`}
            />
            <Stat
              label="streak"
              value={String(run)}
              note={run === 0 ? "practise today to start one" : run === 1 ? "day" : "days in a row"}
            />
          </dl>

          <section className="statPart">
            <h2>weak spots</h2>
            <WeakSpotList rows={rows} today={today} />
            <p className="caption">
              worst first, by a weakness score out of 5: three times the share you missed (skips and running
              out of time count as misses), plus how slow your right answers are (0 at the pace that keeps
              up, 1 at four times it), plus how long since you practised it (1 at {STALE_DAYS} days or
              more). a skill needs {MIN_ANSWERS} answers to be judged, and is listed only if under {pct(AIM)}{" "}
              right or more than 10% slower than that pace.
            </p>
          </section>

          <section className="statPart">
            <h2>by skill</h2>
            <SkillTable rows={rows} />
            <p className="caption">
              right counts skips and timeouts as misses; red is under {pct(AIM)} with {MIN_ANSWERS} or more
              answers. median is the middle time of the right answers, and pace is the middle of each right
              answer&rsquo;s time against the pace that keeps up: the skill&rsquo;s benchmark, or more on a firm
              test that gives more time a question. 1.40× is 40% slower, and red once it is more than 10%
              slower. last 14 days is the share right in the last two weeks,
              whatever the period above, and beside it how many points that is up or down on everything
              before, once both have {MIN_ANSWERS} answers.
            </p>
          </section>

          <section className="statPart">
            <h2>each test</h2>
            {series.map((s) => (
              <SeriesFigure key={s.test} series={s} />
            ))}
            <p className="caption">
              every attempt, as a share of the best possible score (below zero shows as 0%), with the
              test&rsquo;s target dashed. trend is your last {RECENT} or fewer against as many before them, in
              points, counting scores below zero as they are.
            </p>
          </section>
        </>
      )}

      <section className="statPart">
        <h2>firm readiness</h2>
        <ReadinessList attempts={attempts} />
        <p className="caption">
          for each test, your best in the last 30 days against the score that is strong on the real one, up to
          100%. a firm&rsquo;s readiness is the mean over its tests, counting the ones not done in 30 days as
          0. this ignores the period above.
        </p>
      </section>

      <section className="statPart">
        <h2>practice</h2>
        <ActivityStrip attempts={all} today={today} />
      </section>
    </>
  );
}

function SeriesFigure({ series: s }: { series: DrillSeries }) {
  // Several firms' tests share a name ("online assessment"), so say whose.
  const firm = s.firm ? (FIRM_NAMES.find((f) => f.slug === s.firm)?.name ?? prettyFirm(s.firm)) : null;
  const title = firm ? `${firm}: ${s.name}` : s.name;
  const facts = [
    `best ${pct(s.best)}`,
    `last ${pct(s.last)}`,
    s.recentN > 1 ? `last ${s.recentN} averaged ${pct(s.recent)}` : null,
    s.trend === null ? null : `trend ${pointsText(s.trend)}`,
    `${s.points.length} ${s.points.length === 1 ? "attempt" : "attempts"}`,
  ].filter(Boolean);
  return (
    <figure className="tsDrill">
      <figcaption>
        <h3>
          {s.drill ? <TLink href={`/trader/drills/${s.test}`}>{title}</TLink> : title}
          {s.drill?.official && <span className="wsOp"> · {s.drill.official}</span>}
        </h3>
        <p className="note">{facts.join(" · ")}</p>
      </figcaption>
      <DrillChart series={s} title={title} />
    </figure>
  );
}

"use client";

import { useMemo } from "react";
import { attemptsAt, kindRows, pointsLost, throughTest } from "../../_lib/breakdown";
import { drillById } from "../../_lib/drills";
import {
  AIM,
  drillSeries,
  EST_AIM,
  inSpan,
  median,
  MIN_ANSWERS,
  pct,
  rawShare,
  RECENT,
  secs,
  skillRows,
  SPAN_NAME,
  STALE_DAYS,
  summary,
} from "../../_lib/stats";
import { TLink } from "../TLink";
import { useTrader } from "../TraderProvider";
import { AttemptTable } from "./AttemptTable";
import { DrillChart } from "./DrillChart";
import { pointsText, scoreText, Stat, useToday } from "./kit";
import { PointsTable } from "./PointsTable";
import { SkillTable } from "./SkillTable";
import { NothingIn, SpanPicker, useSpan } from "./Span";
import { ThroughTable } from "./ThroughTable";
import { WeakKindList } from "./WeakKindList";
import { WeakSpotList } from "./WeakSpotList";

/** One test's or drill's own stats: how it went over time, the skills and
 * kinds of question inside it that are weak, where its points went, how it
 * holds up from the first question to the last, and every attempt. For the
 * period in the address, like the stats tab. `firm` is its firm's name. */
export function TestStats({ id, firm }: { id: string; firm: string | null }) {
  const drill = drillById(id);
  const { status, username, attempts } = useTrader();
  const today = useToday();
  const [span, show] = useSpan();

  const mine = useMemo(() => attemptsAt(attempts, id), [attempts, id]);
  const shown = useMemo(() => inSpan(mine, span, today), [mine, span, today]);
  const rows = useMemo(() => skillRows(shown, today, mine), [shown, today, mine]);
  const kinds = useMemo(() => kindRows(shown), [shown]);
  const series = useMemo(() => drillSeries(shown)[0] ?? null, [shown]);
  const sum = useMemo(() => summary(shown), [shown]);
  const lost = useMemo(() => (drill ? pointsLost(shown, drill) : null), [shown, drill]);
  const through = useMemo(() => (drill ? throughTest(shown, drill) : null), [shown, drill]);

  if (!drill) return null;
  if (status === "loading") return <p className="lede holding">loading attempts…</p>;

  const left = attempts.filter((a) => a.test === id && a.excluded).length;
  const market = drill.engine === "market";
  const title = firm ? `${firm}: ${drill.name}` : drill.name;
  const whose = !username && (
    <p className="note tsWhose">
      these are the attempts on this browser. <TLink href="/trader/account">log in</TLink> to keep them, and see
      them anywhere.
    </p>
  );

  if (mine.length === 0) {
    return (
      <div className="holding">
        <p className="lede">
          {status === "error"
            ? "couldn't load your attempts. reload to try again."
            : left > 0
              ? "every attempt at this is left out, and left-out attempts don't count here."
              : `no attempts yet. take it once and this fills in: your score over time, the skills ${market ? "in it you get wrong or slow" : "and kinds of question in it you get wrong or slow, where its points go"}, and how you hold up from the first ${market ? "round" : "question"} to the last.`}
        </p>
        <p>
          <TLink className="button" href={`/trader/drills/${id}`}>
            take {drill.name}
          </TLink>
        </p>
        {whose}
      </div>
    );
  }

  // The latest of the best, by raw score, as the chart marks it.
  const bestPoint = series?.points.reduce((b, p) => (rawShare(p) >= rawShare(b) ? p : b)) ?? null;
  const answered = shown.flatMap((a) => a.items.filter(([, , o]) => o !== -1).map(([, ms]) => ms));
  const several = rows.length > 1;

  return (
    <>
      {status === "error" && (
        <p role="status" className="note loadNote">
          couldn’t reach the server, so some attempts may be missing. reload to try again.
        </p>
      )}
      {whose}
      <SpanPicker span={span} onPick={show} left={left} />

      {shown.length === 0 || !series ? (
        <NothingIn span={span} onPick={show} />
      ) : (
        <>
          <dl className="stats">
            <Stat
              label="best"
              value={pct(series.best)}
              note={
                bestPoint
                  ? `${scoreText(bestPoint.score)} of ${scoreText(bestPoint.max)}, target ${pct(drill.target)}`
                  : `target ${pct(drill.target)}`
              }
            />
            <Stat
              label={series.recentN > 1 ? `last ${series.recentN}` : "last"}
              value={pct(series.recentN > 1 ? series.recent : series.last)}
              note={series.trend === null ? "averaged" : `averaged, trend ${pointsText(series.trend)}`}
            />
            <Stat
              label="right"
              value={pct(sum.accuracy)}
              note={sum.skipped ? `${sum.wrong} wrong, ${sum.skipped} skipped` : `${sum.wrong} wrong`}
            />
            <Stat
              label={market ? "s a quote" : "s an answer"}
              value={secs(median(answered)).replace(" s", "")}
              note={`median, over ${sum.attempts} ${sum.attempts === 1 ? "attempt" : "attempts"} and ${Math.round(sum.minutes)} min`}
            />
          </dl>

          <section className="statPart">
            <h2>over time</h2>
            <DrillChart series={series} title={title} />
            <p className="caption">
              every attempt in the {span === "all" ? "whole time" : `last ${SPAN_NAME[span]}`}, as a share of the best
              possible score (below zero shows as 0%), with the target dashed. trend is your last {RECENT} or fewer
              against as many before them, in points.
            </p>
          </section>

          <section className="statPart">
            <h2>weak spots in it</h2>
            {several && (
              <>
                <h3 className="tsSub">by skill</h3>
                <WeakSpotList rows={rows} today={today} kinds={kinds} />
              </>
            )}
            {/* A market round has no kinds of question, only its three skills. */}
            {!market && (
              <>
                {several && <h3 className="tsSub">by kind of question</h3>}
                <WeakKindList rows={kinds} today={today} />
              </>
            )}
            <p className="caption">
              {market ? "skills, " : several ? "skills, and under them kinds, " : "kinds of question "}worst first, by a weakness score out of
              5: three times the share missed, plus how slow the right answers are against the pace this test needs,
              plus how long since it came up (1 at {STALE_DAYS} days). {MIN_ANSWERS} answers are needed to be judged,
              and only those under {pct(AIM)} right or more than 10% slow
              {rows.some((r) => r.credit !== null) && `, or estimates worth under ${pct(EST_AIM)} of full marks,`} are
              listed.{!market && " answers from before kinds were kept count for skills only."}
            </p>
          </section>

          {lost && (
            <section className="statPart">
              <h2>where the points go</h2>
              <PointsTable lost={lost} drill={drill} />
            </section>
          )}

          {through && through.questions > 1 && (
            <section className="statPart">
              <h2>first {market ? "round" : "question"} to last</h2>
              <ThroughTable through={through} />
              <p className="caption">
                the {market ? "rounds" : "questions"} in up to four parts, each with its share right (skips and
                timeouts count as misses) and its median right answer, over the attempts that got that far. a fade
                at the end is stamina or the clock; a cold start is warming up too late.
              </p>
            </section>
          )}

          <section className="statPart">
            <h2>by skill</h2>
            <SkillTable rows={rows} kinds={kinds} open />
            <p className="caption">
              right counts skips and timeouts as misses; red is under {pct(AIM)} with {MIN_ANSWERS} or more answers.
              pace is each right answer’s time against the pace that keeps up on this test: 1.40× is 40% slower,
              red once it is more than 10% slower. a skill’s last column is its last 14 days on this test
              {!market && ", and a kind’s is how many points it is above or below the rest of its skill"}.
            </p>
          </section>

          <section className="statPart">
            <h2>every attempt</h2>
            <AttemptTable attempts={shown} drill={drill} />
          </section>
        </>
      )}
    </>
  );
}

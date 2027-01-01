"use client";

import { useMemo } from "react";
import { share } from "../../_lib/attempts";
import { kindRows, onlySkills, type FirmPrep } from "../../_lib/breakdown";
import { drillById, type DrillSpec } from "../../_lib/drills";
import { MARKET_DRILLS } from "../../_lib/marketDrills";
import {
  AIM,
  counted,
  drillSeries,
  EST_AIM,
  inSpan,
  MIN_ANSWERS,
  pct,
  pctUnder,
  readiness,
  READY_DAYS,
  skillRows,
  STALE_DAYS,
  summary,
  weakSpots,
} from "../../_lib/stats";
import { shortDay } from "../../../../(zetamath)/zetamath/_components/chartKit";
import { TLink } from "../TLink";
import { useTrader } from "../TraderProvider";
import { ActivityStrip } from "./ActivityStrip";
import { Meter, Stat, useToday } from "./kit";
import { ReadinessList } from "./ReadinessList";
import { SeriesFigure } from "./SeriesFigure";
import { SkillTable } from "./SkillTable";
import { NothingIn, SpanPicker, useSpan } from "./Span";
import { WeakKindList } from "./WeakKindList";
import { WeakSpotList } from "./WeakSpotList";

/** One firm's stats: how ready you are for its own tests, your weak spots on
 * the skills it tests (from every answer on them, wherever they came up), the
 * kinds of question behind them, each of its tests over time, the drills its
 * guide sends you to, and your practice for it. */
export function FirmStats({ prep }: { prep: FirmPrep }) {
  const { status, username, attempts } = useTrader();
  const today = useToday();
  const [span, show] = useSpan();

  const skills = useMemo(() => new Set(prep.skills), [prep.skills]);
  const tests = useMemo(() => new Set([...prep.own, ...prep.prep]), [prep.own, prep.prep]);
  const all = useMemo(() => counted(attempts), [attempts]);
  const onSkills = useMemo(() => onlySkills(all, skills), [all, skills]);
  const shownSkills = useMemo(() => inSpan(onSkills, span, today), [onSkills, span, today]);
  const rows = useMemo(() => skillRows(shownSkills, today, onSkills), [shownSkills, today, onSkills]);
  const kinds = useMemo(() => kindRows(shownSkills), [shownSkills]);
  const mineAll = useMemo(() => all.filter((a) => tests.has(a.test)), [all, tests]);
  const mine = useMemo(() => inSpan(mineAll, span, today), [mineAll, span, today]);
  const sum = useMemo(() => summary(mine), [mine]);
  const series = useMemo(() => drillSeries(mine.filter((a) => prep.own.includes(a.test))), [mine, prep.own]);
  const ready = useMemo(
    () => (prep.own.length ? (readiness(all, today, [prep]).find((f) => f.firm === prep.slug) ?? null) : null),
    [all, today, prep],
  );

  if (status === "loading") return <p className="lede holding">loading attempts…</p>;

  const whose = !username && (
    <p className="note tsWhose">
      these are the attempts on this browser. <TLink href="/trader/account">log in</TLink> to keep them, and see
      them anywhere.
    </p>
  );
  const own = prep.own.map(drillById).filter((d): d is DrillSpec => d !== null);
  const others = prep.prep.map(drillById).filter((d): d is DrillSpec => d !== null);

  if (onSkills.length === 0 && mineAll.length === 0) {
    return (
      <div className="holding">
        <p className="lede">
          {status === "error"
            ? "couldn't load your attempts. reload to try again."
            : `nothing on ${prep.name}'s skills yet. do ${own.length ? "one of its tests" : "a drill its guide names"} and this fills in: how ready you are, your weak spots on what it tests, down to the kind of question, and each test over time.`}
        </p>
        {/* Not loaded, its zero tries would be wrong. */}
        {status !== "error" && <PrepTable own={own} others={others} attempts={all} />}
        {whose}
      </div>
    );
  }

  const worst = weakSpots(rows, today, 1)[0] ?? null;
  const answers = rows.reduce((n, r) => n + r.n, 0);
  const right = rows.reduce((n, r) => n + r.right, 0);

  return (
    <>
      {status === "error" && (
        <p role="status" className="note loadNote">
          couldn’t reach the server, so some attempts may be missing. reload to try again.
        </p>
      )}
      {whose}

      {ready && (
        <section className="statPart tsFirmReady">
          <h2>readiness</h2>
          <ReadinessList attempts={attempts} only={prep.slug} />
          <p className="caption">
            {`for each of its tests, your best in the last ${READY_DAYS} days against a strong score on the real one, up to 100%; the firm’s is the mean, counting tests not done in ${READY_DAYS} days as 0. this ignores the period below.`}
          </p>
        </section>
      )}

      <SpanPicker span={span} onPick={show} />

      {shownSkills.length === 0 && mine.length === 0 ? (
        <NothingIn span={span} onPick={show} />
      ) : (
        <>
          <dl className="stats">
            <Stat
              label="tests and drills"
              value={String(sum.attempts)}
              note={`for ${prep.name}, ${Math.round(sum.minutes)} min over ${sum.days} ${sum.days === 1 ? "day" : "days"}`}
            />
            <Stat
              label="right on its skills"
              value={pct(answers ? right / answers : null)}
              note={`of ${answers} ${answers === 1 ? "answer" : "answers"}, anywhere`}
            />
            <Stat
              label="skills"
              value={`${rows.length} of ${prep.skills.length}`}
              note={rows.length < prep.skills.length ? "it tests have come up" : "it tests have all come up"}
            />
            <Stat
              label="weakest"
              value={worst ? pctUnder(worst.row.accuracy) : "–"}
              note={worst ? worst.row.skill.name : "nothing stands out"}
            />
          </dl>

          <section className="statPart">
            <h2>weak spots for {prep.name}</h2>
            <WeakSpotList rows={rows} today={today} kinds={kinds} />
            <h3 className="tsSub">the exact kinds of question</h3>
            <WeakKindList rows={kinds} today={today} />
            <p className="caption">
              from every answer on the {prep.skills.length} skills {prep.name}’s tests and named drills ask,
              wherever you gave it. worst first, by a weakness score out of 5: three times the share missed, plus how
              slow the right answers are, plus how long since it came up (1 at {STALE_DAYS} days). {MIN_ANSWERS}{" "}
              answers are needed to be judged; only those under {pct(AIM)} right or more than 10% slow, or
              estimates worth under {pct(EST_AIM)} of full marks, are listed.
            </p>
          </section>

          {own.length > 0 && (
            <section className="statPart">
              <h2>its tests</h2>
              {series.map((s) => (
                <SeriesFigure key={s.test} series={s} bare />
              ))}
              {own
                .filter((d) => !series.some((s) => s.test === d.id))
                .map((d) => (
                  <p key={d.id} className="note">
                    <TLink href={`/trader/stats/drills/${d.id}`}>{d.name}</TLink>: nothing in this period.{" "}
                    <TLink href={`/trader/drills/${d.id}`}>
                      take it<span className="srOnly">: {d.name}</span>
                    </TLink>
                  </p>
                ))}
            </section>
          )}

          <section className="statPart">
            <h2>the drills for it</h2>
            <PrepTable own={own} others={others} attempts={mineAll} />
            <p className="caption">
              every attempt, whatever the period above. aim is the share of the best possible that is a strong score:
              on a firm’s test, as near as is known for the real one; on a one-skill drill,{" "}
              {pct(AIM)}, or {pct(EST_AIM)} in estimation; on a market game, {pct(MARKET_DRILLS[0].target)}.
            </p>
          </section>

          <section className="statPart">
            <h2>its skills</h2>
            <SkillTable rows={rows} kinds={kinds} />
            <p className="caption">
              every skill {prep.name} tests that has come up, from all your answers on it. pace is each right
              answer’s time against the pace that keeps up on the test it came up in. a kind’s last
              column is how many points it is above or below the rest of its skill.
            </p>
          </section>

          <section className="statPart">
            <h2>practice for it</h2>
            <ActivityStrip attempts={mineAll} today={today} />
          </section>
        </>
      )}
    </>
  );
}

/** The firm's tests, then the drills its guide names: tries, best, last, the
 * score to aim for, and when last done. Each links to its own stats. */
function PrepTable({
  own,
  others,
  attempts,
}: {
  own: readonly DrillSpec[];
  others: readonly DrillSpec[];
  attempts: readonly { test: string; day: string; score: number; max: number }[];
}) {
  const groups: [string, readonly DrillSpec[]][] = [
    ["its tests", own],
    ["drills its guide names", others],
  ];
  return (
    <div className="scroll">
      <table className="rows tsSkills tsPrep">
        <thead>
          <tr>
            <th scope="col">test or drill</th>
            <th scope="col" className="right">
              tries
            </th>
            <th scope="col">best</th>
            <th scope="col" className="right">
              last
            </th>
            <th scope="col" className="right">
              aim
            </th>
            <th scope="col" className="right">
              last done
            </th>
          </tr>
        </thead>
        {groups
          .filter(([, list]) => list.length > 0)
          .map(([label, list]) => (
            <tbody key={label}>
              <tr className="tsArea">
                <th scope="colgroup" colSpan={6}>
                  {label}
                </th>
              </tr>
              {list.map((d) => {
                const tries = attempts.filter((a) => a.test === d.id);
                const best = tries.length ? Math.max(...tries.map(share)) : null;
                const last = tries.length ? share(tries[tries.length - 1]) : null;
                const lastDay = tries.length ? tries.reduce((m, a) => (a.day > m ? a.day : m), tries[0].day) : null;
                return (
                  <tr key={d.id}>
                    <th scope="row" className="tsSkillName">
                      <TLink href={`/trader/stats/drills/${d.id}`}>{d.name}</TLink>{" "}
                      <span className="note">
                        ·{" "}
                        <TLink href={`/trader/drills/${d.id}`}>
                          take it<span className="srOnly">: {d.name}</span>
                        </TLink>
                      </span>
                    </th>
                    <td className="right">{tries.length}</td>
                    <td className="tsRight">
                      {best === null ? (
                        "–"
                      ) : (
                        <>
                          <Meter value={best} low={best < d.target} />
                          {pct(best)}
                        </>
                      )}
                    </td>
                    <td className="right">{last === null ? "–" : pct(last)}</td>
                    <td className="right note">{pct(d.target)}</td>
                    <td className="right note">{lastDay ? shortDay(lastDay) : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          ))}
      </table>
    </div>
  );
}

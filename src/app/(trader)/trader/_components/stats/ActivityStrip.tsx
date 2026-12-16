"use client";

import { useMemo } from "react";
import type { Attempt } from "../../_lib/attempts";
import { activity, activityGrid, level, longestStreak, streak } from "../../_lib/stats";
import { longDay } from "../../../../(zetamath)/zetamath/_components/chartKit";

const WEEKS = 12;
const CELL = 12;
const PITCH = 15;
const LEFT = 28;
const TOP = 16;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ROW_LABELS: [number, string][] = [
  [0, "mon"],
  [2, "wed"],
  [4, "fri"],
];

/** The last 12 weeks, a square a day, darker the more questions; and the
 * streak, in the player's own days. `attempts` are the counted ones. */
export function ActivityStrip({ attempts, today }: { attempts: readonly Attempt[]; today: string }) {
  const byDay = useMemo(() => activity(attempts), [attempts]);
  const { columns, max } = useMemo(() => activityGrid(byDay, today, WEEKS), [byDay, today]);
  const days = useMemo(() => [...byDay.keys()], [byDay]);
  const now = streak(days, today);
  const longest = longestStreak(days);
  const cells = columns.flat().filter((c) => !c.future);
  const played = cells.filter((c) => c.act);
  const questions = played.reduce((n, c) => n + (c.act?.questions ?? 0), 0);
  const minutes = played.reduce((n, c) => n + (c.act?.minutes ?? 0), 0);

  const width = LEFT + WEEKS * PITCH;
  const height = TOP + 7 * PITCH;
  // A month's name over the first week that starts in it.
  const monthAt = columns.flatMap((col, w) => {
    const d = col[0].day;
    const prev = w > 0 ? columns[w - 1][0].day : null;
    return prev === null || prev.slice(5, 7) !== d.slice(5, 7) ? [{ w, name: MONTHS[Number(d.slice(5, 7)) - 1] }] : [];
  });

  return (
    <div className="tsActivity">
      <svg
        className="tsStrip"
        width={width}
        height={height}
        role="img"
        aria-label={`practice over the last ${WEEKS} weeks: ${played.length} of ${cells.length} days, ${questions} questions.`}
      >
        {monthAt.map(({ w, name }, i) =>
          // The first label is dropped if the next one would run into it.
          i === 0 && monthAt[1] && monthAt[1].w - w < 3 ? null : (
            <text key={w} className="tickLabel" x={LEFT + w * PITCH} y={10}>
              {name}
            </text>
          ),
        )}
        {ROW_LABELS.map(([d, name]) => (
          <text key={name} className="tickLabel" x={0} y={TOP + d * PITCH + CELL / 2} dy="0.32em">
            {name}
          </text>
        ))}
        {columns.map((col, w) =>
          col.map((c, d) =>
            c.future ? null : (
              <rect
                key={c.day}
                className={`tsDay tsL${level(c.act?.questions ?? 0, max)}${c.day === today ? " tsToday" : ""}`}
                x={LEFT + w * PITCH}
                y={TOP + d * PITCH}
                width={CELL}
                height={CELL}
                rx={2}
              >
                <title>
                  {c.act
                    ? `${longDay(c.day)}: ${c.act.questions} ${c.act.questions === 1 ? "question" : "questions"} in ${c.act.attempts} ${
                        c.act.attempts === 1 ? "attempt" : "attempts"
                      }, ${Math.round(c.act.minutes)} min`
                    : `${longDay(c.day)}: no practice`}
                </title>
              </rect>
            ),
          ),
        )}
      </svg>
      <dl className="facts tsActivityFacts">
        <dt>streak</dt>
        <dd>
          {now} {now === 1 ? "day" : "days"}
          {now > 0 && !byDay.has(today) && <span className="note"> (practise today to keep it)</span>}
        </dd>
        <dt>longest</dt>
        <dd>
          {longest} {longest === 1 ? "day" : "days"}
        </dd>
        <dt>days practised</dt>
        <dd>
          {played.length} of the last {cells.length}
        </dd>
        <dt>in them</dt>
        <dd>
          {questions} questions, {Math.round(minutes)} min
        </dd>
      </dl>
    </div>
  );
}

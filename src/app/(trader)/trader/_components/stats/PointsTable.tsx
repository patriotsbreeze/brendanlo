"use client";

import type { PointsLost } from "../../_lib/breakdown";
import type { DrillSpec } from "../../_lib/drills";
import { pct } from "../../_lib/stats";
import { Meter, scoreText } from "./kit";

/** Kinds shown under each skill; the rest are added into one line. */
const KINDS = 4;

const one = (v: number) => scoreText(Math.round(v * 100) / 100);

/** Where one test's points went: by skill, the kinds that cost most under
 * each, and the questions the clock ended before. Biggest first. */
export function PointsTable({ lost, drill }: { lost: PointsLost; drill: DrillSpec }) {
  if (lost.total <= 0) {
    return <p>no points lost here: every question reached was right, for full marks.</p>;
  }
  const partial = lost.bySkill.some((s) => s.partial > 0);
  const per = lost.attempts > 0 ? lost.total / lost.attempts : 0;
  const { right, wrong, skip } = drill.scoring;
  const top = lost.bySkill[0];
  const biggest =
    top && top.lost >= lost.unreached
      ? `${top.name}, ${pct(top.share)} of them`
      : lost.unreached > 0
        ? `questions not reached, ${pct(lost.unreached / lost.total)} of them`
        : null;
  return (
    <>
      <p>
        {one(lost.total)} points short of full marks over {lost.attempts}{" "}
        {lost.attempts === 1 ? "attempt" : "attempts"}, {one(per)} an attempt.
        {biggest && <> the biggest share: {biggest}.</>}
      </p>
      <div className="scroll">
        <table className="rows tsSkills tsPoints">
          <thead>
            <tr>
              <th scope="col">skill, and its costliest kinds</th>
              <th scope="col" className="right">
                answers
              </th>
              <th scope="col" className="right">
                wrong
              </th>
              <th scope="col" className="right">
                skipped
              </th>
              {partial && (
                <th scope="col" className="right">
                  <abbr title="held the answer, but too wide for full marks">part</abbr>
                </th>
              )}
              <th scope="col" className="right">
                points lost
              </th>
              <th scope="col">share</th>
            </tr>
          </thead>
          <tbody>
            {lost.bySkill.map((s) => {
              const shown = s.kinds.filter((k) => k.lost > 0).slice(0, KINDS);
              return [
                <tr key={s.id}>
                  <th scope="row" className="tsSkillName">
                    {s.name}
                  </th>
                  <td className="right">{s.n}</td>
                  <td className="right">{s.wrong}</td>
                  <td className="right">{s.skipped}</td>
                  {partial && <td className="right">{s.partial}</td>}
                  <td className="right">{one(s.lost)}</td>
                  <td className="tsRight">
                    <Meter value={s.share} />
                    {pct(s.share)}
                  </td>
                </tr>,
                ...shown.map((k) => (
                  <tr key={k.id} className="tsKind">
                    <th scope="row" className="tsSkillName">
                      <span className="srOnly">{s.name}: </span>
                      {k.name}
                    </th>
                    <td className="right">{k.n}</td>
                    <td className="right">{k.wrong}</td>
                    <td className="right">{k.skipped}</td>
                    {partial && <td className="right">{k.partial}</td>}
                    <td className="right">{one(k.lost)}</td>
                    <td className="tsRight note">{pct(k.share)}</td>
                  </tr>
                )),
              ];
            })}
            {lost.unreached > 0 && (
              <tr className="tsUnreached">
                <th scope="row" className="tsSkillName">
                  not reached before the clock ran out
                </th>
                <td className="right">{lost.unreachedQuestions}</td>
                <td className="right">–</td>
                <td className="right">–</td>
                {partial && <td className="right">–</td>}
                <td className="right">{one(lost.unreached)}</td>
                <td className="tsRight">
                  <Meter value={lost.unreached / lost.total} />
                  {pct(lost.unreached / lost.total)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="caption">
        each answer loses full marks ({scoreText(right)}) less what it scored: {scoreText(right - wrong)} for a wrong
        one here{drill.skip !== "none" || drill.perQuestion ? `, ${scoreText(right - skip)} for a skip or a timeout` : ""}
        {partial ? ", and part of a point for bounds wider than a pinpoint" : ""}. a question not reached loses full
        marks. the kinds under each skill are the ones that cost it most; they add up to the skill once every kind is
        shown, and answers from before kinds were kept have none.
      </p>
    </>
  );
}

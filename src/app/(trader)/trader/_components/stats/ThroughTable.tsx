"use client";

import type { Through } from "../../_lib/breakdown";
import { pct, secs } from "../../_lib/stats";
import { Meter, pointsText } from "./kit";

/** How one test goes from the first question to the last: each part's share
 * right and median right answer, how many attempts got that far, and a line on
 * what stands out. */
export function ThroughTable({ through: t }: { through: Through }) {
  const unit = t.unit;
  const units = `${unit}s`;
  const seen = t.segments.filter((s) => s.accuracy !== null);
  const first = seen[0];
  const last = seen[seen.length - 1];
  const notes: string[] = [];
  notes.push(
    `you get to ${Math.round(t.reachedMean * 10) / 10} of ${t.questions} ${units} on average, and ${
      t.finished === t.attempts ? "every attempt" : `${t.finished} of ${t.attempts} attempts`
    } got to the last.`,
  );
  if (first && last && first !== last && first.accuracy !== null && last.accuracy !== null) {
    const d = last.accuracy - first.accuracy;
    if (d <= -0.1) notes.push(`you get fewer right toward the end: ${pointsText(d)} points from the first part to the last.`);
    else if (d >= 0.1) notes.push(`you start cold: the first part is ${pointsText(-d).replace("+", "")} points under the last.`);
    if (first.medianMs !== null && last.medianMs !== null) {
      const r = last.medianMs / first.medianMs;
      if (r >= 1.3) notes.push(`right answers slow down: ${secs(last.medianMs)} in the last part against ${secs(first.medianMs)} in the first.`);
      else if (r <= 1 / 1.3) notes.push(`right answers speed up: ${secs(first.medianMs)} in the first part, ${secs(last.medianMs)} in the last.`);
    }
  }
  return (
    <>
      <p>{notes.join(" ")}</p>
      <div className="scroll">
        <table className="rows tsSkills">
          <thead>
            <tr>
              <th scope="col">{units}</th>
              <th scope="col" className="right">
                got that far
              </th>
              <th scope="col">right</th>
              <th scope="col" className="right">
                median right answer
              </th>
            </tr>
          </thead>
          <tbody>
            {t.segments.map((s) => (
              <tr key={s.from}>
                <th scope="row" className="tsSkillName">
                  {s.to - s.from === 1 ? `${unit} ${s.to}` : `${units} ${s.from + 1}–${s.to}`}
                </th>
                <td className="right">
                  {s.reached} of {t.attempts}
                </td>
                <td className="tsRight">
                  {s.accuracy === null ? (
                    "–"
                  ) : (
                    <>
                      <Meter value={s.accuracy} />
                      {pct(s.accuracy)}
                      <span className="note"> of {s.tally.n}</span>
                    </>
                  )}
                </td>
                <td className="right">{secs(s.medianMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

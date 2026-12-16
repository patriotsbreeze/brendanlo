"use client";

import { useState } from "react";
import type { Attempt } from "../../_lib/attempts";
import { share } from "../../_lib/attempts";
import { reachedOf } from "../../_lib/breakdown";
import type { DrillSpec } from "../../_lib/drills";
import { pct, rawShare } from "../../_lib/stats";
import { shortDay } from "../../../../(zetamath)/zetamath/_components/chartKit";
import { clockOf, duration, scoreText } from "./kit";

const PAGE = 15;

/** Every attempt at one test, newest first, with how each went: the score,
 * right, wrong and skipped, how far it got and how long it took. The best is
 * marked. */
export function AttemptTable({ attempts, drill }: { attempts: readonly Attempt[]; drill: DrillSpec }) {
  const [all, setAll] = useState(false);
  const newest = [...attempts].reverse();
  const shown = all ? newest : newest.slice(0, PAGE);
  const market = drill.engine === "market";
  let best: Attempt | null = null;
  for (const a of attempts) if (!best || rawShare(a) >= rawShare(best)) best = a;
  return (
    <>
      <div className="scroll">
        <table className="rows tsSkills tsAttempts">
          <thead>
            <tr>
              <th scope="col">when</th>
              <th scope="col" className="right">
                score
              </th>
              <th scope="col" className="right">
                of best
              </th>
              <th scope="col" className="right">
                right
              </th>
              <th scope="col" className="right">
                wrong
              </th>
              <th scope="col" className="right">
                skipped
              </th>
              {!market && (
                <th scope="col" className="right">
                  got to
                </th>
              )}
              <th scope="col" className="right">
                time
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((a) => {
              let right = 0;
              let wrong = 0;
              let skipped = 0;
              for (const [, , o] of a.items) {
                if (o === 1) right++;
                else if (o === 0) wrong++;
                else skipped++;
              }
              return (
                <tr key={a.id} className={a === best ? "tsBest" : undefined}>
                  <th scope="row" className="tsSkillName">
                    {shortDay(a.day)}, {clockOf(a.at, a.offset)}
                    {a === best && <span className="note"> · best</span>}
                  </th>
                  <td className="right">
                    {scoreText(a.score)} / {scoreText(a.max)}
                  </td>
                  <td className="right">{pct(share(a))}</td>
                  <td className="right">{right}</td>
                  <td className="right">{wrong}</td>
                  <td className="right">{skipped}</td>
                  {!market && (
                    <td className="right">
                      {Math.min(drill.questions, reachedOf(a, drill))} / {drill.questions}
                    </td>
                  )}
                  <td className="right">{duration(a.seconds)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {newest.length > PAGE && (
        <p className="note">
          <button type="button" className="link" onClick={() => setAll(!all)}>
            {all ? `show the last ${PAGE}` : `show all ${newest.length}`}
          </button>
        </p>
      )}
    </>
  );
}

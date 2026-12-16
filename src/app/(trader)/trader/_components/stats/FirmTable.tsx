"use client";

import { useMemo } from "react";
import type { Attempt } from "../../_lib/attempts";
import { firmLines, type FirmPrep } from "../../_lib/breakdown";
import { pct } from "../../_lib/stats";
import { shortDay } from "../../../../(zetamath)/zetamath/_components/chartKit";
import { TLink } from "../TLink";
import { Meter } from "./kit";

/** A line for every firm, the ones you have practised for first: how ready
 * for its own tests, how much practice for it, how right on the skills it
 * tests, and the weakest of those. Each opens the firm's own stats. */
export function FirmTable({
  attempts,
  today,
  preps,
}: {
  attempts: readonly Attempt[];
  today: string;
  preps: readonly FirmPrep[];
}) {
  const lines = useMemo(() => {
    const all = firmLines(attempts, today, preps);
    return [...all.filter((l) => l.answers > 0), ...all.filter((l) => l.answers === 0)];
  }, [attempts, today, preps]);
  return (
    <div className="scroll">
      <table className="rows tsSkills tsFirms">
        <thead>
          <tr>
            <th scope="col">firm</th>
            <th scope="col">ready</th>
            <th scope="col" className="right">
              tries
            </th>
            <th scope="col" className="right">
              right on its skills
            </th>
            <th scope="col">weakest</th>
            <th scope="col" className="right">
              last
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.prep.slug}>
              <th scope="row" className="tsSkillName">
                <TLink href={`/trader/stats/firms/${l.prep.slug}`}>{l.prep.name}</TLink>
              </th>
              <td className="tsRight">
                {l.ready === null ? (
                  <span className="note">no test</span>
                ) : (
                  <>
                    <Meter value={l.ready.overall} />
                    {pct(l.ready.overall)}
                  </>
                )}
              </td>
              <td className="right">{l.attempts}</td>
              <td className="right">
                {l.accuracy === null ? "–" : pct(l.accuracy)}
                {l.answers > 0 && <span className="note"> of {l.answers}</span>}
              </td>
              <td className="tsWeakest">{l.weakest ? l.weakest.name : <span className="note">–</span>}</td>
              <td className="right note">{l.lastDay ? shortDay(l.lastDay) : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

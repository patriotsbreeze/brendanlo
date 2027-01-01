"use client";

import { useEffect } from "react";
import { share } from "../_lib/attempts";
import type { DrillSpec } from "../_lib/drills";
import { useTrader } from "./TraderProvider";
import { TLink } from "./TLink";
import { IntentLink } from "../firms/IntentLink";
import { warmOn, warmWhenIdle } from "./run/load";

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** A firm's simulators, with how you have done on each: best and last, against
 * the score that is strong on the real test. */
export function FirmProgress({ drills }: { drills: readonly DrillSpec[] }) {
  const { attempts, status } = useTrader();
  useEffect(warmWhenIdle, []);
  if (drills.length === 0) return null;
  return (
    <table className="table firmRows">
      <thead>
        <tr>
          <th>simulator</th>
          <th className="r">tries</th>
          <th className="r">best</th>
          <th className="r">last</th>
          <th className="r">strong</th>
        </tr>
      </thead>
      <tbody>
        {drills.map((d) => {
          const mine = attempts.filter((a) => a.test === d.id && !a.excluded);
          const best = mine.length ? Math.max(...mine.map(share)) : null;
          const last = mine.length ? share(mine[mine.length - 1]) : null;
          return (
            <tr key={d.id}>
              <td>
                <TLink href={`/trader/drills/${d.id}`} {...warmOn(d.engine)}>
                  {d.name}
                </TLink>{" "}
                <span className="note">
                  ·{" "}
                  <IntentLink href={`/trader/stats/drills/${d.id}`}>
                    stats<span className="srOnly">: {d.name}</span>
                  </IntentLink>
                </span>
              </td>
              <td className="r">{status === "loading" ? "" : status === "error" && mine.length === 0 ? "–" : mine.length}</td>
              <td className="r">{best === null ? "–" : pct(best)}</td>
              <td className="r">{last === null ? "–" : pct(last)}</td>
              <td className="r note">{pct(d.target)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

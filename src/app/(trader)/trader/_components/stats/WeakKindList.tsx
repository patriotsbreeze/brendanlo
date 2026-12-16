"use client";

import { weakKinds, type KindRow } from "../../_lib/breakdown";
import { MIN_ANSWERS } from "../../_lib/stats";
import { TLink } from "../TLink";

/** The weak kinds of question in the rows, worst first, each with why and
 * where to work on it: the exact thing to fix, where the weak-spot list names
 * a whole skill. */
export function WeakKindList({ rows, today, limit = 8 }: { rows: readonly KindRow[]; today: string; limit?: number }) {
  if (rows.length === 0) {
    return (
      <p>
        nothing to break down yet: answers are sorted by kind of question from now on, so do a test or two and
        this fills in.
      </p>
    );
  }
  if (!rows.some((r) => r.n >= MIN_ANSWERS)) {
    return (
      <p>
        a kind of question needs {MIN_ANSWERS} answers before it can be called weak, and none has that many here
        yet. {rows.length} {rows.length === 1 ? "kind has" : "kinds have"} come up so far.
      </p>
    );
  }
  const spots = weakKinds(rows, today, limit);
  if (spots.length === 0) {
    return (
      <p>
        no kind stands out: every one with {MIN_ANSWERS} or more answers is right often enough and quick enough.
      </p>
    );
  }
  return (
    <ol className="wsList tsWeak" role="list">
      {spots.map((spot, i) => {
        const { row } = spot;
        return (
          <li key={row.id} className={i === 0 ? "tsTop" : undefined}>
            <div className="wsHead">
              <h3>
                {row.name} <span className="wsOp">in {row.skill.name}</span>
              </h3>
              <span className="note tsScore">weakness {spot.score.toFixed(1)} of 5</span>
            </div>
            <p className="tsWhy">{spot.why}</p>
            <p className="wsFix">
              {spot.drillHref && (
                <>
                  <TLink href={spot.drillHref}>
                    drill {row.skill.name}
                    <span className="srOnly">, for {row.name}</span>
                  </TLink>
                  {" · "}
                </>
              )}
              <TLink href={spot.learnHref}>
                learn it<span className="srOnly">: {row.skill.name}</span>
              </TLink>
            </p>
          </li>
        );
      })}
    </ol>
  );
}

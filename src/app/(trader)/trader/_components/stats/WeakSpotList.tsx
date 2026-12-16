"use client";

import { worstKinds, type KindRow } from "../../_lib/breakdown";
import { AREAS } from "../../_lib/skills";
import { judged, MIN_ANSWERS, weakSpots, type SkillRow } from "../../_lib/stats";
import { TLink } from "../TLink";

/** The weak skills in the rows, worst first, the worst in red, each with why,
 * the kinds of question it is mostly down to (given kinds), and where to work
 * on it. */
export function WeakSpotList({
  rows,
  today,
  kinds = [],
}: {
  rows: readonly SkillRow[];
  today: string;
  kinds?: readonly KindRow[];
}) {
  if (judged(rows) === 0) {
    return (
      <p>
        a skill needs {MIN_ANSWERS} answers before it can be called weak, and none has that many here yet. do a
        test or two and this fills in.
      </p>
    );
  }
  const spots = weakSpots(rows, today);
  if (spots.length === 0) {
    return <p>nothing stands out: every skill with {MIN_ANSWERS} or more answers is right often enough and quick enough.</p>;
  }
  return (
    <ol className="wsList tsWeak" role="list">
      {spots.map((spot, i) => {
        const skill = spot.row.skill;
        return (
          <li key={skill.id} className={i === 0 ? "tsTop" : undefined}>
            <div className="wsHead">
              <h3>
                {skill.name} <span className="wsOp">in {AREAS[skill.area].name}</span>
              </h3>
              <span className="note tsScore">weakness {spot.score.toFixed(1)} of 5</span>
            </div>
            <p className="tsWhy">{spot.why}</p>
            <Mostly kinds={worstKinds(kinds, skill.id)} />
            <p className="wsFix">
              {spot.drillHref && (
                <>
                  <TLink href={spot.drillHref}>
                    drill it<span className="srOnly">: {skill.name}</span>
                  </TLink>
                  {" · "}
                </>
              )}
              <TLink href={spot.learnHref}>
                learn it<span className="srOnly">: {skill.name}</span>
              </TLink>
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/** "mostly sums of dice (2 of 7 right), …": the kinds that drag a skill down. */
function Mostly({ kinds }: { kinds: readonly KindRow[] }) {
  if (kinds.length === 0) return null;
  return (
    <p className="note tsMostly">
      mostly{" "}
      {kinds.map((k, i) => (
        <span key={k.id}>
          {i > 0 && (i === kinds.length - 1 ? " and " : ", ")}
          {k.name} ({k.right} of {k.n} right)
        </span>
      ))}
      .
    </p>
  );
}

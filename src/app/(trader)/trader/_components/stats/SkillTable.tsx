"use client";

import { useState } from "react";
import type { KindRow } from "../../_lib/breakdown";
import { AREAS, type Area } from "../../_lib/skills";
import {
  accuracyOf,
  AIM,
  isSlow,
  MIN_ANSWERS,
  pct,
  pctUnder,
  secs,
  times,
  type SkillRow,
} from "../../_lib/stats";
import { Meter, pointsText } from "./kit";
import { useAfterPaint } from "./useAfterPaint";

const ORDER = Object.keys(AREAS) as Area[];

/** Every skill that came up, by area: how many answers, the share right, the
 * median time of the right ones against the pace that keeps up, and the last
 * 14 days against before. Given kinds, each skill can open into its kinds of
 * question, each against the rest of its skill; `open` starts them shown. */
export function SkillTable({
  rows,
  kinds = [],
  open = false,
}: {
  rows: readonly SkillRow[];
  kinds?: readonly KindRow[];
  open?: boolean;
}) {
  // The button answers at once, and the rows, a hundred or more, a frame later.
  const [pressed, setPressed] = useState(open);
  const [showKinds, setShowKinds] = useState(open);
  const afterPaint = useAfterPaint();
  const toggle = () => {
    setPressed(!pressed);
    afterPaint(() => setShowKinds(!pressed));
  };
  const areas = ORDER.filter((a) => rows.some((r) => r.skill.area === a));
  return (
    <>
      {kinds.length > 0 && (
        <p className="note tsKindToggle">
          <button type="button" className="link" aria-pressed={pressed} onClick={toggle}>
            {pressed ? "hide" : "show"} each kind of question ({kinds.length})
          </button>
        </p>
      )}
      <div className="scroll">
        <table className="rows tsSkills">
          <thead>
            <tr>
              <th scope="col">skill</th>
              <th scope="col" className="right">
                answers
              </th>
              <th scope="col">right</th>
              <th scope="col" className="right">
                median
              </th>
              <th scope="col" className="right">
                <abbr title="right answers against the pace that keeps up: the skill's benchmark, or more or less on a firm test that gives more or less time a question">
                  pace
                </abbr>
              </th>
              <th scope="col" className="right">
                last 14 days
              </th>
            </tr>
          </thead>
          {areas.map((area) => (
            <tbody key={area}>
              <tr className="tsArea">
                <th scope="colgroup" colSpan={6}>
                  {AREAS[area].name}{" "}
                  <span className="note">· keeping up is {benchText(rows.filter((r) => r.skill.area === area))} a right answer</span>
                </th>
              </tr>
              {rows
                .filter((r) => r.skill.area === area)
                .flatMap((r) => [
                  <Row key={r.skill.id} row={r} />,
                  ...(showKinds
                    ? kinds.filter((k) => k.skill.id === r.skill.id).map((k) => <KindLine key={k.id} row={k} />)
                    : []),
                ])}
            </tbody>
          ))}
        </table>
      </div>
    </>
  );
}

/** A kind of question under its skill: the last column is its share right
 * against the rest of the skill, in points. */
function KindLine({ row }: { row: KindRow }) {
  const low = row.n >= MIN_ANSWERS && row.accuracy < AIM;
  return (
    <tr className="tsKind">
      <th scope="row" className="tsSkillName">
        <span className="srOnly">{row.skill.name}: </span>
        {row.name}
      </th>
      <td className="right">{row.n}</td>
      <td className="tsRight">
        <Meter value={row.accuracy} low={low} />
        {pctUnder(row.accuracy)}
        {row.n < MIN_ANSWERS && <span className="note"> (few)</span>}
      </td>
      <td className="right">{secs(row.medianMs)}</td>
      <td className={isSlow(row) ? "right tsSlow" : "right"}>{row.speed === null ? "–" : times(row.speed)}</td>
      <td className="right note">{row.rest === null ? "–" : `${pointsText(row.accuracy - row.rest)} on the rest`}</td>
    </tr>
  );
}

/** "5 s", or "5 to 15 s" when the skills in an area have their own. The pace
 * the cells below are against, so on a quicker or slower test it is that test's;
 * a skill with no right answer was held to none, and counts only if all are so. */
function benchText(rows: readonly SkillRow[]): string {
  const timed = rows.filter((r) => r.speed !== null);
  const all = [...new Set((timed.length ? timed : rows).map((r) => (r.paceMs ?? r.benchmarkMs) / 1000))].sort((a, b) => a - b);
  return all.length > 1 ? `${all[0]} to ${all[all.length - 1]} s` : `${all[0]} s`;
}

/** What the pace cell is against, for its tooltip. */
function paceTitle(row: SkillRow): string {
  if (row.paceMs === null) return `against each test's own pace: ${row.benchmarkMs / 1000} s, or more or less where a test gives more or less time`;
  return `against ${row.paceMs / 1000} s a right answer`;
}

function Row({ row }: { row: SkillRow }) {
  const low = row.n >= MIN_ANSWERS && row.accuracy < AIM;
  const slow = isSlow(row);
  const recent = accuracyOf(row.recent);
  const before = accuracyOf(row.before);
  return (
    <tr>
      <th scope="row" className="tsSkillName">
        {row.skill.name}
      </th>
      <td className="right">{row.n}</td>
      <td className="tsRight">
        <Meter value={row.accuracy} low={low} />
        {pctUnder(row.accuracy)}
        {row.n < MIN_ANSWERS && <span className="note"> (few)</span>}
      </td>
      <td className="right">{secs(row.medianMs)}</td>
      <td className={slow ? "right tsSlow" : "right"} title={row.speed === null ? undefined : paceTitle(row)}>
        {row.speed === null ? "–" : times(row.speed)}
      </td>
      <td className="right">
        {recent === null ? (
          "–"
        ) : (
          <>
            {pct(recent)}
            {before !== null && row.before.n >= MIN_ANSWERS && row.recent.n >= MIN_ANSWERS && (
              <span className="note"> {pointsText(recent - before)}</span>
            )}
          </>
        )}
      </td>
    </tr>
  );
}

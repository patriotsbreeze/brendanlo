"use client";

import { AREAS, type Area } from "../../_lib/skills";
import {
  accuracyOf,
  AIM,
  isSlow,
  MIN_ANSWERS,
  pct,
  secs,
  times,
  type SkillRow,
} from "../../_lib/stats";
import { Meter, pointsText } from "./kit";

const ORDER = Object.keys(AREAS) as Area[];

/** Every skill that came up, by area: how many answers, the share right, the
 * median time of the right ones against the pace that keeps up, and the last
 * 14 days against before. */
export function SkillTable({ rows }: { rows: readonly SkillRow[] }) {
  const areas = ORDER.filter((a) => rows.some((r) => r.skill.area === a));
  return (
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
              <abbr title="right answers against the pace that keeps up: the skill's benchmark, or more on a firm test that gives more time a question">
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
              .map((r) => (
                <Row key={r.skill.id} row={r} />
              ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

/** "5 s", or "5 to 15 s" when the skills in an area have their own. */
function benchText(rows: readonly SkillRow[]): string {
  const all = [...new Set(rows.map((r) => r.benchmarkMs / 1000))].sort((a, b) => a - b);
  return all.length > 1 ? `${all[0]} to ${all[all.length - 1]} s` : `${all[0]} s`;
}

/** What the pace cell is against, for its tooltip. */
function paceTitle(row: SkillRow): string {
  if (row.paceMs === null) return `against each test's own pace: ${row.benchmarkMs / 1000} s, or more where a test gives more time`;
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
        {pct(row.accuracy)}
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

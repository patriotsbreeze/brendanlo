"use client";

import { pct, prettyFirm, type DrillSeries } from "../../_lib/stats";
import { TLink } from "../TLink";
import { DrillChart } from "./DrillChart";
import { FIRM_NAMES, pointsText } from "./kit";

/** One test over time: its name (the firm's too, since several share a name),
 * best, last, recent and trend, and the chart. The name links to the test's
 * own stats, with a link to take it beside. `bare` leaves the firm out, for a
 * page that is already the firm's or the test's. */
export function SeriesFigure({ series: s, bare = false }: { series: DrillSeries; bare?: boolean }) {
  // Several firms' tests share a name ("online assessment"), so say whose.
  const firm = s.firm ? (FIRM_NAMES.find((f) => f.slug === s.firm)?.name ?? prettyFirm(s.firm)) : null;
  const title = firm && !bare ? `${firm}: ${s.name}` : s.name;
  const facts = [
    `best ${pct(s.best)}`,
    `last ${pct(s.last)}`,
    s.recentN > 1 ? `last ${s.recentN} averaged ${pct(s.recent)}` : null,
    s.trend === null ? null : `trend ${pointsText(s.trend)}`,
    `${s.points.length} ${s.points.length === 1 ? "attempt" : "attempts"}`,
  ].filter(Boolean);
  return (
    <figure className="tsDrill">
      <figcaption>
        <h3>
          {s.drill ? <TLink href={`/trader/stats/drills/${s.test}`}>{title}</TLink> : title}
          {s.drill?.official && <span className="wsOp"> · {s.drill.official}</span>}
          {s.drill && (
            <span className="note tsTake">
              {" "}
              · <TLink href={`/trader/drills/${s.test}`}>take it<span className="srOnly">: {title}</span></TLink>
            </span>
          )}
        </h3>
        <p className="note">{facts.join(" · ")}</p>
      </figcaption>
      <DrillChart series={s} title={title} />
    </figure>
  );
}

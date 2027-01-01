"use client";

import { memo, useMemo } from "react";
import { DAY_MS, dayToMs, type Day, type Run } from "../_lib/runs";
import {
  longDay,
  nearestIndex,
  PAD,
  shortDay,
  ticks,
  Tooltip,
  useCursor,
  useWidth,
} from "./chartKit";

const SCORE_H = 240;
const COUNT_H = 56;
const GAP = 40;
const COUNT_TOP = SCORE_H + GAP;
const COUNT_BASE = COUNT_TOP + COUNT_H;

/** Where everything goes, at this width. */
function placed(
  days: readonly Day[],
  excluded: readonly Run[],
  [lo, hi]: readonly [number, number],
  width: number,
) {
  const keys = [...days.map((d) => d.day), ...excluded.map((r) => r.day)].sort();
  const first = dayToMs(keys[0]);
  // Never fewer than a week across, so one day is not a wall of dots.
  const span = Math.max(7, Math.round((dayToMs(keys[keys.length - 1]) - first) / DAY_MS) + 1);
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const band = plotW / span;
  const bandStart = (day: string) => PAD.left + Math.round((dayToMs(day) - first) / DAY_MS) * band;
  const mid = (day: string) => bandStart(day) + band / 2;

  // Within a day, tries spread left to right in the order they were played.
  const spread = (day: string, i: number, n: number) => {
    const room = Math.min(band * 0.62, 12 * Math.max(0, n - 1));
    return mid(day) + (n > 1 ? (i / (n - 1) - 0.5) * room : 0);
  };
  const points = days.map((d) => ({
    day: d,
    tries: d.runs.map((run, i) => ({ run, x: spread(d.day, i, d.runs.length) })),
  }));
  const bests = points.map((p) => p.tries.find((t) => t.run === p.day.best)!);
  return {
    first,
    span,
    plotW,
    band,
    mid,
    mids: days.map((d) => mid(d.day)),
    y: (score: number) => PAD.top + (1 - (score - lo) / (hi - lo)) * (SCORE_H - PAD.top),
    r: band >= 20 ? 4 : 3,
    points,
    bests,
    record: bests.reduce((top, b) => (b.run.score > top.run.score ? b : top)),
  };
}
type Placed = ReturnType<typeof placed>;

/** Two panels on one calendar: every try, with a line through the best of each day
 * and one through its average, and underneath, how many tries that day had. */
export function DayChart({
  days,
  excluded,
  domain,
}: {
  days: readonly Day[];
  excluded: readonly Run[];
  domain: readonly [number, number];
}) {
  const [ref, width] = useWidth();

  const place = useMemo(() => placed(days, excluded, domain, width), [days, excluded, domain, width]);
  const { mids, record } = place;
  const height = COUNT_BASE + PAD.bottom;

  const [at, handlers] = useCursor(days.length, (px) => nearestIndex(mids, px));
  const hover = at === null ? null : days[at];

  return (
    <div className="chart" ref={ref}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Scores by day, ${days.length} days. Best ${record.run.score}, average ${days[days.length - 1].average.toFixed(1)} on the last day. Use the arrow keys to read each day.`}
          {...handlers}
        >
          <Grid place={place} width={width} domain={domain} />

          {at !== null && (
            <line className="crosshair" x1={mids[at]} x2={mids[at]} y1={PAD.top} y2={COUNT_BASE} />
          )}

          <Marks days={days} excluded={excluded} place={place} width={width} />
          <Bars days={days} place={place} on={at} />
          <Dates place={place} width={width} />
        </svg>
      )}
      {hover && at !== null && (
        <Tooltip
          x={mids[at]}
          width={width}
          title={longDay(hover.day)}
          rows={[
            { key: "best", value: String(hover.best.score), label: "best" },
            { key: "mean", value: hover.average.toFixed(1), label: "average" },
            {
              key: "try",
              value: String(hover.runs.length),
              label: hover.runs.length === 1 ? "try" : "tries",
            },
          ]}
        />
      )}
    </div>
  );
}

/* The chart draws again with each move of the pointer, and hundreds of dots do not
 * have to. These only draw when the days or the width change, but for the bars,
 * where the day under the pointer is darker. */

const Grid = memo(function Grid({
  place: { y },
  width,
  domain: [lo, hi],
}: {
  place: Placed;
  width: number;
  domain: readonly [number, number];
}) {
  return (
    <>
      {ticks(lo, hi, 5).map((t) => (
        <g key={t}>
          <line className="grid" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
          <text className="tickLabel" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">
            {t}
          </text>
        </g>
      ))}
    </>
  );
});

const Marks = memo(function Marks({
  days,
  excluded,
  place: { mid, y, r, points, bests, record },
  width,
}: {
  days: readonly Day[];
  excluded: readonly Run[];
  place: Placed;
  width: number;
}) {
  const latest = bests[bests.length - 1];
  const mostTries = most(days);
  return (
    <>
      {/* Under the best, which it meets on a day with one try. */}
      <polyline
        className="meanLine"
        points={days.map((d) => `${mid(d.day)},${y(d.average)}`).join(" ")}
      />
      <polyline className="bestLine" points={bests.map((b) => `${b.x},${y(b.run.score)}`).join(" ")} />
      {excluded.map((run) => (
        <circle key={run.id} className="dot excluded" cx={mid(run.day)} cy={y(run.score)} r={r - 0.5} />
      ))}
      {points.flatMap((p) =>
        p.tries
          .filter((t) => t.run !== p.day.best)
          .map((t) => (
            <circle key={t.run.id} className="dot try" cx={t.x} cy={y(t.run.score)} r={r} />
          )),
      )}
      {days
        .filter((d) => d.runs.length > 1)
        .map((d) => (
          <circle key={d.day} className="dot mean" cx={mid(d.day)} cy={y(d.average)} r={r - 0.5} />
        ))}
      {bests.map((b) => (
        <circle key={b.run.id} className="dot best" cx={b.x} cy={y(b.run.score)} r={r + 0.5} />
      ))}

      <text
        className="markLabel"
        x={Math.min(record.x, width - PAD.right - 4)}
        y={y(record.run.score) - 10}
        textAnchor={record.x > width - 40 ? "end" : "middle"}
      >
        {record.run.score}
      </text>
      {latest !== record && Math.abs(latest.x - record.x) > 26 && (
        <text
          className="markLabel"
          x={Math.min(latest.x, width - PAD.right - 4)}
          y={y(latest.run.score) - 10}
          textAnchor={latest.x > width - 40 ? "end" : "middle"}
        >
          {latest.run.score}
        </text>
      )}

      <text className="panelLabel" x={0} y={COUNT_TOP - 14}>
        tries per day
      </text>
      <line className="grid" x1={PAD.left} x2={width - PAD.right} y1={COUNT_TOP} y2={COUNT_TOP} />
      <text className="tickLabel" x={PAD.left - 8} y={COUNT_TOP} dy="0.32em" textAnchor="end">
        {mostTries}
      </text>
    </>
  );
});

/** The most tries in a day, which the bars are drawn against. */
const most = (days: readonly Day[]) => Math.max(...days.map((d) => d.runs.length), 1);

const Bars = memo(function Bars({
  days,
  place: { mids, band },
  on,
}: {
  days: readonly Day[];
  place: Placed;
  on: number | null;
}) {
  const paths = useMemo(() => {
    const mostTries = most(days);
    const w = Math.max(1.5, Math.min(24, band - 2));
    return days.map((d, i) => {
      const h = (d.runs.length / mostTries) * COUNT_H;
      const x0 = mids[i] - w / 2;
      const c = Math.min(4, w / 2, h);
      return `M${x0},${COUNT_BASE} v${-(h - c)} q0,${-c} ${c},${-c} h${w - 2 * c} q${c},0 ${c},${c} v${h - c} z`;
    });
  }, [days, mids, band]);
  return paths.map((d, i) => <path key={days[i].day} className={i === on ? "count on" : "count"} d={d} />);
});

const Dates = memo(function Dates({
  place: { first, span, plotW, band },
  width,
}: {
  place: Placed;
  width: number;
}) {
  // Day labels: as many as fit, always including the first day.
  const every = Math.max(1, Math.ceil(span / Math.max(2, Math.floor(plotW / 72))));
  const dayTicks = Array.from({ length: Math.ceil(span / every) }, (_, i) => i * every);
  return (
    <>
      <line className="axis" x1={PAD.left} x2={width - PAD.right} y1={COUNT_BASE} y2={COUNT_BASE} />
      {dayTicks.map((i) => (
        <text
          key={i}
          className="tickLabel"
          x={PAD.left + (i + 0.5) * band}
          y={COUNT_BASE + 16}
          textAnchor={i === 0 && band < 30 ? "start" : "middle"}
        >
          {shortDay(first + i * DAY_MS)}
        </text>
      ))}
    </>
  );
});

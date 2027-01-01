"use client";

import { memo, useMemo } from "react";
import type { Run } from "../_lib/runs";
import {
  clock,
  nearestIndex,
  PAD,
  shortDay,
  ticks,
  Tooltip,
  useCursor,
  useWidth,
} from "./chartKit";

const HEIGHT = 250;
export const WINDOW = 10;
const BASE = HEIGHT - PAD.bottom;

type Means = ReadonlyMap<string, { mean: number; n: number }>;

/** Where everything goes, at this width. */
function placed(n: number, [lo, hi]: readonly [number, number], width: number) {
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  // Inset by half a step so the first and last dots clear the edges.
  const step = plotW / Math.max(n, 8);
  return {
    plotW,
    xs: Array.from({ length: n }, (_, i) => PAD.left + (i + 0.5) * step),
    y: (score: number) => PAD.top + (1 - (score - lo) / (hi - lo)) * (BASE - PAD.top),
    r: step >= 9 ? 4 : 3,
  };
}
type Placed = ReturnType<typeof placed>;

/** Every run in the order it was played, evenly spaced, with a running average
 * so a lucky one does not look like progress. */
export function AttemptChart({
  runs,
  bestIds,
  means,
  before,
  domain,
}: {
  /** Oldest first. Excluded runs, if any, are drawn but not averaged. */
  runs: readonly Run[];
  bestIds: ReadonlySet<string>;
  /** Average of the last `n` runs up to each counted run, over the whole
   * history: a date range must not restart it. */
  means: Means;
  /** Attempts earlier than the first one shown. */
  before: number;
  domain: readonly [number, number];
}) {
  const [ref, width] = useWidth();
  const n = runs.length;
  const place = useMemo(() => placed(n, domain, width), [n, domain, width]);
  const { xs, y, r } = place;

  const [at, handlers] = useCursor(n, (px) => nearestIndex(xs, px));
  const hover = at === null ? null : runs[at];
  const hoverMean = hover && means.get(hover.id);

  return (
    <div className="chart" ref={ref}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT + 14}
          role="img"
          aria-label={`Every run in order, ${n} runs. Use the arrow keys to read each one.`}
          {...handlers}
        >
          <Axes n={n} place={place} width={width} before={before} domain={domain} />

          {hover && at !== null && (
            <line className="crosshair" x1={xs[at]} x2={xs[at]} y1={PAD.top} y2={BASE} />
          )}

          <Marks runs={runs} place={place} bestIds={bestIds} means={means} />
          {hover && at !== null && (
            <circle className="halo" cx={xs[at]} cy={y(hover.score)} r={r + 4} />
          )}
        </svg>
      )}
      {hover && at !== null && (
        <Tooltip
          x={xs[at]}
          width={width}
          title={`${shortDay(hover.day)}, ${clock(hover)}`}
          rows={
            !hoverMean
              ? [{ key: "excluded", value: String(hover.score), label: "left out" }]
              : [
                  {
                    key: bestIds.has(hover.id) ? "best" : "try",
                    value: String(hover.score),
                    label: bestIds.has(hover.id) ? "best that day" : `attempt ${before + at + 1}`,
                  },
                  {
                    key: "mean",
                    value: hoverMean.mean.toFixed(1),
                    label: `average of last ${hoverMean.n}`,
                  },
                ]
          }
        />
      )}
    </div>
  );
}

/* A chart draws again with each move of the pointer, and hundreds of dots do not
 * have to. These two, which the crosshair goes between, only draw when the runs or
 * the width change. */

const Axes = memo(function Axes({
  n,
  place: { plotW, xs, y },
  width,
  before,
  domain: [lo, hi],
}: {
  n: number;
  place: Placed;
  width: number;
  before: number;
  domain: readonly [number, number];
}) {
  const nice = ticks(before + 1, before + n, Math.max(2, Math.floor(plotW / 90)));
  const xTicks = nice.length > 1 ? nice : n > 1 ? [before + 1, before + n] : [before + 1];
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
      <line className="axis" x1={PAD.left} x2={width - PAD.right} y1={BASE} y2={BASE} />
      {xTicks.map((t) => (
        <text key={t} className="tickLabel" x={xs[t - before - 1]} y={BASE + 16} textAnchor="middle">
          {t}
        </text>
      ))}
      <text className="panelLabel" x={width - PAD.right} y={BASE + 32} textAnchor="end">
        attempt
      </text>
    </>
  );
});

const Marks = memo(function Marks({
  runs,
  place: { xs, y, r },
  bestIds,
  means,
}: {
  runs: readonly Run[];
  place: Placed;
  bestIds: ReadonlySet<string>;
  means: Means;
}) {
  const line = runs.flatMap((run, i) => {
    const m = means.get(run.id);
    return m ? [`${xs[i]},${y(m.mean)}`] : [];
  });
  return (
    <>
      {runs.map((run, i) => (
        <circle
          key={run.id}
          className={`dot ${run.excluded ? "excluded" : bestIds.has(run.id) ? "best" : "try"}`}
          cx={xs[i]}
          cy={y(run.score)}
          r={run.excluded ? r - 0.5 : r}
        />
      ))}
      {line.length > 1 && <polyline className="meanLine" points={line.join(" ")} />}
    </>
  );
});

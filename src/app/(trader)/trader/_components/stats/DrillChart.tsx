"use client";

import { pct, rawShare, type DrillSeries } from "../../_lib/stats";
import {
  longDay,
  nearestIndex,
  PAD,
  shortDay,
  Tooltip,
  useCursor,
  useWidth,
} from "../../../../(zetamath)/zetamath/_components/chartKit";
import { clockOf, duration, scoreText } from "./kit";

const HEIGHT = 190;
const Y_TICKS = [0, 0.25, 0.5, 0.75, 1];

/** One test's attempts in the order they were played, evenly spaced, as a
 * share of the best possible score, with its target as a dashed line. A
 * crosshair reads each one, by pointer or by the arrow keys. `title` names it
 * for screen readers, the firm's name included. */
export function DrillChart({ series, title = series.name }: { series: DrillSeries; title?: string }) {
  const [ref, width] = useWidth();
  const points = series.points;
  const n = points.length;
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  // Never fewer than 8 slots across, so two attempts are not a wall to wall line.
  const step = plotW / Math.max(n, 8);
  const xs = points.map((_, i) => PAD.left + (i + 0.5) * step);
  const base = HEIGHT - PAD.bottom;
  const y = (v: number) => PAD.top + (1 - Math.max(0, Math.min(1, v))) * (base - PAD.top);
  const r = step >= 9 ? 4 : 3;

  const [at, handlers] = useCursor(n, (px) => nearestIndex(xs, px));
  const hover = at === null ? null : points[at];

  // The latest of the best, so a record that is matched moves to the new one.
  // By raw score: below zero shows as 0%, but −2 still beats −40.
  let bestAt = 0;
  points.forEach((p, i) => {
    if (rawShare(p) >= rawShare(points[bestAt])) bestAt = i;
  });
  const lastAt = n - 1;

  // A day label where each new day starts, as many as fit.
  const dayLabels: { i: number; day: string }[] = [];
  points.forEach((p, i) => {
    if (i > 0 && p.day === points[i - 1].day) return;
    const prev = dayLabels.at(-1);
    if (prev && xs[i] - xs[prev.i] < 64) return;
    dayLabels.push({ i, day: p.day });
  });

  const target = series.target;
  const label = (i: number) => (
    <text
      key={`m${i}`}
      className="markLabel"
      x={Math.min(xs[i], width - PAD.right - 4)}
      y={y(points[i].share) - 10}
      textAnchor={xs[i] > width - 40 ? "end" : "middle"}
    >
      {pct(points[i].share)}
    </text>
  );

  return (
    <div className="chart tsChart" ref={ref}>
      {width > 0 && n > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`${title}: ${n} ${n === 1 ? "attempt" : "attempts"}, best ${pct(series.best)}, last ${pct(series.last)}${
            target === null ? "" : `, target ${pct(target)}`
          }. Use the arrow keys to read each attempt.`}
          {...handlers}
        >
          {Y_TICKS.map((t) => (
            <g key={t}>
              <line className="grid" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
              {t % 0.5 === 0 && (
                <text className="tickLabel" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">
                  {pct(t)}
                </text>
              )}
            </g>
          ))}

          {target !== null && (
            <g>
              <line className="tsTarget" x1={PAD.left} x2={width - PAD.right} y1={y(target)} y2={y(target)} />
              <text className="tsTargetLabel" x={width - PAD.right} y={y(target) - 5} textAnchor="end">
                target {pct(target)}
              </text>
            </g>
          )}

          {hover && <line className="crosshair" x1={xs[at!]} x2={xs[at!]} y1={PAD.top} y2={base} />}

          {n > 1 && <polyline className="tsShareLine" points={points.map((p, i) => `${xs[i]},${y(p.share)}`).join(" ")} />}
          {points.map((p, i) =>
            i === bestAt ? null : (
              <circle
                key={p.id}
                className={i === lastAt ? "dot tsLast" : "dot try"}
                cx={xs[i]}
                cy={y(p.share)}
                r={i === lastAt ? r + 0.5 : r}
              />
            ),
          )}
          <circle className="dot best" cx={xs[bestAt]} cy={y(points[bestAt].share)} r={r + 0.5} />

          {label(bestAt)}
          {lastAt !== bestAt && Math.abs(xs[lastAt] - xs[bestAt]) > 30 && label(lastAt)}

          <line className="axis" x1={PAD.left} x2={width - PAD.right} y1={base} y2={base} />
          {dayLabels.map(({ i, day }) => (
            <text
              key={`d${i}`}
              className="tickLabel"
              x={xs[i]}
              y={base + 16}
              textAnchor={i === 0 && step < 40 ? "start" : "middle"}
            >
              {shortDay(day)}
            </text>
          ))}
        </svg>
      )}
      {hover && (
        <Tooltip
          x={xs[at!]}
          width={width}
          title={`${longDay(hover.day)}, ${clockOf(hover.at, hover.offset)}`}
          rows={[
            {
              key: at === bestAt ? "best" : "try",
              value: pct(hover.share),
              label: at === bestAt ? "of the best possible, the best" : "of the best possible",
            },
            { value: `${scoreText(hover.score)} / ${scoreText(hover.max)}`, label: "score" },
            { value: duration(hover.seconds), label: "taken" },
          ]}
        />
      )}
    </div>
  );
}

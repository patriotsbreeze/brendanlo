import type { CSSProperties } from "react";
import data from "../_data/sidewalk.json";
import { COMMIT_WALL, statusesAt, type Rules } from "../_lib/street";
import styles from "./street.module.css";

/* Server-only. Draws the 190 rows of the city's restricted-streets list from
 * the geometry street rules ships (restricted-streets.geometry.json, parsed by
 * his ETL), projected once by scripts/exp-sidewalk-data.mjs. No tiles and no
 * map library: borough outlines, then each row.
 *
 * Each row's path is defined once in <defs> and drawn with <use>: once as a
 * dark casing, once in its status color, and once more on the small
 * all-boroughs map. The status lives in data-s on the <use>, which is what
 * the client island rewrites. Points (7 rows the list only places at one
 * spot) are circles.
 *
 * [data-spot] is the spot check's marker, empty and hidden until SpotCheck
 * fills it in (the 25 m and 120 m circles of street rules' query.js, and
 * the spot), as StreetClock rewrites data-s. */

type Row = (typeof data.rows)[number] & { d?: string; pt?: number[] };

const ROWS = data.rows as Row[];

export const RULES: Rules = {
  rows: ROWS.map((r) => [r.sch, r.sea]),
  schedules: data.schedules,
  seasons: data.seasons,
};

export const SOURCE = data.source;
export const FRAMED = data.framed;

export default function StreetMap() {
  const initial = statusesAt(RULES, COMMIT_WALL);
  const f = data.frame;

  return (
    <div className={styles.mapWrap}>
      <svg
        className={styles.main}
        data-gl-poster
        viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`}
        style={{ "--ar": (f.w / f.h).toFixed(4) } as CSSProperties}
        role="img"
        aria-label="map of manhattan up to 86th street and downtown brooklyn, with each restricted street drawn in its status color"
      >
        <defs>
          <g id="sr-land">
            {data.boroughs.map((d, i) => (
              <path key={i} d={d} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          {ROWS.map((r, i) =>
            r.d ? <path key={r.id} id={`sr-${i}`} d={r.d} fill="none" vectorEffect="non-scaling-stroke" /> : null,
          )}
        </defs>
        <use href="#sr-land" className={styles.land} />
        <g className={styles.casing}>
          {ROWS.map((r, i) => (r.d ? <use key={r.id} href={`#sr-${i}`} /> : null))}
        </g>
        <g className={styles.rows} data-rows>
          {ROWS.map((r, i) =>
            r.d ? (
              <use key={r.id} href={`#sr-${i}`} data-i={i} data-s={initial[i]} />
            ) : (
              <circle key={r.id} cx={r.pt![0]} cy={r.pt![1]} r={2.6} data-i={i} data-s={initial[i]} />
            ),
          )}
        </g>
        <g className={styles.spot} data-spot>
          <circle vectorEffect="non-scaling-stroke" />
          {/* 24 dashes round the 120 m ring */}
          <circle vectorEffect="non-scaling-stroke" pathLength={48} strokeDasharray="1 1" />
          <circle />
        </g>
      </svg>

      {/* The five-borough inset, in the big map's top-right corner. */}
      <div className={styles.cityFig}>
        <svg
          className={styles.city}
          viewBox={`0 0 ${data.w} ${data.h}`}
          role="img"
          aria-label={`all five boroughs, with all ${ROWS.length} rows; the box is the big map, which holds ${data.framed} of them`}
        >
          <use href="#sr-land" className={styles.land} />
          <g className={`${styles.casing} ${styles.cityCasing}`}>
            {ROWS.map((r, i) => (r.d ? <use key={r.id} href={`#sr-${i}`} /> : null))}
          </g>
          <g className={`${styles.rows} ${styles.cityRows}`}>
            {ROWS.map((r, i) =>
              r.d ? (
                <use key={r.id} href={`#sr-${i}`} data-i={i} data-s={initial[i]} />
              ) : (
                <circle key={r.id} cx={r.pt![0]} cy={r.pt![1]} r={13} data-i={i} data-s={initial[i]} />
              ),
            )}
          </g>
          <rect className={styles.frameCase} x={f.x} y={f.y} width={f.w} height={f.h} vectorEffect="non-scaling-stroke" />
          <rect className={styles.frameBox} x={f.x} y={f.y} width={f.w} height={f.h} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </div>
  );
}

"use client";

import { memo, useMemo } from "react";
import { bedResolution, heightScale, type BedId } from "../_tensors/beds.ts";
import { posterOf } from "../_tensors/poster.ts";
import { kindOf, restingTensor, type Picks } from "./views.ts";
import styles from "./bed.module.css";

/* Top-down SVG of the bed. Server-rendered from the default state (so the
 * first paint already shows the work), redrawn from the store when there is no
 * WebGL, and faded out once the live canvas has drawn its first frame. While
 * that canvas covers it (frozen) nothing redraws it; if the canvas is lost,
 * the same render that shows the poster again brings it up to date. */

export const POSTER_PAD = 14;
const PAD = POSTER_PAD;

interface Props {
  bed: BedId;
  picks: Picks;
  frozen: boolean;
}

function PosterSvg({ bed, picks }: Props) {
  const poster = useMemo(() => {
    const [cols, rows] = bedResolution(bed, "low");
    const t = restingTensor(bed, cols, rows, picks);
    return posterOf(t, heightScale(kindOf(bed, picks), t.rows));
  }, [bed, picks]);

  return (
    <svg
      className={styles.poster}
      viewBox={`${-PAD} ${-PAD} ${poster.width + PAD * 2} ${poster.height + PAD * 2}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <rect x={-PAD} y={-PAD} width={poster.width + PAD * 2} height={poster.height + PAD * 2} fill="#d6d9d3" />
      <rect width={poster.width} height={poster.height} fill="#2b2f2d" />
      {poster.layers.map((l) => (
        <path key={l.fill} fill={l.fill} d={l.d} />
      ))}
    </svg>
  );
}

// memo compares with what was last rendered, so a change made while frozen
// still counts once it isn't
export const Poster = memo(PosterSvg, (was, now) => now.frozen || (was.bed === now.bed && was.picks === now.picks));

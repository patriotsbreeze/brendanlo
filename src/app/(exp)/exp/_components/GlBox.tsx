"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import type { SceneCfg, SceneId } from "../_gl/types";
import { useClip, type ClipHandle } from "./Index";
import g from "./gl.module.css";
import { useTheater } from "./Theater";

/* A 3d stage's box. Its children are the server markup (Device, Plate, Pins,
 * or the street map), which is the whole stage with no JS or no WebGL. It
 * tells Theater where it is, and passes on Index's show and pause (through
 * the same handle a video registers). The rest (the pointer, the step
 * radios, the pins, the bleed and what the scene keeps clear of) is wired
 * by _gl/show.ts once the engine loads, so first paint carries none of it. */

export default function GlBox({
  id,
  cfg,
  className,
  children,
}: {
  id: SceneId;
  cfg: SceneCfg;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cfgRef = useRef(cfg);
  const theater = useTheater();

  // Index shows and pauses a stage's clip; here that's the canvas. Index
  // also pauses every clip when the tab is hidden, and nothing shows the
  // stage again when it comes back: the engine pauses its loop on its own
  // then, so a pause from a hidden tab leaves the canvas where it is.
  const handle = useMemo<ClipHandle | null>(
    () =>
      theater
        ? {
            el: null,
            show: () => theater.show(id),
            autoplay() {},
            pause: () => {
              if (document.visibilityState !== "hidden") theater.hide(id);
            },
          }
        : null,
    [theater, id],
  );
  useClip(id, handle);

  useEffect(() => {
    const box = ref.current;
    if (box && theater) return theater.register(id, box, cfgRef.current);
  }, [theater, id]);

  return (
    <div ref={ref} data-gl-box={id} className={className}>
      {children}
      {/* Supplementary (the map, its legend and the sentence say the same),
       * so it is aria-hidden and empty until the pointer is over a street. */}
      {id === "sidewalk" ? <p className={g.readout} data-readout aria-hidden="true" /> : null}
    </div>
  );
}

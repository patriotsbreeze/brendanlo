"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";
import s from "./shots.module.css";

/* The app's own screens in a row you can swipe, with a button for each. The
 * row is an ordinary scroller, so it works before (and without) this script. */

export default function Shots({ shots, shape, name }: { shots: { img: StaticImageData; alt: string; label: string }[]; shape: "phone" | "wide"; name: string }) {
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const want = useRef(-1);
  /** How far the row scrolls to have each one in the middle, or as near as it goes. */
  const stops = (r: HTMLElement) =>
    [...r.children].map((c) => {
      const e = c as HTMLElement;
      return Math.max(0, Math.min(r.scrollWidth - r.clientWidth, e.offsetLeft - (r.clientWidth - e.offsetWidth) / 2));
    });
  const go = (i: number) => {
    const r = row.current;
    if (!r) return;
    want.current = i;
    setAt(i);
    r.scrollTo({ left: stops(r)[i], behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const seen = () => {
    // on its way to the one asked for
    if (want.current >= 0) return;
    const r = row.current!;
    const d = stops(r).map((x) => Math.abs(x - r.scrollLeft));
    const least = Math.min(...d) + 2;
    // several can share an end of the row: the outermost of them
    setAt(r.scrollLeft < 4 ? d.findIndex((x) => x <= least) : d.findLastIndex((x) => x <= least));
  };
  const mine = () => {
    want.current = -1;
  };
  return (
    <div className={s.shots} data-shape={shape}>
      <ul ref={row} className={s.row} onScroll={seen} onPointerDown={mine} onWheel={mine} tabIndex={-1} aria-label={`${name}, its screens`}>
        {shots.map((x, i) => (
          <li key={x.label} className={s.shot} data-at={i === at || undefined} onClick={() => go(i === at ? (i + 1) % shots.length : i)}>
            <Image src={x.img} alt={x.alt} sizes={shape === "phone" ? "340px" : "(max-width: 820px) 92vw, 760px"} draggable={false} />
          </li>
        ))}
      </ul>
      {shots.length > 1 && (
        <div className={s.names}>
          {shots.map((x, i) => (
            <button key={x.label} type="button" aria-pressed={i === at} onClick={() => go(i)}>
              {x.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

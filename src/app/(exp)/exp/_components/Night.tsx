"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import rs143253ef from "../_img/rs-143253ef.webp";
import rs15c7135b from "../_img/rs-15c7135b.webp";
import rs1ccc5697 from "../_img/rs-1ccc5697.webp";
import rs1de32ec5 from "../_img/rs-1de32ec5.webp";
import rs4e3a162d from "../_img/rs-4e3a162d.webp";
import rs6bc14476 from "../_img/rs-6bc14476.webp";
import rs79f1ba3c from "../_img/rs-79f1ba3c.webp";
import rsba90f318 from "../_img/rs-ba90f318.webp";
import rscba1a9ef from "../_img/rs-cba1a9ef.webp";
import rse62a1c98 from "../_img/rs-e62a1c98.webp";
import rse87c4c11 from "../_img/rs-e87c4c11.webp";
import { NIGHT } from "../_data/resource";
import { FacadeBox } from "./Facade";
import { useLock } from "./Index";
import n from "./night.module.css";

/* ReSource's night, one commit at a time. The axis is real time, from the
 * first commit to the last; the photo tiles are the webcam test shots each
 * commit added to public/uploads, held until the next commit that adds some,
 * and dimmed on commits that added none. Copies of one file share a tile
 * with a count ("init" added the same shot nine times). Drag, arrow keys, or
 * (desktop) just move the pointer along the axis. Starts at the first commit
 * with three different shots. */

const PHOTO: Record<string, { img: StaticImageData; alt: string }> = {
  "143253ef": { img: rs143253ef, alt: "test photo: brendan holding a red bull to the laptop camera" },
  "15c7135b": { img: rs15c7135b, alt: "test photo: brendan holding a red bull to the laptop camera" },
  "6bc14476": { img: rs6bc14476, alt: "test photo: brendan holding a red bull to the laptop camera" },
  ba90f318: { img: rsba90f318, alt: "test photo: brendan holding a red bull to the laptop camera" },
  "79f1ba3c": { img: rs79f1ba3c, alt: "test photo: brendan holding a water bottle to the laptop camera" },
  e87c4c11: { img: rse87c4c11, alt: "test photo: brendan holding a water bottle to the laptop camera" },
  "1ccc5697": { img: rs1ccc5697, alt: "test photo: brendan holding a sus it sticker to the laptop camera" },
  cba1a9ef: { img: rscba1a9ef, alt: "test photo: brendan holding a sus it sticker to the laptop camera" },
  "4e3a162d": { img: rs4e3a162d, alt: "test photo: brendan holding a tide pen to the laptop camera" },
  "1de32ec5": { img: rs1de32ec5, alt: "test photo: brendan holding a tide pen to the laptop camera" },
  e62a1c98: { img: rse62a1c98, alt: "test photo: brendan holding a tide pen to the laptop camera" },
};

const minutes = (at: string) => {
  const [d, t] = at.split(" ");
  const [y, m, day] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  return Date.UTC(y, m - 1, day, h, mi) / 60000;
};

function clock(at: string) {
  const [h, m] = at.slice(11).split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

const T0 = minutes(NIGHT[0].at);
const T1 = minutes(NIGHT[NIGHT.length - 1].at);
const X = NIGHT.map((c) => (minutes(c.at) - T0) / (T1 - T0));
const LAST = NIGHT.length - 1;

/** The photos showing at commit k (the latest commit at or before it with
 * any), one entry per file with how many times it was added. */
function photosAt(k: number) {
  for (let j = k; j >= 0; j--) {
    const ps = NIGHT[j].photos;
    if (!ps) continue;
    const tiles: { h: string; n: number }[] = [];
    for (const h of ps) {
      const t = tiles.find((x) => x.h === h);
      if (t) t.n++;
      else tiles.push({ h, n: 1 });
    }
    return tiles;
  }
  return [];
}

const START = NIGHT.findIndex((_, k) => NIGHT[k].photos && photosAt(k).length >= 3);

export default function Night() {
  const [k, setK] = useState(START);
  const [held, setHeld] = useState(false);
  const range = useRef<HTMLInputElement>(null);
  useLock(held);

  const c = NIGHT[k];
  const photos = photosAt(k);
  const dim = !c.photos;

  const nearest = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    let best = 0;
    for (let j = 1; j < X.length; j++) if (Math.abs(X[j] - x) < Math.abs(X[best] - x)) best = j;
    setK(best);
  };

  return (
    <div className={n.night}>
      <FacadeBox className={n.tiles} frame={{ width: "100%", aspectRatio: "16 / 9", height: "auto" }}>
        <ul className={n.grid} data-dim={dim ? "" : undefined}>
          {photos.map(({ h, n: count }) => (
            <li key={h}>
              <Image
                src={PHOTO[h].img}
                alt={count > 1 ? `${PHOTO[h].alt}, the same file ${count} times` : PHOTO[h].alt}
                sizes="(min-width: 960px) 440px, 30vw"
              />
              {count > 1 ? (
                <span className={n.count} aria-hidden="true">
                  ×{count}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </FacadeBox>

      <div
        className={n.axis}
        onPointerDown={(e) => {
          // Stops the mousedown that would blur the range focused below
          // (the axis itself can't take focus), so arrows work after a click.
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          range.current?.focus({ preventScroll: true });
          setHeld(true);
          nearest(e);
        }}
        onPointerMove={(e) => {
          if (held || (e.pointerType === "mouse" && window.matchMedia("(min-width: 960px)").matches)) nearest(e);
        }}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
      >
        <div className={n.ticks} aria-hidden="true">
          {NIGHT.map((cm, j) => (
            <span
              key={j}
              className={n.tick}
              data-photos={cm.photos ? "" : undefined}
              data-on={j === k ? "" : undefined}
              style={{ "--x": X[j] } as CSSProperties}
            />
          ))}
        </div>
        <input
          ref={range}
          className={n.range}
          type="range"
          min={0}
          max={LAST}
          step={1}
          value={k}
          aria-label="resource’s commits, oldest first"
          aria-valuetext={`${clock(c.at)}, ${c.msg}`}
          onChange={(e) => setK(Number(e.target.value))}
        />
      </div>
      <div className={n.ends}>
        <span>first commit {clock(NIGHT[0].at)}</span>
        <span>last commit {clock(NIGHT[LAST].at)}</span>
      </div>

      <p className={n.readout} aria-live="polite">
        <span>{clock(c.at)}</span> <code>{c.msg}</code>
      </p>
    </div>
  );
}

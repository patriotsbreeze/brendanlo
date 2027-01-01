"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";
import type { StopId } from "../_lib/look";
import { useNews, useRun } from "./Run";
import s from "./run.module.css";

/* His real screens. In the scene they are on the toy's own phone, and these
 * names turn it; the last opens them at full size. */

export type Pic = { img: StaticImageData; alt: string; label: string };

export default function Screens({ id, name, shape, pics }: { id: StopId; name: string; shape: "phone" | "wide"; pics: Pic[] }) {
  const { world } = useRun();
  const on = Number(useNews().said[id]?.screen ?? 0);
  const big = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState<number | null>(null);
  const step = (d: number) => setN((x) => ((x ?? 0) + d + pics.length) % pics.length);
  const p = n === null ? null : pics[n];
  return (
    <>
      <div className={s.turn}>
        {pics.length > 1 ? (
          <ul aria-label={`${name}’s screens`}>
            {pics.map((q, i) => (
              <li key={q.label}>
                <button type="button" aria-pressed={i === on} onClick={() => world.current?.act(id, "screen", i)}>
                  {q.label}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <button
          type="button"
          className={s.plain}
          onClick={() => {
            setN(Math.min(on, pics.length - 1));
            big.current?.showModal();
          }}
        >
          {pics.length > 1 ? "See them big" : "See it big"}
        </button>
      </div>
      <dialog
        ref={big}
        className={s.big}
        data-shape={shape}
        aria-label={`${name}’s screens`}
        onClose={() => setN(null)}
        onClick={(e) => e.target === e.currentTarget && big.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        {p ? (
          <>
            <div className={s.frame}>
              <Image key={p.label} src={p.img} alt={p.alt} sizes={shape === "phone" ? "60vh" : "92vw"} />
            </div>
            <div className={s.bar}>
              <p aria-live="polite">{p.label}</p>
              {pics.length > 1 ? (
                <>
                  <button type="button" className={s.block} onClick={() => step(-1)}>
                    Back
                  </button>
                  <button type="button" className={s.block} onClick={() => step(1)}>
                    Next
                  </button>
                </>
              ) : null}
              <button type="button" className={s.block} onClick={() => big.current?.close()}>
                Close
              </button>
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}

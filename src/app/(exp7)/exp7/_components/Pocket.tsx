"use client";

import { useState } from "react";
import s from "./pocket.module.css";

/* PROTEUS in a drawing: a drug in a protein's pocket, a tag that lands
 * beside it, and a grip that is not the same after. A picture of the idea;
 * no protein in particular and no numbers. */

export default function Pocket() {
  const [on, setOn] = useState(false);
  return (
    <div className={s.wrap} data-on={on || undefined}>
      <svg viewBox="0 0 640 520" role="img" aria-label={on ? "A phosphate tag sits beside the pocket. The pocket has opened and the drug is held loosely." : "A drug sits in a protein’s pocket, held close. A phosphate tag waits outside."}>
        <g className={s.back}>
          <path d="M96 296C40 210 86 92 190 82 236 12 366 6 424 66c92-14 168 62 150 152 44 74 2 180-88 196-50 78-166 88-226 34C166 474 92 402 96 296Z" fill="#cf2263" />
          <path d="M168 168c40-60 110-60 140-30M430 118c50-4 90 36 88 84M150 350c22 44 66 60 104 50" fill="none" stroke="#f4849c" strokeWidth="20" strokeLinecap="round" opacity=".7" />
        </g>
        <path d="M236 262c-4-70 46-112 104-110s104 50 98 116c-6 60-52 92-102 92s-96-38-100-98Z" fill="#7b1140" />
        <g className={s.left}>
          <path d="M206 330c-34-52-26-126 26-160 34-8 58 20 48 54-10 30-8 52 8 82 10 42-46 62-82 24Z" fill="#e0427d" />
        </g>
        <g className={s.right}>
          <path d="M466 338c38-48 38-124-10-162-32-12-60 12-52 48 8 30 2 54-14 80-14 42 36 68 76 34Z" fill="#e0427d" />
        </g>
        <g className={s.drug}>
          <path d="M306 218l34-20 34 20v40l-34 20-34-20zM340 278v36M306 218l-20-12" fill="none" stroke="#7fd0ea" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx="340" cy="322" r="17" fill="#ffbb22" />
          <circle cx="284" cy="204" r="13" fill="#fff0dc" />
        </g>
        <g className={s.tag}>
          <path d="M0-36V36M-36 0H36" stroke="#fff0dc" strokeWidth="9" />
          <circle r="25" fill="#ffbb22" />
          {[
            [0, -42],
            [42, 0],
            [0, 42],
            [-42, 0],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="18" fill="#e0301f" />
          ))}
        </g>
      </svg>
      <button type="button" aria-pressed={on} onClick={() => setOn(!on)}>
        {on ? "Take the tag off" : "Add the tag"}
      </button>
    </div>
  );
}

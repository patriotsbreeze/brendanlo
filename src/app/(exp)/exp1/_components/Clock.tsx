"use client";

import { useId, useState } from "react";
import { COMMIT_WALL, clockLabel, countSentence, statusesAt, type Rules } from "../../exp/_lib/street";

/* The city's time of day. The count and the walls come from the same
 * statusesAt /exp's map uses; Pull hears "exp1-statuses" and raises them. */
export default function Clock({ rules, className }: { rules: Rules; className: string }) {
  const id = useId();
  const [m, setM] = useState(COMMIT_WALL.minutes);
  const wall = { ...COMMIT_WALL, minutes: m };
  const st = statusesAt(rules, wall);
  return (
    <div className={className}>
      <label htmlFor={id}>time of day</label>
      <input
        id={id}
        type="range"
        min={0}
        max={1439}
        step={1}
        value={m}
        aria-valuetext={clockLabel(m)}
        onChange={(e) => {
          const minutes = Number(e.target.value);
          setM(minutes);
          window.dispatchEvent(new CustomEvent("exp1-statuses", { detail: statusesAt(rules, { ...COMMIT_WALL, minutes }) }));
        }}
      />
      <p>{countSentence(st, wall, m === COMMIT_WALL.minutes)}</p>
    </div>
  );
}

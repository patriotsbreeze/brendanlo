import type { CSSProperties } from "react";
import { STORIES } from "../../../_worlds/content";
import { DYES, type Part } from "../_scene/palette";
import m from "../mini.module.css";
import { waveAt } from "./wave";

/* The whole ribbon, small: a wave dyed like the big one, a link for each
 * stretch, and a buckle that slides along it to where you are. */

const STOPS: { id: Part; to: string; name: string }[] = [
  { id: "start", to: "start", name: "Brendan Lo" },
  ...STORIES.map((s) => ({ id: s.id as Part, to: s.id, name: s.name })),
  { id: "smaller", to: "smaller", name: "Smaller things" },
  { id: "takes", to: "takes", name: "My takes" },
  { id: "end", to: "end", name: "Also" },
];

const W = 40;
const piece = (i: number) => {
  const top: string[] = [];
  const low: string[] = [];
  for (let k = 0; k <= 8; k++) {
    const y = waveAt(i, k / 8);
    top.push(`${(W * k) / 8} ${y.toFixed(2)}`);
    low.unshift(`${(W * k) / 8} ${(y + 15).toFixed(2)}`);
  }
  return `M${top.join("L")}L${low.join("L")}Z`;
};

export default function Mini() {
  return (
    <nav className={m.mini} aria-label="Along the ribbon">
      <div className={m.over}>
        <button type="button" className={m.sound} data-sound>
          Sound is <span data-sound-is>off</span>
        </button>
        <p className={m.here} data-here aria-hidden="true">
          Brendan Lo
        </p>
      </div>
      <ol style={{ "--n": STOPS.length } as CSSProperties}>
        {STOPS.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.to}`} data-go={s.to} data-name={s.name}>
              <svg viewBox={`0 0 ${W} 32`} preserveAspectRatio="none" aria-hidden="true">
                <path d={piece(i)} fill={DYES[s.id].front} />
              </svg>
              <span>{s.name}</span>
            </a>
          </li>
        ))}
        <li className={m.buckle} data-buckle aria-hidden="true" />
      </ol>
    </nav>
  );
}

"use client";

import { useEffect, useState } from "react";
import s from "./card.module.css";
import { THEME } from "./theme";

/* The scorecard: every project by name, always there, with your own strokes
 * beside the ones you've played. On a phone it folds away behind its tab. */

export type Score = { now: number; best?: number };

export default function Card({ names, scores, here, live }: { names: { id: string; name: string }[]; scores: Record<string, Score>; here: string | null; live: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const shut = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      setOpen(false);
    };
    addEventListener("keydown", shut, true);
    return () => removeEventListener("keydown", shut, true);
  }, [open]);
  const shut = () => setOpen(false);

  return (
    <nav className={s.card} data-live={live || undefined} data-open={open || undefined} aria-label="All projects">
      {live && (
        <>
          {open && <div className={s.behind} onPointerDown={shut} />}
          <button type="button" className={s.tab} aria-expanded={open} aria-controls="card-list" onClick={() => setOpen(!open)}>
            {open ? "Close" : "All projects"}
          </button>
        </>
      )}
      <ul id="card-list" className={s.list}>
        <li className={s.home}>
          <a href="#top" onClick={shut} aria-current={here === "home" || undefined}>
            Brendan Lo
          </a>
        </li>
        {names.map((n) => {
          const k = scores[n.id];
          const done = k?.best;
          return (
            <li key={n.id} style={{ "--paint": THEME[n.id].ground } as React.CSSProperties}>
              <a href={`#${n.id}`} onClick={shut} aria-current={here === n.id || undefined}>
                <span>{n.name}</span>
                {done ? (
                  <b data-ace={done === 1 || undefined}>
                    {done}
                    <span className={s.hide}> {done === 1 ? "stroke" : "strokes"}</span>
                  </b>
                ) : null}
              </a>
            </li>
          );
        })}
        <li style={{ "--paint": THEME.takes.ground } as React.CSSProperties}>
          <a href="#takes" onClick={shut} aria-current={here === "takes" || undefined}>
            <span>My takes</span>
          </a>
        </li>
        <li style={{ "--paint": "#c7803f" } as React.CSSProperties}>
          <a href={live ? "#clubhouse" : "#smaller"} onClick={shut} aria-current={here === "clubhouse" || undefined}>
            <span>Smaller things</span>
          </a>
        </li>
      </ul>
    </nav>
  );
}

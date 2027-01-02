"use client";

import { useEffect, useRef, useState } from "react";
import type { StopId } from "./talk";
import s from "./block.module.css";

/* Street signs across the top: every shop by name, the one you are at in
 * yellow. Where they don't fit, one sign opens the lot. Plain links to the
 * sections, so Back works and so does no script. */

export default function Nav({ stops, here, sound, onSound, live }: { stops: { id: StopId; name: string }[]; here?: StopId; sound: boolean; onSound(): void; live: boolean }) {
  const [open, setOpen] = useState(false);
  const more = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      more.current?.focus();
    };
    const press = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.("nav")) setOpen(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", press);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", press);
    };
  }, [open]);
  return (
    <nav className={s.nav} aria-label="Shops" data-open={open || undefined}>
      <button ref={more} type="button" className={s.more} aria-expanded={open} aria-controls="blades" onClick={() => setOpen((o) => !o)}>
        The block
      </button>
      <ul id="blades">
        {stops.map((x) => (
          <li key={x.id}>
            <a href={`#${x.id}`} aria-current={x.id === here ? "true" : undefined} onClick={() => setOpen(false)}>
              {x.name}
            </a>
          </li>
        ))}
      </ul>
      {live && (
        <button type="button" className={s.sound} aria-pressed={sound} onClick={onSound}>
          {sound ? "Sound on" : "Sound off"}
        </button>
      )}
    </nav>
  );
}

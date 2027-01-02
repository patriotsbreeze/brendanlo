"use client";

import s from "./remote.module.css";
import type { Channel } from "../_data";

export type RemoteProps = {
  channels: Channel[];
  /** 0 on the couch. */
  on: number;
  text: { top: string; line: string };
  ok: string | null;
  lit: boolean;
  sound: boolean;
  onDigit(n: number): void;
  onPoint(n: number | null): void;
  onStep(by: 1 | -1): void;
  onOk(): void;
  onPower(): void;
  onSound(): void;
};

/* The remote, the same one the sitter is holding. Its display says what a set
 * is when you point at it, and on a channel what to do; the wide key does it,
 * so everything a finger can do in a picture a keyboard can do here. */
export default function Remote(p: RemoteProps) {
  const quiz = p.on === 7;
  const name = (n: number) =>
    quiz ? String(n) : n === 0 ? (p.on ? "0, back to the couch" : "0, all sets at once") : `${n}, ${p.channels[n - 1].name}`;
  const digit = (n: number) => (
    <button
      key={n}
      type="button"
      className={s.key}
      aria-label={name(n)}
      aria-current={(!quiz && n === p.on && n > 0) || undefined}
      onClick={() => p.onDigit(n)}
      onPointerEnter={(e) => e.pointerType === "mouse" && p.onPoint(n || null)}
      onPointerLeave={(e) => e.pointerType === "mouse" && p.onPoint(null)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && p.onPoint(n || null)}
      onBlur={() => p.onPoint(null)}
    >
      {n}
    </button>
  );
  return (
    <div className={s.remote} data-keep="bottom" data-tuned={p.on > 0 || undefined} role="group" aria-label="Remote">
      <div className={s.display} aria-live="polite">
        <b>{p.text.top}</b>
        <span>{p.text.line}</span>
      </div>
      {p.on > 0 && p.ok ? (
        <button type="button" className={s.ok} onClick={p.onOk}>
          {p.ok}
        </button>
      ) : null}
      <div className={s.digits}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(digit)}</div>
      <div className={s.rocker}>
        <button type="button" onClick={() => p.onStep(1)} aria-label="Next channel">
          <svg viewBox="0 0 20 12" aria-hidden="true">
            <path d="M10 1 19 11H1Z" />
          </svg>
        </button>
        <button type="button" onClick={() => p.onStep(-1)} aria-label="Previous channel">
          <svg viewBox="0 0 20 12" aria-hidden="true">
            <path d="M10 11 1 1h18Z" />
          </svg>
        </button>
      </div>
      <div className={s.side}>
        <button type="button" className={s.power} aria-pressed={p.lit} onClick={p.onPower} aria-label="Power">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0" />
          </svg>
        </button>
        <button type="button" className={s.sound} aria-pressed={p.sound} onClick={p.onSound} aria-label="Sound">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path className={s.horn} d="M4 9.5v5h3.6L13 19V5L7.6 9.5Z" />
            {p.sound ? <path d="M16 9a4.5 4.5 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2" /> : <path d="m16.4 9.6 4.8 4.8m0-4.8-4.8 4.8" />}
          </svg>
        </button>
      </div>
    </div>
  );
}

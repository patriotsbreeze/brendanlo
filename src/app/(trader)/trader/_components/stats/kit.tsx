"use client";

import { useState } from "react";
import { FIRMS, firmBySlug } from "../../_content/firms";
import { stamp } from "../../_lib/attempts";

/* Small parts the stats components share. */

/** Each firm's slug and name, for readiness and next up. */
export const FIRM_NAMES: readonly { slug: string; name: string }[] = FIRMS.map((f) => ({ slug: f.slug, name: f.name }));

/** Whether a firm has a guide page to link to. */
export const hasGuide = (slug: string) => firmBySlug(slug) !== null;

/** The player's date now, as attempts are stamped. Fixed for the life of the
 * page, so the sums do not move under the reader. */
export function useToday(): string {
  const [today] = useState(() => stamp().day);
  return today;
}

/** The time on the player's clock when an attempt ended, to match its day. */
export function clockOf(at: number, offset: number): string {
  return new Date(at - offset * 60_000)
    .toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", timeZone: "UTC" })
    .toLowerCase();
}

/** "6:05" */
export function duration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A score as typed: whole, or to two places for interval part credit. */
export const scoreText = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

/** "+6", "−4", "±0": a change in points of the best possible. */
export function pointsText(d: number): string {
  const p = Math.round(d * 100);
  return p > 0 ? `+${p}` : p < 0 ? `−${-p}` : "±0";
}

export function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <b>{value}</b>
        <span className="note">{note}</span>
      </dd>
    </div>
  );
}

/** A bar for a share, 0 to 1: small, to sit in a line, or `wide`, the whole
 * width. Red when `low`. Only for the eye: the number beside it says the same. */
export function Meter({ value, low = false, wide = false }: { value: number; low?: boolean; wide?: boolean }) {
  const width = `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
  return (
    <span className={`meter ${wide ? "tsWide" : "tsMeter"}${low ? " low" : ""}`} aria-hidden="true">
      <span style={{ width }} />
    </span>
  );
}

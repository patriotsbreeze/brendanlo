/* The page's one spring (spec-final 3.2.3 and 3.6): critically damped, so
 * nothing bounces unless the visitor flings it. The 3d grab (_gl/hands.ts)
 * keeps a copy of these numbers, so the engine never pulls in the page
 * chunk; the zetamath deck and the horizon attractor use this file.
 *
 *   x(t) = (x0 + (v0 + ω x0) t) e^(-ω t)
 *
 * With ω 12 and no fling it is within 1% of rest at about 550 ms. */

export const OMEGA = 12;
/** at rest by then, whatever the fling */
export const SETTLE_MS = 600;

/** One step of the spring toward 0 from (x, v), dt seconds, exact for any dt. */
export function spring(x: number, v: number, dt: number, w = OMEGA): [number, number] {
  const e = Math.exp(-w * dt);
  const j = v + w * x;
  return [(x + j * dt) * e, (v - w * j * dt) * e];
}

/** The same spring from 1 to 0 with no fling, as a CSS linear() easing for
 * WAAPI or a transition (progress 0 to 1 over SETTLE_MS), in n stops. */
export function springCurve(w = OMEGA, ms = SETTLE_MS, n = 24): string {
  const stops: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = ((i / n) * ms) / 1000;
    const p = i === n ? 1 : 1 - (1 + w * t) * Math.exp(-w * t);
    stops.push(p.toFixed(4).replace(/\.?0+$/, "") || "0");
  }
  return `linear(${stops.join(", ")})`;
}

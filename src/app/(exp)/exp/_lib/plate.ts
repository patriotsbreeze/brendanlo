import mounds from "../_data/mounds.json";

/* vizweight's test plate (plate-before-700.webp) and the dots over its food.
 * Shared by the flat plate (Plate.tsx, an svg) and the 3d one (_gl/viz.ts),
 * so both draw the same dots.
 *
 * The plate's rim spans x 92..606, y 181..695 of the 700x875 photo (measured
 * on its near-white pixels): centre (349, 438), radius 258 px.
 *
 * The mounds are the vizweight site's own hand-measured ellipses
 * (_data/mounds.json, from VizWeight docs/index.html:88), one per food or
 * piece of a curved food, in a 1000x1250 viewBox over the same photo. A dot
 * sits every 15 viewBox units; its height is the tallest mound under it.
 * The site says these dots are drawn to show the idea, and so does the pin. */

export const PHOTO = { w: 700, h: 875, cx: 349, cy: 438, r: 258 };
export const VB = mounds.viewBox[0] / PHOTO.w; // viewBox units per photo px
export const PLATE_VB = { cx: PHOTO.cx * VB, cy: PHOTO.cy * VB, r: PHOTO.r * VB };
export const APPLE = mounds.mounds[0]; // the tallest mound (h 1), where the dots pin points
const STEP = 15;

export type Dot = { x: number; y: number; h: number }; // viewBox units; h 0..1

export function plateDots(): Dot[] {
  const { cx, cy, r } = PLATE_VB;
  const out: Dot[] = [];
  for (let y = cy - r; y <= cy + r; y += STEP) {
    for (let x = cx - r; x <= cx + r; x += STEP) {
      let h = 0;
      for (const m of mounds.mounds) {
        const a = (-m.rot * Math.PI) / 180;
        const dx = x - m.x;
        const dy = y - m.y;
        const lx = dx * Math.cos(a) - dy * Math.sin(a);
        const ly = dx * Math.sin(a) + dy * Math.cos(a);
        const d2 = (lx / m.rx) ** 2 + (ly / m.ry) ** 2;
        if (d2 < 1) h = Math.max(h, m.h * Math.sqrt(1 - d2));
      }
      if (h > 0.04) out.push({ x, y, h });
    }
  }
  return out;
}

import type { BufferGeometry } from "three";
import { loft, Parts, type Place, type Stuff } from "../parts";

/* A television. Its middle is x 0, it stands on y 0, its front is z 0 and it
 * goes back from there. */
export type Knob = { geo: BufferGeometry; x: number; y: number; z: number; r: number; does: "tune" | "tint" };
export type Built = {
  body: BufferGeometry;
  w: number;
  h: number;
  d: number;
  /** The glass: its size, its middle, and how far it bulges. */
  glass: { w: number; h: number; x: number; y: number; z: number; bulge: number };
  knobs: Knob[];
};

export const HALF = Math.PI / 2;

/** The dark funnel between a casing's opening and the glass behind it. */
export function funnel(p: Parts, w: number, h: number, r: number, deep: number, inset: number, stuff: Stuff, place: Place) {
  p.add(
    loft(
      [
        { w: w + 0.004, h: h + 0.004, r, z: -0.004 },
        { w, h, r, z: 0 },
        { w: w - inset * 0.3, h: h - inset * 0.3, r, z: -deep * 0.08 },
        { w: w - inset * 1.1, h: h - inset * 1.1, r: Math.max(0.02, r - inset * 0.2), z: -deep * 0.45 },
        { w: w - inset * 2, h: h - inset * 2, r: Math.max(0.02, r - inset * 0.4), z: -deep },
      ],
      { crease: 0.9 },
    ),
    stuff,
    place,
  );
}

/** A frame: a rounded rectangle w by h with a rounded opening, standing proud by d. */
export function frame(
  p: Parts,
  o: { w: number; h: number; r: number; iw: number; ih: number; ir: number; d: number; ix?: number; iy?: number; soft?: number },
  stuff: Stuff,
  place: Place = {},
) {
  const s = o.soft ?? 0.01;
  const x = o.ix ?? 0;
  const y = o.iy ?? 0;
  p.add(
    loft(
      [
        { w: o.w, h: o.h, r: o.r, z: -o.d },
        { w: o.w, h: o.h, r: o.r, z: -s },
        { w: o.w - s * 0.6, h: o.h - s * 0.6, r: Math.max(0.001, o.r - s * 0.3), z: -s * 0.3 },
        { w: o.w - s * 2, h: o.h - s * 2, r: Math.max(0.001, o.r - s), z: 0 },
        { w: o.iw + s * 2, h: o.ih + s * 2, r: o.ir + s, z: 0, x, y },
        { w: o.iw + s * 0.6, h: o.ih + s * 0.6, r: o.ir + s * 0.3, z: -s * 0.3, x, y },
        { w: o.iw, h: o.ih, r: o.ir, z: -s, x, y },
        { w: o.iw, h: o.ih, r: o.ir, z: -o.d, x, y },
      ],
      { crease: 0.95 },
    ),
    stuff,
    place,
  );
}

/** A dial: skirt, ridged grip and a pointer, facing us. */
export function dial(r: number, len: number, c: { skirt: Stuff; grip: Stuff; mark: Stuff }, ridges = 18): BufferGeometry {
  const p = new Parts();
  p.rod(r, len * 0.28, c.skirt, { rx: HALF });
  p.rod(r * 0.74, len, c.grip, { rx: HALF }, r * 0.68);
  for (let i = 0; i < ridges; i++) {
    const a = (i / ridges) * Math.PI * 2;
    p.slab(r * 0.1, r * 0.07, len * 0.66, 0.001, c.grip, { x: Math.cos(a) * r * 0.72, y: Math.sin(a) * r * 0.72, z: len * 0.95, rz: a }, 0.002);
  }
  p.slab(r * 0.12, r * 0.62, 0.004, 0.002, c.mark, { y: r * 0.32, z: len + 0.003 }, 0.001);
  return p.done();
}

/** Little marks round a dial, on the casing. */
export function ticks(p: Parts, x: number, y: number, z: number, r: number, n: number, stuff: Stuff, from = -2.3, to = 2.3) {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / (n - 1);
    p.slab(r * 0.05, r * 0.16, 0.002, 0.001, stuff, { x: x + Math.sin(a) * r, y: y + Math.cos(a) * r, z: z + 0.001, rz: -a }, 0.0005);
  }
}

/** A row of vents or slats. */
export function slats(p: Parts, x: number, y: number, z: number, w: number, h: number, n: number, stuff: Stuff, t = 0.45) {
  const step = h / n;
  for (let i = 0; i < n; i++) p.slab(w, step * t, 0.012, step * t * 0.4, stuff, { x, y: y - h / 2 + step * (i + 0.5), z: z + 0.006 }, 0.003);
}

export const CHROME: Stuff = { color: "#d8cfc0", rough: 0.16, metal: 1 };
export const GOLD: Stuff = { color: "#d9a441", rough: 0.28, metal: 1 };
export const BLACK: Stuff = { color: "#1a1411", rough: 0.42 };
export const SOOT: Stuff = { color: "#120d0b", rough: 0.75 };

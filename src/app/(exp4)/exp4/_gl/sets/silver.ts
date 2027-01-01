import { loft, Parts, type Stuff } from "../parts";
import { BLACK, dial, frame, funnel, SOOT, type Built } from "./types";

/* The nineties: silver plastic, a big picture, and a mouth for tapes. */
export function silver(): Built {
  const w = 0.94;
  const h = 0.94;
  const d = 0.56;
  const p = new Parts();
  const shell: Stuff = { color: "#a9a196", rough: 0.38, metal: 0.35 };
  const pale: Stuff = { color: "#c3baac", rough: 0.32, metal: 0.4 };
  // tapers away behind, like the back of a tube
  p.add(
    loft(
      [
        { w: w * 0.62, h: h * 0.5, r: 0.06, z: -d, y: -0.02 },
        { w: w * 0.66, h: h * 0.56, r: 0.06, z: -d + 0.03, y: -0.02 },
        { w: w * 0.84, h: h * 0.84, r: 0.05, z: -d * 0.5 },
        { w: w - 0.03, h: h - 0.03, r: 0.04, z: -0.12 },
        { w: w - 0.03, h: h - 0.03, r: 0.04, z: -0.05 },
      ],
      { back: true, front: true, crease: 0.8 },
    ),
    { color: "#5f574f", rough: 0.6 },
    { y: h / 2 },
  );
  const gy = 0.575;
  frame(p, { w, h, r: 0.045, iw: 0.8, ih: 0.62, ir: 0.05, iy: gy - h / 2, d: 0.09, soft: 0.02 }, shell, { y: h / 2 });
  funnel(p, 0.8, 0.62, 0.05, 0.045, 0.028, { color: "#191512", rough: 0.35 }, { y: gy, z: -0.018 });
  // the lower lip: speaker slots either side of the deck
  p.slab(0.86, 0.17, 0.02, 0.02, pale, { y: 0.13, z: 0.008 }, 0.008);
  p.slab(0.5, 0.078, 0.02, 0.01, BLACK, { y: 0.155, z: 0.013 }, 0.004);
  p.slab(0.44, 0.046, 0.012, 0.004, { color: "#2c2521", rough: 0.25 }, { y: 0.158, z: 0.019 }, 0.004); // the flap
  p.slab(0.44, 0.003, 0.004, 0.001, SOOT, { y: 0.136, z: 0.021 }, 0.0008);
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) p.slab(0.1, 0.007, 0.004, 0.003, BLACK, { x: s * 0.345, y: 0.1 + i * 0.016, z: 0.011 }, 0.001);
  for (let i = 0; i < 6; i++) p.slab(0.034, 0.015, 0.012, 0.006, i === 0 ? { color: "#dc4a1e", rough: 0.4 } : { color: "#8d857a", rough: 0.35 }, { x: -0.16 + i * 0.046, y: 0.083, z: 0.017 }, 0.003);
  p.slab(0.014, 0.007, 0.004, 0.003, { color: "#ff5a22", rough: 0.4 }, { x: 0.16, y: 0.083, z: 0.011 }, 0.001);
  p.slab(0.11, 0.016, 0.004, 0.004, { color: "#3a322c", rough: 0.3, metal: 0.8 }, { y: 0.237, z: 0.002 }, 0.001); // maker's plate
  p.slab(0.74, 0.02, 0.36, 0.01, SOOT, { y: 0.01, z: -0.06 });
  const cap = { skirt: pale, grip: { color: "#7d756b", rough: 0.35, metal: 0.4 }, mark: { color: "#dc4a1e", rough: 0.5 } };
  return {
    body: p.done(),
    w,
    h,
    d,
    glass: { w: 0.756, h: 0.576, x: 0, y: gy, z: -0.052, bulge: 0.036 },
    knobs: [{ geo: dial(0.022, 0.022, cap, 12), x: 0.21, y: 0.083, z: 0.008, r: 0.04, does: "tune" }],
  };
}

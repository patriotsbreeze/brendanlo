import { Parts, type Stuff } from "../parts";
import { CHROME, dial, frame, funnel, GOLD, SOOT, ticks, type Built } from "./types";

/* The big one: a walnut cabinet that was furniture first. Picture on the
 * left, two gold dials over a cloth speaker on the right, feet. */
export function console_(): Built {
  const w = 1.5;
  const h = 0.98;
  const d = 0.52;
  const foot = 0.1;
  const p = new Parts();
  const wood: Stuff = { color: "#a35a2a", rough: 0.36, pat: "wood" };
  const dark: Stuff = { color: "#6e3415", rough: 0.4, pat: "wood" };
  const box = h - foot - 0.035;
  // cabinet, with a lip all round the front, and a top that overhangs
  p.slab(w - 0.04, box, d - 0.03, 0.012, wood, { y: foot + box / 2, z: -0.03 });
  frame(p, { w: w - 0.02, h: box, r: 0.014, iw: w - 0.1, ih: box - 0.08, ir: 0.012, d: 0.05, soft: 0.008 }, wood, { y: foot + box / 2 });
  p.slab(w, 0.036, d + 0.02, 0.012, wood, { y: h - 0.018, z: 0.014 }, 0.01);
  // the face, set back
  p.slab(w - 0.1, box - 0.08, 0.02, 0.008, dark, { y: foot + box / 2, z: -0.026 });
  const gx = -0.235;
  const gy = foot + box / 2;
  // brass round the picture
  frame(p, { w: 0.92, h: 0.725, r: 0.1, iw: 0.88, ih: 0.685, ir: 0.09, d: 0.03, soft: 0.006 }, GOLD, { x: gx, y: gy, z: 0.004 });
  funnel(p, 0.88, 0.685, 0.09, 0.04, 0.034, { color: "#2a1c14", rough: 0.3 }, { x: gx, y: gy, z: 0 });
  // speaker: gold cloth behind upright rails
  const sx = 0.475;
  const sy = foot + 0.29;
  frame(p, { w: 0.4, h: 0.43, r: 0.012, iw: 0.372, ih: 0.402, ir: 0.008, d: 0.02, soft: 0.004 }, GOLD, { x: sx, y: sy, z: -0.004 });
  p.slab(0.372, 0.402, 0.006, 0.004, { color: "#b98a4b", rough: 0.95, pat: "cloth" }, { x: sx, y: sy, z: -0.012 });
  for (let i = 0; i < 6; i++) p.slab(0.012, 0.402, 0.012, 0.003, wood, { x: sx - 0.155 + i * 0.062, y: sy, z: 0.002 }, 0.003);
  // the control plate
  p.slab(0.4, 0.2, 0.012, 0.014, { color: "#221712", rough: 0.24 }, { x: sx, y: foot + box - 0.155, z: -0.012 }, 0.004);
  const ky = foot + box - 0.14;
  ticks(p, sx - 0.098, ky, -0.011, 0.078, 13, { color: "#f4e8cc", rough: 0.6 });
  ticks(p, sx + 0.098, ky, -0.011, 0.078, 13, { color: "#f4e8cc", rough: 0.6 });
  p.slab(0.13, 0.014, 0.004, 0.006, GOLD, { x: sx, y: ky - 0.095, z: -0.008 }, 0.002);
  // feet
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16])
    for (const z of [-0.08, -d + 0.09]) {
      p.rod(0.017, foot, dark, { x, z }, 0.03);
      p.rod(0.019, 0.02, GOLD, { x, z });
    }
  p.slab(w * 0.6, 0.5, 0.05, 0.04, SOOT, { y: 0.5, z: -d + 0.01 });
  const cap = { skirt: GOLD, grip: { color: "#33231a", rough: 0.35 }, mark: CHROME };
  return {
    body: p.done(),
    w,
    h,
    d,
    glass: { w: 0.835, h: 0.64, x: gx, y: gy, z: -0.034, bulge: 0.045 },
    knobs: [
      { geo: dial(0.056, 0.05, cap, 22), x: sx - 0.098, y: ky, z: -0.012, r: 0.07, does: "tune" },
      { geo: dial(0.056, 0.05, cap, 22), x: sx + 0.098, y: ky, z: -0.012, r: 0.07, does: "tint" },
    ],
  };
}

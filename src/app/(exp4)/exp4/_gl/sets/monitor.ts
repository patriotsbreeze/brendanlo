import { Parts, type Stuff } from "../parts";
import { CHROME, dial, frame, funnel, HALF, slats, SOOT, type Built } from "./types";

/* A control-room monitor: painted steel, rack handles, a row of buttons that
 * somebody labeled with tape. */
export function monitor(): Built {
  const w = 0.86;
  const h = 0.74;
  const d = 0.5;
  const p = new Parts();
  const steel: Stuff = { color: "#3f6a63", rough: 0.46, metal: 0.25 };
  const face: Stuff = { color: "#1d1a17", rough: 0.42 };
  p.slab(w - 0.05, h - 0.045, d, 0.014, steel, { y: h / 2 + 0.01, z: -0.02 });
  slats(p, 0, h - 0.012, -0.26, 0.5, 0.001, 1, SOOT, 0.4);
  for (let i = 0; i < 8; i++) p.slab(0.42, 0.004, 0.018, 0.004, SOOT, { y: h - 0.0125, z: -0.1 - i * 0.042 }, 0.001);
  const gy = h / 2 + 0.075;
  frame(p, { w, h: h - 0.02, r: 0.018, iw: 0.66, ih: 0.51, ir: 0.05, iy: gy - (h / 2 + 0.01), d: 0.03, soft: 0.007 }, face, { y: h / 2 + 0.01 });
  frame(p, { w: 0.7, h: 0.55, r: 0.06, iw: 0.66, ih: 0.51, ir: 0.05, d: 0.018, soft: 0.006 }, { color: "#34302b", rough: 0.5 }, { y: gy, z: 0.01 });
  funnel(p, 0.66, 0.51, 0.05, 0.035, 0.02, SOOT, { y: gy, z: 0.004 });
  // rack handles
  for (const s of [-1, 1]) {
    p.pipe(
      [
        [0, -0.2, 0],
        [0, -0.2, 0.035],
        [0, -0.17, 0.05],
        [0, 0.17, 0.05],
        [0, 0.2, 0.035],
        [0, 0.2, 0],
      ],
      0.009,
      CHROME,
      { x: s * 0.396, y: gy },
      36,
    );
    for (const y of [-0.31, 0.31]) p.rod(0.011, 0.006, CHROME, { x: s * 0.405, y: h / 2 + y, z: -0.001, rx: HALF });
  }
  // the button row
  const caps = ["#f4e8cc", "#f4e8cc", "#e2a11f", "#1b7370", "#f4e8cc", "#f4e8cc"];
  caps.forEach((color, i) => p.slab(0.04, 0.03, 0.022, 0.005, { color, rough: 0.4 }, { x: -0.27 + i * 0.054, y: 0.072, z: 0.018 }, 0.004));
  p.slab(0.2, 0.024, 0.002, 0.002, { color: "#e9dcb8", rough: 0.9 }, { x: -0.19, y: 0.112, z: 0.0015, rz: 0.02 }, 0.0006); // tape
  p.rod(0.012, 0.012, { color: "#dc4a1e", rough: 0.3 }, { x: 0.33, y: 0.112, rx: HALF }); // tally
  const cap = { skirt: face, grip: { color: "#5a534b", rough: 0.35, metal: 0.6 }, mark: { color: "#f4e8cc", rough: 0.5 } };
  for (const x of [-0.3, 0.3]) p.slab(0.08, 0.022, 0.34, 0.006, SOOT, { x, y: 0.011, z: -0.05 });
  return {
    body: p.done(),
    w,
    h: h - 0.0,
    d,
    glass: { w: 0.628, h: 0.478, x: 0, y: gy, z: -0.026, bulge: 0.026 },
    knobs: [
      { geo: dial(0.026, 0.028, cap, 14), x: 0.125, y: 0.074, z: 0, r: 0.04, does: "tune" },
      { geo: dial(0.026, 0.028, cap, 14), x: 0.205, y: 0.074, z: 0, r: 0.04, does: "tint" },
    ],
  };
}

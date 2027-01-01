import { Parts, type Stuff } from "../parts";
import { BLACK, CHROME, dial, frame, funnel, slats, SOOT, type Built } from "./types";

/* A bedroom cube: nearly all picture, with a strip of controls under it. */
export function cube(color = "#8e2b16", o: { strip?: string; ear?: boolean } = {}): Built {
  const w = 0.62;
  const h = 0.6;
  const d = 0.46;
  const p = new Parts();
  const shell: Stuff = { color, rough: 0.28 };
  const strip: Stuff = { color: o.strip ?? "#efe2c6", rough: 0.35 };
  const cy = h / 2 + 0.015;
  p.slab(w, h, d - 0.05, 0.055, shell, { y: cy, z: -0.07 }, 0.03);
  frame(p, { w, h, r: 0.055, iw: w - 0.06, ih: h - 0.06, ir: 0.04, d: 0.1, soft: 0.02 }, shell, { y: cy, z: -0.012 });
  const gy = cy + 0.05;
  frame(p, { w: w - 0.01, h: h - 0.01, r: 0.055, iw: 0.525, ih: 0.41, ir: 0.05, iy: gy - cy, d: 0.05, soft: 0.018 }, shell, { y: cy });
  funnel(p, 0.525, 0.41, 0.05, 0.04, 0.022, SOOT, { y: gy, z: -0.016 });
  p.slab(0.52, 0.062, 0.012, 0.016, strip, { y: 0.072, z: 0.005 }, 0.004);
  slats(p, -0.13, 0.072, 0.005, 0.2, 0.04, 5, BLACK, 0.4);
  p.slab(0.05, 0.012, 0.006, 0.004, { color: "#dc4a1e", rough: 0.4 }, { x: 0.02, y: 0.072, z: 0.009 }, 0.002);
  // a moulded grip in the top
  p.slab(0.24, 0.006, 0.07, 0.02, BLACK, { y: h + 0.013, z: -0.16 }, 0.002);
  if (o.ear) {
    p.rod(0.02, 0.018, CHROME, { x: 0.2, y: h + 0.01, z: -0.36 });
    p.rod(0.0042, 0.46, CHROME, { x: 0.2, y: h + 0.02, z: -0.36, rz: -0.4 });
    p.ball(0.008, CHROME, { x: 0.2 + Math.sin(0.4) * 0.46, y: h + 0.02 + Math.cos(0.4) * 0.46, z: -0.36 });
  }
  for (const x of [-0.2, 0.2]) p.slab(0.07, 0.02, 0.3, 0.006, SOOT, { x, y: 0.01, z: -0.06 });
  const cap = { skirt: CHROME, grip: { color: "#231712", rough: 0.4 }, mark: { color: "#f4e8cc", rough: 0.5 } };
  return {
    body: p.done(),
    w,
    h: h + 0.015,
    d,
    glass: { w: 0.487, h: 0.374, x: 0, y: gy, z: -0.05, bulge: 0.028 },
    knobs: [
      { geo: dial(0.022, 0.024, cap, 12), x: 0.115, y: 0.072, z: 0.005, r: 0.04, does: "tune" },
      { geo: dial(0.022, 0.024, cap, 12), x: 0.195, y: 0.072, z: 0.005, r: 0.04, does: "tint" },
    ],
  };
}

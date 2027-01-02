import { Parts, type Stuff } from "../parts";
import { BLACK, CHROME, dial, frame, funnel, HALF, SOOT, type Built } from "./types";

/* Small enough for a coat. Radio dial, one long aerial, a stand on the back. */
export function pocket(color = "#efe2c6"): Built {
  const w = 0.3;
  const h = 0.4;
  const d = 0.13;
  const p = new Parts();
  const shell: Stuff = { color, rough: 0.34 };
  p.slab(w, h, d, 0.03, shell, { y: h / 2 }, 0.014);
  const gy = 0.262;
  p.slab(w - 0.028, 0.22, 0.012, 0.016, { color: "#17100d", rough: 0.16 }, { y: gy, z: 0.004 }, 0.004);
  frame(p, { w: 0.246, h: 0.192, r: 0.02, iw: 0.234, ih: 0.18, ir: 0.018, d: 0.01, soft: 0.003 }, CHROME, { y: gy, z: 0.009 });
  funnel(p, 0.234, 0.18, 0.018, 0.008, 0.004, SOOT, { y: gy, z: 0.007 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) p.rod(0.0055, 0.002, BLACK, { x: -0.108 + c * 0.021, y: 0.046 + r * 0.021, z: 0, rx: HALF });
  p.slab(0.14, 0.012, 0.006, 0.003, { color: "#d8481a", rough: 0.4 }, { x: -0.055, y: 0.136, z: 0.003 }, 0.001);
  p.rod(0.0036, 0.44, CHROME, { x: 0.12, y: h - 0.01, z: -0.09, rz: -0.32 });
  p.ball(0.007, CHROME, { x: 0.12 + Math.sin(0.32) * 0.44, y: h - 0.01 + Math.cos(0.32) * 0.44, z: -0.09 });
  const cap = { skirt: CHROME, grip: { color: "#17100d", rough: 0.35 }, mark: { color: "#f4e8cc", rough: 0.5 } };
  return {
    body: p.done(),
    w,
    h,
    d,
    glass: { w: 0.228, h: 0.174, x: 0, y: gy, z: 0.002, bulge: 0.01 },
    knobs: [{ geo: dial(0.034, 0.02, cap, 16), x: 0.082, y: 0.078, z: 0, r: 0.045, does: "tune" }],
  };
}

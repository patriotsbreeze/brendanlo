import { Parts, type Stuff } from "../parts";
import { dial, frame, funnel, GOLD, slats, SOOT, ticks, type Built } from "./types";

/* A sixties table set: two-tone, gold line, splayed legs. */
export function table(color = "#1b7370", o: { trim?: string; legs?: boolean } = {}): Built {
  const w = 0.98;
  const lift = o.legs === false ? 0.02 : 0.12;
  const h = 0.68;
  const d = 0.44;
  const p = new Parts();
  const shell: Stuff = { color, rough: 0.26 };
  const trim: Stuff = { color: o.trim ?? "#efe2c6", rough: 0.32 };
  const cy = lift + h / 2;
  p.slab(w, h, d - 0.03, 0.05, shell, { y: cy, z: -0.04 }, 0.022);
  frame(p, { w, h, r: 0.05, iw: w - 0.04, ih: h - 0.04, ir: 0.04, d: 0.05, soft: 0.012 }, shell, { y: cy, z: -0.002 });
  p.slab(w * 0.7, h * 0.7, 0.06, 0.05, { color: "#3a2418", rough: 0.7 }, { y: cy, z: -d + 0.01 }, 0.02);
  frame(p, { w: w - 0.03, h: h - 0.03, r: 0.045, iw: w - 0.07, ih: h - 0.07, ir: 0.032, d: 0.03, soft: 0.01 }, shell, { y: cy, z: 0.01 });
  frame(p, { w: w - 0.068, h: h - 0.068, r: 0.034, iw: w - 0.086, ih: h - 0.086, ir: 0.026, d: 0.02, soft: 0.004 }, GOLD, { y: cy, z: 0.004 });
  const gx = -0.115;
  frame(p, { w: w - 0.084, h: h - 0.084, r: 0.024, iw: 0.635, ih: 0.525, ir: 0.08, ix: gx, d: 0.02, soft: 0.004 }, trim, { y: cy, z: -0.004 });
  frame(p, { w: 0.655, h: 0.545, r: 0.085, iw: 0.62, ih: 0.505, ir: 0.08, d: 0.02, soft: 0.007 }, { color: "#2a1a12", rough: 0.24 }, { x: gx, y: cy, z: 0.008 });
  funnel(p, 0.62, 0.505, 0.08, 0.03, 0.02, SOOT, { x: gx, y: cy, z: 0.002 });
  const sx = 0.335;
  ticks(p, sx, cy + 0.185, -0.004, 0.066, 12, { color: "#2a1a12", rough: 0.6 });
  slats(p, sx, cy - 0.14, -0.004, 0.17, 0.24, 9, { color: "#2a1a12", rough: 0.4 }, 0.42);
  p.slab(0.17, 0.02, 0.006, 0.004, GOLD, { x: sx, y: cy + 0.015, z: 0 }, 0.002);
  if (o.legs !== false) {
    const wood: Stuff = { color: "#a35a2a", rough: 0.4, pat: "wood" };
    for (const x of [-1, 1])
      for (const z of [-0.08, -d + 0.08]) {
        const lean = 0.2 * x;
        p.rod(0.011, lift + 0.01, wood, { x: x * (w / 2 - 0.13) + Math.sin(lean) * lift, z, rz: lean }, 0.021);
        p.rod(0.0125, 0.02, GOLD, { x: x * (w / 2 - 0.13) + Math.sin(lean) * lift, z, rz: lean });
      }
  } else for (const x of [-0.34, 0.34]) p.slab(0.1, 0.024, 0.3, 0.008, SOOT, { x, y: 0.012, z: -0.06 });
  const cap = { skirt: GOLD, grip: { color: "#efe2c6", rough: 0.3 }, mark: { color: "#2a1a12", rough: 0.5 } };
  return {
    body: p.done(),
    w,
    h: h + lift,
    d,
    glass: { w: 0.588, h: 0.473, x: gx, y: cy, z: -0.024, bulge: 0.034 },
    knobs: [
      { geo: dial(0.046, 0.038, cap, 18), x: sx, y: cy + 0.185, z: -0.004, r: 0.065, does: "tune" },
      { geo: dial(0.024, 0.028, cap, 12), x: sx, y: cy + 0.07, z: -0.004, r: 0.045, does: "tint" },
    ],
  };
}

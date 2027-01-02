import { LatheGeometry, Vector2 } from "three";
import { Parts, type Stuff } from "../parts";
import { CHROME, dial, funnel, HALF, SOOT, type Built } from "./types";

/* The space-age one: an egg of glossy plastic on a tulip foot, looking out
 * through a smoked visor. */
export function ball(color = "#d8481a"): Built {
  const R = 0.4;
  const foot = 0.1;
  const p = new Parts();
  const shell: Stuff = { color, rough: 0.14 };
  const cut = 0.3; // where the sphere is opened, from its middle toward us
  const a0 = Math.acos(cut / R);
  const pts: Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI - (i / 40) * (Math.PI - a0);
    pts.push(new Vector2(Math.sin(a) * R, Math.cos(a) * R));
  }
  const rim = Math.sin(a0) * R;
  // a rolled lip into the opening
  pts.push(new Vector2(rim + 0.004, cut + 0.012), new Vector2(rim - 0.004, cut + 0.022), new Vector2(rim - 0.016, cut + 0.022), new Vector2(rim - 0.022, cut + 0.012));
  const cy = foot + R - 0.02;
  const z0 = -cut - 0.022;
  // slightly wider than tall, so the picture has room
  p.add(new LatheGeometry(pts, 56), shell, { rx: HALF, y: cy, z: z0, s: [1.08, 1, 1] });
  // a chrome line round the middle and one round the visor
  p.ring(R * 1.002, 0.005, CHROME, { y: cy, z: z0, rx: 0, s: [1.08, 1, 1] });
  p.ring(rim - 0.008, 0.007, CHROME, { y: cy, z: -0.002, s: [1.08, 1, 1] });
  // the visor plate
  p.rod(rim - 0.012, 0.012, { color: "#17100d", rough: 0.12 }, { y: cy, z: -0.022, rx: HALF, s: [1.08, 1, 1] });
  funnel(p, 0.44, 0.335, 0.11, 0.02, 0.012, SOOT, { y: cy + 0.018, z: -0.004 });
  // tulip foot
  const ft = [
    [0.19, 0],
    [0.19, 0.008],
    [0.12, 0.022],
    [0.07, 0.05],
    [0.085, 0.09],
    [0.16, 0.13],
  ].map(([x, y]) => new Vector2(x, y));
  p.add(new LatheGeometry(ft, 44), { color: "#efe2c6", rough: 0.2 }, { z: z0 });
  const cap = { skirt: CHROME, grip: { color: "#efe2c6", rough: 0.25 }, mark: { color, rough: 0.4 } };
  return {
    body: p.done(),
    w: R * 2.16,
    h: foot + R * 2 - 0.02,
    d: R + cut,
    glass: { w: 0.425, h: 0.32, x: 0, y: cy + 0.018, z: -0.018, bulge: 0.03 },
    knobs: [
      { geo: dial(0.018, 0.022, cap, 10), x: -0.055, y: cy - 0.198, z: -0.009, r: 0.04, does: "tune" },
      { geo: dial(0.018, 0.022, cap, 10), x: 0.055, y: cy - 0.198, z: -0.009, r: 0.04, does: "tint" },
    ],
  };
}

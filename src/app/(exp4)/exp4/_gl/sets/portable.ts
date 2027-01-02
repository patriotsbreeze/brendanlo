import { loft, Parts, type Stuff } from "../parts";
import { BLACK, CHROME, dial, frame, funnel, slats, SOOT, ticks, type Built } from "./types";

/* The one that went from room to room: molded plastic, a handle, rabbit ears. */
export function portable(color = "#e2a11f", o: { ears?: boolean; panel?: string } = {}): Built {
  const w = 0.8;
  const h = 0.6;
  const d = 0.42;
  const p = new Parts();
  const shell: Stuff = { color, rough: 0.3 };
  const face: Stuff = { color: o.panel ?? "#2b1b13", rough: 0.32 };
  const lift = 0.025;
  p.add(
    loft(
      [
        { w: w * 0.6, h: h * 0.58, r: 0.1, z: -d },
        { w: w * 0.66, h: h * 0.64, r: 0.1, z: -d + 0.02 },
        { w: w * 0.9, h: h * 0.88, r: 0.11, z: -d * 0.55 },
        { w: w - 0.012, h: h - 0.012, r: 0.11, z: -0.14 },
        { w, h, r: 0.11, z: -0.08 },
        { w, h, r: 0.11, z: -0.02 },
        { w: w - 0.008, h: h - 0.008, r: 0.106, z: -0.006 },
        { w: w - 0.03, h: h - 0.03, r: 0.1, z: 0 },
        { w: w - 0.06, h: h - 0.06, r: 0.09, z: 0 },
        { w: w - 0.07, h: h - 0.07, r: 0.086, z: -0.012 },
      ],
      { back: true, front: true, crease: 0.9 },
    ),
    shell,
    { y: h / 2 + lift },
  );
  const cy = h / 2 + lift;
  const gx = -0.095;
  frame(p, { w: 0.55, h: 0.475, r: 0.075, iw: 0.51, ih: 0.4, ir: 0.07, iy: 0.012, d: 0.02, soft: 0.008 }, face, { x: gx, y: cy, z: 0.006 });
  frame(p, { w: 0.524, h: 0.414, r: 0.075, iw: 0.508, ih: 0.398, ir: 0.07, d: 0.01, soft: 0.003 }, CHROME, { x: gx, y: cy + 0.012, z: 0.008 });
  funnel(p, 0.51, 0.4, 0.07, 0.03, 0.02, SOOT, { x: gx, y: cy + 0.012, z: 0.002 });
  // the control strip
  const sx = 0.275;
  p.slab(0.155, 0.475, 0.016, 0.05, face, { x: sx, y: cy, z: 0.006 }, 0.006);
  ticks(p, sx, cy + 0.15, 0.006, 0.062, 11, { color: "#f4e8cc", rough: 0.6 });
  slats(p, sx, cy - 0.135, 0.006, 0.11, 0.15, 7, { color, rough: 0.35 }, 0.5);
  p.slab(0.05, 0.01, 0.004, 0.004, CHROME, { x: gx - 0.17, y: cy - 0.215, z: 0.01 }, 0.001);
  // handle: two posts and a bar, folded back a little
  p.pipe(
    [
      [-0.2, 0, 0],
      [-0.205, 0.05, -0.005],
      [-0.17, 0.085, -0.012],
      [0, 0.092, -0.014],
      [0.17, 0.085, -0.012],
      [0.205, 0.05, -0.005],
      [0.2, 0, 0],
    ],
    0.014,
    { color: "#2b1b13", rough: 0.4 },
    { y: h + lift - 0.004, z: -0.15 },
    48,
  );
  for (const x of [-0.2, 0.2]) p.rod(0.026, 0.02, CHROME, { x, y: h + lift - 0.012, z: -0.15 });
  if (o.ears !== false) {
    p.ball(0.036, BLACK, { y: h + lift - 0.004, z: -0.26, s: [1.3, 0.8, 1] });
    for (const [a, l] of [
      [-0.62, 0.56],
      [0.46, 0.62],
    ]) {
      const dx = Math.sin(a);
      const dy = Math.cos(a);
      p.rod(0.0058, l * 0.55, CHROME, { x: dx * 0.02, y: h + lift + 0.01, z: -0.26, rz: -a });
      p.rod(0.0038, l, CHROME, { x: dx * 0.02, y: h + lift + 0.01, z: -0.26, rz: -a });
      p.ball(0.009, CHROME, { x: dx * (l + 0.02), y: h + lift + 0.01 + dy * l, z: -0.26 });
    }
  }
  for (const x of [-0.26, 0.26]) p.slab(0.09, 0.03, 0.2, 0.01, SOOT, { x, y: 0.015, z: -0.06 });
  const cap = { skirt: CHROME, grip: { color: "#1f1510", rough: 0.4 }, mark: { color: "#f4e8cc", rough: 0.5 } };
  return {
    body: p.done(),
    w,
    h: h + lift,
    d,
    glass: { w: 0.478, h: 0.37, x: gx, y: cy + 0.012, z: -0.022, bulge: 0.028 },
    knobs: [
      { geo: dial(0.044, 0.036, cap, 16), x: sx, y: cy + 0.15, z: 0.007, r: 0.06, does: "tune" },
      { geo: dial(0.022, 0.024, cap, 10), x: sx, y: cy + 0.03, z: 0.007, r: 0.045, does: "tint" },
    ],
  };
}

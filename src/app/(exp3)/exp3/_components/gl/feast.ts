import { ARCH_Z, arch, beads, STEP, type P, type Shape } from "../arch";
import { Lot, type Kit } from "./lot";
import { C, mix } from "./palette";

/* The arch at the start of the block, and strings of bulbs over the road. */

const LETTER = "#c93a2c";

export function feast(kit: Kit, shape: Shape) {
  const lot = new Lot(kit, 0, ARCH_Z, 1);
  const b = lot.b;
  const a = arch(shape);
  const bar = (path: P[], w: number, d: number, z: number, color: string, o: { gloss?: number; lip?: string } = {}) => {
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1];
      const [bx, by] = path[i];
      const l = Math.hypot(bx - ax, by - ay);
      if (l < 1e-4) continue;
      const r = Math.atan2(by - ay, bx - ax);
      b.box(l + 0.004, w, d, [(ax + bx) / 2, (ay + by) / 2, z], color, { mid: true, bevel: l > 0.3 ? 0.02 : 0, r: [0, 0, r], gloss: o.gloss ?? 0.2 });
    }
  };
  const joint = (p: P, w: number, d: number, z: number, color: string) => b.cyl(w / 2, w / 2, d, [p[0], p[1], z - d / 2], color, { r: [Math.PI / 2, 0, 0], seg: 12, bevel: 0.015, gloss: 0.2 });

  for (const l of a.letters)
    for (const s of l.strokes) {
      // a dark board behind, a red channel in front, and the bulbs in it
      bar(s, a.thick + 0.1, 0.1, -0.09, "#f6dfb6");
      bar(s, a.thick, 0.12, 0, LETTER, { gloss: 0.35 });
      const turn = s.filter((p, i) => i === 0 || i === s.length - 1 || bend(s[i - 1], p, s[i + 1]) > 0.35);
      for (const p of turn) {
        joint(p, a.thick + 0.1, 0.1, -0.04, "#f6dfb6");
        joint(p, a.thick, 0.12, 0.06, LETTER);
      }
      for (const [x, y] of beads(s, STEP)) lot.bulb([x, y, 0.1], 0.05, "#ffe2a6", { halo: 0.44, bright: 0.11 });
    }
  for (const k of a.beams) {
    bar(k.path, k.w, 0.16, -0.12, k.color);
  }
  for (const s of a.strings) for (const [x, y] of beads(s.path, s.step)) lot.bulb([x, y, 0.02], s.r, s.color, { halo: 0.36, bright: 0.13 });

  // struts between the beams, and a post at each side with a turning stripe
  const [low, high] = [a.beams[0].path, a.beams[1].path];
  for (let i = 0; i < low.length; i += shape === "wide" ? 4 : 5) {
    bar([low[i], high[i]], 0.05, 0.05, -0.24, "#d9b98c");
    const j = Math.min(low.length - 1, i + (shape === "wide" ? 4 : 5));
    if (j !== i) bar([low[i], high[j]], 0.035, 0.035, -0.26, "#c79f74");
  }
  for (const s of [-1, 1]) {
    const x = s * a.half;
    const top = high[0][1] + 0.35;
    b.cyl(0.24, 0.2, 0.5, [x, 0.1, -0.12], C.ink, { seg: 14, gloss: 0.3 });
    const n = 22;
    for (let i = 0; i < n; i++) {
      const y = 0.55 + ((top - 0.55) * i) / n;
      b.cyl(0.115, 0.115, (top - 0.55) / n, [x, y, -0.12], i % 2 ? "#d8432f" : "#f2e3c8", { seg: 12, bevel: 0.004, gloss: 0.35 });
    }
    b.ball(0.2, [x, top + 0.16, -0.12], "#e8b04a", { gloss: 0.8, seg: 14 });
  }
  lot.glow([0, 5.6, 1.2], "#ffb865", 2.4, 5);
  lot.glow([0, 5.6, -3.2], "#ffb865", 1.4, 4.5);
  lot.done();
}

const bend = (a: P, b: P, c: P) => {
  const p = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const q = Math.atan2(c[1] - b[1], c[0] - b[0]);
  return Math.abs(Math.atan2(Math.sin(q - p), Math.cos(q - p)));
};

/** Wires sagging over the road, a bulb every so often. */
export function strings(kit: Kit) {
  const lot = new Lot(kit, 0, 0, 0);
  const hues = ["#ffd27a", "#ffd27a", "#ff7d5c", "#ffd27a", "#8fd6a4", "#ffd27a", "#a8d8e8"];
  const wire = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, sag: number, seed: number) => {
    const n = 22;
    const pts = Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
      const t = i / n;
      return [ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(t * Math.PI) * sag, az + (bz - az) * t];
    });
    lot.b.tube(pts, 0.012, mix(C.dark, C.plum, 0.4), { seg: 4 });
    pts.forEach((p, i) => {
      if (i === 0 || i === n) return;
      lot.b.cyl(0.02, 0.02, 0.05, [p[0], p[1] - 0.055, p[2]], C.dark, { seg: 5, bevel: 0 });
      lot.bulb([p[0], p[1] - 0.1, p[2]], 0.052, hues[(i + seed) % hues.length], { halo: 0.4, bright: 0.38 });
    });
  };
  wire(-6.9, 5.4, -20.5, 6.9, 5.7, -23.5, 0.9, 0);
  wire(6.9, 5.7, -23.5, -6.9, 5.5, -30.5, 0.9, 2);
  wire(-6.9, 5.5, -48.5, 6.9, 5.8, -57.5, 1, 1);
  wire(6.9, 5.8, -57.5, -6.9, 5.6, -66.5, 0.95, 3);
  lot.done();
}

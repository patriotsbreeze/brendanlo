import { seeded } from "../../../../_worlds/kit/motion";
import type { Lot } from "./lot";
import { C, mix } from "./palette";
import type { Build } from "./build";

/* New York walls: brick with real window openings, stone sills and lintels,
 * cornices on brackets, fire escapes, stoops, roll-down shutters, awnings. */

type V3 = [number, number, number];
type Hole = { x: number; y: number; w: number; h: number };

/** A wall in the plane z with openings cut out of it. */
export function wall(b: Build, x0: number, x1: number, y0: number, y1: number, z: number, holes: Hole[], color: string, o: { pat?: "brick" | "boards" | "none" | "tile"; depth?: number; sky?: number } = {}) {
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h.x - h.w / 2, h.x + h.w / 2])])].sort((a, c) => a - c);
  const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y, h.y + h.h])])].sort((a, c) => a - c);
  const coat = { pat: o.pat ?? "brick", sky: o.sky ?? 1 } as const;
  for (let j = 0; j < ys.length - 1; j++)
    for (let i = 0; i < xs.length - 1; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      const cy = (ys[j] + ys[j + 1]) / 2;
      if (holes.some((h) => Math.abs(cx - h.x) < h.w / 2 && cy > h.y && cy < h.y + h.h)) continue;
      b.quad([xs[i], ys[j], z], [xs[i + 1], ys[j], z], [xs[i + 1], ys[j + 1], z], [xs[i], ys[j + 1], z], color, coat);
    }
  const d = o.depth ?? 0.17;
  const dark = mix(color, C.ink, 0.35);
  for (const h of holes) {
    const [l, r, t, u] = [h.x - h.w / 2, h.x + h.w / 2, h.y, h.y + h.h];
    b.quad([l, t, z - d], [l, t, z], [l, u, z], [l, u, z - d], dark, { sky: 0.6 });
    b.quad([r, t, z], [r, t, z - d], [r, u, z - d], [r, u, z], dark, { sky: 0.6 });
    b.quad([l, u, z], [r, u, z], [r, u, z - d], [l, u, z - d], dark, { sky: 0.3 });
    b.quad([l, t, z - d], [r, t, z - d], [r, t, z], [l, t, z], dark, { sky: 0.7 });
  }
}

const ROOMS = ["#ffb45a", "#ffc878", "#ff9d5c", "#ffd9a0", "#f7a94a", "#ffbf8a"];

/** One sash window in its opening, with whatever is behind it. */
export function sash(lot: Lot, h: Hole, z: number, rnd: () => number, o: { frame: string; trim: string; head?: "flat" | "key" | "hood" | "arch"; lit?: number; ac?: boolean }) {
  const b = lot.b;
  const { x, y, w } = h;
  const H = h.h;
  const g = z - 0.13;
  const from = b.count;
  const on = rnd() < (o.lit ?? 0.42);
  const warm = ROOMS[Math.floor(rnd() * ROOMS.length)];
  const k = on ? 0.95 : 0;
  const coat = { gloss: on ? 0.25 : 0.85, glow: k, sky: 0.8 };
  b.quad([x - w / 2, y, g], [x + w / 2, y, g], [x + w / 2, y + H, g], [x - w / 2, y + H, g], on ? warm : "#1e3247", coat);
  const inside = rnd();
  const cloth = on ? mix(warm, "#ffffff", 0.35) : mix("#1e3247", "#8d7a92", 0.5);
  const cz = g + 0.012;
  if (inside < 0.45) {
    // curtains drawn to each side
    for (const s of [-1, 1]) {
      const a = x + (s * w) / 2;
      b.quad(...(s < 0 ? ([[a, y, cz], [a + w * 0.2, y, cz], [a + w * 0.34, y + H, cz], [a, y + H, cz]] as [V3, V3, V3, V3]) : ([[a - w * 0.2, y, cz], [a, y, cz], [a, y + H, cz], [a - w * 0.34, y + H, cz]] as [V3, V3, V3, V3])), cloth, { ...coat, glow: k * 0.8, gloss: 0.1 });
    }
  } else if (inside < 0.75) {
    // a shade pulled some of the way
    const d = H * (0.25 + rnd() * 0.4);
    b.quad([x - w / 2, y + H - d, cz], [x + w / 2, y + H - d, cz], [x + w / 2, y + H, cz], [x - w / 2, y + H, cz], mix(cloth, "#d98a4a", 0.35), { ...coat, glow: k * 0.72, gloss: 0.05 });
  } else {
    // a plant on the sill
    const px = x + (rnd() - 0.5) * w * 0.4;
    for (let i = 0; i < 6; i++) {
      const a = -0.9 + i * 0.36;
      b.quad([px - 0.02, y + 0.1, cz], [px + 0.02, y + 0.1, cz], [px + Math.sin(a) * 0.3 + 0.05, y + 0.3 + Math.cos(a) * 0.25, cz], [px + Math.sin(a) * 0.3 - 0.03, y + 0.36 + Math.cos(a) * 0.25, cz], "#2c5a3c", { glow: k * 0.35 });
    }
    b.box(0.2, 0.16, 0.02, [px, y + 0.02, cz], "#b5533c", { bevel: 0, glow: k * 0.4 });
  }
  lot.pane(from, [x, y + H / 2, z], w, H, on);
  // frame and rails
  const f = 0.055;
  const fz = z - 0.1;
  const F = { bevel: 0, sky: 0.8 };
  b.box(f, H, 0.07, [x - w / 2 + f / 2, y, fz], o.frame, F);
  b.box(f, H, 0.07, [x + w / 2 - f / 2, y, fz], o.frame, F);
  b.box(w, f, 0.07, [x, y, fz], o.frame, F);
  b.box(w, f, 0.07, [x, y + H - f, fz], o.frame, F);
  b.box(w, 0.06, 0.09, [x, y + H * 0.5, fz], o.frame, F);
  // stone round it
  b.box(w + 0.26, 0.1, 0.2, [x, y - 0.1, z + 0.05], o.trim, { bevel: 0.018, top: mix(o.trim, "#ffffff", 0.12) });
  if (o.head === "hood") {
    b.box(w + 0.3, 0.13, 0.16, [x, y + H + 0.14, z + 0.06], o.trim, { bevel: 0.02 });
    b.box(w + 0.16, 0.14, 0.07, [x, y + H, z + 0.03], o.trim, { bevel: 0.01 });
    for (const s of [-1, 1]) b.box(0.1, 0.3, 0.1, [x + s * (w / 2 + 0.05), y + H - 0.16, z + 0.05], o.trim, { bevel: 0.014 });
  } else if (o.head === "arch") {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 1.5;
      b.box(0.15, 0.24, 0.1, [x + Math.sin(a) * (w * 0.74), y + H - w * 0.44 + Math.cos(a) * w * 0.62, z + 0.03], o.trim, { bevel: 0.01, r: [0, 0, -a] });
    }
  } else {
    b.box(w + 0.24, 0.2, 0.08, [x, y + H, z + 0.02], o.trim, { bevel: 0.012 });
    if (o.head === "key") b.box(0.17, 0.28, 0.13, [x, y + H - 0.03, z + 0.05], mix(o.trim, "#ffffff", 0.1), { bevel: 0.016 });
  }
  if (o.ac) {
    b.box(0.62, 0.38, 0.42, [x, y + f, z + 0.1], "#a99a96", { bevel: 0.02, top: "#c9b6a8" });
    for (let i = 0; i < 5; i++) b.box(0.5, 0.02, 0.01, [x, y + 0.12 + i * 0.055, z + 0.315], "#4d4660", { bevel: 0 });
  }
  if (!on && rnd() < 0.16) {
    // a window box
    b.box(w * 0.86, 0.17, 0.2, [x, y - 0.02, z + 0.16], "#6b3a34", { bevel: 0.012 });
    for (let i = 0; i < 9; i++) b.ball([0.09, 0.08, 0.08], [x + (i / 8 - 0.5) * w * 0.74, y + 0.19 + rnd() * 0.05, z + 0.16 + (rnd() - 0.5) * 0.1], i % 3 ? "#4b7040" : "#e2736f", { seg: 6 });
  }
}

/** The cornice along a roof's front edge. */
export function cornice(b: Build, w: number, y: number, z: number, color: string, big = 1) {
  const dark = mix(color, C.ink, 0.3);
  b.box(w, 0.5 * big, 0.14, [0, y - 0.55 * big, z + 0.05], dark, { bevel: 0.01 });
  b.box(w + 0.12, 0.14 * big, 0.42 * big, [0, y - 0.1 * big, z + 0.18 * big], color, { bevel: 0.02 });
  b.box(w + 0.3, 0.16 * big, 0.66 * big, [0, y + 0.03 * big, z + 0.28 * big], color, { bevel: 0.035, top: mix(color, "#ffffff", 0.16) });
  const n = Math.round(w / 0.82);
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (w - 0.24);
    b.cut(
      [
        [0, 0],
        [0.36 * big, 0],
        [0.33 * big, -0.12 * big],
        [0.16 * big, -0.26 * big],
        [0.1 * big, -0.46 * big],
        [0, -0.5 * big],
      ],
      0.14,
      [x + 0.07, y - 0.09 * big, z + 0.1],
      color,
      { r: [0, -Math.PI / 2, 0], bevel: 0.012, segs: 1 },
    );
  }
  for (let i = 0; i < n * 4; i++) b.box(0.09, 0.09, 0.07, [((i + 0.5) / (n * 4) - 0.5) * w, y - 0.2 * big, z + 0.14], color, { bevel: 0 });
}

/** Landings and ladders up the front. */
export function escape(b: Build, x: number, floors: number[], w: number, z: number, flip = false) {
  const c = "#2b2f45";
  const D = 0.95;
  const H = 0.86;
  const t = 0.028;
  floors.forEach((y, k) => {
    b.box(w, 0.05, D, [x, y - 0.05, z + D / 2], c, { bevel: 0, gloss: 0.15 });
    for (let i = 0; i < 9; i++) b.box(w, 0.012, 0.03, [x, y, z + 0.1 + (i * (D - 0.16)) / 8], "#3d4260", { bevel: 0 });
    for (const yy of [H, H * 0.5]) {
      b.box(w, t, t, [x, y + yy, z + D], c, { bevel: 0, gloss: 0.2 });
      for (const s of [-1, 1]) b.box(t, t, D, [x + (s * w) / 2, y + yy, z + D / 2], c, { bevel: 0, gloss: 0.2 });
    }
    const n = Math.round(w / 0.16);
    for (let i = 0; i <= n; i++) b.box(0.016, H, 0.016, [x + (i / n - 0.5) * w, y, z + D], c, { bevel: 0, gloss: 0.2 });
    for (const s of [-1, 1]) for (let i = 1; i < 5; i++) b.box(0.016, H, 0.016, [x + (s * w) / 2, y, z + (i * D) / 5], c, { bevel: 0 });
    for (const s of [-1, 1]) b.tube([[x + s * w * 0.42, y - 0.04, z + D * 0.9], [x + s * w * 0.42, y - 0.7, z + 0.02]], 0.018, c, { seg: 4 });
    const next = floors[k + 1];
    if (next !== undefined) {
      const dir = (k % 2 === 0) !== flip ? 1 : -1;
      const a: V3 = [x - dir * w * 0.36, y, z + D * 0.62];
      const e: V3 = [x + dir * w * 0.2, next - 0.03, z + D * 0.62];
      for (const s of [-0.2, 0.2]) b.tube([[a[0], a[1], a[2] + s], [e[0], e[1], e[2] + s]], 0.022, c, { seg: 4 });
      const m = 11;
      for (let i = 1; i < m; i++) b.box(0.13, 0.016, 0.4, [a[0] + ((e[0] - a[0]) * i) / m, a[1] + ((e[1] - a[1]) * i) / m, a[2]], "#3d4260", { bevel: 0 });
    }
  });
  // the drop ladder, pulled up as they are kept, so it hangs clear of the shop's sign
  const y = floors[0];
  for (const s of [-0.18, 0.18]) b.box(0.03, 1.7, 0.03, [x + w * 0.3 + s, y - 0.42, z + D + 0.04], c, { bevel: 0 });
  for (let i = 0; i < 6; i++) b.box(0.36, 0.02, 0.02, [x + w * 0.3, y - 0.34 + i * 0.27, z + D + 0.04], c, { bevel: 0 });
}

export function waterTower(b: Build, at: V3, k = 1) {
  b.put({ p: at, s: k }, () => {
    for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) b.box(0.11, 1.7, 0.11, [x, 0, z], "#3a3350", { bevel: 0 });
    for (const s of [-1, 1]) {
      b.tube([[-0.8, 0.1, s * 0.8], [0.8, 1.5, s * 0.8]], 0.03, "#3a3350", { seg: 4 });
      b.tube([[s * 0.8, 0.1, -0.8], [s * 0.8, 1.5, 0.8]], 0.03, "#3a3350", { seg: 4 });
    }
    b.box(2, 0.12, 2, [0, 1.65, 0], "#4a3d50", { bevel: 0 });
    b.cyl(1.05, 0.98, 2.1, [0, 1.77, 0], "#7d5346", { seg: 18, pat: "boards", top: "#9a6a50" });
    for (const y of [2.0, 2.5, 3.0, 3.5]) b.cyl(1.075, 1.07, 0.045, [0, y, 0], "#3b3048", { seg: 18, bevel: 0 });
    b.turn([[1.16, 3.85], [0.6, 4.35], [0.05, 4.75], [0, 4.76]], [0, 0, 0], "#594059", { seg: 18, top: "#7a5563" });
    b.ball(0.07, [0, 4.8, 0], "#594059", { seg: 6 });
  });
}

export type Tenement = {
  w?: number;
  floors?: number;
  color: string;
  trim: string;
  frame?: string;
  head?: "flat" | "key" | "hood" | "arch";
  cols?: number;
  /** The height the brick starts at: a shop's front is below it. */
  from?: number;
  fire?: number | false;
  tower?: boolean;
  seed: number;
  lit?: number;
  deep?: number;
  corn?: string;
};

/** Everything above the ground floor, and the block's bulk behind it. */
export function tenement(lot: Lot, o: Tenement) {
  const b = lot.b;
  const rnd = seeded(o.seed);
  const w = o.w ?? 9;
  const n = o.floors ?? 4;
  const F = 3.25;
  const y0 = o.from ?? 4.1;
  const top = y0 + n * F + 0.5;
  const cols = o.cols ?? 4;
  const deep = o.deep ?? 9;
  const holes: Hole[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) holes.push({ x: ((i + 0.5) / cols - 0.5) * (w - 0.5), y: y0 + j * F + 0.75, w: 1.12, h: 1.92 });
  wall(b, -w / 2, w / 2, y0, top, 0, holes, o.color);
  // sides and roof
  for (const s of [-1, 1]) {
    const x = (s * w) / 2;
    b.quad(...((s > 0 ? [[x, 0, 0], [x, 0, -deep], [x, top, -deep], [x, top, 0]] : [[x, 0, -deep], [x, 0, 0], [x, top, 0], [x, top, -deep]]) as [V3, V3, V3, V3]), mix(o.color, C.plum, 0.4), { pat: "brick" });
  }
  b.quad([-w / 2, top - 0.3, 0], [w / 2, top - 0.3, 0], [w / 2, top - 0.3, -deep], [-w / 2, top - 0.3, -deep], "#4a4058");
  for (const h of holes) sash(lot, h, 0, rnd, { frame: o.frame ?? "#d9c3a8", trim: o.trim, head: o.head, lit: o.lit, ac: rnd() < 0.1 });
  // a stone belt under the first windows, and at each corner a line of quoins
  b.box(w, 0.26, 0.16, [0, y0 - 0.08, 0.05], o.trim, { bevel: 0.02 });
  if (o.head === "key" || o.head === "hood")
    for (let y = y0 + 0.3, i = 0; y < top - 0.9; y += 0.42, i++) for (const s of [-1, 1]) b.box(i % 2 ? 0.34 : 0.22, 0.36, 0.06, [s * (w / 2 - (i % 2 ? 0.17 : 0.11)), y, 0.02], mix(o.trim, o.color, 0.25), { bevel: 0.012 });
  cornice(b, w, top, 0, o.corn ?? o.trim, 1.15);
  if (o.fire !== false && o.fire !== undefined) escape(b, o.fire, Array.from({ length: n }, (_, j) => y0 + j * F + 0.62), 3.4, 0.02, rnd() < 0.5);
  if (o.tower) waterTower(b, [w * 0.12, top - 0.3, -3.6], 1.15);
  // chimneys and a stair head
  b.box(0.7, 1.3, 0.7, [-w * 0.32, top - 0.3, -2.4], mix(o.color, C.plum, 0.3), { bevel: 0.02, pat: "brick" });
  for (const s of [-0.16, 0.16]) b.cyl(0.1, 0.09, 0.34, [-w * 0.32 + s, top + 1, -2.4], "#a5583f", { seg: 8 });
  return { top };
}

/** Steps up to a front door, with iron rails. */
export function stoop(lot: Lot, x: number, o: { color: string; door: string; rail?: string }) {
  const b = lot.b;
  const n = 6;
  const rise = 0.18;
  const run = 0.27;
  const w = 1.7;
  for (let i = 0; i < n; i++) b.box(w, rise * (i + 1), run, [x, 0, (n - i - 0.5) * run], o.color, { bevel: 0.02, top: mix(o.color, "#ffffff", 0.12) });
  const h = rise * n;
  for (const s of [-1, 1]) {
    b.cut([[0, 0], [n * run + 0.1, 0], [n * run + 0.1, 0.32], [0, h + 0.3]], 0.2, [x + s * (w / 2 + 0.1) + 0.1, 0, 0], mix(o.color, C.plum, 0.15), { r: [0, -Math.PI / 2, 0], bevel: 0.02 });
    const px = x + s * (w / 2 + 0.1);
    const c = o.rail ?? "#2b2f45";
    b.cyl(0.05, 0.05, 1, [px, 0.3, n * run + 0.02], c, { gloss: 0.3, seg: 8 });
    b.ball(0.085, [px, 1.36, n * run + 0.02], c, { gloss: 0.4, seg: 10 });
    b.tube([[px, 1.24, n * run], [px, h + 1.18, 0.05]], 0.028, c, { gloss: 0.3 });
    b.tube([[px, 0.6, n * run], [px, h + 0.5, 0.05]], 0.018, c, { seg: 4 });
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      b.box(0.018, 0.74, 0.018, [px, 0.5 + (h + 0.0) * t, n * run * (1 - t)], c, { bevel: 0 });
    }
  }
  // the door: two leaves under a lit transom, with a hood over it
  const y = h;
  b.box(1.5, 2.9, 0.12, [x, y, -0.02], o.color, { bevel: 0.02 });
  for (const s of [-1, 1]) {
    b.box(0.58, 2.1, 0.08, [x + s * 0.3, y + 0.02, 0.06], o.door, { bevel: 0.015, gloss: 0.35 });
    b.box(0.36, 0.95, 0.03, [x + s * 0.3, y + 0.98, 0.095], "#ffb866", { bevel: 0.01, glow: 0.8, gloss: 0.5 });
    b.box(0.36, 0.6, 0.03, [x + s * 0.3, y + 0.2, 0.09], mix(o.door, C.dark, 0.25), { bevel: 0.015, gloss: 0.35 });
    b.ball(0.035, [x + s * 0.06, y + 0.98, 0.13], "#e8b45a", { gloss: 0.9, seg: 8 });
  }
  b.box(1.18, 0.44, 0.05, [x, y + 2.2, 0.06], "#ffc987", { bevel: 0.01, glow: 0.9 });
  b.box(1.9, 0.16, 0.42, [x, y + 2.92, 0.16], o.color, { bevel: 0.03, top: mix(o.color, "#ffffff", 0.15) });
  for (const s of [-1, 1]) b.cut([[0, 0], [0.3, 0], [0.24, -0.16], [0.09, -0.3], [0.06, -0.5], [0, -0.54]], 0.14, [x + s * 0.78 + 0.07, y + 2.93, 0.03], o.color, { r: [0, -Math.PI / 2, 0], bevel: 0.012 });
}

/** A closed shop: its shutter down for the night. */
export function shutter(lot: Lot, x: number, w: number, color: string, frame: string) {
  const b = lot.b;
  b.quad([x - w / 2, 0.02, -0.06], [x + w / 2, 0.02, -0.06], [x + w / 2, 2.9, -0.06], [x - w / 2, 2.9, -0.06], color, { pat: "ribs", gloss: 0.12 });
  b.box(w + 0.1, 0.12, 0.09, [x, 0, -0.01], mix(color, C.dark, 0.4), { bevel: 0.01 });
  b.cyl(0.19, 0.19, w + 0.1, [x - w / 2 - 0.05, 3.02, 0.06], mix(color, C.dark, 0.25), { r: [0, 0, -Math.PI / 2], seg: 12, gloss: 0.2 });
  for (const s of [-1, 1]) b.box(0.22, 3.9, 0.26, [x + s * (w / 2 + 0.12), 0, 0], frame, { bevel: 0.02 });
}

/** Striped cloth over a shop's front, scalloped along the edge. */
export function awning(b: Build, o: { x?: number; w: number; y: number; z?: number; out?: number; drop?: number; a: string; c: string; n?: number; scallop?: number }) {
  const n = o.n ?? Math.round(o.w / 0.36) | 1;
  const out = o.out ?? 1.35;
  const drop = o.drop ?? 0.75;
  const z0 = (o.z ?? 0) + 0.06;
  const s = o.w / n;
  const x0 = (o.x ?? 0) - o.w / 2;
  const seg = 5;
  const at = (t: number): [number, number] => [o.y - drop * t - Math.sin(t * Math.PI) * 0.07, z0 + out * t];
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? o.c : o.a;
    const under = mix(c, C.plum, 0.45);
    const [l, r] = [x0 + i * s, x0 + (i + 1) * s];
    for (let k = 0; k < seg; k++) {
      const [y1, z1] = at(k / seg);
      const [y2, z2] = at((k + 1) / seg);
      b.quad([l, y2, z2], [r, y2, z2], [r, y1, z1], [l, y1, z1], c, { gloss: 0.05 });
      b.quad([l, y1 - 0.012, z1], [r, y1 - 0.012, z1], [r, y2 - 0.012, z2], [l, y2 - 0.012, z2], under, { sky: 0.35 });
    }
    const [y, z] = at(1);
    const h = o.scallop ?? 0.24;
    const m = 7;
    const arc: V3[] = Array.from({ length: m + 1 }, (_, k) => {
      const t = (k / m) * Math.PI;
      return [l + s / 2 - (Math.cos(t) * s) / 2, y - h * 0.5 - Math.sin(t) * h * 0.5, z + 0.005];
    });
    for (let k = 0; k < m; k++) {
      b.quad(arc[k], arc[k + 1], [arc[k + 1][0], y, z + 0.005], [arc[k][0], y, z + 0.005], c);
      b.quad(arc[k + 1], arc[k], [arc[k][0], y, z - 0.005], [arc[k + 1][0], y, z - 0.005], under, { sky: 0.4 });
    }
  }
  // its ends, and the bar it hangs from
  const [ye, ze] = at(1);
  for (const q of [-1, 1]) {
    const x = (o.x ?? 0) + (q * o.w) / 2;
    b.tube([[x, o.y - drop * 0.9, z0], [x, ye, ze]], 0.018, "#3d3448", { seg: 5 });
  }
  b.tube([[x0, ye + 0.01, ze - 0.01], [x0 + o.w, ye + 0.01, ze - 0.01]], 0.02, "#3d3448", { seg: 5 });
}

/** A lamp on a bent neck, lighting the sign under it. */
export function gooseneck(lot: Lot, x: number, y: number, color: string, o: { out?: number; z?: number } = {}) {
  const b = lot.b;
  const out = o.out ?? 0.7;
  const z = o.z ?? 0;
  b.tube([[x, y - 0.1, z], [x, y + 0.18, z + 0.1], [x, y + 0.3, z + out * 0.5], [x, y + 0.2, z + out * 0.92], [x, y + 0.08, z + out]], 0.018, "#2b2f45", { smooth: 4, gloss: 0.4 });
  b.turn([[0.03, 0.12], [0.06, 0.1], [0.08, 0.05], [0.2, -0.05], [0.21, -0.065]], [x, y, z + out], color, { gloss: 0.5, seg: 14, r: [0.25, 0, 0] });
  lot.bulb([x, y - 0.05, z + out + 0.01], 0.055, C.bulb, { halo: 0.9 });
}

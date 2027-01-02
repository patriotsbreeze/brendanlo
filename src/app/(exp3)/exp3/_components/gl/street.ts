import { seeded } from "../../../../_worlds/kit/motion";
import { Build } from "./build";
import { awning, shutter, stoop, tenement, wall, waterTower } from "./facade";
import { Lot, type Kit } from "./lot";
import { C, mix } from "./palette";

/* The block between the shops: neighbours, lamp posts, what is behind the
 * roofs, and the end of the street with the railway across it. */

/** A brownstone with a stoop, its ground floor lived in. */
function house(kit: Kit, side: -1 | 1, z: number, o: { color: string; trim: string; door: string; seed: number; tower?: boolean; fire?: boolean; floors?: number; corn?: string }) {
  const lot = new Lot(kit, side, z);
  const rnd = seeded(o.seed + 9);
  tenement(lot, { color: o.color, trim: o.trim, corn: o.corn, seed: o.seed, head: "hood", cols: 4, from: 4.55, tower: o.tower, fire: o.fire ? 0 : false, floors: o.floors ?? 4 });
  const holes = [
    { x: 0.6, y: 1.55, w: 1.25, h: 2.3 },
    { x: 2.9, y: 1.55, w: 1.25, h: 2.3 },
  ];
  wall(lot.b, -4.5, 4.5, 0, 4.55, 0, [...holes, { x: -2.5, y: 1, w: 1.5, h: 3 }], o.color);
  for (const h of holes) {
    const g = lot.b;
    const from = g.count;
    g.quad([h.x - h.w / 2, h.y, -0.13], [h.x + h.w / 2, h.y, -0.13], [h.x + h.w / 2, h.y + h.h, -0.13], [h.x - h.w / 2, h.y + h.h, -0.13], "#ffbf74", { glow: 0.95, gloss: 0.3 });
    // someone's shelf of books, and a lamp
    for (let i = 0; i < 9; i++) g.box(0.07, 0.2 + rnd() * 0.12, 0.02, [h.x - 0.44 + i * 0.085, h.y + 1.2, -0.11], ["#a8483f", "#2b6a70", "#c78a3f", "#4a3f6e"][i % 4], { bevel: 0, glow: 0.45 });
    g.box(1.05, 0.05, 0.02, [h.x, h.y + 1.15, -0.11], "#7b4a35", { bevel: 0, glow: 0.4 });
    lot.pane(from, [h.x, h.y + h.h / 2, 0], h.w, h.h, true);
    for (const s of [-1, 0, 1]) g.box(0.06, h.h, 0.07, [h.x + (s * (h.w - 0.06)) / 2, h.y, -0.09], "#e2cba9", { bevel: 0 });
    for (const y of [0, h.h * 0.5, h.h - 0.06]) g.box(h.w, 0.06, 0.07, [h.x, h.y + y, -0.09], "#e2cba9", { bevel: 0 });
    g.box(h.w + 0.3, 0.12, 0.22, [h.x, h.y - 0.12, 0.05], o.trim, { bevel: 0.02 });
    g.box(h.w + 0.34, 0.16, 0.18, [h.x, h.y + h.h + 0.12, 0.06], o.trim, { bevel: 0.025 });
    // iron over the sill, and flowers behind it
    g.box(h.w + 0.1, 0.03, 0.03, [h.x, h.y + 0.34, 0.24], "#2b2f45", { bevel: 0 });
    for (let i = 0; i < 9; i++) g.box(0.02, 0.36, 0.02, [h.x + (i / 8 - 0.5) * h.w, h.y, 0.24], "#2b2f45", { bevel: 0 });
    for (let i = 0; i < 11; i++) g.ball([0.1, 0.09, 0.08], [h.x + (i / 10 - 0.5) * h.w * 0.9, h.y + 0.12 + rnd() * 0.1, 0.13 + rnd() * 0.05], i % 3 ? "#4f7a43" : i % 2 ? "#ef7f86" : "#ffbe3d", { seg: 6 });
  }
  stoop(lot, -2.5, { color: o.trim, door: o.door });
  lot.b.box(9, 0.5, 0.1, [0, 0, 0.02], mix(o.trim, C.plum, 0.3), { bevel: 0.02 });
  // bins behind a rail, and a planter
  for (let i = 0; i < 2; i++) {
    lot.b.cyl(0.24, 0.28, 0.72, [1.3 + i * 0.66, 0, 0.45], i ? "#33506a" : "#2f6b56", { seg: 14, gloss: 0.35 });
    lot.b.turn([[0.3, 0], [0.3, 0.05], [0.18, 0.13], [0.05, 0.15], [0.05, 0.19], [0, 0.19]], [1.3 + i * 0.66, 0.72, 0.45], i ? "#3f6080" : "#3a7d66", { seg: 14, gloss: 0.4 });
  }
  lot.glow([-2.5, 3.9, 1], "#ffb866", 0.9, 1.7);
  lot.bulb([-1.35, 3.1, 0.22], 0.07, C.bulb, { halo: 0.8 });
  lot.b.box(0.1, 0.28, 0.12, [-1.35, 2.98, 0.08], "#2b2f45", { bevel: 0.01 });
  lot.done();
}

/** Flats over a shop that has shut for the day. */
function flats(kit: Kit, side: -1 | 1, z: number, o: { color: string; trim: string; shut: string; front: string; seed: number; tower?: boolean; fire?: boolean; floors?: number; stripes?: [string, string]; corn?: string; head?: "flat" | "key" | "arch" }) {
  const lot = new Lot(kit, side, z);
  tenement(lot, { color: o.color, trim: o.trim, corn: o.corn, seed: o.seed, head: o.head ?? "key", cols: 4, tower: o.tower, fire: o.fire === false ? false : (o.seed % 3) - 1, floors: o.floors ?? 4 });
  const b = lot.b;
  wall(b, -4.5, 4.5, 0, 4.1, -0.12, [], o.color);
  shutter(lot, -1.9, 4.1, o.shut, o.front);
  b.box(9, 0.62, 0.3, [0, 3.36, 0.06], o.front, { bevel: 0.03, top: mix(o.front, "#ffffff", 0.12) });
  b.box(9.1, 0.12, 0.42, [0, 3.98, 0.1], o.front, { bevel: 0.03 });
  // the door to the flats, and a small lit window beside it
  b.box(1.3, 3.3, 0.14, [1.6, 0, -0.02], mix(o.front, C.dark, 0.3), { bevel: 0.02 });
  b.box(1, 2.2, 0.08, [1.6, 0.05, 0.06], mix(o.shut, C.brick, 0.6), { bevel: 0.015, gloss: 0.35 });
  b.box(0.6, 0.9, 0.03, [1.6, 1.1, 0.1], "#ffb866", { bevel: 0.01, glow: 0.85 });
  b.box(1, 0.5, 0.04, [1.6, 2.45, 0.05], "#ffd092", { bevel: 0.01, glow: 0.85 });
  b.box(1.5, 1.7, 0.08, [3.35, 0.95, -0.04], "#ffc27a", { bevel: 0.01, glow: 0.8 });
  for (const x of [2.6, 3.35, 4.1]) b.box(0.08, 1.8, 0.14, [x, 0.9, 0], o.front, { bevel: 0.01 });
  for (const y of [0.85, 2.65]) b.box(1.66, 0.1, 0.16, [3.35, y, 0], o.front, { bevel: 0.012 });
  b.box(1.66, 0.85, 0.12, [3.35, 0, -0.02], o.front, { bevel: 0.02 });
  if (o.stripes) awning(b, { x: -1.9, w: 4.5, y: 3.42, z: 0.18, out: 0.9, drop: 0.62, a: o.stripes[0], c: o.stripes[1] });
  lot.glow([2.4, 2.4, 1], "#ffb866", 0.8, 1.6);
  lot.done();
}

/** The old iron lamps with the hooked top. */
function crook(b: Build, lot: Lot, x: number, z: number, dir: number) {
  const c = "#2a3a44";
  b.put({ p: [x, 0.15, z] }, () => {
    b.turn([[0.2, 0], [0.21, 0.1], [0.15, 0.2], [0.14, 0.6], [0.17, 0.66], [0.1, 0.8], [0.065, 1.1], [0.05, 4.4]], [0, 0, 0], c, { seg: 12, gloss: 0.45 });
    const pts: V3[] = [[0, 4.3, 0]];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI - (i / 12) * Math.PI * 1.12;
      pts.push([dir * (0.52 + Math.cos(a) * 0.52), 4.75 + Math.sin(a) * 0.55, 0]);
    }
    b.tube(pts, 0.036, c, { seg: 7, gloss: 0.45 });
    b.tube(Array.from({ length: 15 }, (_, i): V3 => {
      const a = (i / 14) * 6.6 + 1.2;
      const r = 0.24 - i * 0.0135;
      return [dir * (0.36 + Math.cos(a) * r), 4.8 + Math.sin(a) * r, 0];
    }), 0.018, c, { seg: 5 });
    b.turn([[0.03, 0.2], [0.09, 0.14], [0.2, 0.03], [0.22, 0]], [dir * 1.0, 4.42, 0], c, { seg: 14, gloss: 0.5 });
    b.turn([[0, -0.3], [0.09, -0.27], [0.16, -0.14], [0.19, 0]], [dir * 1.0, 4.42, 0], "#ffe0a8", { seg: 14, glow: 1, lamp: 0 });
    b.ball(0.05, [0, 4.55, 0], "#c98f3c", { gloss: 0.7 });
  });
  lot.bulb([x + dir, 4.4, z], 0.08, "#ffdf9e", { halo: 2.6, bright: 0.34 });
  lot.glow([x + dir, 4.3, z], "#ffb95e", 1.25, 3.2);
}
type V3 = [number, number, number];

export function street(kit: Kit) {
  // left
  flats(kit, -1, -17, { color: C.teal, trim: "#e0c39c", shut: "#37788a", front: "#1f4350", seed: 3, fire: true, stripes: ["#ffbe3d", "#f2e3c8"], tower: true, corn: "#1f4b52" });
  house(kit, -1, -35, { color: "#8d4a45", trim: "#b98468", door: "#1c5449", seed: 11, corn: "#5a3140" });
  house(kit, -1, -53, { color: C.ochre, trim: "#f0d2a0", door: "#7a2f3c", seed: 14, corn: "#8b5a2e", floors: 3 });
  flats(kit, -1, -62, { color: C.plum, trim: "#d9ab8e", shut: "#8a5a4a", front: "#4a2b48", seed: 7, fire: true, head: "arch", corn: "#4b2b3f" });
  flats(kit, -1, -71, { color: "#b65a49", trim: "#ecc9a0", shut: "#557a6a", front: "#24525a", seed: 21, fire: false, corn: "#24525a" });
  // right
  house(kit, 1, -8, { color: C.rose, trim: "#ecc4a4", door: "#23405e", seed: 31, corn: "#7e4452" });
  flats(kit, 1, -26, { color: C.brick, trim: "#ecca9f", shut: "#a55a3c", front: "#1f4b52", seed: 6, fire: true, tower: true, corn: "#1f4b52", stripes: ["#2b6a70", "#f2e3c8"] });
  flats(kit, 1, -44, { color: "#40567a", trim: "#d8c2ae", shut: "#5b6f9a", front: "#7a3a4b", seed: 13, fire: true, corn: "#7a3a4b" });
  flats(kit, 1, -62, { color: "#c07a4a", trim: "#f2d6a8", shut: "#7f5a6e", front: "#30405f", seed: 9, fire: true, head: "arch", corn: "#6d3f3a" });
  house(kit, 1, -80, { color: "#7c4356", trim: "#c9958a", door: "#c58a3e", seed: 18, corn: "#4c2c44" });
  // before the arch, so nothing is empty behind you or at the edges
  flats(kit, -1, 1, { color: "#a5534a", trim: "#eac8a0", shut: "#3a6f70", front: "#4c2f42", seed: 27, fire: true, corn: "#4c2f42", stripes: ["#d8432f", "#f2e3c8"] });
  flats(kit, 1, 1, { color: "#2f6169", trim: "#e2c49c", shut: "#c58a3e", front: "#8a3f3c", seed: 24, fire: true, corn: "#8a3f3c", stripes: ["#1c5449", "#f2e3c8"] });
  house(kit, -1, 10, { color: C.plum, trim: "#c8907c", door: "#c58a3e", seed: 41 });
  house(kit, 1, 10, { color: "#b0713f", trim: "#efd0a0", door: "#2a2f5b", seed: 44 });

  const far = new Lot(kit, 0, 0, 0);
  const b = far.b;
  const rnd = seeded(77);
  // roofs behind the roofs, in the haze
  for (const s of [-1, 1])
    for (let i = 0; i < 13; i++) {
      const z = 8 - i * 10 - rnd() * 4;
      const h = 19 + rnd() * 13;
      const w = 8 + rnd() * 5;
      const x = s * (19 + rnd() * 7);
      b.box(7 + rnd() * 5, h, w, [x, 0, z], mix("#5d4a72", "#3f5878", rnd()), { bevel: 0, pat: "town" });
      if (rnd() < 0.5) waterTower(b, [x - s * 1.5, h, z], 1.35);
      else b.box(3, 1.8, 3, [x, h, z], "#57476c", { bevel: 0 });
    }
  // the avenue beyond, and towers standing in the light at the end
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const d = i / 8;
      const x = s * (8.6 + i * 6.2 + rnd() * 2);
      const h = 15 + rnd() * 10 + (i > 3 ? 14 * rnd() : 0) + d * 14;
      b.box(5.4 + rnd() * 2, h, 7, [x, 0, -118 - rnd() * 26], mix("#6a4a68", "#4a4a78", rnd()), { bevel: 0, pat: "town" });
      if (i % 2) waterTower(b, [x, h, -118], 1.5);
    }
  // two that everyone knows the outline of, far past the rest
  const spire = (x: number, z: number, k: number) => {
    const c = "#6b4f78";
    for (const [w, h, y] of [[11, 34, 0], [8.4, 12, 34], [6, 8, 46], [3.4, 5, 54], [1.8, 4, 59]] as const) b.box(w * k, h * k, w * k, [x, y * k, z], c, { bevel: 0, pat: h > 6 ? "town" : "none" });
    b.cyl(0.42 * k, 0.05 * k, 15 * k, [x, 63 * k, z], c, { seg: 8, bevel: 0 });
  };
  spire(-19, -168, 0.92);
  b.box(8, 58, 8, [21, 0, -176], "#745074", { bevel: 0, pat: "town" });
  for (let i = 0; i < 5; i++) b.cyl(4.2 - i * 0.8, 3.6 - i * 0.8, 3.2, [21, 58 + i * 3.1, -176], "#745074", { seg: 14, bevel: 0 });
  b.cyl(0.3, 0.04, 14, [21, 73, -176], "#745074", { seg: 6, bevel: 0 });

  // the elevated line over the avenue
  const c = "#3c3454";
  for (const z of [-103, -108]) {
    b.box(70, 0.9, 0.5, [0, 7.3, z], c, { bevel: 0 });
    for (let x = -35; x <= 35; x += 2.5) b.box(0.12, 0.9, 0.56, [x, 7.3, z], "#4b4166", { bevel: 0 });
  }
  b.box(70, 0.2, 6, [0, 8.2, -105.5], c, { bevel: 0 });
  for (let x = -34; x <= 34; x += 8.5) {
    if (Math.abs(x) < 3) continue;
    for (const z of [-103, -108]) {
      b.box(0.5, 7.3, 0.5, [x, 0, z], c, { bevel: 0 });
      b.cut([[-1.5, 0], [-0.25, -1.4], [0.25, -1.4], [1.5, 0]], 0.3, [x, 7.3, z - 0.15], c, { bevel: 0 });
    }
  }
  for (let x = -35; x <= 35; x += 1.6) b.box(0.05, 0.9, 0.05, [x, 8.3, -102.8], c, { bevel: 0 });
  b.box(70, 0.05, 0.05, [0, 9.15, -102.8], c, { bevel: 0 });
  far.done();

  const lampLot = new Lot(kit, 0, 0, 0);
  for (const [s, z] of [[-1, 13.5], [1, -12.6], [-1, -30.6], [1, -48.6], [-1, -57.6], [1, -66.4], [-1, -75.4], [-1, -89], [1, -89]] as const) crook(lampLot.b, lampLot, s * 4.35, z, -s);
  lampLot.done();
}

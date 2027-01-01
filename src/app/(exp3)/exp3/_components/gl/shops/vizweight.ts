import { Color, Group, InstancedMesh, Mesh, Object3D, Quaternion, Vector3 } from "three";
import { clamp, easeInOut, lerp, seeded, Spring } from "../../../../../_worlds/kit/motion";
import { box, ground, letter, phoneTop } from "../art";
import { Build, lathe } from "../build";
import { awning, gooseneck, tenement } from "../facade";
import { Lot } from "../lot";
import { C, mix } from "../palette";
import { clockwork, onPlane, target, type Draw, type Shop, type Tools } from "../shop";

/* VizWeight is a greengrocer. The scale over the crates really weighs: put
 * fruit on it, eat some, and the phone takes one weight from the other. */

type V3 = [number, number, number];
const KINDS = [
  { name: "Apples", grams: 182, left: 24, kcal: 0.52 },
  { name: "Bananas", grams: 126, left: 38, kcal: 0.89 },
  { name: "Pears", grams: 178, left: 22, kcal: 0.57 },
];
const FULL = 1000;

function apple(b: Build, bitten: boolean) {
  const p: [number, number][] = [[0, 0.012], [0.02, 0.004], [0.042, 0.004], [0.066, 0.026], [0.079, 0.06], [0.078, 0.092], [0.062, 0.12], [0.036, 0.131], [0.014, 0.122], [0, 0.112]];
  if (!bitten) {
    b.add(lathe(p, 16), "#c5342b", { gloss: 0.5, top: "#e2613a" });
    for (let i = 0; i < 5; i++) b.ball([0.012, 0.045, 0.006], [Math.sin(i * 1.3) * 0.074, 0.075, Math.cos(i * 1.3) * 0.074], "#f0a24e", { r: [0, i * 1.3, 0], seg: 6, gloss: 0.4 });
  } else {
    // a core: wide at both ends, thin and pale between
    b.add(lathe([[0, 0.012], [0.02, 0.004], [0.042, 0.004], [0.052, 0.018], [0.05, 0.03]], 14), "#c5342b", { gloss: 0.5 });
    b.add(lathe([[0.05, 0.03], [0.026, 0.045], [0.018, 0.068], [0.027, 0.09], [0.048, 0.104]], 14), "#f3dca8", {});
    b.add(lathe([[0.048, 0.104], [0.05, 0.115], [0.036, 0.128], [0.014, 0.122], [0, 0.112]], 14), "#d9502f", { gloss: 0.5 });
    b.ball([0.006, 0.01, 0.004], [0.017, 0.066, 0.012], "#4c2c2c", { seg: 6 });
  }
  b.tube([[0, 0.112, 0], [0.004, 0.135, 0.003], [0.014, 0.155, 0.004]], 0.0045, "#5a3a2a", { seg: 5 });
  if (!bitten) b.quad([0.008, 0.138, 0.004], [0.032, 0.132, 0.02], [0.058, 0.146, 0.014], [0.03, 0.156, -0.004], "#6f8f3a");
}
function pear(b: Build, bitten: boolean) {
  if (!bitten) {
    b.add(lathe([[0, 0.01], [0.022, 0.003], [0.05, 0.012], [0.072, 0.042], [0.072, 0.074], [0.054, 0.11], [0.036, 0.142], [0.03, 0.166], [0.018, 0.182], [0, 0.182]], 16), "#a9b23c", { gloss: 0.35, top: "#e0c451" });
    b.ball([0.02, 0.034, 0.006], [0.05, 0.07, 0.048], "#d98a3f", { r: [0, 0.8, 0], seg: 8 });
  } else {
    b.add(lathe([[0, 0.01], [0.022, 0.003], [0.046, 0.012], [0.052, 0.026]], 14), "#a9b23c", { gloss: 0.3 });
    b.add(lathe([[0.052, 0.026], [0.024, 0.045], [0.016, 0.08], [0.02, 0.115], [0.034, 0.142]], 14), "#f4e6b8");
    b.add(lathe([[0.034, 0.142], [0.03, 0.166], [0.018, 0.182], [0, 0.182]], 14), "#d6bf4c", { gloss: 0.3 });
  }
  b.tube([[0, 0.18, 0], [0.006, 0.205, 0.003], [0.018, 0.222, 0.004]], 0.005, "#5a3a2a", { seg: 5 });
}
function banana(b: Build, bitten: boolean) {
  const arc = (r: number, a0: number, a1: number, n = 12): V3[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [Math.sin(a) * r, r - Math.cos(a) * r + 0.03, 0];
    });
  if (!bitten) {
    const fat = (t: number) => 0.028 * Math.min(1, Math.sin(clamp(t * 1.04 + 0.02) * Math.PI) ** 0.45 * 1.02) + 0.004;
    b.tube(arc(0.155, -0.95, 0.95), fat, "#f2c03a", { seg: 7, gloss: 0.3 });
    b.tube([[-0.128, 0.097, 0], [-0.142, 0.115, 0], [-0.158, 0.143, 0]], (t) => 0.011 - t * 0.002, "#9b8a34", { seg: 6 });
    b.ball(0.011, [0.13, 0.099, 0], "#4c3a2c", { seg: 6 });
  } else {
    // the skin, open like a star
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.28 + 0.5;
      const dir = (d: number, y: number): V3 => [Math.sin(a) * d, y, Math.cos(a) * d];
      b.tube([dir(0.004, 0.05), dir(0.04, 0.052), dir(0.09, 0.02), dir(0.135, 0.008)], (t) => 0.02 * (1 - t * 0.75), i % 2 ? "#f0bb38" : "#f7dc86", { seg: 5, smooth: 3 });
    }
    b.tube([[0, 0.045, 0], [0.004, 0.09, 0], [0.012, 0.12, 0]], (t) => 0.014 - t * 0.004, "#a8963a", { seg: 6 });
  }
}
const MAKE = [apple, banana, pear];

export async function vizweight(o: Tools): Promise<Shop> {
  const { kit } = o;
  const lot = new Lot(kit, -1, -8, 2);
  const b = lot.b;
  const rnd = seeded(8);
  const brick = "#9b4f47";
  tenement(lot, { color: brick, trim: "#efd0a4", seed: 2, head: "arch", from: 4.35, fire: 0, corn: C.bottle, lit: 0.55 });

  // ---- the open front, and the room behind it
  const green = C.bottle;
  for (const s of [-1, 1]) {
    b.box(0.5, 4.2, 0.5, [s * 4.25, 0, 0.02], green, { bevel: 0.03, gloss: 0.15 });
    b.box(0.3, 2.3, 0.06, [s * 4.25, 0.85, 0.28], mix(green, "#ffffff", 0.1), { bevel: 0.02 });
    b.box(0.58, 0.5, 0.58, [s * 4.25, 0, 0.02], mix(green, C.dark, 0.35), { bevel: 0.03 });
  }
  b.box(9, 0.9, 0.34, [0, 3.38, 0.04], green, { bevel: 0.03, gloss: 0.12 });
  b.box(9.2, 0.13, 0.52, [0, 4.26, 0.1], mix(green, "#ffffff", 0.16), { bevel: 0.03 });
  const D = -2.7;
  const lit = { glow: 0.62, sky: 0.12 };
  b.quad([-4, 0, D], [4, 0, D], [4, 3.4, D], [-4, 3.4, D], "#d99a5a", { ...lit, pat: "boards", glow: 0.55 });
  b.quad([-4, 0, 0], [-4, 0, D], [-4, 3.4, D], [-4, 3.4, 0], "#b8734a", { ...lit, glow: 0.4 });
  b.quad([4, 0, D], [4, 0, 0], [4, 3.4, 0], [4, 3.4, D], "#c98350", { ...lit, glow: 0.45 });
  b.quad([-4, 3.36, 0], [-4, 3.36, D], [4, 3.36, D], [4, 3.36, 0], "#8a5340", { ...lit, glow: 0.3 });
  b.quad([-4, 0.01, 0], [4, 0.01, 0], [4, 0.01, D], [-4, 0.01, D], "#7b4a35", { ...lit, glow: 0.22, pat: "boards" });
  // shelves of tins, jars and boxes
  const tins = ["#d8432f", "#2b6a70", "#ffbe3d", "#f2e3c8", "#4d7a4a", "#e88a4c", "#7a3a4b"];
  for (const y of [1.15, 1.72, 2.28, 2.8]) {
    b.box(7.7, 0.05, 0.34, [0, y - 0.05, D + 0.2], "#8a5236", { bevel: 0.008, glow: 0.35, sky: 0.15 });
    for (let x = -3.72; x < 3.7; ) {
      const k = rnd();
      const c = tins[Math.floor(rnd() * tins.length)];
      const run = 2 + Math.floor(rnd() * 5);
      for (let i = 0; i < run && x < 3.7; i++) {
        const g = { glow: 0.42 + rnd() * 0.14, sky: 0.15, gloss: 0.2 };
        if (k < 0.45) {
          b.cyl(0.055, 0.055, 0.19, [x, y, D + 0.22], c, { ...g, seg: 7, bevel: 0 });
          b.cyl(0.0565, 0.0565, 0.07, [x, y + 0.06, D + 0.22], "#f6e6c4", { ...g, seg: 7, bevel: 0 });
          x += 0.125;
        } else if (k < 0.75) {
          b.box(0.13, 0.27, 0.1, [x, y, D + 0.22], c, { ...g, bevel: 0 });
          b.box(0.09, 0.09, 0.01, [x, y + 0.12, D + 0.275], "#f6e6c4", { ...g, bevel: 0 });
          x += 0.145;
        } else {
          b.turn([[0.05, 0], [0.056, 0.02], [0.056, 0.13], [0.04, 0.16], [0.04, 0.18]], [x, y, D + 0.22], c, { ...g, seg: 7, gloss: 0.6 });
          b.cyl(0.044, 0.044, 0.03, [x, y + 0.18, D + 0.22], "#f2c03a", { ...g, seg: 7, bevel: 0 });
          x += 0.13;
        }
      }
      x += 0.05;
    }
  }
  for (const x of [-2.6, 0, 2.6]) {
    b.tube([[x, 3.36, -1.2], [x, 2.98, -1.2]], 0.012, C.dark);
    b.turn([[0.03, 0.14], [0.2, 0], [0.21, -0.02]], [x, 2.9, -1.2], "#f2e3c8", { glow: 0.6, seg: 14 });
    lot.bulb([x, 2.86, -1.2], 0.07, C.bulb, { halo: 1.5 });
  }

  awning(b, { w: 8.4, y: 3.5, z: 0.2, out: 1.55, drop: 0.78, a: "#c8382b", c: "#f4e4c6" });
  lot.art(6.6, 0.78, { p: [0, 3.83, 0.222] }, 150, (g, w, h) => {
    ground(g, w, h, green);
    letter(g, "VizWeight", w / 2, h * 0.5, { font: kit.fonts.fat, size: h * 0.74, fill: "#ffe3ae", shade: [7, 7, "#c8382b"], line: [7, "#0f352f"], wide: 1.04 });
    g.fillStyle = "#ffbe3d";
    for (const x of [0.055, 0.945]) {
      // an apple each side
      g.beginPath();
      g.arc(w * x - 11, h * 0.54, 25, 0, 7);
      g.arc(w * x + 11, h * 0.54, 25, 0, 7);
      g.fill();
      g.fillStyle = "#8fae4a";
      g.beginPath();
      g.ellipse(w * x + 12, h * 0.24, 15, 7, -0.6, 0, 7);
      g.fill();
      g.fillStyle = "#ffbe3d";
    }
  }, { lit: 0.68, sky: 0.7 });
  for (const x of [-3, -1, 1, 3]) gooseneck(lot, x, 4.52, "#c8382b", { out: 0.62, z: 0.2 });

  // ---- the crates, in two steps
  const wood = "#b9814e";
  const crates: { x: number; y: number; z: number; w: number; kind: string }[] = [];
  const back = ["orange", "lemon", "apple2", "aubergine", "orange", "lemon", "tomato"];
  back.forEach((kind, i) => crates.push({ x: -3.42 + i * 1.14, y: 0.98, z: 0.55, w: 1.04, kind }));
  const front = ["tomato", "apple", "banana", "pear", "lime", "aubergine"];
  front.forEach((kind, i) => crates.push({ x: -3.2 + i * 1.28, y: 0.56, z: 1.16, w: 1.16, kind }));
  b.box(8.1, 0.92, 0.5, [0, 0, 0.42], "#7b4a35", { bevel: 0.02, pat: "boards" });
  b.box(8.1, 0.5, 0.62, [0, 0, 1.12], "#7b4a35", { bevel: 0.02, pat: "boards" });
  const tilt = 0.36;
  const D2 = 0.56;
  for (const c of crates)
    b.put({ p: [c.x, c.y, c.z], r: [tilt, 0, 0] }, () => {
      b.box(c.w, 0.03, D2, [0, 0, 0], mix(wood, C.plum, 0.4), { bevel: 0 });
      for (const y of [0.03, 0.115]) {
        for (const s of [-1, 1]) b.box(c.w, 0.07, 0.022, [0, y, (s * D2) / 2], wood, { bevel: 0.005, top: "#d9a76c" });
        for (const s of [-1, 1]) b.box(0.022, 0.07, D2, [(s * c.w) / 2, y, 0], wood, { bevel: 0.005 });
      }
      for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(0.045, 0.2, 0.045, [(s * (c.w - 0.05)) / 2, 0, (q * (D2 - 0.05)) / 2], "#9a6a3e", { bevel: 0.006 });
    });
  // the fruit heaped in them: one draw call for each shape
  const heap: Record<string, { at: V3; r: V3; s: V3; c: string }[]> = { ball: [], egg: [], banana: [], pear: [] };
  const looks: Record<string, { shape: string; c: string[]; r: number; s: V3 }> = {
    orange: { shape: "ball", c: ["#ee8a2c", "#f29a3a", "#e57d24"], r: 0.062, s: [1, 0.96, 1] },
    lemon: { shape: "egg", c: ["#f4cf45", "#f7da63"], r: 0.05, s: [1, 1.3, 1] },
    lime: { shape: "egg", c: ["#7fa83b", "#93b84a"], r: 0.047, s: [1, 1.2, 1] },
    apple: { shape: "ball", c: ["#c5342b", "#d8503a", "#b32b2a"], r: 0.066, s: [1, 0.92, 1] },
    apple2: { shape: "ball", c: ["#9fb84a", "#b3c65a"], r: 0.063, s: [1, 0.92, 1] },
    tomato: { shape: "ball", c: ["#d8432f", "#e45b3c"], r: 0.056, s: [1, 0.8, 1] },
    aubergine: { shape: "egg", c: ["#4b2b52", "#5c3563"], r: 0.055, s: [1, 2, 1] },
    banana: { shape: "banana", c: ["#ffffff"], r: 1, s: [1, 1, 1] },
    pear: { shape: "pear", c: ["#ffffff", "#f3e6c0"], r: 1, s: [1, 1, 1] },
  };
  const p = new Vector3();
  for (const c of crates) {
    const k = looks[c.kind];
    const step = k.shape === "banana" ? 0.13 : k.shape === "pear" ? 0.145 : k.r * 1.95;
    const nx = Math.floor((c.w - 0.06) / (k.shape === "banana" ? 0.27 : step));
    const nz = Math.floor((D2 - 0.04) / step);
    for (let l = 0; l < 2; l++)
      for (let i = 0; i < nx - l; i++)
        for (let j = 0; j < nz - l; j++) {
          const x = (i - (nx - 1 - l) / 2) * (k.shape === "banana" ? 0.27 : step) + (rnd() - 0.5) * 0.015;
          const z = (j - (nz - 1 - l) / 2) * step + (rnd() - 0.5) * 0.012;
          const y = 0.1 + l * step * 0.72 + rnd() * 0.012 - (k.shape === "pear" || k.shape === "banana" ? 0.05 : 0);
          p.set(x, y, z).applyAxisAngle(new Vector3(1, 0, 0), tilt);
          heap[k.shape].push({ at: [c.x + p.x, c.y + p.y, c.z + p.z], r: [tilt + (k.shape === "egg" ? 1.4 : (rnd() - 0.5) * 0.6), rnd() * 6.28, k.shape === "banana" ? 0.1 : (rnd() - 0.5) * 0.5], s: [k.r * k.s[0], k.r * k.s[1], k.r * k.s[2]], c: k.c[Math.floor(rnd() * k.c.length)] });
        }
  }
  const shapes: Record<string, (q: Build) => void> = {
    ball: (q) => q.ball(1, [0, 0, 0], "#ffffff", { seg: 8, gloss: 0.4 }),
    egg: (q) => q.turn([[0, -1.03], [0.66, -0.74], [0.98, -0.05], [0.74, 0.66], [0.16, 1.03], [0, 1.1]], [0, 0, 0], "#ffffff", { seg: 7, gloss: 0.4 }),
    banana: (q) => banana(q, false),
    pear: (q) => pear(q, false),
  };
  for (const [name, list] of Object.entries(heap)) {
    const q = new Build();
    shapes[name](q);
    const m = new InstancedMesh(q.geometry(), kit.skin, list.length);
    const d = new Object3D();
    list.forEach((f, i) => {
      d.position.set(...f.at);
      d.rotation.set(...f.r);
      d.scale.set(...f.s);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, new Color(f.c));
    });
    m.receiveShadow = true;
    m.computeBoundingSphere();
    lot.group.add(m);
  }
  // cards on sticks
  const cards = ["Tomatoes", "Apples", "Bananas", "Pears", "Limes", "Eggplants"];
  cards.forEach((t, i) => {
    const x = -3.2 + i * 1.28 + 0.36;
    lot.art(0.36, 0.2, { p: [x, 1.03, 1.04], r: [-0.12, 0, (i % 2 ? 1 : -1) * 0.04] }, 300, (g, w, h) => {
      box(g, 0, 0, w, h, 6, i % 2 ? "#f7e9c9" : "#ffd76a");
      letter(g, t, w / 2, h * 0.52, { font: kit.fonts.hand, size: 46, fill: "#8a2a22", max: w - 14 });
    }, { sky: 0.7 });
    b.box(0.012, 0.36, 0.012, [x, 0.66, 1.03], "#8a5236", { bevel: 0 });
  });
  // melons and a sack on the pavement
  for (const [x, z, r] of [[-3.9, 1.85, 0.2], [-3.52, 1.98, 0.18], [-3.72, 1.86, 0.17]] as const) {
    const y = r === 0.17 ? 0.36 : r;
    b.ball([r * 1.12, r, r], [x, y, z], "#3f6b3d", { seg: 16, gloss: 0.4 });
    for (let i = 0; i < 7; i++) b.tube(Array.from({ length: 7 }, (_, k): V3 => {
      const a = (k / 6 - 0.5) * 2.8;
      const w = (i / 7) * 6.28;
      return [x + Math.sin(a) * r * 1.13, y + Math.cos(a) * Math.cos(w) * r * 1.01, z + Math.cos(a) * Math.sin(w) * r * 1.01];
    }), 0.009, "#8fae5a", { seg: 4 });
  }
  b.turn([[0.2, 0], [0.27, 0.06], [0.28, 0.3], [0.24, 0.46], [0.27, 0.52], [0.25, 0.53], [0.21, 0.47]], [3.75, 0, 1.9], "#cfa671", { seg: 14 });
  for (let i = 0; i < 12; i++) b.ball([0.06, 0.05, 0.05], [3.75 + Math.sin(i * 2.4) * 0.13 * (i % 3 ? 1 : 0.3), 0.47 + (i % 3 ? 0 : 0.05), 1.9 + Math.cos(i * 2.4) * 0.13 * (i % 3 ? 1 : 0.3)], "#a5744a", { seg: 7 });

  // ---- the scale
  const SX = 0.35;
  const SZ = 1.95;
  const top = 2.72;
  b.tube([[SX, 3.36, 0.3], [SX, 3.0, SZ - 0.5], [SX, 2.86, SZ]], 0.022, "#2b2f45", { smooth: 4, gloss: 0.4 });
  b.tube([[SX, 2.88, SZ], [SX + 0.03, 2.83, SZ], [SX, 2.79, SZ], [SX - 0.02, 2.81, SZ]], 0.01, "#c9cdd6", { smooth: 4, gloss: 0.8 });
  b.put({ p: [SX, top - 0.32, SZ], r: [Math.PI / 2, 0, 0] }, () => {
    b.turn([[0, -0.1], [0.24, -0.1], [0.29, -0.07], [0.31, 0], [0.31, 0.06], [0.285, 0.085], [0.265, 0.085], [0.262, 0.07], [0, 0.07]], [0, 0, 0], "#c8382b", { seg: 30, gloss: 0.55 });
    b.turn([[0.262, 0.07], [0.275, 0.092], [0.29, 0.08]], [0, 0, 0], "#f1d9a6", { seg: 30, gloss: 0.8 });
  });
  b.box(0.12, 0.08, 0.1, [SX, top - 0.04, SZ], "#c8382b", { bevel: 0.02, gloss: 0.5 });
  lot.art(0.52, 0.52, { p: [SX, top - 0.32, SZ + 0.074] }, 640, (g, w, h) => {
    const r = w / 2;
    g.clearRect(0, 0, w, h);
    g.beginPath();
    g.arc(r, r, r - 1, 0, 7);
    g.fillStyle = "#fbf0d8";
    g.fill();
    g.save();
    g.translate(r, r);
    for (let i = 0; i <= 50; i++) {
      const a = (-0.78 + (i / 50) * 1.56) * Math.PI;
      const big = i % 5 === 0;
      g.save();
      g.rotate(a);
      g.fillStyle = big ? "#1c2a44" : "#6d5a66";
      g.fillRect(big ? -2.6 : -1.2, -r + 14, big ? 5.2 : 2.4, big ? 26 : 15);
      if (i % 10 === 0) {
        g.translate(0, -r + 60);
        g.rotate(-a);
        letter(g, String(i * 20), 0, 0, { font: kit.fonts.sign, weight: 800, size: 30, fill: "#1c2a44" });
      }
      g.restore();
    }
    g.restore();
    letter(g, "grams", r, r * 1.42, { font: kit.fonts.sign, weight: 700, size: 26, fill: "#c8382b" });
  }, { lit: 0.45, sky: 0.75 });
  const needle = new Group();
  const nb = new Build();
  nb.cut([[-0.007, -0.05], [0.007, -0.05], [0.003, 0.2], [-0.003, 0.2]], 0.008, [0, 0, 0], "#c8382b", { bevel: 0.001 });
  nb.cyl(0.018, 0.018, 0.02, [0, 0, 0], "#1c2a44", { r: [Math.PI / 2, 0, 0], seg: 12 });
  needle.add(nb.mesh(kit.skin, { cast: false }));
  needle.position.set(SX, top - 0.32, SZ + 0.08);
  lot.group.add(needle);

  const pan = new Group();
  pan.position.set(SX, 1.42, SZ);
  const pb = new Build();
  pb.turn([[0, 0.012], [0.2, 0.02], [0.33, 0.06], [0.395, 0.12], [0.405, 0.118], [0.34, 0.045], [0.2, 0], [0, -0.008]], [0, 0, 0], "#d9b978", { seg: 32, gloss: 0.85, top: "#f1dba8" });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283 + 0.52;
    const from: V3 = [Math.sin(a) * 0.39, 0.12, Math.cos(a) * 0.39];
    const links = 15;
    for (let k = 0; k < links; k++) {
      const t = (k + 0.5) / links;
      pb.box(0.011, 0.034, k % 2 ? 0.011 : 0.018, [from[0] * (1 - t), 0.12 + t * 0.53, from[2] * (1 - t)], "#c9cdd6", { bevel: 0, gloss: 0.8, r: [Math.cos(a) * -0.6, 0, Math.sin(a) * 0.6] });
    }
  }
  pb.tube([[0, 0.66, 0], [0, 0.8, 0]], 0.014, "#c9cdd6", { gloss: 0.8 });
  pan.add(pb.mesh(kit.skin));
  lot.group.add(pan);
  lot.glow([0, 3, 1.6], "#ffc06a", 2.3, 2.3);
  lot.glow([0.3, 2.2, -1.2], "#ffb35a", 1.5, 2.4);
  lot.done();

  // ---- the fruit you can pick up
  const geo = MAKE.map((f) => [false, true].map((bit) => {
    const q = new Build();
    f(q, bit);
    return q.geometry();
  }));
  type Fruit = { kind: number; n: number; m: Mesh; home: Vector3; turn: Quaternion; on: boolean; eaten: boolean; slot: number; busy: boolean; hit: Mesh };
  const fruit: Fruit[] = [];
  const crateOf = [1, 2, 3];
  for (let kind = 0; kind < 3; kind++)
    for (let i = 0; i < 3; i++) {
      const c = crates[back.length + crateOf[kind]];
      const m = new Mesh(geo[kind][0], kit.skin);
      m.castShadow = m.receiveShadow = true;
      const home = new Vector3(c.x + (i - 1) * (kind === 1 ? 0.32 : 0.24) - 0.05, c.y + 0.25 - (i % 2) * 0.02, c.z + 0.02 + (i % 2) * 0.08);
      m.position.copy(home);
      m.rotation.set(0.25, i * 1.9 + kind, (i - 1) * 0.16);
      m.scale.setScalar(1.22);
      lot.group.add(m);
      const n = fruit.length;
      m.userData = { key: "fruit", n };
      const hit = target(m, 0.2, 0.19, 0.2, [0, 0.07, 0], "fruit", n);
      fruit.push({ kind, n, m, home, turn: m.quaternion.clone(), on: false, eaten: false, slot: -1, busy: false, hit });
    }
  const slots: V3[] = [[-0.13, 0.03, 0.05], [0.12, 0.03, 0.08], [0.0, 0.03, -0.13], [-0.02, 0.15, 0.03], [0.17, 0.13, -0.08]];
  const load = new Spring(0, 1.7, 0.32);
  const swing = new Spring(0, 0.8, 0.12);
  const panHit = target(lot.group, 0.95, 0.75, 0.9, [SX, 1.65, SZ], "pan");
  const dialHit = target(lot.group, 0.7, 0.75, 0.3, [SX, top - 0.3, SZ], "pan");

  const on = () => fruit.filter((f) => f.on);
  const weigh = () => on().reduce((s, f) => s + (f.eaten ? KINDS[f.kind].left : KINDS[f.kind].grams), 0);
  let before = 0;
  let ate = { g: 0, kcal: 0 };
  const jobs = clockwork();

  // ---- what the phone shows
  const draw: Draw = (g, w, h) => {
    g.fillStyle = "#f4f7fd";
    g.fillRect(0, 0, w, h);
    phoneTop(g, w, "#0f1e3d");
    const sans = "-apple-system, system-ui, sans-serif";
    const now = weigh();
    const done = ate.g > 0;
    g.textAlign = "center";
    g.fillStyle = "#0f1e3d";
    g.font = `700 25px ${sans}`;
    g.fillText(done ? "After eating" : "Before eating", w / 2, 104);
    box(g, 26, 146, w - 52, 470, 30, "#e6eefc");
    g.fillStyle = "#0f1e3d";
    if (done) {
      const cx = w / 2;
      const cy = 380;
      g.lineWidth = 26;
      g.strokeStyle = "#cfdcf5";
      g.beginPath();
      g.arc(cx, cy, 138, 0, 7);
      g.stroke();
      g.strokeStyle = "#f29900";
      g.lineCap = "round";
      g.beginPath();
      g.arc(cx, cy, 138, -Math.PI / 2, -Math.PI / 2 + Math.max(0.1, clamp(ate.g / Math.max(1, before))) * 6.2);
      g.stroke();
      g.font = `800 96px ${sans}`;
      g.fillText(String(Math.round(ate.kcal)), cx, cy + 14);
      g.font = `600 26px ${sans}`;
      g.fillText("calories eaten", cx, cy + 58);
      g.font = `600 26px ${sans}`;
      g.fillStyle = "#4b5d85";
      g.fillText("You ate this much", cx, 194);
    } else {
      g.font = `600 27px ${sans}`;
      g.fillStyle = "#4b5d85";
      g.fillText("On the scale", w / 2, 212);
      g.fillStyle = "#0f1e3d";
      g.font = `800 ${now > 999 ? 118 : 138}px ${sans}`;
      g.fillText(String(now), w / 2, 390);
      g.font = `700 40px ${sans}`;
      g.fillText("grams", w / 2, 448);
      box(g, 74, 508, w - 148, 16, 8, "#cfdcf5");
      box(g, 74, 508, Math.max(16, (w - 148) * clamp(now / FULL)), 16, 8, "#f29900");
      if (!now) {
        g.font = `600 25px ${sans}`;
        g.fillStyle = "#4b5d85";
        g.fillText("Put some fruit on it", w / 2, 576);
      }
    }
    const rows: [string, string][] = done ? [["Before", `${before} g`], ["After", `${now} g`], ["You ate", `${ate.g} g`]] : KINDS.map((k, i) => [k.name, String(on().filter((f) => f.kind === i).length)]);
    rows.forEach(([a, c], i) => {
      const y = 664 + i * 84;
      box(g, 26, y, w - 52, 70, 18, i === 2 && done ? "#f29900" : "#ffffff");
      g.textAlign = "left";
      g.fillStyle = "#0f1e3d";
      g.font = `${i === 2 && done ? 800 : 600} 27px ${sans}`;
      g.fillText(a, 54, y + 45);
      g.textAlign = "right";
      g.font = `800 30px ${sans}`;
      g.fillText(c, w - 54, y + 46);
    });
    box(g, w / 2 - 70, h - 20, 140, 6, 3, "#0f1e3d");
  };
  const screen = o.screen("vizweight", draw);

  const tell = () => {
    const w = weigh();
    load.to = w;
    screen.redraw();
    const text = ate.g > 0 ? `You ate ${ate.g} g, about ${Math.round(ate.kcal)} calories.` : w ? `${w} g on the scale.` : "Nothing on the scale yet.";
    o.say("vizweight", { text, step: ate.g > 0 ? "ate" : w ? "full" : "empty" });
  };

  const tmp = new Vector3();
  const seat = (f: Fruit) => {
    const used = new Set(on().map((x) => x.slot));
    f.slot = slots.findIndex((_, i) => !used.has(i));
    return f.slot >= 0;
  };
  /** Over an arc from where it is to a place, which may be moving. */
  const fly = (f: Fruit, goal: () => Vector3, turn: Quaternion, end: () => void) => {
    f.busy = true;
    const from = f.m.position.clone();
    const q = f.m.quaternion.clone();
    jobs.run(o.reduced ? 0.01 : 0.55, (k) => {
      const e = easeInOut(k);
      f.m.position.lerpVectors(from, goal(), e);
      f.m.position.y += Math.sin(k * Math.PI) * 0.28;
      f.m.quaternion.slerpQuaternions(q, turn, e);
    }, { end() {
      f.busy = false;
      end();
    } });
  };
  const inPan = (f: Fruit) => tmp.set(...slots[f.slot]).add(pan.position).clone();
  const land = (f: Fruit) => {
    pan.attach(f.m);
    swing.v += 0.7;
    load.v += 120;
    o.sound.knock(230, 0.5, 0.09);
    o.sound.knock(1500, 0.16, 0.25);
    tell();
  };
  const toPan = (f: Fruit) => {
    if (ate.g > 0) wipe();
    if (!seat(f)) return home(f);
    f.on = true;
    fly(f, () => inPan(f), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), f.n * 1.7), () => land(f));
  };
  const home = (f: Fruit) => {
    lot.group.attach(f.m);
    f.on = false;
    f.slot = -1;
    fly(f, () => f.home, f.turn, () => {});
    tell();
  };
  /** Once something has been eaten, the next thing on the scale starts a new meal. */
  function wipe() {
    ate = { g: 0, kcal: 0 };
    before = 0;
    for (const f of on()) {
      f.eaten = false;
      f.m.geometry = geo[f.kind][0];
      home(f);
    }
  }
  function eat() {
    const left = on().filter((f) => !f.eaten && !f.busy);
    if (!left.length) {
      if (ate.g > 0) wipe();
      else add(0);
      return;
    }
    if (!ate.g) before = weigh();
    const f = left[left.length - 1];
    const k = KINDS[f.kind];
    f.busy = true;
    let bitten = false;
    for (let i = 0; i < 3; i++) jobs.run(0.01, () => o.sound.puff(1700 + i * 200, 0.5, 0.07), { wait: 0.18 + i * 0.16 });
    const from = f.m.position.clone();
    jobs.run(o.reduced ? 0.02 : 0.9, (t) => {
      const up = Math.sin(clamp(t * 1.1) * Math.PI);
      f.m.position.set(lerp(from.x, from.x * 0.3, up), from.y + up * 0.42, from.z + up * 0.5);
      const chew = t > 0.2 && t < 0.72 ? Math.sin(t * 60) * 0.03 : 0;
      f.m.rotation.z = chew * 3;
      if (t > 0.55 && !bitten) {
        bitten = true;
        f.eaten = true;
        f.m.geometry = geo[f.kind][1];
      }
    }, { end() {
      f.m.position.copy(from);
      f.busy = false;
      ate.g += k.grams - k.left;
      ate.kcal += (k.grams - k.left) * k.kcal;
      swing.v += 0.5;
      tell();
      o.glance("vizweight");
    } });
  }
  const add = (kind: number) => {
    const f = fruit.find((x) => x.kind === kind && !x.on && !x.busy);
    if (f) toPan(f);
  };

  let held: Fruit | null = null;
  const face = new Vector3();
  const grip = new Vector3();
  let wag = 0;
  let hot = -1;
  return {
    id: "vizweight",
    stop: { id: "vizweight", at: [-7 + 1.2, 1.88, -8.2], w: 5.6, h: 3.5, yaw: 74, pitch: 5, slim: { at: [-7 + 1.5, 1.85, -8.4], w: 3.3, h: 3.05, yaw: 76, pitch: 6 } },
    hits: [...fruit.map((f) => f.hit), panHit, dialHit],
    grab(key, n) {
      if (key !== "fruit") return false;
      const f = fruit[n];
      if (f.busy || f.eaten) return false;
      if (ate.g > 0 && !f.on) wipe();
      held = f;
      lot.group.attach(f.m);
      if (f.on) {
        f.on = false;
        f.slot = -1;
        tell();
      }
      o.camera.getWorldDirection(face).negate();
      return true;
    },
    drag(m) {
      if (!held) return;
      // held just in front of the pan, wherever the pointer is
      lot.group.localToWorld(grip.set(SX, 1.6, SZ + 0.15));
      onPlane(m.ray, grip, face, tmp);
      lot.group.worldToLocal(tmp);
      tmp.y -= 0.08;
      held.m.position.lerp(tmp, 0.55);
      swing.v += m.dx * 0.0006;
    },
    drop() {
      const f = held;
      held = null;
      if (!f) return;
      const d = f.m.position.distanceTo(tmp.copy(pan.position).setY(1.55));
      const moved = f.m.position.distanceTo(f.home) > 0.12;
      if (!moved || d < 0.62) toPan(f);
      else home(f);
    },
    tap(key) {
      if (key === "pan") {
        swing.v += 1.6;
        load.v += 200;
        o.sound.knock(900, 0.3, 0.3);
      }
    },
    hover(key, n) {
      hot = key === "fruit" ? n : -1;
    },
    act(what, arg) {
      if (what === "add") add(arg);
      if (what === "eat") eat();
      if (what === "clear") {
        if (ate.g > 0) wipe();
        else on().forEach(home);
        ate = { g: 0, kcal: 0 };
        tell();
      }
    },
    arrive(first) {
      if (first && !o.reduced) wag = 1;
    },
    step(dt) {
      let live = jobs.step(dt);
      if (load.step(dt)) live = true;
      if (swing.step(dt)) live = true;
      const k = clamp(load.x / FULL, -0.03, 1.08);
      needle.rotation.z = -(-0.78 + k * 1.56) * Math.PI;
      pan.position.y = 1.42 - k * 0.12;
      pan.rotation.z = swing.x * 0.06;
      pan.rotation.x = swing.x * 0.03;
      // the first time you come up to it, the front fruit hop so you try one
      if (wag > 0) {
        wag = Math.max(0, wag - dt * 0.7);
        live = true;
      }
      fruit.forEach((f) => {
        if (f.on || f.busy || f === held) return;
        const i = f.n % 3 === 1 ? f.kind : -1;
        const w = i >= 0 ? Math.max(0, Math.sin((1 - wag) * 9 - i * 1.1)) * (wag > 0 ? Math.min(1, wag * 2) : 0) : 0;
        const to = w * 0.13 + (hot === f.n ? 0.035 : 0);
        const y = f.home.y + to;
        if (Math.abs(f.m.position.y - y) > 1e-4) {
          f.m.position.y = lerp(f.m.position.y, y, wag > 0 ? 1 : 1 - Math.exp(-14 * dt));
          live = true;
        }
      });
      return live;
    },
  };
}

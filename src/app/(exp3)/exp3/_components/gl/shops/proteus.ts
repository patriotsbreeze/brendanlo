import { Group, Vector3 } from "three";
import { clamp, damp, Spring } from "../../../../../_worlds/kit/motion";
import { ground, letter } from "../art";
import { Build } from "../build";
import { gooseneck, tenement } from "../facade";
import { Lot } from "../lot";
import { mix } from "../palette";
import { clockwork, target, type Shop, type Tools } from "../shop";

/* PROTEUS is a locksmith. Out front stands a lock sawn in half: the protein.
 * The key is the drug, and fits its pocket. Hang the tag in one place and the
 * pocket opens a little, in the other it closes, and the dial under it says
 * how tightly the key is held. Pull the key to feel the same thing. */

type V2 = [number, number];
type V3 = [number, number, number];

// the pocket, seen from the side: under the key and over it
const UNDER: V2[] = [[-0.62, -0.03], [-0.5, -0.2], [-0.3, -0.2], [-0.2, -0.09], [-0.04, -0.09], [0.08, -0.29], [0.3, -0.29], [0.42, -0.11], [0.6, -0.11], [0.7, -0.2], [0.88, -0.2], [0.98, -0.11], [1.3, -0.11]];
const OVER: V2[] = [[-0.62, 0.03], [-0.52, 0.16], [-0.36, 0.16], [-0.24, 0.28], [-0.02, 0.28], [0.1, 0.12], [0.3, 0.12], [0.4, 0.22], [0.58, 0.22], [0.7, 0.11], [1.3, 0.11]];
const SPOTS: V3[] = [[-0.22, 0.62, 0.3], [0.78, -0.55, 0.3]];
/** How tight the key sits: bare, tagged above the pocket, tagged at its mouth. */
const GRIP = [0.56, 0.2, 0.9];

const lobe = (a: number) => 1.2 + Math.sin(a * 5 + 0.6) * 0.05 + Math.sin(a * 3) * 0.04;

export function proteus(o: Tools): Shop {
  const { kit } = o;
  const lot = new Lot(kit, 1, -53, 7);
  const b = lot.b;
  const navy = "#2c3a72";
  const gold = "#e6b34d";
  tenement(lot, { color: "#5b6a92", trim: "#eac9a2", seed: 53, head: "arch", from: 4.35, fire: -1.2, corn: navy, lit: 0.5 });

  // ---- the front
  b.box(9, 0.9, 0.34, [0, 3.4, 0.04], navy, { bevel: 0.03 });
  b.box(9.2, 0.13, 0.56, [0, 4.27, 0.1], gold, { bevel: 0.03, gloss: 0.5 });
  b.box(9, 0.05, 0.4, [0, 3.38, 0.06], gold, { bevel: 0.012, gloss: 0.5 });
  for (const x of [-4.28, 1.62, 2.98, 4.28]) {
    b.box(0.34, 3.4, 0.36, [x, 0, 0.02], navy, { bevel: 0.03 });
    b.box(0.17, 2.45, 0.05, [x, 0.62, 0.21], mix(navy, "#ffffff", 0.16), { bevel: 0.015 });
    b.box(0.42, 0.34, 0.44, [x, 0, 0.02], mix(navy, "#10142c", 0.5), { bevel: 0.02 });
    b.box(0.4, 0.09, 0.42, [x, 3.1, 0.02], gold, { bevel: 0.02, gloss: 0.5 });
  }
  // the window: every key he has ever cut, on hooks
  const D = -0.75;
  b.quad([-4.12, 0.7, D], [1.46, 0.7, D], [1.46, 3.4, D], [-4.12, 3.4, D], "#8a4f3a", { sky: 0.12, glow: 0.5, pat: "boards" });
  b.quad([-4.12, 0.72, 0], [1.46, 0.72, 0], [1.46, 0.72, D], [-4.12, 0.72, D], "#6b3f30", { sky: 0.15, glow: 0.3 });
  b.quad([-4.12, 3.38, 0], [-4.12, 3.38, D], [1.46, 3.38, D], [1.46, 3.38, 0], "#6b3f30", { sky: 0.15, glow: 0.3 });
  b.box(5.62, 0.72, 0.3, [-1.33, 0, 0], navy, { bevel: 0.03 });
  for (let i = 0; i < 5; i++) b.box(0.98, 0.46, 0.04, [-3.56 + i * 1.115, 0.13, 0.155], mix(navy, "#ffffff", 0.1), { bevel: 0.02 });
  const metals = ["#e6b34d", "#c9ced9", "#c98350", "#e6b34d", "#9fb0bd"];
  let n = 5;
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const key = (x: number, y: number, s: number, c: string) => {
    b.put({ p: [x, y, D + 0.05], s, r: [0, 0, (r() - 0.5) * 0.14] }, () => {
      const g = { glow: 0.16, gloss: 0.8, sky: 0.5 };
      const kind = Math.floor(r() * 3);
      if (kind === 0) b.turn([[0.045, -0.01], [0.085, -0.01], [0.085, 0.01], [0.045, 0.01]], [0, 0, 0], c, { ...g, seg: 12, r: [Math.PI / 2, 0, 0] });
      else if (kind === 1) for (const q of [-1, 0, 1]) b.turn([[0.022, -0.01], [0.045, -0.01], [0.045, 0.01], [0.022, 0.01]], [q * 0.045, q ? 0 : 0.05, 0], c, { ...g, seg: 8, r: [Math.PI / 2, 0, 0] });
      else b.box(0.13, 0.14, 0.018, [0, -0.06, 0], c, { ...g, bevel: 0.008 });
      b.box(0.026, 0.27, 0.018, [0, -0.34, 0], c, { ...g, bevel: 0.004 });
      const m = 2 + Math.floor(r() * 3);
      for (let i = 0; i < m; i++) b.box(0.035 + r() * 0.04, 0.026, 0.016, [0.035, -0.33 + i * 0.045, 0], c, { ...g, bevel: 0 });
    });
  };
  for (let row = 0; row < 4; row++) {
    const y = 3.12 - row * 0.62;
    b.tube([[-4.05, y + 0.12, D + 0.03], [1.4, y + 0.12, D + 0.03]], 0.012, "#c9ced9", { gloss: 0.8, seg: 5 });
    for (let i = 0; i < 17; i++) key(-3.9 + i * 0.325 + (row % 2) * 0.12, y, 0.95 + r() * 0.4, metals[Math.floor(r() * 5)]);
  }
  // the door
  b.box(1.02, 3.3, 0.06, [2.3, 0.02, -0.14], "#7a3a34", { bevel: 0.01, sky: 0.5 });
  b.box(0.7, 1.7, 0.03, [2.3, 1.2, -0.1], "#ffc27a", { bevel: 0.01, glow: 0.72, gloss: 0.4 });
  for (const y of [1.75, 2.3]) b.box(0.7, 0.04, 0.05, [2.3, y, -0.09], "#7a3a34", { bevel: 0.006 });
  b.box(0.72, 0.62, 0.04, [2.3, 0.3, -0.1], mix("#7a3a34", "#ffffff", 0.12), { bevel: 0.02 });
  b.ball(0.045, [2.7, 1.25, -0.06], gold, { gloss: 0.9 });
  b.box(0.96, 3.36, 0.1, [3.63, 0, -0.04], mix(navy, "#ffffff", 0.08), { bevel: 0.02 });
  b.box(0.7, 1.5, 0.04, [3.63, 1.25, 0.02], "#ffb56a", { bevel: 0.01, glow: 0.6, gloss: 0.4 });

  lot.art(6.6, 0.78, { p: [0, 3.86, 0.217] }, 150, (g, W, h) => {
    ground(g, W, h, navy);
    letter(g, "PROTEUS", W / 2, h * 0.51, { font: kit.fonts.deco, size: h * 0.9, fill: "#f4cb6b", track: 22, shade: [5, 5, "#171d40"] });
    for (const s of [-1, 1]) {
      const x = W / 2 + s * W * 0.4;
      g.strokeStyle = "#f4cb6b";
      g.lineWidth = 9;
      g.beginPath();
      g.arc(x + s * 34, h / 2, 21, 0, 7);
      g.moveTo(x + s * 12, h / 2);
      g.lineTo(x - s * 56, h / 2);
      g.moveTo(x - s * 50, h / 2);
      g.lineTo(x - s * 50, h / 2 + 24);
      g.moveTo(x - s * 32, h / 2);
      g.lineTo(x - s * 32, h / 2 + 18);
      g.stroke();
    }
  }, { lit: 0.68 });
  for (const x of [-3, -1, 1, 3]) gooseneck(lot, x, 4.52, gold, { out: 0.6, z: 0.2 });
  // the big key every locksmith hangs out
  b.tube([[3.8, 5.5, 0.1], [3.8, 5.6, 1.3]], 0.028, "#2b2438", { gloss: 0.3 });
  b.tube([[3.8, 4.9, 0.1], [3.8, 5.55, 0.85]], 0.018, "#2b2438", { gloss: 0.3 });

  // ---- the stand the lock is on, with its dial
  const X = -0.25;
  const Y = 2.02;
  const Z = 1.55;
  const iron = "#33406e";
  b.box(2.3, 0.1, 0.9, [X, 0, Z], iron, { bevel: 0.03, gloss: 0.35 });
  b.turn([[0.3, 0.1], [0.3, 0.16], [0.12, 0.3], [0.1, 0.5], [0.34, 0.66]], [X, 0, Z - 0.1], iron, { seg: 18, gloss: 0.4 });
  b.box(1.5, 0.12, 0.6, [X, 0.64, Z - 0.05], iron, { bevel: 0.03, gloss: 0.35 });
  for (const s of [-1, 1]) b.tube([[X + s * 0.68, 0.74, Z - 0.1], [X + s * 0.95, 1.0, Z - 0.14], [X + s * 0.92, 1.35, Z - 0.14]], 0.04, iron, { smooth: 4, gloss: 0.4 });
  b.cyl(0.42, 0.42, 0.1, [X - 1.62, 1.08, Z + 0.02], gold, { r: [Math.PI / 2, 0, 0], seg: 32, gloss: 0.6, bevel: 0.03 });
  b.turn([[0.05, 0], [0.13, 0.05], [0.16, 0.1], [0.14, 0.1], [0.05, 0.05]], [X - 1.62, 1.49, Z + 0.02], gold, { seg: 18, gloss: 0.7 });
  b.cyl(0.05, 0.05, 1.1, [X - 1.62, 0, Z + 0.02], iron, { seg: 10, gloss: 0.4 });
  b.turn([[0.24, 0], [0.24, 0.05], [0.06, 0.1]], [X - 1.62, 0, Z + 0.02], iron, { seg: 18, gloss: 0.4 });
  lot.art(0.76, 0.76, { p: [X - 1.62, 1.08, Z + 0.125] }, 520, (g, W, h) => {
    g.fillStyle = "#fff1d2";
    g.beginPath();
    g.arc(W / 2, h / 2, W / 2 - 2, 0, 7);
    g.fill();
    const arc = (a: number, c: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = 34;
      g.beginPath();
      g.arc(W / 2, h * 0.56, W * 0.34, a, c);
      g.stroke();
    };
    const A = Math.PI * 1.08;
    const B = Math.PI * 1.92;
    const cols = ["#9cc7c2", "#5fa9a4", "#e9b04a", "#ee7f56", "#d8432f"];
    cols.forEach((c, i) => arc(A + ((B - A) * i) / 5 + 0.02, A + ((B - A) * (i + 1)) / 5 - 0.02, c));
    letter(g, "Loose", W * 0.23, h * 0.71, { font: kit.fonts.sign, weight: 800, size: 40, fill: "#2c3a72" });
    letter(g, "Tight", W * 0.77, h * 0.71, { font: kit.fonts.sign, weight: 800, size: 40, fill: "#2c3a72" });
    letter(g, "Grip", W / 2, h * 0.86, { font: kit.fonts.deco, size: 48, fill: "#2c3a72" });
  }, { lit: 0.45 });
  lot.glow([X, 3.5, Z + 1.7], "#ffc680", 2.1, 2.5);
  lot.glow([-2.6, 3.1, -0.1], "#ffce8c", 1.2, 1.3);
  lot.glow([2.3, 2.8, 0.7], "#ffce8c", 0.8, 1.3);
  lot.done();

  // the hanging key swings a little, so it is its own thing
  const sign = new Group();
  sign.position.set(3.8, 5.55, 1.25);
  {
    const q = new Build();
    q.put({ s: 1.15 }, () => {
      q.tube([[0, 0, 0], [0, -0.16, 0]], 0.012, "#2b2438");
      q.add(new Build().tube(Array.from({ length: 33 }, (_, i): V3 => [Math.sin((i / 32) * 6.2832) * 0.23, Math.cos((i / 32) * 6.2832) * 0.23, 0]), 0.055, "#fff", { seg: 10 }).geometry(), gold, { gloss: 0.8 }, { p: [0, -0.4, 0] });
      q.cyl(0.055, 0.055, 1.05, [0, -1.72, 0], gold, { seg: 14, gloss: 0.8 });
      for (const y of [-0.72, -0.8, -1.7]) q.turn([[0.055, 0], [0.085, 0.02], [0.055, 0.045]], [0, y, 0], gold, { seg: 14, gloss: 0.8 });
      q.box(0.3, 0.13, 0.07, [0.17, -1.66, 0], gold, { bevel: 0.015, gloss: 0.8 });
      q.box(0.22, 0.13, 0.07, [0.13, -1.44, 0], gold, { bevel: 0.015, gloss: 0.8 });
    });
    sign.add(q.mesh(kit.skin));
  }
  lot.group.add(sign);

  // ---- the lock itself
  const lock = new Group();
  lock.position.set(X, Y, Z - 0.1);
  lot.group.add(lock);
  const skin = "#3f9a96";
  const rim = "#f3dcae";
  /** Half of the lock: its round outside, and one side of the pocket. */
  const half = (edge: V2[], sign2: 1 | -1, grow: number): V2[] => {
    const e = edge.map(([x, y]): V2 => [Math.min(x, 1.1), y + sign2 * grow]);
    const out: V2[] = [];
    const a0 = Math.asin(clamp(e[e.length - 1][1] / 1.2, -1, 1));
    for (let i = 0; i <= 34; i++) {
      const a = sign2 > 0 ? a0 + (i / 34) * (Math.PI - a0) : a0 - (i / 34) * (Math.PI + a0);
      out.push([Math.cos(a) * lobe(a), Math.sin(a) * lobe(a)]);
    }
    // back along the pocket from its deep end
    out.push(...e.slice(0, -1).map(([x, y]): V2 => [x, y]));
    return sign2 > 0 ? out : out.reverse();
  };
  const jaw = (edge: V2[], s: 1 | -1) => {
    const q = new Build();
    q.cut(half(edge, s, 0.012), 0.42, [0, 0, -0.26], skin, { bevel: 0.03, gloss: 0.4 });
    // the sawn face: a paler skin just inside the edge
    const inner = half(edge, s, 0.075).map(([x, y]): V2 => {
      const l = Math.hypot(x, y);
      return l > 1.0 ? [x * 0.94, y * 0.94] : [x, y];
    });
    q.cut(inner, 0.02, [0, 0, 0.155], rim, { bevel: 0.006, gloss: 0.15 });
    // screws, and folds of the chain the protein is made of
    for (const [x, y] of [[-0.85, s * 0.42], [0.2, s * 0.92]] as V2[]) {
      q.cyl(0.055, 0.055, 0.03, [x, y, 0.17], "#e6b34d", { r: [Math.PI / 2, 0, 0], seg: 16, gloss: 0.8 });
      q.box(0.075, 0.014, 0.012, [x, y, 0.195], "#7a5a2a", { mid: true, bevel: 0, r: [0, 0, 0.6] });
    }
    const chain: V3[] = s > 0 ? [[-0.98, 0.12, 0.18], [-0.72, 0.62, 0.19], [-0.5, 0.42, 0.19], [-0.42, 0.85, 0.19], [0.0, 0.74, 0.19], [0.46, 0.86, 0.19], [0.52, 0.5, 0.19], [0.84, 0.56, 0.19], [0.98, 0.26, 0.18]] : [[-0.98, -0.14, 0.18], [-0.74, -0.42, 0.19], [-0.66, -0.78, 0.19], [-0.3, -0.52, 0.19], [-0.1, -0.88, 0.19], [0.2, -0.56, 0.19], [0.5, -0.84, 0.19], [0.62, -0.5, 0.19], [0.96, -0.36, 0.18]];
    q.tube(chain, 0.036, "#ee7f56", { smooth: 8, seg: 8, gloss: 0.35 });
    return q.mesh(kit.skin);
  };
  const lower = jaw(UNDER, -1);
  const upper = jaw(OVER, 1);
  const back = new Build();
  back.cut(Array.from({ length: 44 }, (_, i): V2 => [Math.cos((i / 44) * 6.2832) * 1.13, Math.sin((i / 44) * 6.2832) * 1.13]), 0.12, [0, 0, -0.4], "#25305c", { bevel: 0.02, gloss: 0.3 });
  // the hinge the two halves turn on
  back.cyl(0.17, 0.17, 0.2, [-1.05, 0.02, 0.0], "#e6b34d", { r: [Math.PI / 2, 0, 0], seg: 24, gloss: 0.8, bevel: 0.03 });
  back.cyl(0.06, 0.06, 0.03, [-1.05, 0.02, 0.2], "#a87a2c", { r: [Math.PI / 2, 0, 0], seg: 6, gloss: 0.6 });
  const pivot = new Group();
  pivot.position.set(-1.05, 0.2, 0);
  upper.position.set(1.05, -0.2, 0);
  pivot.add(upper);
  lock.add(back.mesh(kit.skin), lower, pivot);
  // where a tag can hang
  const pegs = SPOTS.map((p, i) => {
    const q = new Build();
    q.turn([[0.085, 0], [0.1, 0.02], [0.06, 0.035], [0.045, 0.02]], [0, 0, 0], "#2c3a72", { r: [Math.PI / 2, 0, 0], seg: 18, gloss: 0.5 });
    const m = q.mesh(kit.skin);
    m.position.set(p[0], p[1], 0.17);
    (i ? lower : upper).add(m);
    return m;
  });

  // the drug
  const drug = new Group();
  {
    const q = new Build();
    const c = "#ffbe3d";
    const blade: V2[] = [...UNDER.slice(0, -1), [1.5, -0.1], [1.5, 0.1], ...OVER.slice(0, -1).reverse()];
    q.cut(blade.map(([x, y]): V2 => [x, y * 0.93]), 0.2, [0, 0, -0.1], c, { bevel: 0.022, gloss: 0.5 });
    q.tube([[-0.45, -0.02, 0.105], [0.2, -0.05, 0.105], [1.35, 0, 0.105]], 0.018, "#c98a24", { smooth: 4, gloss: 0.4 });
    // its handle is a ring of six, as drugs so often are
    const hex = Array.from({ length: 7 }, (_, i): V3 => [1.92 + Math.cos((i / 6) * 6.2832) * 0.4, Math.sin((i / 6) * 6.2832) * 0.4, 0]);
    for (let i = 0; i < 6; i++) {
      q.tube([hex[i], hex[i + 1]], 0.06, c, { seg: 10, gloss: 0.5 });
      q.ball(0.098, hex[i], i % 3 ? c : "#d8432f", { seg: 14, gloss: 0.5 });
    }
    drug.add(q.mesh(kit.skin));
  }
  lock.add(drug);

  // the tag: a phosphate, one ball with three round it, on a little hook
  const tag = new Group();
  {
    const q = new Build();
    q.ball(0.125, [0, 0, 0], "#ee6a3c", { seg: 18, gloss: 0.6 });
    for (const [x, y, z] of [[0.15, 0.06, 0.05], [-0.13, 0.1, 0.05], [0.0, -0.16, 0.06]] as V3[]) q.ball(0.082, [x, y, z], "#ef8fa0", { seg: 14, gloss: 0.6 });
    tag.add(q.mesh(kit.skin));
  }
  // it waits in a cup on top of the dial
  const RACK = new Vector3(-1.62, -0.31, 0.12);
  tag.position.copy(RACK);
  lock.add(tag);
  const needle = new Group();
  needle.position.set(X - 1.62, 1.08 - 0.045, Z + 0.15);
  needle.add(new Build().cut([[-0.018, -0.05], [0.018, -0.05], [0.006, 0.26], [-0.006, 0.26]], 0.014, [0, 0, 0], "#d8432f", { bevel: 0.003 }).cyl(0.04, 0.04, 0.02, [0, 0, 0], "#2c3a72", { r: [Math.PI / 2, 0, 0], seg: 16, gloss: 0.6 }).mesh(kit.skin));
  lot.group.add(needle);

  const jobs = clockwork();
  let inside = true;
  let spot = -1; // where the tag hangs, -1 on its rack
  let slide = 0; // the key: 0 home, 1 out
  let pull = 0;
  let held: "drug" | "tag" | null = null;
  let moved = 0;
  let swing = 0;
  const gape = new Spring(0, 2.6, 0.42);
  const dial = new Spring(0, 1.5, 0.34);
  const grip = () => (inside ? GRIP[spot + 1] : 0);
  const say = () =>
    o.say("proteus", {
      step: inside ? (spot < 0 ? "in" : spot === 0 ? "loose" : "tight") : "out",
      text: !inside ? "The pocket is empty. Put the drug back in." : spot < 0 ? "The drug sits in the protein’s pocket, like a key in a lock." : spot === 0 ? "Tagged here, the pocket opens and the drug slips." : "Tagged here, the pocket shuts and the drug is held tight.",
    });
  function hang(to: number) {
    if (to === spot) to = -1;
    const from = tag.position.clone();
    spot = to;
    const goal = to < 0 ? RACK : new Vector3(...SPOTS[to]);
    jobs.run(o.reduced ? 0.02 : 0.55, (k) => {
      const e = k * k * (3 - 2 * k);
      tag.position.lerpVectors(from, goal, e);
      tag.position.z += Math.sin(k * Math.PI) * 0.5;
      tag.rotation.z = Math.sin(k * Math.PI) * 1.4;
    }, {
      end() {
        o.sound.knock(to < 0 ? 300 : 760, 0.6, 0.12);
        settle();
      },
    });
    say();
  }
  function settle() {
    gape.to = spot === 0 ? 0.115 : spot === 1 ? -0.012 : 0.03;
    dial.to = grip();
    if (o.reduced) {
      gape.x = gape.to;
      dial.x = dial.to;
    }
  }
  function turnKey() {
    inside = !inside;
    const from = slide;
    const to = inside ? 0 : 1;
    jobs.run(o.reduced ? 0.02 : 0.6, (k) => {
      slide = from + (to - from) * (k * k * (3 - 2 * k));
    }, {
      end() {
        o.sound.knock(inside ? 520 : 380, 0.7, 0.1);
        settle();
      },
    });
    if (!inside) settle();
    say();
  }
  settle();
  gape.x = gape.to;
  dial.x = dial.to;
  const tagHit = target(tag, 0.55, 0.55, 0.5, [0, 0, 0], "tag");
  target(drug, 1.5, 0.95, 0.4, [1.75, 0, 0], "drug");
  target(sign, 0.9, 2.1, 0.5, [0, -1.1, 0], "sign");
  pegs.forEach((p, i) => target(p, 0.5, 0.5, 0.3, [0, 0, 0], "peg", i));
  return {
    id: "proteus",
    stop: { id: "proteus", at: [7 - 1.1, 2.2, -53.05], w: 6.9, h: 4.35, yaw: -82, pitch: 2, slim: { at: [7 - 1.5, 2.0, -53.05], w: 4.6, h: 3.4, yaw: -84, pitch: 3 } },
    hits: [tagHit, drug.children[1], sign.children[1], ...pegs.map((p) => p.children[0])],
    grip: (k) => k === "drug",
    tap(k, i) {
      if (k === "tag") hang(spot < 0 ? 0 : spot === 0 ? 1 : -1);
      else if (k === "peg") hang(i);
      else if (k === "drug") turnKey();
      else swing = 1;
    },
    grab(k) {
      if (k !== "drug") return false;
      held = "drug";
      moved = 0;
      return true;
    },
    drag(m) {
      if (!held) return;
      moved += Math.abs(m.dx) + Math.abs(m.dy);
      // the tighter it is held, the less it gives, until it lets go
      const give = inside ? 1 - grip() * 0.92 : 1;
      pull = clamp(pull + (m.dx / 260) * give, inside ? 0 : -1, inside ? 1 : 0.3);
      if (inside && pull > 0.34) {
        inside = false;
        slide = pull;
        pull = 0;
        o.sound.knock(420, 0.8, 0.12);
        settle();
        say();
      }
    },
    drop() {
      held = null;
      if (moved < 6) return turnKey();
      if (!inside && slide + pull < 0.45) {
        slide += pull;
        pull = 0;
        turnKey();
      }
    },
    act(w, i) {
      if (w === "key") turnKey();
      if (w === "tag") hang(i);
    },
    arrive(f) {
      if (f && !o.reduced) swing = 0.6;
      say();
    },
    step(dt, t) {
      let live = jobs.step(dt);
      live = gape.step(dt) || live;
      live = dial.step(dt) || live;
      if (!held && pull !== 0) {
        if (!inside) {
          slide = clamp(slide + pull, 0, 1.2);
          pull = 0;
        } else pull = Math.abs(pull) < 1e-3 ? 0 : damp(pull, 0, 14, dt);
        live = true;
      }
      if (!inside && !held && slide !== 1) {
        slide = Math.abs(slide - 1) < 1e-3 ? 1 : damp(slide, 1, 8, dt);
        live = true;
      }
      swing = Math.max(0, swing - dt * 0.35);
      if (swing > 0) {
        sign.rotation.z = Math.sin(t * 4.5) * 0.16 * swing;
        live = true;
      }
      pivot.rotation.z = gape.x * 0.55;
      pivot.position.y = 0.2 + gape.x * 0.5;
      drug.position.set(clamp(slide + pull, 0, 1.25) * 1.75, 0, clamp(slide * 2) * 0.12);
      needle.rotation.z = (0.5 - clamp(dial.x, 0, 1)) * Math.PI * 0.8;
      return live || Boolean(held);
    },
  };
}

import { Group, Quaternion, Vector3 } from "three";
import { clamp, damp, easeInOut, seeded, smooth } from "../../../../../_worlds/kit/motion";
import { box, ground, letter } from "../art";
import { Build } from "../build";
import { gooseneck, tenement } from "../facade";
import { Lot } from "../lot";
import { mix } from "../palette";
import { clockwork, target, type Shop, type Tools } from "../shop";
import { LEFTOVERS } from "./parts";

/* ReSource is the hardware shop. Its leftovers are on a table out front:
 * pick one up, turn it over, claim it, and a pin drops where it was on the
 * map in the shop's window. */

type V3 = [number, number, number];
/** The leftovers are a little larger than life, to be seen from the road. */
const BIG = 1.36;
const PINS: [number, number][] = [[0.3, 0.42], [0.55, 0.3], [0.68, 0.55], [0.42, 0.66], [0.8, 0.36], [0.2, 0.68], [0.6, 0.78]];

export async function resource(o: Tools): Promise<Shop> {
  const { kit } = o;
  const lot = new Lot(kit, -1, -44, 6);
  const b = lot.b;
  const rnd = seeded(44);
  tenement(lot, { color: "#96525a", trim: "#efcfa8", seed: 33, head: "key", from: 4.35, fire: 1.3, corn: "#6a7a3f", lit: 0.5 });

  // ---- the front: sage woodwork, two windows and a door between
  const sage = "#7d8c4c";
  const deep = "#4f5c34";
  b.box(9, 0.86, 0.34, [0, 3.42, 0.04], sage, { bevel: 0.03 });
  b.box(9.2, 0.13, 0.54, [0, 4.26, 0.1], mix(sage, "#ffffff", 0.2), { bevel: 0.03 });
  for (const x of [-4.28, -0.98, 0.42, 4.28]) {
    b.box(0.34, 3.45, 0.36, [x, 0, 0.02], sage, { bevel: 0.03 });
    b.box(0.17, 2.5, 0.05, [x, 0.65, 0.21], mix(sage, "#ffffff", 0.14), { bevel: 0.015 });
    b.box(0.42, 0.34, 0.44, [x, 0, 0.02], deep, { bevel: 0.02 });
  }
  // the room
  const D = -2.2;
  const w = { sky: 0.12 };
  b.quad([-4.3, 0, D], [4.3, 0, D], [4.3, 3.4, D], [-4.3, 3.4, D], "#c9985c", { ...w, pat: "boards", glow: 0.42 });
  b.quad([-4.3, 3.38, 0], [-4.3, 3.38, D], [4.3, 3.38, D], [4.3, 3.38, 0], "#7b4a35", { ...w, glow: 0.24 });
  b.quad([-4.3, 0.01, 0], [4.3, 0.01, 0], [4.3, 0.01, D], [-4.3, 0.01, D], "#6b4030", { ...w, glow: 0.18, pat: "boards" });
  // left window: tools hung on a board, drawers of small things under it
  b.box(3.0, 0.72, 0.3, [-2.63, 0, 0.0], deep, { bevel: 0.03 });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
    b.box(0.29, 0.26, 0.05, [-3.92 + i * 0.322, 0.09 + j * 0.3, 0.155], mix(sage, "#ffffff", 0.08), { bevel: 0.012 });
    b.ball(0.022, [-3.92 + i * 0.322, 0.22 + j * 0.3, 0.195], "#e2b04e", { seg: 8, gloss: 0.8 });
  }
  b.quad([-4.1, 0.72, -0.5], [-1.15, 0.72, -0.5], [-1.15, 3.4, -0.5], [-4.1, 3.4, -0.5], "#d9a866", { sky: 0.15, glow: 0.5 });
  for (let i = 0; i < 22; i++) for (let j = 0; j < 18; j++) b.box(0.014, 0.014, 0.004, [-4.0 + i * 0.133, 0.86 + j * 0.138, -0.496], "#8a5a34", { bevel: 0, glow: 0.3 });
  const tool = { sky: 0.4, glow: 0.12, gloss: 0.55 };
  const T = -0.46;
  b.put({ p: [-2.64 + 2.66 * 1.13, 2.2 - 2.32 * 1.13, T - T * 1.13], s: 1.13 }, () => {
    // a saw, a hammer, spanners by size, screwdrivers, a coil of rope, tape
    b.cut([[-0.42, 0.02], [0.38, -0.09], [0.42, -0.01], [0.42, 0.12], [-0.42, 0.12]], 0.012, [-3.35, 2.75, T], "#d5dae6", tool);
    for (let i = 0; i < 26; i++) b.cut([[0, 0], [0.028, 0], [0.014, -0.022]], 0.008, [-3.76 + i * 0.0302, 2.765 - i * 0.0042, T], "#d5dae6", { ...tool, bevel: 0 });
    b.cut([[0, -0.1], [0.12, -0.12], [0.2, -0.02], [0.17, 0.12], [0.04, 0.14], [-0.02, 0.05]], 0.04, [-2.94, 2.73, T], "#b5623a", { ...tool, gloss: 0.2, bevel: 0.012 });
    b.box(0.045, 0.6, 0.04, [-2.35, 2.2, T], "#c98a50", { ...tool, gloss: 0.2, bevel: 0.012 });
    b.box(0.28, 0.085, 0.075, [-2.35, 2.78, T], "#6d7690", { ...tool, bevel: 0.014 });
    for (let i = 0; i < 5; i++) {
      const k = 1 - i * 0.13;
      const x = -1.98 + i * 0.17;
      b.box(0.036 * k, 0.5 * k, 0.018, [x, 2.86 - 0.52 * k, T], "#c4c9d6", { ...tool, bevel: 0.005 });
      for (const [y, s] of [[2.88, 1], [2.86 - 0.54 * k, 0.85]] as const) b.cut(Array.from({ length: 12 }, (_, q): [number, number] => [Math.cos(q * 0.45 + 2.1) * 0.05 * k * s, Math.sin(q * 0.45 + 2.1) * 0.05 * k * s]), 0.02, [x, y, T], "#c4c9d6", { ...tool, bevel: 0.004 });
    }
    for (let i = 0; i < 7; i++) {
      b.box(0.013, 0.26, 0.013, [-3.88 + i * 0.13, 2.1 - (i % 2) * 0.04, T], "#d5dae6", { ...tool, bevel: 0.002 });
      b.cyl(0.026, 0.022, 0.15, [-3.88 + i * 0.13, 2.36 - (i % 2) * 0.04, T], ["#d8432f", "#ffbe3d", "#2f8a8c"][i % 3], { ...tool, seg: 10, gloss: 0.4 });
    }
    for (let i = 0; i < 5; i++) b.add(ringTube(0.2 - i * 0.004, 0.017, 26), i % 2 ? "#e0bd84" : "#d2a868", { ...tool, gloss: 0.05 }, { p: [-1.62, 1.9 - i * 0.005, T + i * 0.02] });
    for (const [x, c, r] of [[-2.75, "#ffbe3d", 0.12], [-2.44, "#d8432f", 0.095], [-2.2, "#2f8a8c", 0.08]] as const) b.turn([[r * 0.62, 0], [r, 0], [r, 0.055], [r * 0.62, 0.055]], [x, 1.86, T - 0.01], c, { ...tool, seg: 22, r: [Math.PI / 2, 0, 0], gloss: 0.3 });
  });
  // jars of screws along the sill
  for (let i = 0; i < 9; i++) {
    const x = -3.95 + i * 0.32;
    b.turn([[0.085, 0], [0.095, 0.02], [0.095, 0.17], [0.07, 0.2]], [x, 0.74, -0.2], ["#c98f4e", "#a9b0c4", "#d9b04e", "#8a90a4"][i % 4], { seg: 14, gloss: 0.8, glow: 0.12, sky: 0.6 });
    b.cyl(0.078, 0.078, 0.045, [x, 0.94, -0.2], i % 2 ? "#d8574f" : "#f3e3c6", { seg: 14, gloss: 0.3, sky: 0.6 });
  }

  // the door, held open
  b.box(1.06, 3.3, 0.05, [-0.28, 0.02, -0.16], "#5a3a2e", { bevel: 0.01, sky: 0.4 });
  b.box(0.8, 1.9, 0.03, [-0.28, 1.05, -0.12], "#ffc27a", { bevel: 0.01, glow: 0.7, gloss: 0.4 });
  b.box(0.8, 0.62, 0.03, [-0.28, 0.22, -0.12], sage, { bevel: 0.02 });
  b.box(0.06, 0.32, 0.04, [0.02, 1.15, -0.08], "#e2b04e", { bevel: 0.01, gloss: 0.8 });

  // ---- the right window is a map
  const MW = 3.36;
  const MH = 2.42;
  const M: V3 = [2.36, 2.0, 0.03];
  b.box(MW + 0.2, 0.72, 0.3, [M[0], 0, 0.0], deep, { bevel: 0.03 });
  for (let i = 0; i < 4; i++) b.box(0.74, 0.46, 0.04, [M[0] - 1.24 + i * 0.825, 0.13, 0.155], mix(deep, "#ffffff", 0.1), { bevel: 0.02 });
  b.box(MW + 0.16, MH + 0.16, 0.06, [M[0], M[1] - MH / 2 - 0.08, -0.02], "#c98a50", { bevel: 0.02 });
  lot.art(MW, MH, { p: [M[0], M[1], M[2] + 0.012] }, 250, (g, W, h) => {
    g.fillStyle = "#f4e3c4";
    g.fillRect(0, 0, W, h);
    // lawns, roads, roofs: a campus on rolling ground
    const blob = (x: number, y: number, rx: number, ry: number, c: string, a = 0) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x * W, y * h, rx * W, ry * h, a, 0, 7);
      g.fill();
    };
    blob(0.16, 0.24, 0.2, 0.22, "#c4cf93", 0.4);
    blob(0.78, 0.82, 0.28, 0.2, "#c4cf93", -0.3);
    blob(0.9, 0.16, 0.16, 0.16, "#b4c383");
    blob(0.1, 0.86, 0.13, 0.12, "#93bfc0");
    const road = (p: number[][], lw: number, c = "#ffffff") => {
      g.strokeStyle = c;
      g.lineWidth = lw;
      g.lineJoin = g.lineCap = "round";
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * h) : g.moveTo(x * W, y * h)));
      g.stroke();
    };
    const roads = [
      [[-0.05, 0.56], [0.22, 0.52], [0.42, 0.55], [0.66, 0.44], [1.05, 0.4]],
      [[0.32, -0.05], [0.36, 0.3], [0.42, 0.55], [0.52, 1.05]],
      [[0.72, -0.05], [0.66, 0.44], [0.72, 0.7], [0.68, 1.05]],
      [[0.0, 0.16], [0.35, 0.22], [0.7, 0.16], [1.05, 0.24]],
      [[0.14, 1.05], [0.22, 0.52], [0.1, 0.2], [0.16, -0.05]],
      [[0.46, 0.8], [0.72, 0.7], [1.05, 0.72]],
    ];
    for (const p of roads) road(p, 24, "#dcc39a");
    for (const p of roads) road(p, 17, "#fffaf0");
    // the long lawn with its round house at the head, which the place is known for
    g.save();
    g.translate(W * 0.545, h * 0.62);
    g.rotate(-0.16);
    g.fillStyle = "#aebf78";
    g.fillRect(-34, -88, 68, 190);
    g.fillStyle = "#b8655a";
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.fillRect(s * 52 - 13, -78 + i * 38, 26, 24);
    g.beginPath();
    g.arc(0, -108, 25, 0, 7);
    g.fill();
    g.fillStyle = "#fff6e2";
    g.beginPath();
    g.arc(0, -108, 13, 0, 7);
    g.fill();
    g.restore();
    for (let i = 0; i < 46; i++) {
      const x = rnd();
      const y = rnd();
      g.save();
      g.translate(x * W, y * h);
      g.rotate(rnd() * 0.6 - 0.3);
      g.fillStyle = i % 4 ? "#ddb794" : "#c98d78";
      if (Math.hypot(x - 0.54, y - 0.6) > 0.16) g.fillRect(-14, -10, 16 + rnd() * 26, 14 + rnd() * 14);
      g.restore();
    }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = i % 2 ? "#7f9450" : "#95a862";
      g.beginPath();
      g.arc((rnd() * 0.36 + (i % 2) * 0.62) * W, rnd() * h, 6 + rnd() * 7, 0, 7);
      g.fill();
    }
    box(g, 26, 24, 366, 74, 12, "#fff8e8");
    letter(g, "Yours if you want it", 46, 62, { font: kit.fonts.sign, weight: 800, size: 36, fill: deep, align: "left", max: 330 });
  }, { lit: 0.62, sky: 0.8 });

  lot.art(6.9, 0.76, { p: [0, 3.855, 0.217] }, 150, (g, W, h) => {
    ground(g, W, h, sage);
    g.font = `400 ${h * 0.92}px ${kit.fonts.round}`;
    g.letterSpacing = "4px";
    const [a, c] = [g.measureText("Re").width, g.measureText("Source").width];
    const x = (W - a - c) / 2;
    const f = { font: kit.fonts.round, size: h * 0.92, track: 4, align: "left" as const, shade: [6, 6, "#35402a"] as [number, number, string], line: [6, "#35402a"] as [number, string] };
    letter(g, "Re", x, h * 0.51, { ...f, fill: "#f7a08f" });
    letter(g, "Source", x + a, h * 0.51, { ...f, fill: "#fff0cd" });
    // a nut and a bolt painted at the ends
    for (const s of [0.09, 0.91]) {
      g.save();
      g.translate(W * s, h / 2);
      g.rotate(0.3);
      g.fillStyle = "#e2b04e";
      g.beginPath();
      for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * 1.047) * 34, Math.sin(i * 1.047) * 34);
      g.fill();
      g.fillStyle = sage;
      g.beginPath();
      g.arc(0, 0, 16, 0, 7);
      g.fill();
      g.restore();
    }
  }, { lit: 0.66 });
  for (const x of [-3.1, -1, 1.1, 3.2]) gooseneck(lot, x, 4.5, "#d8574f", { out: 0.6, z: 0.2 });

  // ---- the table
  const TX = -1.25;
  const TZ = 1.75;
  const TY = 0.86;
  b.box(3.7, 0.06, 0.95, [TX, TY - 0.06, TZ], "#c98f56", { bevel: 0.012, pat: "none", top: "#e0ab6e" });
  for (let i = 0; i < 5; i++) b.box(3.68, 0.004, 0.006, [TX, TY - 0.001, TZ - 0.36 + i * 0.18], "#8a5a34", { bevel: 0 });
  for (const s of [-1, 1]) {
    b.box(0.08, TY - 0.06, 0.08, [TX + s * 1.68, 0, TZ - 0.36], "#9a6a3e", { bevel: 0.012 });
    b.box(0.08, TY - 0.06, 0.08, [TX + s * 1.68, 0, TZ + 0.36], "#9a6a3e", { bevel: 0.012 });
    b.box(0.05, 0.05, 0.7, [TX + s * 1.68, 0.2, TZ], "#9a6a3e", { bevel: 0.008 });
  }
  b.box(3.5, 0.1, 0.04, [TX, TY - 0.17, TZ + 0.44], "#b57c48", { bevel: 0.008 });
  lot.art(0.9, 0.3, { p: [TX - 1.15, TY - 0.24, TZ + 0.475], r: [0, 0, -0.03] }, 300, (g, W, h) => {
    box(g, 2, 2, W - 4, h - 4, 10, "#fff1cf");
    letter(g, "Free, take one", W / 2, h * 0.53, { font: kit.fonts.hand, size: 58, fill: "#a5382c", max: W - 26 });
  });
  // bigger junk round it: a wheel, planks, a box of pipe, paint tins
  b.put({ p: [1.55, 0.34, 0.62], r: [0, 0.2, 0] }, () => {
    b.add(ringTube(0.32, 0.022, 30), "#2b2438", { gloss: 0.3 });
    b.add(ringTube(0.29, 0.01, 30), "#c4c9d6", { gloss: 0.8 });
    for (let i = 0; i < 14; i++) b.box(0.005, 0.29, 0.005, [Math.sin(i * 0.449) * 0.145, Math.cos(i * 0.449) * 0.145, 0], "#c4c9d6", { bevel: 0, mid: true, r: [0, 0, -i * 0.449], gloss: 0.8 });
    b.cyl(0.03, 0.03, 0.08, [0, 0, -0.04], "#c4c9d6", { r: [Math.PI / 2, 0, 0], seg: 10, gloss: 0.8 });
  });
  for (let i = 0; i < 5; i++) b.box(0.14, 2.3 - i * 0.2, 0.035, [3.55 + i * 0.12, 0, 0.42 + i * 0.02], i % 2 ? "#c98f56" : "#b57c48", { bevel: 0.006, r: [-0.12, 0, 0.05 - i * 0.02] });
  [["#d8574f", 2.35, 0.72], ["#ffbe3d", 2.68, 0.66], ["#2f8a8c", 2.5, 1.0]].forEach(([c, x, z]) => {
    b.cyl(0.14, 0.14, 0.28, [x as number, 0, z as number], "#c4c9d6", { seg: 18, gloss: 0.7 });
    b.cyl(0.142, 0.142, 0.18, [x as number, 0.05, z as number], c as string, { seg: 18, gloss: 0.25, bevel: 0 });
    b.cyl(0.12, 0.12, 0.012, [x as number, 0.274, z as number], c as string, { seg: 18, gloss: 0.5 });
  });
  lot.glow([TX, 2.7, 1.9], "#ffc678", 2.2, 2.0);
  lot.glow([2.4, 3.1, 1.1], "#ffd08a", 1.3, 1.7);
  lot.glow([-2.6, 3.1, -0.05], "#ffd9a0", 1.3, 1.3);
  lot.done();

  // ---- the parts
  type Item = { g: Group; home: Vector3; turn: Quaternion; claimed: boolean; tag: Group; n: number };
  const items: Item[] = LEFTOVERS.map((p, n) => {
    const q = new Build();
    p.make(q);
    const g = new Group();
    g.add(q.mesh(kit.skin));
    const x = TX - 1.53 + n * 0.512;
    g.position.set(x, TY, TZ + (n % 2 ? 0.14 : -0.14));
    g.rotation.y = [0.35, -0.2, 0.7, 0.25, -0.4, 0.1, 0.4][n];
    g.scale.setScalar(BIG);
    // the paper tag it gets when someone wants it
    const tag = new Group();
    const tb = new Build();
    tb.cut([[-0.05, -0.09], [0.05, -0.09], [0.05, 0.06], [0.02, 0.09], [-0.02, 0.09], [-0.05, 0.06]], 0.005, [0, -0.1, 0], "#46a86c", { bevel: 0.001 });
    tb.tube([[0, -0.02, 0.003], [0.01, 0.04, 0], [0, 0.09, -0.02]], 0.003, "#fff0d0", { seg: 4, smooth: 3 });
    tb.tube([[-0.024, -0.12, 0.007], [-0.006, -0.14, 0.007], [0.026, -0.095, 0.007]], 0.0065, "#fff6e2", { seg: 5 });
    tag.add(tb.mesh(kit.skin));
    tag.position.set(0.03, p.tall * 0.72 + 0.1, 0.17);
    tag.scale.setScalar(0.001);
    g.add(tag);
    lot.group.add(g);
    target(g, 0.46, Math.max(0.3, p.tall + 0.1), 0.42, [0, Math.max(0.15, p.tall / 2), 0], "part", n);
    return { g, home: g.position.clone(), turn: g.quaternion.clone(), claimed: false, tag, n };
  });

  const pins = PINS.map(([u, v]) => {
    const q = new Build();
    q.cut([...Array.from({ length: 20 }, (_, k): [number, number] => {
      const a = (k / 19) * Math.PI * 1.36 - Math.PI * 0.18;
      return [Math.cos(a) * 0.1, 0.21 + Math.sin(a) * 0.1];
    }), [0, 0]], 0.045, [0, 0, 0], "#4f7a3a", { bevel: 0.01, gloss: 0.4 });
    q.cyl(0.042, 0.042, 0.016, [0, 0.21, 0.045], "#fff4dc", { r: [Math.PI / 2, 0, 0], seg: 14, glow: 0.8, lamp: 6 });
    const m = q.mesh(kit.skin);
    m.position.set(M[0] + (u - 0.5) * MW, M[1] + (0.5 - v) * MH, M[2] + 0.02);
    m.visible = false;
    lot.group.add(m);
    return { m, y: m.position.y };
  });

  const jobs = clockwork();
  let up = -1;
  let next = 0;
  let busy = false;
  let spinTo = 0;
  let spinY = 0;
  let tiltX = 0;
  let held = false;
  let rise = 0;
  let moved = 0;
  const at = new Vector3();
  const dir = new Vector3();
  const start = new Vector3();
  const q0 = new Quaternion();
  const q1 = new Quaternion();
  const yaw = new Quaternion();
  const say = () =>
    o.say("resource", {
      step: up < 0 ? "table" : items[up].claimed ? "claimed" : "held",
      n: up,
      text: up < 0 ? "All free. Pick something up." : items[up].claimed ? `${LEFTOVERS[up].name}: claimed, and on the map.` : `${LEFTOVERS[up].name}. Drag to turn it over.`,
    });
  function pick(n: number) {
    if (busy) return;
    if (up === n) return items[n].claimed ? putBack() : claim();
    if (up >= 0) putBack();
    up = n;
    next = (n + 1) % items.length;
    start.copy(items[n].g.position);
    q0.copy(items[n].g.quaternion);
    spinY = -0.5;
    spinTo = 0.35;
    tiltX = 0.3;
    rise = o.reduced ? 1 : 0;
    o.sound.knock(340, 0.4, 0.08);
    say();
  }
  function putBack() {
    const it = items[up];
    if (!it) return;
    up = -1;
    const from = it.g.position.clone();
    const q = it.g.quaternion.clone();
    const s = it.g.scale.x;
    jobs.run(o.reduced ? 0.02 : 0.55, (k) => {
      const e = easeInOut(k);
      it.g.position.lerpVectors(from, it.home, e);
      it.g.position.y += Math.sin(k * Math.PI) * 0.12;
      it.g.quaternion.slerpQuaternions(q, it.turn, e);
      it.g.scale.setScalar(s + (BIG - s) * e);
    }, { end: () => o.sound.knock(180, 0.5, 0.08) });
    say();
  }
  function claim() {
    const it = items[up];
    if (!it || it.claimed || busy) return;
    it.claimed = true;
    busy = true;
    const p = pins[it.n];
    jobs.run(o.reduced ? 0.02 : 0.35, (k) => it.tag.scale.setScalar(Math.max(0.001, k + Math.sin(k * Math.PI) * 0.5)));
    o.sound.puff(2600, 0.4, 0.05);
    p.m.visible = true;
    jobs.run(o.reduced ? 0.02 : 0.6, (k) => {
      // falls, lands on its point, and shivers
      const f = clamp(k / 0.55);
      p.m.position.y = p.y + (1 - f * f) * 0.9;
      const s = k > 0.55 ? 1 + Math.sin((k - 0.55) * 28) * (1 - k) * 0.35 : 1;
      p.m.scale.set(2 - s, s, 1);
      p.m.visible = true;
    }, { wait: o.reduced ? 0 : 0.35, end() {
      p.m.scale.setScalar(1);
      busy = false;
      o.sound.knock(520, 0.6, 0.12);
    } });
    say();
  }

  let first = 0;
  let over = -1;
  return {
    id: "resource",
    stop: { id: "resource", at: [-7 + 0.8, 1.98, -44.25], w: 8.0, h: 4.05, yaw: 80, pitch: 4, slim: { at: [-7 + 1.4, 1.75, -43.3], w: 4.5, h: 3.5, yaw: 82, pitch: 8 } },
    hits: items.map((i) => i.g.children[i.g.children.length - 1]),
    tap(key, n) {
      if (key === "part") pick(n);
    },
    grab(key, n) {
      // the one in your hand turns; the ones on the table are picked up by a tap
      if (key !== "part" || n !== up) return false;
      held = true;
      moved = 0;
      return true;
    },
    drag(m) {
      spinTo += m.dx * 0.011;
      tiltX = clamp(tiltX + m.dy * 0.009, -1.2, 1.3);
      moved += Math.abs(m.dx) + Math.abs(m.dy);
    },
    drop() {
      held = false;
      if (moved < 6 && up >= 0) pick(up);
    },
    hover(key, n) {
      over = key === "part" ? n : -1;
    },
    act(what, arg) {
      if (what === "pick") pick(arg >= 0 ? arg : next);
      if (what === "claim") claim();
      if (what === "put") putBack();
    },
    arrive(f) {
      if (f && !o.reduced) first = 1;
      say();
    },
    leave() {
      if (up >= 0) putBack();
    },
    step(dt) {
      let live = jobs.step(dt);
      if (first > 0) {
        first = Math.max(0, first - dt * 0.6);
        live = true;
      }
      items.forEach((it) => {
        if (it.n === up) {
          // out in front of the camera, whichever way that is
          rise = Math.min(1, rise + dt / 0.5);
          const e = smooth(rise);
          o.camera.getWorldPosition(at);
          o.camera.getWorldDirection(dir);
          lot.group.worldToLocal(at);
          const p = lot.group.worldToLocal(o.camera.getWorldPosition(new Vector3()).add(dir));
          dir.copy(p).sub(at).normalize();
          const reach = Math.max(1.8, (TZ + 1.1 - at.z) / Math.min(-0.2, dir.z));
          at.addScaledVector(dir, reach);
          at.y = Math.max(TY + 0.42, at.y - 0.14);
          at.x += -0.2;
          if (Math.abs(spinTo - spinY) > 1e-3 || rise < 1) live = true;
          spinY = damp(spinY, spinTo, 9, dt);
          q1.setFromAxisAngle(new Vector3(0, 1, 0), spinY);
          yaw.setFromAxisAngle(new Vector3(1, 0, 0), tiltX);
          yaw.multiply(q1);
          const mid = LEFTOVERS[it.n].tall / 2;
          const s = BIG + e * 0.7;
          const c = new Vector3(0, mid * s, 0).applyQuaternion(yaw);
          at.sub(c);
          it.g.position.lerpVectors(start, at, e);
          it.g.quaternion.slerpQuaternions(q0, yaw, e);
          it.g.scale.setScalar(s);
          if (held) live = true;
          return;
        }
        const hop = first > 0 ? Math.max(0, Math.sin((1 - first) * 11 - it.n * 0.9)) * Math.min(1, first * 2.4) * 0.07 : 0;
        const y = it.home.y + hop + (over === it.n ? 0.04 : 0);
        if (it.g.position.distanceToSquared(it.home) < 0.03 && Math.abs(it.g.position.y - y) > 2e-4) {
          it.g.position.y = damp(it.g.position.y, y, 18, dt);
          live = true;
        }
      });
      return live;
    },
  };
}
/** A ring of round bar, facing +z. */
function ringTube(r: number, t: number, seg: number) {
  const q = new Build();
  q.tube(Array.from({ length: seg + 1 }, (_, i): V3 => [Math.sin((i / seg) * 6.2832) * r, Math.cos((i / seg) * 6.2832) * r, 0]), t, "#fff", { seg: 7 });
  return q.geometry();
}

import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from "three";
import { clamp, easeInOut, easeOut, lerp, seeded, smooth } from "../../../../../_worlds/kit/motion";
import { box, curved, ground, letter, phoneTop } from "../art";
import { Build } from "../build";
import { tenement, wall } from "../facade";
import { Lot } from "../lot";
import { C, mix } from "../palette";
import { clockwork, target, type Draw, type Shop, type Tools } from "../shop";

/* Sidewalk is a tamales cart. Photograph its menu board and the menu turns
 * into a store on your phone; order, and a bag comes out on the counter,
 * while the other carts light up on the map painted on the wall. The cart
 * and its menu are the made-up ones from the app's demo. */

type V3 = [number, number, number];
const MENU: [string, string][] = [
  ["Pork tamal", "$4"],
  ["Rajas tamal", "$4"],
  ["Champurrado", "$3"],
];

/** The menu as it's chalked on the board. The photo of it is the same drawing. */
const board = (hand: string, fat: string): Draw => (g, w, h) => {
  ground(g, w, h, "#22303f", { strokes: 90 });
  g.strokeStyle = "#ffbe3d";
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(18, 18, w - 36, h - 36, 14);
  g.stroke();
  curved(g, "Rosa’s", w / 2, h * 0.55, h * 0.34, { font: fat, size: h * 0.15, fill: "#ff8f8a", shade: [4, 4, "#7a2436"] });
  letter(g, "Tamales", w / 2, h * 0.36, { font: fat, size: h * 0.155, fill: "#ffd76a", shade: [4, 4, "#7a2436"], max: w - 80 });
  g.strokeStyle = "#7fd0c4";
  g.lineWidth = 4;
  g.beginPath();
  for (let x = 60; x <= w - 60; x += 6) g.lineTo(x, h * 0.475 + Math.sin(x * 0.11) * 6);
  g.stroke();
  MENU.forEach(([a, b], i) => {
    const y = h * (0.58 + i * 0.13);
    letter(g, a, 48, y, { font: hand, size: h * 0.105, fill: "#fbf0dc", align: "left", max: w * 0.62 });
    letter(g, b, w - 48, y, { font: hand, size: h * 0.115, fill: "#ffd76a", align: "right" });
  });
};

function tamal(g: CanvasRenderingContext2D, x: number, y: number, s: number, filling: string) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.35);
  g.scale(s, s);
  g.fillStyle = "#c79a4e";
  g.beginPath();
  g.ellipse(0, 6, 46, 20, 0, 0, 7);
  g.fill();
  g.fillStyle = "#ecd08a";
  g.beginPath();
  g.moveTo(-52, 0);
  g.quadraticCurveTo(-20, -30, 44, -14);
  g.quadraticCurveTo(58, 0, 44, 14);
  g.quadraticCurveTo(-20, 26, -52, 0);
  g.fill();
  g.fillStyle = "#fbeec4";
  g.beginPath();
  g.ellipse(4, -3, 34, 12, -0.03, 0, 7);
  g.fill();
  g.fillStyle = filling;
  g.beginPath();
  g.ellipse(6, -3, 22, 5, -0.03, 0, 7);
  g.fill();
  g.strokeStyle = "#b98a3e";
  g.lineWidth = 2;
  for (let i = -2; i < 3; i++) {
    g.beginPath();
    g.moveTo(-50, 0);
    g.quadraticCurveTo(-10, i * 9, 40, i * 6);
    g.stroke();
  }
  g.restore();
}
function cup(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = "#d8635f";
  g.beginPath();
  g.moveTo(-26, -20);
  g.lineTo(26, -20);
  g.lineTo(19, 34);
  g.lineTo(-19, 34);
  g.fill();
  g.fillStyle = "#5d3324";
  g.beginPath();
  g.ellipse(0, -20, 26, 8, 0, 0, 7);
  g.fill();
  g.strokeStyle = "#f7e2cf";
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(-24, 0);
  g.lineTo(24, 0);
  g.stroke();
  g.restore();
}

/** Where the carts are on the painted map, 0..1 from its top left. The first is Rosa's. */
const CARTS: [number, number][] = [
  [0.505, 0.6],
  [0.2, 0.38],
  [0.34, 0.79],
  [0.655, 0.34],
  [0.79, 0.68],
  [0.875, 0.42],
  [0.12, 0.72],
];

export async function sidewalk(o: Tools): Promise<Shop> {
  const { kit } = o;
  const { fonts } = kit;
  const lot = new Lot(kit, 1, -17, 3);
  const b = lot.b;
  const rnd = seeded(17);
  tenement(lot, { color: "#7d4a63", trim: "#e2b9a0", seed: 5, head: "flat", from: 4.5, fire: -1.4, corn: "#4a2b48", lit: 0.5 });
  wall(b, -4.5, 4.5, 0, 4.5, 0, [], "#7d4a63");
  b.box(9, 0.42, 0.1, [0, 0, 0.02], "#5a3350", { bevel: 0.02 });

  // ---- the painted wall: a map of the streets
  const MW = 7.6;
  const MH = 3.5;
  const MY = 2.42;
  lot.art(MW, MH, { p: [0, MY, 0.012] }, 132, (g, w, h) => {
    ground(g, w, h, "#efcf9f", { strokes: 120 });
    // the river on the left, the street grid, a park, one street that ignores it
    g.fillStyle = "#4f9aa0";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w * 0.07, 0);
    g.bezierCurveTo(w * 0.1, h * 0.4, w * 0.02, h * 0.6, w * 0.08, h);
    g.lineTo(0, h);
    g.fill();
    g.save();
    g.beginPath();
    g.rect(0, h * 0.2, w, h);
    g.clip();
    g.translate(w / 2, h * 0.6);
    g.rotate(-0.12);
    const hues = ["#e79a78", "#dd7f72", "#f0b677", "#c96f72", "#e8a982"];
    const cw = w * 0.092;
    const ch = h * 0.115;
    let n = 0;
    for (let y = -6; y < 7; y++)
      for (let x = -7; x < 8; x++) {
        n = (n * 7 + 3 + x * x) % 5;
        const park = x >= 1 && x <= 2 && y >= -2 && y <= 1;
        g.fillStyle = park ? "#7ba05b" : hues[(n + y + 20) % 5];
        if (x > -6) box(g, x * cw + 5, y * ch + 5, cw - (park && x === 1 ? 0 : 10), ch - (park && y < 1 ? 0 : 10), 5, g.fillStyle as string);
      }
    g.strokeStyle = "#fbe9c6";
    g.lineWidth = 17;
    g.beginPath();
    g.moveTo(-w * 0.34, -h * 0.6);
    g.lineTo(w * 0.26, h * 0.6);
    g.stroke();
    // trees in the park
    g.fillStyle = "#54803f";
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      g.arc(cw * (1.25 + rnd() * 1.5), ch * (-1.7 + rnd() * 3.3), 9 + rnd() * 5, 0, 7);
      g.fill();
    }
    g.restore();
    g.fillStyle = "#4a2b48";
    g.fillRect(0, 0, w, h * 0.2);
    letter(g, "Sidewalk", w / 2, h * 0.1, { font: fonts.round, size: h * 0.175, fill: "#ffd76a", shade: [6, 6, "#d8574f"], track: 3 });
    // years of weather
    g.globalAlpha = 0.14;
    g.fillStyle = "#7d4a63";
    for (let i = 0; i < 260; i++) g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 16, 1 + rnd() * 3);
    g.globalAlpha = 1;
  }, { lit: 0.34 });
  for (const s of [-1, 1]) b.box(0.09, MH + 0.18, 0.07, [(s * (MW + 0.09)) / 2, MY - MH / 2 - 0.09, 0.02], "#d8574f", { bevel: 0.012 });
  for (const s of [-1, 1]) b.box(MW + 0.26, 0.09, 0.07, [0, MY + (s * (MH + 0.09)) / 2 - 0.045, 0.02], "#d8574f", { bevel: 0.012 });
  // lamps along its top
  for (const x of [-2.6, 0, 2.6]) {
    b.tube([[x, 4.36, 0], [x, 4.5, 0.3], [x, 4.42, 0.5]], 0.016, "#2b2f45", { smooth: 3 });
    b.turn([[0.03, 0.1], [0.13, 0], [0.14, -0.015]], [x, 4.33, 0.5], "#ffbe3d", { seg: 12, gloss: 0.4, r: [0.3, 0, 0] });
    lot.bulb([x, 4.31, 0.5], 0.045, C.bulb, { halo: 0.7 });
    lot.glow([x, 3.9, 0.9], "#ffc67c", 0.75, 1.5);
  }

  // ---- the pins on it, one for each cart
  const pins = CARTS.map(([u, v], i) => {
    const at: V3 = [(u - 0.5) * MW, MY + (0.5 - v) * MH, 0.06];
    const q = new Build();
    q.cut(Array.from({ length: 22 }, (_, k): [number, number] => {
      const a = (k / 21) * Math.PI * 1.36 - Math.PI * 0.18;
      return [Math.cos(a) * 0.13, 0.27 + Math.sin(a) * 0.13];
    }).concat([[0, 0]]), 0.05, [0, 0, 0], i ? "#c8382b" : "#0b5a45", { bevel: 0.012, gloss: 0.4 });
    q.cyl(0.055, 0.055, 0.02, [0, 0.27, 0.05], "#fff0c8", { r: [Math.PI / 2, 0, 0], seg: 14, glow: 1, lamp: 3 });
    const m = q.mesh(kit.skin);
    m.position.set(...at);
    m.scale.setScalar(i ? 0.001 : 1);
    lot.group.add(m);
    return { m, at, k: i ? 0 : 1, to: i ? 0 : 1, hit: target(lot.group, 0.4, 0.5, 0.2, [at[0], at[1] + 0.2, 0.1], "pin", i) };
  });

  // ---- the cart
  const CX = 0.15;
  const CZ = 1.55;
  const teal = "#2c8c8a";
  const pink = "#ee7f83";
  b.put({ p: [CX, 0, CZ] }, () => {
    const W = 2.5;
    const D = 0.98;
    b.box(W, 0.78, D, [0, 0.36, 0], teal, { bevel: 0.035, gloss: 0.3, top: "#3fa39d" });
    b.box(W + 0.05, 0.08, D + 0.05, [0, 0.33, 0], "#ffbe3d", { bevel: 0.02, gloss: 0.3 });
    b.box(W + 0.16, 0.07, D + 0.2, [0, 1.13, 0.03], "#f3d9b0", { bevel: 0.02, gloss: 0.5 });
    b.box(W + 0.1, 0.05, D + 0.12, [0, 1.09, 0.03], pink, { bevel: 0.015, gloss: 0.3 });
    // a row of tiles round the front
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 0.186;
      b.box(0.17, 0.17, 0.02, [x, 0.89, D / 2 + 0.006], i % 2 ? "#f6e3c0" : "#ffbe3d", { bevel: 0.006, gloss: 0.5 });
      b.box(0.075, 0.075, 0.012, [x, 0.938, D / 2 + 0.018], i % 2 ? "#d8432f" : teal, { bevel: 0.003, gloss: 0.5, r: [0, 0, 0] });
    }
    // wheels with spokes, and the arms you push it by
    for (const s of [-1, 1]) {
      for (const z of [D / 2 + 0.07]) {
        b.put({ p: [s * 0.86, 0.36, z], r: [Math.PI / 2, 0, 0] }, () => {
          b.turn([[0.3, -0.03], [0.35, -0.03], [0.355, 0], [0.35, 0.03], [0.3, 0.03], [0.295, 0]], [0, 0, 0], "#2b2438", { seg: 26 });
          b.turn([[0.27, -0.022], [0.305, -0.022], [0.305, 0.022], [0.27, 0.022]], [0, 0, 0], "#ffbe3d", { seg: 26, gloss: 0.4 });
          b.cyl(0.06, 0.06, 0.1, [0, -0.05, 0], "#d8432f", { seg: 12, gloss: 0.5 });
          for (let i = 0; i < 10; i++) b.box(0.016, 0.02, 0.24, [Math.sin((i / 10) * 6.283) * 0.16, -0.01, Math.cos((i / 10) * 6.283) * 0.16], "#f3d9b0", { bevel: 0, r: [0, (i / 10) * 6.283, 0] });
        });
      }
      b.box(0.06, 0.4, 0.06, [s * 1.12, 0, -0.3], "#2b2f45", { bevel: 0.01 });
    }
    b.tube([[-1.25, 1.0, 0.36], [-1.56, 1.02, 0.36], [-1.62, 1.02, 0.3], [-1.62, 1.02, -0.3], [-1.56, 1.02, -0.36], [-1.25, 1.0, -0.36]], 0.024, "#f3d9b0", { gloss: 0.6, smooth: 3 });
    // the steamer, a coffee urn, cups, a jar for tips
    b.turn([[0.31, 0], [0.33, 0.02], [0.33, 0.36], [0.35, 0.38], [0.33, 0.4], [0.31, 0.37]], [-0.62, 1.2, -0.06], "#c3c8d4", { seg: 26, gloss: 0.85 });
    b.turn([[0.34, 0], [0.34, 0.025], [0.2, 0.09], [0.05, 0.12], [0.04, 0.12], [0.04, 0.16], [0.06, 0.18], [0.03, 0.2], [0, 0.2]], [-0.55, 1.59, -0.06], "#d8dce6", { seg: 26, gloss: 0.9, r: [0, 0, -0.14] });
    for (const s of [-1, 1]) b.tube([[-0.62 + s * 0.33, 1.44, -0.06], [-0.62 + s * 0.41, 1.45, -0.06], [-0.62 + s * 0.41, 1.36, -0.06], [-0.62 + s * 0.33, 1.35, -0.06]], 0.014, "#8a90a4", { gloss: 0.7 });
    b.turn([[0.16, 0], [0.17, 0.03], [0.17, 0.42], [0.12, 0.5], [0.03, 0.53], [0.03, 0.57], [0, 0.58]], [1.02, 1.2, -0.16], "#d98f4e", { seg: 20, gloss: 0.8 });
    b.box(0.05, 0.05, 0.12, [1.02, 1.26, 0.04], "#2b2438", { bevel: 0.01 });
    for (let i = 0; i < 6; i++) b.turn([[0.034, 0], [0.045, 0.1], [0.048, 0.1], [0.044, 0.095]], [0.76, 1.2 + i * 0.022, -0.3], i % 2 ? "#f6e3c0" : "#ee7f83", { seg: 12 });
    // the umbrella
    const px = 0.05;
    b.cyl(0.028, 0.028, 2.0, [px, 1.15, -0.34], "#f3d9b0", { seg: 10, gloss: 0.5 });
    const R = 1.72;
    const n = 10;
    const Y = 2.92;
    const rim = 0.42;
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? "#ffcf5e" : pink;
      const a0 = (i / n) * 6.2832;
      const a1 = ((i + 1) / n) * 6.2832;
      const rows = 5;
      for (let k = 0; k < rows; k++) {
        const pt = (t: number, a: number, mid: number): V3 => {
          const r = R * t;
          return [px + Math.sin(a) * r, Y - rim * t ** 1.7 - mid * 0.05 * t, -0.34 + Math.cos(a) * r];
        };
        const [t0, t1] = [k / rows, (k + 1) / rows];
        const am = (a0 + a1) / 2;
        for (const [u, v, mu, mv] of [[a0, am, 0, 1], [am, a1, 1, 0]] as const) {
          b.quad(pt(t1, u, mu), pt(t1, v, mv), pt(t0, v, mv), pt(t0, u, mu), c);
          b.quad(pt(t0, u, mu), pt(t0, v, mv), pt(t1, v, mv), pt(t1, u, mu), mix(c, C.plum, 0.28), { sky: 0.4 });
        }
      }
      // the scalloped edge
      const m = 5;
      for (let k = 0; k < m; k++) {
        const e = (q: number): V3 => {
          const a = a0 + (a1 - a0) * q;
          const sag = Math.sin(q * Math.PI);
          return [px + Math.sin(a) * R, Y - rim - sag * 0.05, -0.34 + Math.cos(a) * R];
        };
        const [q0, q1] = [k / m, (k + 1) / m];
        const [p0, p1] = [e(q0), e(q1)];
        const low = (p: V3, q: number): V3 => [p[0], p[1] - 0.06 - Math.sin(q * Math.PI) * 0.1, p[2]];
        b.quad(low(p0, q0), low(p1, q1), p1, p0, i % 2 ? pink : "#ffcf5e");
        b.quad(p0, p1, low(p1, q1), low(p0, q0), mix(pink, C.plum, 0.3), { sky: 0.4 });
      }
    }
    b.ball(0.05, [px, Y + 0.04, -0.34], "#d8432f", { gloss: 0.5 });
    // cut-paper flags strung under it, and small bulbs
    const flags = ["#d8432f", "#3fa39d", "#ffbe3d", "#7a4a8a", "#ee7f83", "#6f9a4a"];
    const string = (x: number, sag: number): V3 => [x, 2.3 - Math.sin(((x + 1.35) / 2.7) * Math.PI) * sag, 0.62];
    b.tube(Array.from({ length: 15 }, (_, i) => string(-1.35 + (i / 14) * 2.7, 0.14)), 0.007, "#f3d9b0", { seg: 4 });
    for (let i = 0; i < 9; i++) {
      const x = -1.2 + i * 0.3;
      const [, y] = string(x, 0.14);
      const c = flags[i % flags.length];
      const [w, h] = [0.24, 0.2];
      // a square of paper with holes and a zigzag foot
      const z = 0.62;
      const holes = [[-0.06, -0.07], [0.06, -0.07], [0, -0.12]];
      b.quad([x - w / 2, y - h, z], [x + w / 2, y - h, z], [x + w / 2, y, z], [x - w / 2, y, z], c, { glow: 0.12 });
      b.quad([x + w / 2, y - h, z], [x - w / 2, y - h, z], [x - w / 2, y, z], [x + w / 2, y, z], mix(c, C.plum, 0.3));
      for (const [hx, hy] of holes) b.quad([x + hx, y + hy - 0.022, z + 0.002], [x + hx + 0.022, y + hy, z + 0.002], [x + hx, y + hy + 0.022, z + 0.002], [x + hx - 0.022, y + hy, z + 0.002], "#fbe7c4", { glow: 0.35 });
      for (let k = 0; k < 4; k++) {
        const x0 = x - w / 2 + (k * w) / 4;
        b.quad([x0 + w / 8, y - h - 0.045, z], [x0 + w / 4, y - h, z], [x0 + w / 8, y - h, z], [x0, y - h, z], c, { glow: 0.12 });
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + 0.4;
      lot.bulb([CX + px + Math.sin(a) * R * 0.97, Y - rim - 0.18, CZ - 0.34 + Math.cos(a) * R * 0.97], 0.032, C.bulb, { halo: 0.45 });
    }
  });
  lot.art(1.7, 0.27, { p: [CX, 0.77, CZ + 0.502] }, 260, (g, w, h) => {
    ground(g, w, h, teal);
    letter(g, "Rosa’s Tamales", w / 2, h * 0.5, { font: fonts.round, size: h * 0.94, fill: "#fff0cf", shade: [4, 4, "#174d53"], max: w - 20 });
  }, { lit: 0.34 });

  // the menu board, hung on the cart's left on its own stand
  const MX = -2.18;
  const MZ = 1.72;
  const [BW, BH] = [1.12, 1.4];
  const BY = 1.32;
  const tiltY = 0.2;
  b.put({ p: [MX, 0, MZ], r: [0, tiltY, 0] }, () => {
    b.box(BW + 0.12, BH + 0.12, 0.07, [0, BY - BH / 2 - 0.06, -0.045], "#b5743f", { bevel: 0.018, top: "#d9985a" });
    for (const s of [-1, 1]) {
      b.box(0.07, 0.68, 0.06, [s * 0.48, 0, -0.04], "#a5683a", { bevel: 0.01 });
      b.box(0.06, 1.75, 0.05, [s * 0.44, 0, -0.42], "#8a5236", { bevel: 0.01, r: [0.2, 0, 0] });
    }
    // marigolds tied along the top
    for (let i = 0; i < 12; i++) b.ball([0.075, 0.065, 0.06], [(i / 11 - 0.5) * BW, BY + BH / 2 + 0.07 + Math.sin(i * 1.9) * 0.02, 0], i % 3 ? "#f29a2e" : "#ffc94a", { seg: 7 });
  });
  const menu = board(fonts.hand, fonts.round);
  const spin = new Group();
  spin.position.set(MX, BY, MZ);
  spin.rotation.y = tiltY;
  lot.group.add(spin);
  const menuArt = lot.art(BW, BH, {}, 560, menu, { lit: 0.4, into: spin });
  lot.glow([CX, 2.35, CZ + 0.5], "#ffc06a", 2.2, 1.9);
  lot.glow([MX, 2.2, MZ + 1], "#ffcf8a", 0.9, 1.2);
  // boxes and a crate behind
  b.box(0.7, 0.36, 0.5, [2.35, 0, 0.7], "#b9814e", { bevel: 0.012, pat: "boards" });
  b.box(0.6, 0.34, 0.46, [2.3, 0.37, 0.68], "#c9935c", { bevel: 0.012, pat: "boards", r: [0, 0.15, 0] });
  for (let i = 0; i < 9; i++) b.ball([0.06, 0.1, 0.06], [2.12 + (i % 5) * 0.09, 0.74 + (i > 4 ? 0.05 : 0), 0.6 + (i % 3) * 0.08], i % 2 ? "#dfc27a" : "#b7c26a", { seg: 7, r: [0.4, i, 0.5] });
  // a stool
  b.cyl(0.19, 0.19, 0.05, [2.75, 0.5, 1.75], "#d8432f", { seg: 18, gloss: 0.4 });
  for (let i = 0; i < 3; i++) b.tube([[2.75 + Math.sin(i * 2.1) * 0.1, 0.5, 1.75 + Math.cos(i * 2.1) * 0.1], [2.75 + Math.sin(i * 2.1) * 0.2, 0, 1.75 + Math.cos(i * 2.1) * 0.2]], 0.014, "#2b2f45");
  lot.done();

  // ---- the viewfinder that closes on the board, the flash, the photo
  const find = new Group();
  const corner = new MeshBasicMaterial({ color: "#fff2cf", toneMapped: false, transparent: true });
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const g1 = new Mesh(new PlaneGeometry(0.22, 0.028), corner);
      const g2 = new Mesh(new PlaneGeometry(0.028, 0.22), corner);
      g1.position.set(sx * (BW / 2 - 0.02), sy * (BH / 2 + 0.07), 0);
      g2.position.set(sx * (BW / 2 + 0.076), sy * (BH / 2 - 0.026), 0);
      find.add(g1, g2);
    }
  find.position.set(0, 0, 0.09);
  spin.add(find);
  find.visible = false;
  const flash = new Mesh(new PlaneGeometry(BW * 2.6, BH * 2.4), new MeshBasicMaterial({ color: "#fff6df", transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
  flash.position.z = 0.16;
  flash.visible = false;
  spin.add(flash);
  const photo = new Group();
  const pb = new Build();
  pb.box(BW + 0.1, BH + 0.22, 0.012, [0, -0.06, -0.008], "#fbf1dc", { mid: true, bevel: 0.002 });
  photo.add(pb.mesh(kit.skin));
  lot.sheet(BW, BH, { p: [0, 0, 0.004] }, menuArt.texture, { lit: 0.35, into: photo });
  photo.visible = false;
  lot.group.add(photo);

  // ---- the bag
  const bag = new Group();
  const q = new Build();
  q.box(0.3, 0.36, 0.19, [0, 0, 0], "#c98f56", { bevel: 0.012, top: "#e0ad72" });
  q.box(0.31, 0.07, 0.05, [0, 0.35, 0], "#b87f48", { bevel: 0.01, r: [0.16, 0, 0] });
  q.box(0.05, 0.34, 0.012, [-0.09, 0.01, 0.096], "#b87f48", { bevel: 0 });
  q.cyl(0.075, 0.075, 0.008, [0.03, 0.2, 0.094], "#ee7f83", { r: [Math.PI / 2, 0, 0], seg: 18, bevel: 0.002 });
  bag.add(q.mesh(kit.skin));
  lot.art(0.12, 0.05, { p: [0.03, 0.2, 0.104] }, 900, (g, w, h) => {
    letter(g, "Rosa’s", w / 2, h / 2, { font: fonts.round, size: h * 0.86, fill: "#fff3d6" });
  }, { into: bag, lit: 0.2 });
  bag.scale.setScalar(1.25);
  bag.visible = false;
  lot.group.add(bag);
  const bagFrom = new Vector3(CX + 0.38, 1.2, CZ - 0.2);
  const bagTo = new Vector3(CX + 0.34, 1.2, CZ + 0.36);

  // ---- the phone
  let state: "menu" | "store" | "ready" = "menu";
  let item = 0;
  const sans = "-apple-system, system-ui, sans-serif";
  const draw: Draw = (g, w, h) => {
    const ink = "#17241e";
    if (state === "menu") {
      // the camera, looking for a menu
      g.fillStyle = "#17241e";
      g.fillRect(0, 0, w, h);
      phoneTop(g, w, "#e2ebe3");
      g.save();
      g.beginPath();
      g.roundRect(34, 150, w - 68, 620, 26);
      g.clip();
      g.fillStyle = "#7d4a63";
      g.fillRect(0, 150, w, 640);
      g.drawImage(menuArt.texture.image as HTMLCanvasElement, 62, 216, w - 124, ((w - 124) * BH) / BW);
      g.restore();
      g.strokeStyle = "#e2ebe3";
      g.lineWidth = 7;
      g.lineCap = "round";
      for (const [x, y, dx, dy] of [[56, 190, 1, 1], [w - 56, 190, -1, 1], [56, 700, 1, -1], [w - 56, 700, -1, -1]]) {
        g.beginPath();
        g.moveTo(x + dx * 50, y);
        g.lineTo(x, y);
        g.lineTo(x, y + dy * 50);
        g.stroke();
      }
      g.textAlign = "center";
      g.fillStyle = "#e2ebe3";
      g.font = `700 29px ${sans}`;
      g.fillText("Photograph the menu", w / 2, 116);
      g.beginPath();
      g.arc(w / 2, 878, 52, 0, 7);
      g.lineWidth = 6;
      g.stroke();
      g.beginPath();
      g.arc(w / 2, 878, 41, 0, 7);
      g.fill();
      return;
    }
    g.fillStyle = "#e9f0e8";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#1f6b58";
    g.fillRect(0, 0, w, 300);
    // an awning across the shop's own page
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#ffd76a" : "#ee7f83";
      const x = (i * w) / 8;
      g.beginPath();
      g.moveTo(x, 66);
      g.lineTo(x + w / 8, 66);
      g.lineTo(x + w / 8, 112);
      g.arc(x + w / 16, 112, w / 16, 0, Math.PI);
      g.fill();
    }
    phoneTop(g, w, "#e2ebe3");
    letter(g, "Rosa’s Tamales", w / 2, 196, { font: fonts.round, size: 58, fill: "#fff3d6", max: w - 60 });
    g.textAlign = "center";
    g.fillStyle = "#e2ebe3";
    g.font = `600 24px ${sans}`;
    g.fillText(state === "ready" ? "Order placed" : "Order ahead, pick up", w / 2, 256);
    if (state === "store") {
      MENU.forEach(([a, p], i) => {
        const y = 330 + i * 178;
        box(g, 26, y, w - 52, 160, 24, "#ffffff");
        box(g, 40, y + 14, 132, 132, 16, i === 2 ? "#f3dcc4" : "#dbe8d3");
        if (i === 2) cup(g, 106, y + 76, 1.35);
        else tamal(g, 106, y + 82, 1.05, i ? "#7ba05b" : "#a5442f");
        g.textAlign = "left";
        g.fillStyle = ink;
        g.font = `700 28px ${sans}`;
        g.fillText(a, 192, y + 62);
        g.font = `600 27px ${sans}`;
        g.fillStyle = "#4b6257";
        g.fillText(p, 192, y + 106);
        g.beginPath();
        g.arc(w - 66, y + 112, 25, 0, 7);
        g.fillStyle = "#1f6b58";
        g.fill();
        g.strokeStyle = "#fff";
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(w - 78, y + 112);
        g.lineTo(w - 54, y + 112);
        g.moveTo(w - 66, y + 100);
        g.lineTo(w - 66, y + 124);
        g.stroke();
      });
      box(g, 26, 888, w - 52, 84, 42, "#1f6b58");
      g.textAlign = "center";
      g.fillStyle = "#fff";
      g.font = `800 29px ${sans}`;
      g.fillText("Order for pickup", w / 2, 941);
    } else {
      box(g, 26, 330, w - 52, 330, 24, "#ffffff");
      if (item === 2) cup(g, w / 2, 440, 2.2);
      else tamal(g, w / 2, 440, 2.1, item ? "#7ba05b" : "#a5442f");
      g.textAlign = "center";
      g.fillStyle = ink;
      g.font = `800 34px ${sans}`;
      g.fillText(`1 ${MENU[item][0].toLowerCase()}`, w / 2, 566);
      g.font = `700 27px ${sans}`;
      g.fillStyle = "#1f6b58";
      g.fillText("Ready at the cart", w / 2, 616);
      // the way there
      box(g, 26, 684, w - 52, 290, 24, "#dfe9dc");
      g.save();
      g.beginPath();
      g.roundRect(26, 684, w - 52, 290, 24);
      g.clip();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 15;
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.moveTo(-20 + i * 84, 1000);
        g.lineTo(60 + i * 84, 660);
        g.stroke();
        g.beginPath();
        g.moveTo(0, 700 + i * 62);
        g.lineTo(w, 760 + i * 62 - 60);
        g.stroke();
      }
      g.strokeStyle = "#1f6b58";
      g.lineWidth = 9;
      g.setLineDash([3, 17]);
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(110, 926);
      g.lineTo(140, 806);
      g.lineTo(330, 772);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = "#c8382b";
      g.beginPath();
      g.arc(330, 748, 22, 0, 7);
      g.moveTo(313, 762);
      g.lineTo(330, 794);
      g.lineTo(347, 762);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(330, 748, 9, 0, 7);
      g.fill();
      g.restore();
    }
    box(g, w / 2 - 70, h - 20, 140, 6, 3, ink);
  };
  const screen = o.screen("sidewalk", draw);

  const jobs = clockwork();
  let busy = false;
  const p0 = new Vector3();
  const p1 = new Vector3();
  const quick = o.reduced ? 0.02 : 1;
  const say = () =>
    o.say("sidewalk", {
      step: state,
      text: state === "menu" ? "A menu on a board, and no way to find it online." : state === "store" ? "The menu is an online store now." : "It’s ready at the cart, and the other carts are on the map.",
    });

  function snap() {
    if (busy || state !== "menu") return;
    busy = true;
    find.visible = true;
    jobs.run(0.34 * quick, (k) => {
      find.scale.setScalar(lerp(1.5, 1, easeOut(k)));
      corner.opacity = Math.min(1, k * 2);
    }, { end() {
      o.sound.puff(3200, 0.7, 0.05);
      o.sound.knock(900, 0.3, 0.04);
      flash.visible = true;
      const m = flash.material as MeshBasicMaterial;
      jobs.run(0.4 * quick, (k) => (m.opacity = (o.reduced ? 0 : 0.85) * (1 - k) ** 2), { end: () => (flash.visible = false) });
      jobs.run(0.2, (k) => (corner.opacity = 1 - k), { wait: 0.15, end: () => (find.visible = false) });
      // the picture comes off the board and goes to the phone
      photo.visible = true;
      photo.position.copy(spin.position);
      photo.rotation.set(0, tiltY, 0);
      p0.copy(spin.position);
      jobs.run(0.95 * quick, (k) => {
        o.phoneAt(p1);
        lot.group.worldToLocal(p1);
        const e = easeInOut(k);
        photo.position.lerpVectors(p0, p1, e);
        photo.position.y += Math.sin(k * Math.PI) * 0.35;
        photo.position.z += Math.sin(k * Math.PI) * 0.5;
        photo.rotation.set(0, tiltY + Math.sin(k * Math.PI) * 0.7, e * 0.16);
        photo.scale.setScalar(lerp(1, 0.12, smooth(clamp((k - 0.25) / 0.75))));
      }, { wait: 0.3 * quick, end() {
        photo.visible = false;
        photo.scale.setScalar(1);
        state = "store";
        screen.redraw();
        busy = false;
        o.sound.knock(760, 0.4, 0.2);
        o.glance("sidewalk");
        say();
      } });
    } });
  }
  function order(i: number) {
    if (busy) return;
    if (state === "menu") return snap();
    if (state === "ready") return again();
    item = i;
    busy = true;
    bag.visible = true;
    bag.position.copy(bagFrom);
    jobs.run(0.75 * quick, (k) => {
      const e = easeOut(k);
      bag.position.lerpVectors(bagFrom, bagTo, e);
      bag.position.y = 1.2 + Math.sin(clamp(k * 1.3) * Math.PI) * 0.2;
      bag.rotation.y = lerp(-0.9, 0.12, e);
      bag.scale.setScalar(1.25 * (0.6 + 0.4 * easeOut(clamp(k * 2))));
    }, { wait: 0.25 * quick, end() {
      o.sound.knock(210, 0.6, 0.08);
      state = "ready";
      busy = false;
      screen.redraw();
      o.glance("sidewalk");
      say();
      // and the rest of the city's carts, one after another
      pins.forEach((p, n) => {
        if (!n) return;
        jobs.run(0.01, () => {
          p.to = 1;
          o.sound.knock(520 + n * 90, 0.28, 0.16);
        }, { wait: o.reduced ? 0 : n * 0.2 });
      });
    } });
  }
  function again() {
    state = "menu";
    jobs.run(0.3 * quick, (k) => bag.scale.setScalar(1.25 * (1 - k) + 0.001), { end: () => (bag.visible = false) });
    pins.forEach((p, n) => n && (p.to = 0));
    screen.redraw();
    say();
  }

  let hop = 0;
  let over = "";
  let first = 0;
  return {
    id: "sidewalk",
    stop: { id: "sidewalk", at: [7 - 1.2, 1.78, -17.25], w: 5.7, h: 3.5, yaw: -78, pitch: 3, slim: { at: [7 - 1.6, 1.62, -17.7], w: 3.75, h: 3.0, yaw: -80, pitch: 3 } },
    hits: [target(spin, BW + 0.2, BH + 0.3, 0.2, [0, 0, 0.05], "menu"), target(lot.group, 2.6, 1.4, 1.1, [CX, 0.8, CZ], "cart"), target(bag, 0.4, 0.5, 0.3, [0, 0.2, 0], "bag"), ...pins.map((p) => p.hit)],
    tap(key, n) {
      if (key === "menu") {
        if (state === "menu") snap();
        else again();
      } else if (key === "cart") {
        if (state === "menu") snap();
        else if (state === "store") order(0);
      } else if (key === "bag") {
        hop = 1;
        o.sound.puff(1400, 0.4, 0.09);
      } else if (key === "pin") {
        pins[n].to = pins[n].to && n ? 0 : 1;
        pins[n].k = Math.min(pins[n].k, 0.6);
      }
    },
    hover(key) {
      over = key ?? "";
    },
    act(what, arg) {
      if (what === "snap") snap();
      if (what === "order") order(arg);
      if (what === "again") again();
    },
    arrive(f) {
      if (f && !o.reduced) first = 1;
    },
    leave() {
      // nothing is left in the air on its way to the phone
      photo.visible = find.visible = flash.visible = false;
    },
    step(dt) {
      let live = jobs.step(dt);
      for (const p of pins) {
        if (Math.abs(p.k - p.to) > 1e-3) {
          p.k += (p.to - p.k) * (1 - Math.exp(-11 * dt));
          const s = p.k + Math.sin(p.k * Math.PI) * 0.35;
          p.m.scale.setScalar(Math.max(0.001, s));
          p.m.position.y = p.at[1] + (1 - p.k) * 0.3 * p.to;
          live = true;
        }
      }
      if (hop > 0) {
        hop = Math.max(0, hop - dt * 2);
        bag.position.y = bagTo.y + Math.abs(Math.sin(hop * 7)) * hop * 0.12;
        live = true;
      }
      if (first > 0) {
        first = Math.max(0, first - dt * 0.8);
        live = true;
      }
      const want = over === "menu" ? 0.05 : 0;
      const wob = first > 0 ? Math.sin(first * 26) * first * 0.05 : 0;
      const r = spin.rotation.z + (wob - spin.rotation.z) * Math.min(1, dt * 20);
      if (Math.abs(r - spin.rotation.z) > 1e-4) live = true;
      spin.rotation.z = r;
      const s = lerp(spin.scale.x, 1 + want, Math.min(1, dt * 12));
      if (Math.abs(s - spin.scale.x) > 1e-4) live = true;
      spin.scale.setScalar(s);
      return live;
    },
  };
}

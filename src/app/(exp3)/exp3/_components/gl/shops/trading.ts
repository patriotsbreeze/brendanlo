import { Group, Mesh } from "three";
import { clamp, damp } from "../../../../../_worlds/kit/motion";
import { box, ground, letter } from "../art";
import { Build } from "../build";
import { gooseneck } from "../facade";
import { Lot } from "../lot";
import { mix } from "../palette";
import { clockwork, target, type Shop, type Tools } from "../shop";

/* Zetamath and Trader share a newsstand. The board on its roof asks a sum;
 * answer it on the abacus on the counter, or type it on the sign. */

const RODS = 3;
const BEADS = 9;

export function trading(o: Tools): Shop {
  const { kit } = o;
  const lot = new Lot(kit, -1, -62, 8, -4.55);
  const b = lot.b;
  const red = "#c2413a";
  const deep = "#7a2834";
  const cream = "#f3e0bb";
  const W = 4.7;
  const D = 1.5;
  // ---- the stand
  b.box(W, 0.12, D, [0, 0, -D / 2], deep, { bevel: 0.02 });
  b.box(W, 0.86, 0.09, [0, 0.12, -0.05], red, { bevel: 0.02, gloss: 0.2 });
  for (let i = 0; i < 6; i++) b.box(0.66, 0.62, 0.03, [-1.9 + i * 0.76, 0.24, 0.005], mix(red, "#ffffff", 0.12), { bevel: 0.02, gloss: 0.2 });
  for (const s of [-1, 1]) {
    b.box(0.16, 2.75, 0.16, [s * (W / 2 - 0.08), 0, -0.06], deep, { bevel: 0.02 });
    b.box(0.08, 2.7, D, [s * (W / 2 - 0.04), 0, -D / 2], red, { bevel: 0.01 });
  }
  b.quad([-W / 2 + 0.08, 0.9, -D + 0.05], [W / 2 - 0.08, 0.9, -D + 0.05], [W / 2 - 0.08, 2.7, -D + 0.05], [-W / 2 + 0.08, 2.7, -D + 0.05], "#d99a5a", { sky: 0.15, glow: 0.62, pat: "boards" });
  b.box(W, 2.6, 0.06, [0, 0.1, -D + 0.02], deep, { bevel: 0 });
  b.quad([-W / 2, 2.66, 0], [-W / 2, 2.66, -D], [W / 2, 2.66, -D], [W / 2, 2.66, 0], "#e8c08a", { sky: 0.2, glow: 0.7 });
  // roof, with a scalloped edge
  b.box(W + 0.7, 0.14, D + 0.9, [0, 2.72, -D / 2 + 0.28], deep, { bevel: 0.03 });
  b.box(W + 0.5, 0.12, D + 0.6, [0, 2.86, -D / 2 + 0.24], red, { bevel: 0.03 });
  const n = 17;
  for (let i = 0; i < n; i++) {
    const w = (W + 0.7) / n;
    const c = i % 2 ? red : cream;
    b.cut([[-w / 2, 0], ...Array.from({ length: 9 }, (_, k): [number, number] => [-w / 2 + (k / 8) * w, -0.17 - Math.sin((k / 8) * Math.PI) * 0.09]), [w / 2, 0]], 0.02, [-(W + 0.7) / 2 + (i + 0.5) * w, 2.8, 0.745], c, { bevel: 0.003 });
  }
  // the counter
  b.box(W + 0.1, 0.08, 0.62, [0, 0.98, 0.06], "#c98f56", { bevel: 0.015, top: "#e0ab6e" });

  // ---- papers and magazines: rows clipped up behind, stacks on the counter
  const covers: [string, string, (g: CanvasRenderingContext2D, w: number, h: number) => void][] = [
    ["#ffbe3d", "#7a2834", (g, w, h) => letter(g, "×", w / 2, h * 0.62, { font: kit.fonts.sign, weight: 900, size: h * 0.7, fill: "#7a2834" })],
    ["#2f8a8c", "#fff1d2", (g, w, h) => {
      g.strokeStyle = "#fff1d2";
      g.lineWidth = 9;
      g.beginPath();
      [0.75, 0.6, 0.68, 0.46, 0.54, 0.34].forEach((y, i) => (i ? g.lineTo(w * (0.1 + i * 0.16), h * y) : g.moveTo(w * 0.1, h * y)));
      g.stroke();
    }],
    ["#f3e0bb", "#c2413a", (g, w, h) => letter(g, "36", w / 2, h * 0.6, { font: kit.fonts.fat, size: h * 0.36, fill: "#c2413a" })],
    ["#d8574f", "#fff1d2", (g, w, h) => letter(g, "÷", w / 2, h * 0.62, { font: kit.fonts.sign, weight: 900, size: h * 0.7, fill: "#fff1d2" })],
    ["#33507e", "#ffbe3d", (g, w, h) => {
      g.fillStyle = "#ffbe3d";
      [0.3, 0.45, 0.38, 0.62, 0.8].forEach((k, i) => g.fillRect(w * (0.12 + i * 0.16), h * (0.9 - k * 0.6), w * 0.11, h * k * 0.6));
    }],
  ];
  const names = ["Zetamath", "Trader", "The tricks", "Zetamath", "Trader"];
  // one sheet with all five covers, so a rack of them is one picture
  const CW = 0.4;
  const CH = 0.54;
  const rack = (y: number, z: number, count: number, from: number, first: number) =>
    lot.art(count * (CW + 0.05), CH, { p: [from + (count * (CW + 0.05)) / 2, y, z], r: [-0.14, 0, 0] }, 200, (g, w, h) => {
      const cw = CW * 200;
      for (let i = 0; i < count; i++) {
        const [bg, ink, art] = covers[(i + first) % 5];
        g.save();
        g.translate(i * (cw + 10) + 5, 0);
        g.beginPath();
        g.rect(0, 0, cw, h);
        g.clip();
        ground(g, cw, h, bg, { strokes: 12, seed: i + 3 });
        letter(g, names[(i + first) % 5], cw / 2, h * 0.14, { font: kit.fonts.deco, size: 22, fill: ink, max: cw - 8 });
        art(g, cw, h);
        g.restore();
      }
    }, { lit: 0.62, sky: 0.3 });
  rack(2.28, -D + 0.16, 9, -2.05, 0);
  rack(1.68, -D + 0.28, 9, -2.05, 2);
  for (const y of [1.98, 1.38]) b.box(W - 0.3, 0.05, 0.09, [0, y, -D + (y > 1.5 ? 0.17 : 0.29)], deep, { bevel: 0.01, sky: 0.3 });
  // folded papers in piles, tied
  [[-2.02, 0.13], [-1.6, 0.09]].forEach(([x, h]) => {
    for (let k = 0; k < Math.round(h / 0.018); k++) b.box(0.36, 0.016, 0.26, [x + ((k * 7) % 3) * 0.004, 1.06 + k * 0.018, 0.1], k % 2 ? "#f6ecd8" : "#e4d5b8", { bevel: 0.003 });
    b.box(0.3, 0.004, 0.05, [x, 1.06 + h, 0.02], "#2b2f45", { bevel: 0 });
    for (let k = 0; k < 4; k++) b.box(k % 2 ? 0.13 : 0.12, 0.003, 0.012, [x + (k < 2 ? -0.08 : 0.08), 1.06 + h, 0.1 + (k % 2) * 0.03], "#8a8090", { bevel: 0 });
  });
  // sweets in jars at the other end
  [["#ef7f86", 1.62], ["#ffbe3d", 1.86], ["#6fb7a0", 2.1]].forEach(([c, x]) => {
    b.turn([[0.09, 0], [0.105, 0.03], [0.105, 0.2], [0.075, 0.24]], [x as number, 1.06, 0.1], c as string, { seg: 16, gloss: 0.9, glow: 0.18 });
    b.cyl(0.082, 0.082, 0.05, [x as number, 1.3, 0.1], deep, { seg: 14, gloss: 0.4 });
  });
  // a stool, a string of bulbs under the eaves
  for (let i = 0; i < 12; i++) lot.bulb([-2.4 + i * 0.436, 2.52, 0.62], 0.032, "#ffdc94", { halo: 0.42, bright: 0.24 });
  gooseneck(lot, 0, 4.42, deep, { out: 0.5, z: -0.1 });
  lot.glow([0, 2.3, 0.55], "#ffc678", 2.0, 1.7);
  lot.glow([0, 3.6, 1.2], "#ffb04a", 0.9, 2.0);

  // ---- the board on the roof
  b.box(W + 0.24, 1.02, 0.24, [0, 3.06, 0.1], "#1c2036", { bevel: 0.04, gloss: 0.3 });
  b.box(W + 0.36, 0.09, 0.32, [0, 4.06, 0.1], deep, { bevel: 0.02 });
  for (const s of [-1, 1]) b.box(0.1, 1.1, 0.3, [s * (W / 2 + 0.12), 3.02, 0.1], deep, { bevel: 0.02 });
  const dots = (g: CanvasRenderingContext2D, w: number, h: number, text: string, color: string) => {
    // drawn small, then every pixel of it is one lamp
    const cols = 116;
    const rows = 22;
    const s = document.createElement("canvas");
    s.width = cols;
    s.height = rows;
    const q = s.getContext("2d", { willReadFrequently: true })!;
    letter(q, text, cols / 2, rows / 2 + 0.5, { font: kit.fonts.sign, weight: 800, size: 23, fill: "#fff", max: cols - 4, track: 0.6 });
    const d = q.getImageData(0, 0, cols, rows).data;
    g.fillStyle = "#161a2e";
    g.fillRect(0, 0, w, h);
    const p = w / cols;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const on = d[(y * cols + x) * 4 + 3] > 118;
        g.fillStyle = on ? color : "#262b45";
        g.beginPath();
        g.arc((x + 0.5) * p, (y + 0.5) * p + (h - rows * p) / 2, p * (on ? 0.44 : 0.3), 0, 7);
        g.fill();
      }
  };
  const board = lot.art(W + 0.06, 0.9, { p: [0, 3.565, 0.225] }, 215, () => {}, { lit: 1 });
  lot.art(2.3, 0.5, { p: [-1.14, 0.55, 0.03] }, 200, (g, w, h) => {
    ground(g, w, h, red);
    letter(g, "Zetamath", w / 2, h * 0.52, { font: kit.fonts.deco, size: h * 0.86, fill: "#ffe2a8", max: w - 20, shade: [4, 4, deep] });
  }, { lit: 0.6 });
  lot.art(1.9, 0.5, { p: [1.24, 0.55, 0.03] }, 200, (g, w, h) => {
    ground(g, w, h, red);
    letter(g, "and Trader", w / 2, h * 0.52, { font: kit.fonts.deco, size: h * 0.86, fill: "#ffe2a8", max: w - 16, shade: [4, 4, deep] });
  }, { lit: 0.6 });
  lot.done();

  // ---- the abacus
  const ab = new Group();
  ab.position.set(-0.02, 1.07, 0.3);
  ab.rotation.x = -0.32;
  lot.group.add(ab);
  const AW = 1.86;
  const GAP = 0.235;
  const BW = 0.074;
  {
    const q = new Build();
    for (const s of [-1, 1]) q.box(0.09, 0.86, 0.12, [s * (AW / 2), 0, 0], "#7b4a35", { bevel: 0.02, gloss: 0.25 });
    for (const y of [0, 0.79]) q.box(AW, 0.08, 0.12, [0, y, 0], "#7b4a35", { bevel: 0.02, gloss: 0.25 });
    q.box(0.36, 0.71, 0.05, [AW / 2 - 0.2, 0.08, -0.02], "#8f5a3e", { bevel: 0.008 });
    for (let r = 0; r < RODS; r++) q.cyl(0.012, 0.012, AW - 0.4, [-AW / 2 + 0.03, 0.67 - r * GAP, 0], "#e6b34d", { r: [0, 0, -Math.PI / 2], seg: 8, gloss: 0.8 });
    q.box(1.3, 0.05, 0.3, [0, -0.03, -0.1], "#5f382c", { bevel: 0.01, r: [0.32, 0, 0] });
    ab.add(q.mesh(kit.skin));
  }
  const tones = ["#d8432f", "#ffbe3d", "#2f8a8c"];
  const beads: Mesh[][] = [];
  for (let r = 0; r < RODS; r++) {
    const g = new Build().turn([[0.014, -0.034], [0.06, -0.026], [0.098, 0], [0.06, 0.026], [0.014, 0.034]], [0, 0, 0], tones[r], { r: [0, 0, Math.PI / 2], seg: 18, gloss: 0.55 }).geometry();
    beads.push(Array.from({ length: BEADS }, () => {
      const m = new Mesh(g, kit.skin);
      m.castShadow = true;
      m.position.y = 0.67 - r * GAP;
      ab.add(m);
      return m;
    }));
    // each bead has its own slice of the rod to press
    for (let i = 0; i <= BEADS; i++) target(ab, 0.13, GAP * 0.98, 0.2, [0, 0.67 - r * GAP, 0.02], "bead", r * 10 + i);
  }
  const hits = ab.children.filter((c) => c.userData.key === "bead");
  const L0 = -AW / 2 + 0.05;
  const R0 = AW / 2 - 0.42;
  /** Beads slid to the left are counted. */
  const home = (d: number, i: number) => (i < d ? L0 + BW * (i + 0.6) : R0 - BW * (BEADS - 1 - i + 0.6));
  const digits = [0, 0, 0];
  const count = lot.art(0.32, 0.68, { p: [AW / 2 - 0.2, 0.43, 0.012] }, 250, () => {}, { into: ab, lit: 0.55 });

  let sum = { a: 7, op: "×", b: 8, ans: 56 };
  let right = 0;
  let flash = 0;
  const jobs = clockwork();
  const next = () => {
    // the ranges people practise with: two digits, answers under a thousand
    const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
    const k = right < 1 ? 0 : Math.floor(Math.random() * 4);
    if (k === 0) {
      const [a, q] = [r(3, 12), r(3, 12)];
      sum = { a, op: "×", b: q, ans: a * q };
    } else if (k === 1) {
      const [a, q] = [r(12, 99), r(12, 99)];
      sum = { a, op: "+", b: q, ans: a + q };
    } else if (k === 2) {
      const [a, q] = [r(12, 99), r(12, 99)];
      sum = { a: a + q, op: "−", b: q, ans: a };
    } else {
      const [a, q] = [r(3, 12), r(3, 12)];
      sum = { a: a * q, op: "÷", b: q, ans: a };
    }
  };
  const value = () => digits[0] * 100 + digits[1] * 10 + digits[2];
  const show = () => {
    board.redraw((g, w, h) => dots(g, w, h, flash > 0 ? `${sum.a} ${sum.op} ${sum.b} = ${sum.ans}` : `${sum.a} ${sum.op} ${sum.b} = ?`, flash > 0 ? "#8ff0a0" : "#ffb43a"));
    count.redraw((g, w, h) => {
      box(g, 0, 0, w, h, 6, "#fff1d2");
      digits.forEach((d, i) => letter(g, String(d), w / 2, h * (0.19 + i * 0.345), { font: kit.fonts.sign, weight: 900, size: 58, fill: "#7a2834" }));
    });
  };
  const say = (text?: string) => o.say("trading", { step: flash > 0 ? "right" : "ask", n: right, text: text ?? `${sum.a} ${sum.op} ${sum.b}` });
  function check() {
    if (value() !== sum.ans || flash > 0) return;
    right++;
    flash = 1;
    o.sound.knock(880, 0.6, 0.2);
    jobs.run(0.01, () => {}, { wait: 0.12, end: () => o.sound.knock(1174, 0.6, 0.3) });
    jobs.run(0.01, () => {}, {
      wait: 1.25,
      end() {
        flash = 0;
        next();
        digits.fill(0);
        show();
        say();
      },
    });
    show();
    say(`${sum.a} ${sum.op} ${sum.b} is ${sum.ans}. Right.`);
  }
  function set(v: number) {
    const s = String(clamp(Math.round(v), 0, 999)).padStart(3, "0");
    for (let i = 0; i < 3; i++) digits[i] = Number(s[i]);
    show();
  }
  const placeHits = () => hits.forEach((h) => {
    const [r, i] = [Math.floor(h.userData.n / 10), h.userData.n % 10];
    const m = beads[r][i];
    if (m) h.position.x = m.position.x;
    else h.position.x = (L0 + R0) / 2 + 0.02 + (digits[r] - BEADS / 2) * BW * 0.5;
    h.userData.off = !m;
  });
  beads.forEach((row, r) => row.forEach((m, i) => (m.position.x = home(digits[r], i))));
  placeHits();
  show();
  return {
    id: "trading",
    stop: { id: "trading", at: [-4.55 + 0.4, 2.12, -61.9], w: 5.7, h: 4.35, yaw: 78, pitch: 5, slim: { at: [-4.55 + 0.4, 2.1, -61.95], w: 4.6, h: 4.2, yaw: 80, pitch: 7 } },
    hits,
    tap(k, id) {
      if (k !== "bead" || flash > 0) return;
      const [r, i] = [Math.floor(id / 10), id % 10];
      // press a bead and it, and all before it, slide over
      digits[r] = i < digits[r] ? i : i + 1;
      o.sound.knock(900 - r * 120, 0.5, 0.05);
      show();
      say(String(value()));
      check();
    },
    act(w, v) {
      if (flash > 0) return;
      if (w === "type") {
        set(v);
        check();
      } else if (w === "skip") {
        next();
        digits.fill(0);
        show();
        say();
      }
    },
    arrive: () => say(),
    step(dt) {
      let live = jobs.step(dt);
      let any = false;
      beads.forEach((row, r) => row.forEach((m, i) => {
        const to = home(digits[r], i);
        if (Math.abs(m.position.x - to) < 1e-4) return;
        m.position.x = o.reduced || Math.abs(m.position.x - to) < 6e-4 ? to : damp(m.position.x, to, 17, dt);
        any = true;
      }));
      if (any) placeHits();
      live = live || any;
      return live;
    },
  };
}

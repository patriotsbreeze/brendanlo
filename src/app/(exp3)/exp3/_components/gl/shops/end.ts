import { Group } from "three";
import { letter } from "../art";
import { Build } from "../build";
import { Lot } from "../lot";
import { C, mix } from "../palette";
import { target, type Shop, type Tools } from "../shop";

/* The end of the block is a way down to the subway, on an island where the
 * street meets the avenue. The lines on its sign are the other versions of
 * this site, and a train goes over now and then. */

const LINES = ["#e2592f", "#f2b632", "#2f8f6a", "#2f6fb0", "#8a5aa8", "#c2413a", "#d98a2f", "#5a8f3c", "#33507e", "#b5487a"];

export function end(o: Tools): Shop {
  const { kit, pack } = o;
  const lot = new Lot(kit, 0, -93, 13);
  const b = lot.b;
  const green = "#1f5f4c";
  // ---- the island
  b.box(8.4, 0.17, 6.6, [0, 0, -2.3], C.slab, { bevel: 0.05, top: mix(C.slab, C.kerb, 0.4) });
  b.box(8.5, 0.13, 6.7, [0, 0, -2.3], C.kerb, { bevel: 0.04 });
  const X = 2.05;
  const T = 0.17;
  // the stairs, going down away from you, tiled walls either side
  b.quad([-X, T + 0.012, 0], [X, T + 0.012, 0], [X, T + 0.012, -4.6], [-X, T + 0.012, -4.6], "#2a2440", { sky: 0.1 });
  b.quad([-X, T, -4.6], [X, T, -4.6], [X, 1.42, -4.6], [-X, 1.42, -4.6], "#f1e2c2", { pat: "tile", sky: 0.2, glow: 0.62 });
  for (let i = 0; i < 5; i++) b.quad([-X, T + 0.014 + i * 0.001, -0.25 - i * 0.62], [X, T + 0.014 + i * 0.001, -0.25 - i * 0.62], [X, T + 0.014 + i * 0.001, -0.36 - i * 0.62], [-X, T + 0.014 + i * 0.001, -0.36 - i * 0.62], "#f2b632", { glow: 0.5 - i * 0.08 });
  lot.art(3.5, 0.5, { p: [0, 1.08, -4.58] }, 170, (g, w, h) => {
    // a mosaic name, the way stations have them
    const s = 6;
    const c = document.createElement("canvas");
    c.width = Math.round(w / s);
    c.height = Math.round(h / s);
    const q = c.getContext("2d", { willReadFrequently: true })!;
    q.fillStyle = "#1f5f4c";
    q.fillRect(0, 0, c.width, c.height);
    q.fillStyle = "#e6b34d";
    q.fillRect(1, 1, c.width - 2, 1);
    q.fillRect(1, c.height - 2, c.width - 2, 1);
    letter(q, pack.name, c.width / 2, c.height / 2, { font: kit.fonts.deco, size: 11, fill: "#fff1d2", max: c.width - 8 });
    const d = q.getImageData(0, 0, c.width, c.height).data;
    g.fillStyle = "#c9b48f";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4;
        const k = 0.88 + (((x * 31 + y * 17) % 13) / 13) * 0.24;
        g.fillStyle = `rgb(${d[i] * k},${d[i + 1] * k},${d[i + 2] * k})`;
        g.fillRect(x * s + 0.5, y * s + 0.5, s - 1, s - 1);
      }
  }, { lit: 0.8 });
  // ---- iron round it: posts, rails, scrolls
  const bar = { gloss: 0.4 };
  const fence = (ax: number, az: number, bx: number, bz: number) => {
    const l = Math.hypot(bx - ax, bz - az);
    const n = Math.max(2, Math.round(l / 0.16));
    for (const y of [T + 0.12, T + 0.94, T + 1.08]) b.tube([[ax, y, az], [bx, y, bz]], y > 1.2 ? 0.032 : 0.02, green, { seg: 6, ...bar });
    for (let i = 0; i <= n; i++) {
      const [x, z] = [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n];
      b.box(0.022, 0.82, 0.022, [x, T + 0.12, z], green, { bevel: 0, ...bar });
      if (i < n) b.ball(0.03, [x + (bx - ax) / n / 2, T + 1.01, z + (bz - az) / n / 2], "#e6b34d", { seg: 6, gloss: 0.6 });
    }
  };
  fence(-X - 0.12, 0.1, -X - 0.12, -4.7);
  fence(X + 0.12, 0.1, X + 0.12, -4.7);
  for (const s of [-1, 1]) {
    const x = s * (X + 0.12);
    // the posts with the green globes that mean it is open
    b.turn([[0.2, 0], [0.2, 0.12], [0.13, 0.2], [0.13, 0.42], [0.16, 0.48], [0.08, 0.6], [0.06, 3.72], [0.12, 3.79], [0.13, 3.87], [0.06, 3.91]], [x, T, 0.16], green, { seg: 14, gloss: 0.45 });
    for (const y of [1.15, 2.05]) b.turn([[0.06, 0], [0.1, 0.03], [0.06, 0.07]], [x, T + y, 0.16], "#e6b34d", { seg: 14, gloss: 0.7 });
    b.ball(0.27, [x, T + 4.14, 0.16], "#54c98a", { seg: 22, glow: 0.94, gloss: 0.6 });
    b.turn([[0.275, -0.02], [0.285, 0], [0.275, 0.02]], [x, T + 4.14, 0.16], green, { seg: 22, gloss: 0.5 });
    b.turn([[0.08, 0], [0.05, 0.05], [0, 0.09]], [x, T + 4.4, 0.16], green, { seg: 12, gloss: 0.5 });
    lot.bulb([x, T + 4.14, 0.3], 0.01, "#6fe0a4", { halo: 2.0, bright: 0.42 });
    lot.glow([x, 3.9, 1.0], "#7fe0a6", 1.1, 1.9);
  }
  lot.glow([0, 1.6, -3.4], "#ffd9a0", 1.5, 1.9);
  // ---- the sign across the top
  b.box(4.5, 1.36, 0.16, [0, 2.36, 0.16], "#15161f", { bevel: 0.03, gloss: 0.4 });
  b.box(4.5, 0.07, 0.18, [0, 3.72, 0.16], "#e6b34d", { bevel: 0.02, gloss: 0.7 });
  const n = pack.versions.length;
  const at = (i: number) => (i - (n - 1) / 2) * Math.min(0.6, 4.2 / n);
  lot.art(4.38, 1.24, { p: [0, 3.04, 0.246] }, 230, (g, w, h) => {
    g.fillStyle = "#1a1b26";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f4efe2";
    g.fillRect(0, 14, w, 5);
    letter(g, pack.name, 30, h * 0.33, { font: kit.fonts.sign, weight: 800, size: 88, fill: "#f7f1e2", align: "left" });
    const px = w / 4.38;
    pack.versions.forEach((v, i) => {
      const x = w / 2 + at(i) * px;
      g.fillStyle = LINES[i % LINES.length];
      g.beginPath();
      g.arc(x, h * 0.74, 50, 0, 7);
      g.fill();
      letter(g, v.short, x, h * 0.745, { font: kit.fonts.sign, weight: 900, size: v.short.length > 2 ? 34 : 64, fill: LINES[i % LINES.length] === "#f2b632" ? "#1a1b26" : "#fff8ea" });
    });
  }, { lit: 0.82 });
  // a paper box, a bin, and a map in a frame
  b.put({ p: [-3.25, T, 0.1], r: [0, 0.25, 0] }, () => {
    b.box(0.52, 0.66, 0.46, [0, 0.34, 0], "#2f6fb0", { bevel: 0.03, gloss: 0.4 });
    b.box(0.4, 0.34, 0.02, [0, 0.58, 0.235], "#f6ecd8", { bevel: 0.006 });
    b.box(0.34, 0.08, 0.02, [0, 0.8, 0.247], "#2b2f45", { bevel: 0 });
    for (const x of [-0.2, 0.2]) b.box(0.05, 0.36, 0.3, [x, 0, 0], "#24406a", { bevel: 0.01 });
  });
  b.put({ p: [3.2, T, -0.1] }, () => {
    b.cyl(0.24, 0.28, 0.82, [0, 0, 0], green, { seg: 16, gloss: 0.4 });
    for (let i = 0; i < 16; i++) b.box(0.02, 0.7, 0.02, [Math.sin(i * 0.3927) * 0.275, 0.06, Math.cos(i * 0.3927) * 0.275], mix(green, "#ffffff", 0.18), { bevel: 0 });
    b.turn([[0.29, 0], [0.3, 0.04], [0.22, 0.05]], [0, 0.82, 0], green, { seg: 16, gloss: 0.5 });
  });
  lot.done();
  const plate = new Group();
  plate.position.set(0, 3.04 - 1.24 * 0.245, 0.27);
  lot.group.add(plate);
  const hits = pack.versions.map((_, i) => target(plate, Math.min(0.58, 4.2 / n), 0.56, 0.08, [at(i), 0, 0], "line", i));

  // ---- the train
  const train = new Group();
  {
    const q = new Build();
    for (let c = 0; c < 4; c++) {
      const x = c * 13.4;
      q.box(13, 2.7, 2.7, [x, 0.5, 0], "#a9afc4", { bevel: 0.16, gloss: 0.5, pat: "steel" });
      q.box(13.02, 0.34, 2.74, [x, 0.85, 0], "#d8574f", { bevel: 0.02, gloss: 0.4 });
      q.box(12.4, 0.5, 2.3, [x, 0, 0], "#2b2438", { bevel: 0.03 });
      for (let i = 0; i < 12; i++) {
        const door = i % 4 === 1;
        q.box(door ? 0.9 : 0.74, door ? 1.7 : 0.86, 2.76, [x - 5.55 + i * 1.01, door ? 1.25 : 1.78, 0], "#ffd08a", { bevel: 0.03, glow: 0.95 });
      }
    }
    train.add(q.mesh(kit.skin, { cast: false }));
  }
  train.position.set(-90, 8.3, -105.5 + 93);
  train.visible = false;
  lot.group.add(train);
  let run = -1;
  let wait = 0.5;
  return {
    id: "end",
    stop: { id: "end", at: [0, 2.5, -92.9], w: 7.4, h: 5.1, yaw: 0, pitch: -3, slim: { at: [0, 2.2, -92.9], w: 5.6, h: 4.6, yaw: 0, pitch: -4 } },
    hits,
    tap(_, i) {
      o.go(pack.versions[i].href);
    },
    arrive() {
      wait = 0.5;
      if (o.reduced) {
        train.visible = true;
        train.position.x = -18;
      }
    },
    step(dt, _, here) {
      if (o.reduced) return false;
      if (run < 0) {
        if (!here) return false;
        wait -= dt;
        if (wait > 0) return false;
        run = 0;
        wait = 16;
        train.visible = true;
        o.sound.puff(180, 0.5, 2.4);
      }
      run += dt / 6.5;
      train.position.x = -95 + run * 145;
      if (run >= 1) {
        run = -1;
        train.visible = false;
      }
      return run >= 0;
    },
  };
}

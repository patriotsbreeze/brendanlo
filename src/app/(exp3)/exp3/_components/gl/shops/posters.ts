import { Mesh } from "three";
import { seeded } from "../../../../../_worlds/kit/motion";
import { ground, letter, wrap } from "../art";
import { Lot } from "../lot";
import { mix } from "../palette";
import { target, type Shop, type Tools } from "../shop";

/* The smaller things are posters on the boards round a building site. Tap
 * one to step up to it; its words are on the sign. */

const INKS: [string, string][] = [
  ["#f2c14b", "#2b2f5b"],
  ["#d8574f", "#fff1d2"],
  ["#2f8a8c", "#fff1d2"],
  ["#f3e0bb", "#c2413a"],
  ["#33507e", "#ffd27a"],
  ["#ee8f5a", "#2b2438"],
  ["#6f9a5a", "#fff4d8"],
  ["#ef9aa2", "#5a2440"],
];
const W = 1.98;
const H = 1.52;

export function posters(o: Tools): Shop {
  const { kit, pack } = o;
  const lot = new Lot(kit, 1, -71, 9);
  const b = lot.b;
  const rnd = seeded(71);
  const green = "#2f7a63";
  const Z = 0.9;
  // ---- the hoarding: sheets of ply painted one green, a rail, a kicker
  for (let i = 0; i < 8; i++) {
    const x = -4.1 + i * 1.17;
    b.box(1.16, 3.62, 0.05, [x, 0.06, Z - 0.05], mix(green, i % 2 ? "#1c4a4c" : "#4f9a72", rnd() * 0.35), { bevel: 0.008 });
    for (const y of [0.4, 1.9, 3.5]) for (const s of [-0.5, 0.5]) b.cyl(0.013, 0.013, 0.008, [x + s, y, Z - 0.002], "#a9b0a4", { r: [Math.PI / 2, 0, 0], seg: 7, bevel: 0 });
  }
  b.box(9.4, 0.12, 0.2, [0, 3.66, Z - 0.05], mix(green, "#ffffff", 0.18), { bevel: 0.02 });
  b.box(9.4, 0.16, 0.12, [0, 0, Z], "#e6b34d", { bevel: 0.015 });
  for (let i = 0; i < 20; i++) b.cut([[0, 0], [0.18, 0], [0.32, 0.16], [0.14, 0.16]], 0.01, [-4.65 + i * 0.47, 0, Z + 0.056], "#2b2438", { bevel: 0 });
  // lamps in cages along the top
  for (let i = 0; i < 4; i++) {
    const x = -3.45 + i * 2.3;
    b.tube([[x, 3.75, Z - 0.05], [x, 4.02, Z + 0.1], [x, 4.05, Z + 0.5]], 0.02, "#2b2438", { smooth: 5, gloss: 0.3 });
    b.turn([[0.03, 0.08], [0.08, 0.05], [0.17, -0.06], [0.18, -0.075]], [x, 4.02, Z + 0.52], "#e6b34d", { seg: 14, gloss: 0.5, r: [0.2, 0, 0] });
    lot.bulb([x, 3.97, Z + 0.53], 0.05, "#ffe0a0", { halo: 0.9, bright: 0.4 });
    if (i % 2 === 0) lot.glow([x + 1.1, 3.5, Z + 1.3], "#ffd9a0", 2.0, 2.6);
  }
  // ---- the building going up behind it
  const steel = "#b5533c";
  for (const x of [-3.9, 0, 3.9]) for (const z of [-1.2, -5]) {
    b.box(0.26, 11, 0.06, [x, 0, z + 0.12], steel, { bevel: 0 });
    b.box(0.26, 11, 0.06, [x, 0, z - 0.12], steel, { bevel: 0 });
    b.box(0.05, 11, 0.22, [x, 0, z], mix(steel, "#2b2438", 0.25), { bevel: 0 });
  }
  for (const y of [4.6, 7.8, 10.9]) {
    for (const z of [-1.2, -5]) {
      b.box(8.1, 0.07, 0.26, [0, y, z], steel, { bevel: 0 });
      b.box(8.1, 0.3, 0.06, [0, y - 0.3, z], mix(steel, "#2b2438", 0.2), { bevel: 0 });
      b.box(8.1, 0.07, 0.26, [0, y - 0.34, z], steel, { bevel: 0 });
    }
    for (const x of [-3.9, 0, 3.9]) b.box(0.2, 0.34, 3.8, [x, y - 0.32, -3.1], mix(steel, "#2b2438", 0.2), { bevel: 0 });
  }
  b.box(8, 0.12, 3.6, [0, 4.68, -3.1], "#8a7a86", { bevel: 0 });
  for (let i = 0; i < 9; i++) b.tube([[-3.6 + i * 0.4, 4.8, -1.4], [-3.6 + i * 0.4, 5.6 + rnd() * 0.3, -1.4]], 0.018, "#6a4a48", { seg: 4 });
  // a ladder, planks, netting over one bay
  for (const x of [2.2, 2.6]) b.box(0.05, 3.9, 0.06, [x, 4.6, -1], "#c98f56", { bevel: 0, r: [0.12, 0, 0] });
  for (let i = 0; i < 12; i++) b.box(0.4, 0.035, 0.035, [2.4, 4.8 + i * 0.3, -0.98 + i * 0.036], "#c98f56", { bevel: 0 });
  for (let i = 0; i < 4; i++) b.box(3.4, 0.05, 0.24, [-1.6 + rnd() * 0.3, 7.86 + i * 0.05, -1.3 + rnd() * 0.1], "#c98f56", { bevel: 0 });
  // things a site leaves on the pavement
  for (const [x, z] of [[-4.2, 1.6], [4.1, 1.5]] as const) {
    b.box(0.42, 0.04, 0.42, [x, 0, z], "#e2592f", { bevel: 0.01 });
    b.cyl(0.15, 0.035, 0.66, [x, 0.04, z], "#ee6a35", { seg: 16, gloss: 0.25, bevel: 0.004 });
    b.cyl(0.108, 0.082, 0.14, [x, 0.27, z], "#fff1d2", { seg: 16, gloss: 0.4, bevel: 0 });
  }
  lot.done();

  // ---- the posters
  const faces = pack.posters.slice(0, 8).map((p, i) => {
    const [bg, ink] = INKS[i % INKS.length];
    const x = -3.24 + (i % 4) * 2.16 + (rnd() - 0.5) * 0.06;
    const y = 2.74 - Math.floor(i / 4) * 1.66 + (rnd() - 0.5) * 0.05;
    const draw = (img: HTMLImageElement | null) => (g: CanvasRenderingContext2D, w: number, h: number) => {
      ground(g, w, h, bg, { strokes: 30, seed: i + 5 });
      const m = 16;
      const title = { font: kit.fonts.sign, weight: 900, size: 76, fill: ink, align: "left" as const };
      if (p.pic) {
        const top = h * 0.64;
        g.fillStyle = mix(bg, "#2b2438", 0.35);
        g.fillRect(m, m, w - m * 2, top - m);
        if (img) {
          // the top of the picture, as wide as the poster
          const k = (w - m * 2) / img.naturalWidth;
          const cover = Math.max(k, (top - m) / img.naturalHeight);
          const sw = (w - m * 2) / cover;
          const sh = (top - m) / cover;
          g.drawImage(img, (img.naturalWidth - sw) / 2, 0, sw, sh, m, m, w - m * 2, top - m);
        }
        letter(g, p.name, m + 6, (top + h) / 2 + 2, { ...title, max: w - m * 2 - 12 });
      } else {
        // no picture: the name is the poster
        g.font = `900 128px ${kit.fonts.sign}`;
        const lines = wrap(g, p.name, w - 60);
        lines.forEach((l, n) => letter(g, l, 26, h * 0.5 + (n - (lines.length - 1) / 2) * 118, { ...title, size: 128, max: w - 50 }));
      }
      // paste shows at a corner
      g.fillStyle = mix(bg, "#fff8e8", 0.55);
      g.beginPath();
      const s = i % 2 ? w : 0;
      g.moveTo(s, h);
      g.lineTo(s + (i % 2 ? -44 : 44), h);
      g.lineTo(s, h - 34);
      g.fill();
    };
    const a = lot.art(W, H, { p: [x, y, Z - 0.012 + (i % 3) * 0.002], r: [0, 0, (rnd() - 0.5) * 0.035] }, 310, draw(null), { lit: 0.34 });
    target(a.mesh, W, H, 0.05, [0, 0, 0.02], "poster", i);
    return { ...a, draw, x, y, src: p.pic };
  });
  let asked = false;
  /** The pictures wait until you are near. */
  const load = () => {
    if (asked) return;
    asked = true;
    for (const f of faces) {
      if (!f.src) continue;
      const img = new Image();
      img.src = f.src;
      img.decode().then(() => {
        f.redraw(f.draw(img));
        kit.stage.wake();
      }, () => {});
    }
  };
  let at = -1;
  let over = -1;
  function step(i: number) {
    at = at === i ? -1 : i;
    const f = faces[at];
    if (f) o.zoom({ id: "posters", at: [7 - Z, f.y + 0.15, -71 + f.x], w: 2.5, h: 1.95, yaw: -90 });
    else o.zoom(null);
    o.sound.puff(1200, 0.4, 0.05);
    o.say("posters", { step: at < 0 ? "all" : "one", n: at, text: at < 0 ? "Eight posters. Tap one." : pack.posters[at].name });
  }
  return {
    id: "posters",
    stop: { id: "posters", at: [7 - 0.9, 2.12, -71], w: 8.9, h: 4.3, yaw: -84, pitch: 2, slim: { at: [7 - 0.9, 1.92, -71], w: 8.9, h: 3.9, yaw: -88, pitch: 1 } },
    hits: faces.map((f) => (f.mesh as Mesh).children[0]),
    tap: (_, i) => step(i),
    hover(k, i) {
      over = k ? i : -1;
    },
    act(w, i) {
      if (w === "show") {
        at = -1;
        step(i);
      }
      if (w === "back" && at >= 0) step(at);
    },
    arrive() {
      load();
      o.say("posters", { step: "all", n: -1 });
    },
    leave() {
      if (at < 0) return;
      at = -1;
      o.zoom(null);
      o.say("posters", { step: "all", n: -1 });
    },
    step() {
      load();
      let live = false;
      faces.forEach((f, i) => {
        const z = Z - 0.012 + (i % 3) * 0.002 + (over === i && at < 0 ? 0.07 : 0);
        if (Math.abs(f.mesh.position.z - z) > 1e-3) {
          f.mesh.position.z += (z - f.mesh.position.z) * 0.3;
          live = true;
        }
      });
      return live;
    },
  };
}

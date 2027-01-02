import { ground, letter, wrap } from "../art";
import { tenement } from "../facade";
import { Lot } from "../lot";
import { mix } from "../palette";
import { clockwork, target, type Shop, type Tools } from "../shop";

/* My takes are what is on at the pictures: one at a time on the marquee, in
 * the plastic letters somebody has to climb up and change. */

export function takes(o: Tools): Shop {
  const { kit, pack } = o;
  const lot = new Lot(kit, -1, -80, 10);
  const b = lot.b;
  const wine = "#8c2f45";
  const gold = "#e6b34d";
  const cream = "#f6e6c4";
  tenement(lot, { color: "#c98a62", trim: "#f2dcae", seed: 80, head: "arch", from: 6.6, fire: false, floors: 3, corn: wine, lit: 0.4 });
  b.quad([-4.5, 0, 0], [4.5, 0, 0], [4.5, 6.6, 0], [-4.5, 6.6, 0], wine, { pat: "tile" });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(0.2, 6.5, 0.16 + i * 0.05, [s * (4.35 - i * 0.24), 0, 0.02], i === 1 ? gold : mix(wine, "#2b1430", 0.3), { bevel: 0.03, gloss: i === 1 ? 0.6 : 0.2 });
  b.box(9.1, 0.24, 0.4, [0, 6.42, 0.1], gold, { bevel: 0.05, gloss: 0.5 });

  // ---- the way in: doors with round windows, a ticket booth in the middle
  b.quad([-3.5, 0, 0.03], [3.5, 0, 0.03], [3.5, 2.75, 0.03], [-3.5, 2.75, 0.03], "#5a2036", { sky: 0.3 });
  for (const x of [-2.45, -1.45, 1.45, 2.45]) {
    b.box(0.92, 2.45, 0.08, [x, 0.02, 0.05], "#b8483f", { bevel: 0.02, gloss: 0.4 });
    b.cyl(0.27, 0.27, 0.05, [x, 1.62, 0.09], gold, { r: [Math.PI / 2, 0, 0], seg: 26, gloss: 0.7 });
    b.cyl(0.215, 0.215, 0.06, [x, 1.62, 0.09], "#ffc67c", { r: [Math.PI / 2, 0, 0], seg: 26, glow: 0.9, gloss: 0.4 });
    b.box(0.5, 0.07, 0.05, [x, 0.98, 0.12], gold, { bevel: 0.015, gloss: 0.8 });
    b.box(0.86, 0.26, 0.02, [x, 0.08, 0.1], gold, { bevel: 0.008, gloss: 0.7 });
  }
  b.put({ p: [0, 0, 0.55] }, () => {
    b.turn([[0.62, 0], [0.62, 0.12], [0.56, 0.16], [0.56, 0.92], [0.64, 0.98], [0.64, 1.04], [0.5, 1.06]], [0, 0, 0], wine, { seg: 8, gloss: 0.3 });
    b.turn([[0.5, 1.05], [0.5, 2.1]], [0, 0, 0], "#ffcf8c", { seg: 8, glow: 0.78, gloss: 0.6 });
    for (let i = 0; i < 8; i++) b.box(0.05, 1.08, 0.05, [Math.sin((i * Math.PI) / 4) * 0.52, 1.04, Math.cos((i * Math.PI) / 4) * 0.52], gold, { bevel: 0.01, gloss: 0.7 });
    b.turn([[0.66, 2.1], [0.68, 2.18], [0.6, 2.26], [0.36, 2.44], [0.1, 2.56], [0, 2.58]], [0, 0, 0], wine, { seg: 8, gloss: 0.3 });
    // whoever sells the tickets has gone to look at the sunset: a lamp and a roll
    b.turn([[0.09, 0], [0.09, 0.05]], [0.14, 1.08, 0.2], "#ee7f56", { seg: 14, glow: 0.4 });
    b.turn([[0.03, 0], [0.03, 0.2], [0.13, 0.2], [0.07, 0.34]], [-0.13, 1.08, 0.12], "#2f8a8c", { seg: 14, glow: 0.35 });
  });
  // a runner out to the kerb
  b.quad([-0.95, 0.012, 3.1], [0.95, 0.012, 3.1], [0.95, 0.012, 0], [-0.95, 0.012, 0], "#a8323f", {});
  for (const s of [-1, 1]) b.quad([s * 0.88 - 0.03, 0.014, 3.1], [s * 0.88 + 0.03, 0.014, 3.1], [s * 0.88 + 0.03, 0.014, 0], [s * 0.88 - 0.03, 0.014, 0], gold, {});
  // cases for what is on
  for (const s of [-1, 1]) {
    b.box(0.72, 1.5, 0.09, [s * 3.5, 0.75, 0.06], gold, { bevel: 0.02, gloss: 0.6 });
    lot.art(0.58, 1.34, { p: [s * 3.5, 1.5, 0.165] }, 220, (g, w, h) => {
      ground(g, w, h, s < 0 ? "#2f6f86" : "#ffbe3d");
      if (s < 0) {
        g.fillStyle = "#ffd58a";
        g.beginPath();
        g.arc(w / 2, h * 0.58, 40, 0, 7);
        g.fill();
        g.fillStyle = "#1d3a58";
        for (let i = 0; i < 6; i++) g.fillRect(i * 22 - 2, h * (0.46 + ((i * 37) % 23) / 100) + (Math.abs(i - 2.5) < 1 ? 60 : 0), 21, h);
      } else {
        g.fillStyle = "#8c2f45";
        g.beginPath();
        g.ellipse(w / 2, h * 0.42, 40, 52, 0, 0, 7);
        g.fill();
        g.fillRect(w / 2 - 13, h * 0.5, 26, 90);
        letter(g, "?", w / 2, h * 0.41, { font: kit.fonts.fat, size: 66, fill: "#ffbe3d" });
      }
    }, { lit: 0.55 });
  }

  // ---- the marquee
  const W = 8.1;
  const Y = 2.95;
  const H = 2.3;
  const OUT = 1.9;
  b.box(W, H + 0.3, OUT, [0, Y, OUT / 2], wine, { bevel: 0.05, gloss: 0.25 });
  for (const y of [Y - 0.04, Y + H + 0.14]) b.box(W + 0.22, 0.2, OUT + 0.12, [0, y, OUT / 2], gold, { bevel: 0.05, gloss: 0.6 });
  // lit underneath, in rows of bulbs
  b.quad([-W / 2 + 0.1, Y - 0.05, 0.1], [W / 2 - 0.1, Y - 0.05, 0.1], [W / 2 - 0.1, Y - 0.05, OUT - 0.05], [-W / 2 + 0.1, Y - 0.05, OUT - 0.05], "#ffcf86", { glow: 0.55, sky: 0.2 });
  for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) lot.bulb([-3.7 + i * 0.57, Y - 0.1, 0.4 + j * 0.6], 0.045, "#ffe2a6", { halo: 0.5, bright: 0.2 });
  // and round the edge
  const edge = 27;
  for (let i = 0; i <= edge; i++) for (const y of [Y + 0.055, Y + H + 0.24]) lot.bulb([-W / 2 + (i / edge) * W, y, OUT + 0.07], 0.047, i % 2 ? "#ffe2a6" : "#ff9a6a", { halo: 0.42, bright: 0.22 });
  for (const s of [-1, 1]) for (let i = 1; i < 8; i++) lot.bulb([s * (W / 2 + 0.03), Y + 0.06 + (i / 8) * (H + 0.18), OUT + 0.05], 0.047, i % 2 ? "#ff9a6a" : "#ffe2a6", { halo: 0.42, bright: 0.22 });
  // the name over it
  b.box(4.5, 1.12, 0.3, [0, Y + H + 0.34, OUT - 0.35], wine, { bevel: 0.08, gloss: 0.3 });
  b.box(4.7, 0.12, 0.4, [0, Y + H + 1.44, OUT - 0.35], gold, { bevel: 0.03, gloss: 0.6 });
  lot.art(4.3, 1.0, { p: [0, Y + H + 0.9, OUT - 0.19] }, 220, (g, w, h) => {
    ground(g, w, h, wine);
    letter(g, "My takes", w / 2, h * 0.52, { font: kit.fonts.deco, size: h * 0.98, fill: "#ffdf96", shade: [6, 6, "#4a1428"], max: w - 60 });
  }, { lit: 0.85 });
  for (let i = 0; i <= 14; i++) lot.bulb([-2.2 + (i / 14) * 4.4, Y + H + 1.58, OUT - 0.33], 0.05, "#ffe2a6", { halo: 0.46, bright: 0.24 });
  const BW = W - 0.3;
  const BH = H - 0.06;
  let at = 0;
  let gone = 0; // how many letters are down
  const text = (n: number) => pack.takes[n] ?? "";
  const board = lot.art(BW, BH, { p: [0, Y + 0.15 + H / 2, OUT + 0.012] }, 131, () => {}, { lit: 0.97 });
  const draw = () =>
    board.redraw((g, w, h) => {
      g.fillStyle = cream;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        // the tubes behind the plastic
        g.fillStyle = i % 2 ? "rgba(255,190,100,0.16)" : "rgba(255,255,255,0.35)";
        g.fillRect(0, (i * h) / 6, w, h / 6);
      }
      const t = text(at);
      let size = 74;
      let lines: string[] = [];
      for (; size > 40; size -= 2) {
        g.font = `800 ${size}px ${kit.fonts.sign}`;
        g.letterSpacing = "2px";
        lines = wrap(g, t, w - 70);
        if (lines.length * size * 1.13 < h - 20) break;
      }
      const lh = size * 1.13;
      const y0 = h / 2 - ((lines.length - 1) * lh) / 2;
      g.textBaseline = "alphabetic";
      g.textAlign = "left";
      let n = 0;
      lines.forEach((l, i) => {
        const y = y0 + i * lh;
        // the rail each line hangs on
        g.fillStyle = "rgba(140,90,60,0.35)";
        g.fillRect(16, y + size * 0.42, w - 32, 3);
        let x = (w - g.measureText(l).width) / 2;
        for (const c of l) {
          n++;
          const wide = g.measureText(c).width;
          // changed letters go up in no particular order
          if (((n * 37) % 100) / 100 >= gone) {
            g.fillStyle = c === ">" || c === "-" ? "#b5342f" : "#2a1c33";
            g.save();
            g.translate(x + wide / 2, y + size * 0.35);
            g.rotate((((n * 53) % 7) - 3) * 0.004);
            g.fillText(c, -wide / 2, 0);
            g.restore();
          }
          x += wide;
        }
      });
      g.letterSpacing = "0px";
    });
  draw();
  lot.glow([0, 2.6, 2.1], "#ffd08c", 2.4, 2.4);
  lot.glow([-2.4, 3.2, 3.4], "#ffd9a0", 1.3, 2.4);
  lot.glow([2.4, 3.2, 3.4], "#ffd9a0", 1.3, 2.4);
  lot.done();
  target(lot.group, W, H + 0.3, 0.2, [0, Y + H / 2 + 0.15, OUT], "board");
  const hit = lot.group.children[lot.group.children.length - 1];

  const jobs = clockwork();
  const say = () => o.say("takes", { n: at, step: "on", text: text(at) });
  function turn(to: number) {
    const n = pack.takes.length;
    const next = ((to % n) + n) % n;
    if (next === at) return;
    jobs.clear();
    if (o.reduced) {
      at = next;
      gone = 0;
      draw();
      return say();
    }
    const was = gone;
    let click = 0;
    const tick = (k: number) => {
      if (k - click > 0.16) {
        click = k;
        o.sound.puff(3200, 0.35, 0.02);
      }
    };
    jobs.run(0.32, (k) => {
      gone = was + (1 - was) * k;
      tick(k);
      draw();
    }, {
      end() {
        at = next;
        click = 0;
        jobs.run(0.5, (k) => {
          gone = 1 - k;
          tick(k);
          draw();
        });
      },
    });
    o.say("takes", { n: next, step: "on", text: text(next) });
  }
  return {
    id: "takes",
    stop: { id: "takes", at: [-7 + 1.6, 3.42, -80], w: 9.0, h: 6.6, yaw: 84, pitch: -7, slim: { at: [-7 + 1.9, 3.75, -80], w: 8.4, h: 5.2, yaw: 88, pitch: -6 } },
    hits: [hit],
    tap: () => turn(at + 1),
    act(w, n) {
      if (w === "next") turn(at + 1);
      if (w === "last") turn(at - 1);
      if (w === "take") turn(n);
    },
    arrive: say,
    step: (dt) => jobs.step(dt),
  };
}

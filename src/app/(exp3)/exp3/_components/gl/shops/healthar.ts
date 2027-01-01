import { Group, Mesh, RingGeometry, Vector4 } from "three";
import { seeded } from "../../../../../_worlds/kit/motion";
import { box, ground, letter, phoneTop, wrap } from "../art";
import { dress } from "../build";
import { tenement, wall } from "../facade";
import { Lot } from "../lot";
import { C, mix } from "../palette";
import { shared } from "../paint";
import { target, type Draw, type Shop, type Tools } from "../shop";
import { PUSH, torso } from "../torso";

/* HealthAR is the pharmacy. The training torso in its window can be pushed
 * on; the green cross keeps the beat you have to push to, 110 a minute, and
 * the phone says how close you are. */

const BEAT = 60 / 110;
/** The cross has a lamp of its own, so it can beat. */
export const CROSS = 11;
export const RING = 12;

export async function healthar(o: Tools): Promise<Shop> {
  const { kit } = o;
  const lot = new Lot(kit, -1, -26, 4);
  const b = lot.b;
  const rnd = seeded(26);
  tenement(lot, { color: "#c17f59", trim: "#f3dcb4", seed: 12, head: "hood", from: 4.35, fire: false, corn: "#2f7f86", lit: 0.5, tower: true });

  // ---- a tiled front with a wide window and a glazed door
  const tile = "#2f8a8c";
  const cream = "#f3deb6";
  const WX = -0.75;
  const WW = 5.5;
  const WY = 0.78;
  const WH = 2.35;
  wall(b, -4.5, 4.5, 0, 4.35, 0, [{ x: WX, y: WY, w: WW, h: WH }, { x: 3.0, y: 0.02, w: 1.25, h: 3.1 }], tile, { pat: "tile", depth: 0.2 });
  b.box(9, 0.3, 0.1, [0, 0, 0.03], "#1c4f5c", { bevel: 0.02, gloss: 0.4 });
  // a moulding round the window
  const edge = 0.11;
  b.box(WW + edge * 2, edge, 0.16, [WX, WY - edge, 0.03], cream, { bevel: 0.025, gloss: 0.3 });
  b.box(WW + edge * 2, edge, 0.16, [WX, WY + WH, 0.03], cream, { bevel: 0.025, gloss: 0.3 });
  for (const s of [-1, 1]) b.box(edge, WH, 0.16, [WX + (s * (WW + edge)) / 2, WY, 0.03], cream, { bevel: 0.025, gloss: 0.3 });
  // the room behind it, papered in warm stripes
  const D = -1.75;
  const [l, r] = [WX - WW / 2, WX + WW / 2];
  const warm = { sky: 0.1 };
  const n = 22;
  for (let i = 0; i < n; i++) {
    const x0 = l + (i * WW) / n;
    b.quad([x0, WY, D], [x0 + WW / n, WY, D], [x0 + WW / n, WY + WH, D], [x0, WY + WH, D], i % 2 ? "#f0b878" : "#f7cd92", { ...warm, glow: 0.62 });
  }
  b.quad([l, WY, 0], [l, WY, D], [l, WY + WH, D], [l, WY + WH, 0], "#e0a468", { ...warm, glow: 0.45 });
  b.quad([r, WY, D], [r, WY, 0], [r, WY + WH, 0], [r, WY + WH, D], "#e0a468", { ...warm, glow: 0.45 });
  b.quad([l, WY + WH, 0], [l, WY + WH, D], [r, WY + WH, D], [r, WY + WH, 0], "#c98b58", { ...warm, glow: 0.35 });
  b.quad([l, WY, 0.0], [r, WY, 0.0], [r, WY, D], [l, WY, D], "#8a5340", { ...warm, glow: 0.2, pat: "boards" });
  // shelves of bottles
  const hues = ["#c8382b", "#2f8a8c", "#ffbe3d", "#5a7f4a", "#e88a4c", "#6a4a8a", "#fff0d0"];
  for (const y of [WY + 1.32, WY + 1.83]) {
    b.box(WW - 0.2, 0.045, 0.3, [WX, y - 0.045, D + 0.17], "#9a5f3c", { bevel: 0.006, glow: 0.35, sky: 0.15 });
    for (let x = l + 0.24; x < r - 0.2; ) {
      const c = hues[Math.floor(rnd() * hues.length)];
      const g = { glow: 0.4 + rnd() * 0.2, sky: 0.15, gloss: 0.6 };
      const kind = rnd();
      const h = 0.18 + rnd() * 0.16;
      if (kind < 0.4) {
        b.turn([[0.05, 0], [0.058, 0.015], [0.058, h * 0.62], [0.022, h * 0.8], [0.022, h * 0.95], [0.03, h * 0.96], [0.03, h]], [x, y, D + 0.18], c, { ...g, seg: 10 });
        x += 0.14;
      } else if (kind < 0.75) {
        b.cyl(0.06, 0.06, h * 0.7, [x, y, D + 0.18], c, { ...g, seg: 10 });
        b.cyl(0.05, 0.05, 0.035, [x, y + h * 0.7, D + 0.18], "#fff0d0", { ...g, seg: 10 });
        b.cyl(0.0612, 0.0612, h * 0.3, [x, y + h * 0.18, D + 0.18], "#fff0d0", { ...g, seg: 10, bevel: 0 });
        x += 0.15;
      } else {
        b.box(0.16, h * 0.8, 0.1, [x + 0.02, y, D + 0.18], c, { ...g, bevel: 0.006 });
        b.box(0.1, h * 0.2, 0.01, [x + 0.02, y + h * 0.35, D + 0.236], "#fff0d0", { ...g, bevel: 0 });
        x += 0.2;
      }
    }
  }
  // the two big show globes every old pharmacy has
  for (const [x, c] of [[l + 0.42, "#e2483a"], [r - 0.42, "#3fae76"]] as const) {
    b.turn([[0.13, 0], [0.14, 0.02], [0.05, 0.07], [0.045, 0.1]], [x, WY, -0.42], "#d9a84e", { seg: 18, gloss: 0.8 });
    b.turn([[0.04, 0.1], [0.17, 0.2], [0.21, 0.34], [0.18, 0.49], [0.07, 0.6], [0.05, 0.74], [0.075, 0.78]], [x, WY, -0.42], c, { seg: 20, gloss: 0.9, glow: 0.6, sky: 0.5 });
    b.turn([[0.05, 0.78], [0.08, 0.82], [0.03, 0.9], [0.02, 1.0], [0, 1.02]], [x, WY, -0.42], "#d9a84e", { seg: 14, gloss: 0.8 });
  }
  // the padded table the torso lies on
  b.box(3.35, 0.16, 1.02, [WX + 0.02, WY + 0.02, -0.72], "#7b4a35", { bevel: 0.03, sky: 0.5 });
  b.put({ p: [WX, WY + 0.2, -0.72], r: [0.5, 0, 0] }, () => {
    b.box(3.2, 0.14, 1.02, [0.02, 0.02, 0], "#d8574f", { bevel: 0.05, sky: 0.7, gloss: 0.25, top: "#e8746a" });
    for (let i = 0; i < 5; i++) b.box(0.02, 0.012, 1.0, [-1.2 + i * 0.6, 0.158, 0], "#b23f3c", { bevel: 0, sky: 0.7 });
  });
  b.box(0.62, 0.3, 0.5, [WX, WY + 0.05, -1.02], "#7b4a35", { bevel: 0.02, sky: 0.3 });

  // the door
  b.box(1.25, 3.1, 0.06, [3.0, 0.02, -0.16], "#1c4f5c", { bevel: 0.01 });
  b.box(0.86, 1.75, 0.03, [3.0, 0.92, -0.115], "#ffc983", { bevel: 0.01, glow: 0.8, gloss: 0.5 });
  b.box(0.86, 0.5, 0.03, [3.0, 0.24, -0.115], mix("#1c4f5c", "#ffffff", 0.12), { bevel: 0.02 });
  b.tube([[3.36, 1.1, -0.08], [3.36, 1.12, -0.03], [3.36, 1.5, -0.03], [3.36, 1.52, -0.08]], 0.016, "#e8b45a", { gloss: 0.8 });
  b.box(1.4, 0.05, 0.5, [3.0, -0.005, 0.2], "#a8939a", { bevel: 0.015 });
  lot.art(0.62, 0.26, { p: [3.0, 1.95, -0.09] }, 300, (g, w, h) => {
    box(g, 2, 2, w - 4, h - 4, 10, "#fff0d0", "#c8382b", 6);
    letter(g, "Come in", w / 2, h / 2, { font: kit.fonts.hand, size: 58, fill: "#1c4f5c" });
  }, { lit: 0.62 });

  // the shop's name in thick tiled letters
  b.box(6.5, 0.86, 0.12, [-0.9, 3.42, 0.03], cream, { bevel: 0.03, gloss: 0.3 });
  lot.art(6.26, 0.7, { p: [-0.9, 3.85, 0.098] }, 150, (g, w, h) => {
    ground(g, w, h, "#1c4f5c");
    letter(g, "HealthAR", w / 2, h * 0.52, { font: kit.fonts.sign, weight: 900, size: h * 1.0, fill: "#fdeecb", shade: [6, 6, "#c8382b"], inline: "#2f8a8c", wide: 1.22, track: 4 });
  }, { lit: 0.6 });
  for (const x of [-3.4, -1.75, -0.05, 1.6]) {
    b.tube([[x, 4.3, 0.08], [x, 4.5, 0.25], [x, 4.46, 0.52]], 0.016, "#2b2f45", { smooth: 3 });
    b.turn([[0.03, 0.1], [0.12, 0], [0.13, -0.015]], [x, 4.36, 0.52], cream, { seg: 12, gloss: 0.4, r: [0.3, 0, 0] });
    lot.bulb([x, 4.34, 0.52], 0.045, C.bulb, { halo: 0.7 });
  }

  // ---- the cross: three outlines of tubes, one inside another
  const cross = (k: number): [number, number][] => {
    const a = 0.2 * k + 0.02;
    const e = 0.56 * k + 0.02;
    return [[-a, -e], [a, -e], [a, -a], [e, -a], [e, a], [a, a], [a, e], [-a, e], [-a, a], [-e, a], [-e, -a], [-a, -a]];
  };
  const green = "#46e08c";
  const CR: [number, number, number] = [3.62, 3.62, 0.62];
  b.put({ p: CR, r: [0, -0.42, 0] }, () => {
    b.cut(cross(1.22), 0.2, [0, 0, -0.13], "#17403a", { bevel: 0.03, gloss: 0.4 });
    b.cut(cross(1.12), 0.02, [0, 0, 0.07], "#0f2f2c", { bevel: 0.006 });
    for (const [k, t] of [[1, 0.024], [0.68, 0.022], [0.36, 0.02]] as const) {
      const p = cross(k);
      b.tube([...p, p[0], p[1]].map(([x, y]): [number, number, number] => [x, y, 0.11]), t, green, { glow: 1, lamp: CROSS, seg: 6 });
    }
  });
  b.tube([[3.62, 3.62, 0], [3.62, 3.62, 0.55]], 0.03, "#2b2f45");
  b.tube([[3.62, 4.25, 0], [3.62, 4.05, 0.5]], 0.014, "#2b2f45");
  kit.bulbs.push({ at: lot.world([CR[0] - 0.08, CR[1], CR[2] + 0.2]), r: 0.001, color: green, lamp: CROSS, halo: 3.0, bright: 0.4 });
  lot.glow([3.3, 3.3, 1.5], green, 1.1, 1.8, CROSS);
  lot.glow([WX, 2.7, 0.7], "#ffcb85", 2.0, 2.2);
  lot.glow([WX, 3.0, -0.55], "#ffd9a0", 1.8, 1.5);
  // a bench outside, and a bay tree in a tub
  b.put({ p: [WX - 1.2, 0, 1.55] }, () => {
    for (const s of [-0.75, 0.75]) b.cut([[0, 0], [0.06, 0], [0.08, 0.4], [0.4, 0.4], [0.42, 0], [0.48, 0], [0.45, 0.45], [0.05, 0.45]], 0.05, [s, 0, 0.24], "#2b2f45", { r: [0, Math.PI / 2, 0], bevel: 0.008 });
    for (let i = 0; i < 4; i++) b.box(1.75, 0.035, 0.09, [0, 0.45, -0.18 + i * 0.12], "#a5683a", { bevel: 0.008, top: "#c98a50" });
  });
  b.cyl(0.24, 0.3, 0.48, [2.15, 0, 0.55], "#b5533c", { seg: 18 });
  b.cyl(0.03, 0.025, 0.7, [2.15, 0.45, 0.55], "#6b4636", { seg: 7 });
  for (let i = 0; i < 60; i++) {
    const a = i * 2.4;
    const u = 1 - (2 * (i + 0.5)) / 60;
    const q = Math.sqrt(1 - u * u) * 0.3;
    b.ball([0.09, 0.075, 0.09], [2.15 + Math.sin(a) * q, 1.42 + u * 0.32, 0.55 + Math.cos(a) * q], i % 3 ? "#48743f" : "#6d9048", { seg: 5 });
  }
  lot.done();

  // ---- the torso, lying with its head to the left and its chest to you
  const t = torso(kit.low);
  const S = 2.35;
  const lie = new Group();
  lie.position.set(WX + 0.36, WY + 0.66, -0.62);
  lie.rotation.set(-0.86, 0, 0);
  const turn = new Group();
  turn.rotation.z = Math.PI / 2;
  turn.scale.setScalar(S);
  turn.add(t.group);
  lie.add(turn);
  lot.group.add(lie);
  const ring = new Mesh(dress(new RingGeometry(0.05, 0.062, 40), "#6fe3f2", { glow: 1, lamp: RING }), t.material);
  ring.position.set(PUSH[0], PUSH[1], 0);
  const dot = new Mesh(dress(new RingGeometry(0.0, 0.017, 24), "#6fe3f2", { glow: 1, lamp: RING }), t.material);
  // it lies on the shirt, so it is given the chest's own shape
  for (const m of [ring, dot]) {
    const p = m.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.1245 - (p.getX(i) ** 2 + p.getY(i) ** 2) * 1.6);
    m.geometry.translate(PUSH[0], PUSH[1], 0);
    m.position.set(0, 0, 0);
    t.group.add(m);
  }

  const lit = shared.uLit.value as Float32Array;
  const dent = t.material.uniforms.uDent.value as Vector4;
  dent.set(PUSH[0], PUSH[1], 0, 0);

  let beat = -1; // seconds since the last beat; below 0 the cross is still
  let count = 0;
  let quiet = 0;
  let press = 0;
  let down = 0;
  const times: number[] = [];
  let clock = 0;
  let rate = 0;
  let said = "";
  let drawnFor = "";

  const sans = "-apple-system, system-ui, sans-serif";
  const draw: Draw = (g, w, h) => {
    g.fillStyle = "#3a3a3c";
    g.fillRect(0, 0, w, h);
    phoneTop(g, w, "#ffffff");
    g.textAlign = "center";
    const on = beat >= 0;
    // the cross that keeps time, and how close you are to it
    g.save();
    g.translate(w / 2, 340);
    const p = cross(1).map(([x, y]) => [x * 270, y * 270]);
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = on ? "#1e6b48" : "#2c3f38";
    g.fill();
    g.lineWidth = 10;
    g.lineJoin = "round";
    g.strokeStyle = on ? "#46e08c" : "#4d7a65";
    g.stroke();
    g.restore();
    g.fillStyle = "#ffffff";
    g.font = `800 ${rate ? 104 : 62}px ${sans}`;
    g.fillText(rate ? String(rate) : on ? "Go" : "Push", w / 2, rate ? 376 : 362);
    if (rate) {
      g.font = `600 26px ${sans}`;
      g.fillText("a minute", w / 2, 420);
    }
    const ok = rate > 99 && rate < 121;
    const word = !rate ? "" : ok ? "In time" : rate < 100 ? "A little faster" : "A little slower";
    if (word) {
      const tw = ok ? 220 : 270;
      box(g, w / 2 - tw / 2, 556, tw, 62, 31, ok ? "#46e08c" : "#ffbe3d");
      g.fillStyle = "#17241e";
      g.font = `800 28px ${sans}`;
      g.fillText(word, w / 2, 597);
    }
    box(g, 12, 676, w - 24, 330, 44, "#4b4b4e");
    box(g, w / 2 - 26, 694, 52, 7, 4, "#8a8a8e");
    g.fillStyle = "#ffffff";
    g.textAlign = "left";
    g.font = `700 33px ${sans}`;
    wrap(g, "Push hard and fast, in time with the beat.", w - 90).forEach((s, i) => g.fillText(s, 42, 764 + i * 42));
    box(g, 34, 880, w - 68, 84, 26, "#6b2730");
    g.textAlign = "center";
    g.font = `700 28px ${sans}`;
    g.fillText("Stop CPR", w / 2, 932);
    box(g, w / 2 - 70, h - 20, 140, 6, 3, "#ffffff");
  };
  const screen = o.screen("healthar", draw);
  const show = () => {
    const key = `${rate}|${beat >= 0}`;
    if (key === drawnFor) return;
    drawnFor = key;
    screen.redraw();
    const text = beat < 0 ? "Press the chest to start the beat." : !rate ? "Keep going, with the cross." : rate > 99 && rate < 121 ? `${rate} a minute. In time.` : rate < 100 ? `${rate} a minute. A little faster.` : `${rate} a minute. A little slower.`;
    if (text !== said) {
      said = text;
      o.say("healthar", { text, step: beat >= 0 ? "going" : "still", n: rate });
    }
  };
  function push() {
    if (beat < 0) {
      beat = 0;
      count = 0;
    }
    quiet = 0;
    down = 1;
    const last = times[times.length - 1];
    if (last !== undefined && clock - last > 2) times.length = 0;
    times.push(clock);
    if (times.length > 6) times.shift();
    rate = times.length > 2 ? Math.round((60 * (times.length - 1)) / (times[times.length - 1] - times[0])) : 0;
    o.sound.knock(95, 1, 0.12);
    o.sound.puff(420, 0.25, 0.09);
    show();
  }

  let over = false;
  let lead = 0;
  return {
    id: "healthar",
    stop: { id: "healthar", at: [-7 + 0.35, 2.1, -26.35], w: 6.4, h: 3.7, yaw: 80, pitch: 3, slim: { at: [-7 + 0.1, 1.95, -25.55], w: 4.15, h: 3.6, yaw: 86, pitch: 4 } },
    hits: [target(t.group, 0.56, 1.08, 0.3, [0, 0.1, 0.0], "chest"), target(lot.group, 1.5, 1.5, 0.6, CR, "cross")],
    tap: (key) => {
      if (key === "cross") {
        beat = beat < 0 ? 0 : beat;
        quiet = 0;
        show();
      }
    },
    grab(key) {
      // a push lands the moment you press, not when you let go
      if (key !== "chest") return false;
      push();
      return true;
    },
    hover(key) {
      over = key === "chest";
    },
    act(what) {
      if (what === "push") push();
    },
    arrive(first) {
      if (first) lead = 1;
      show();
    },
    leave() {
      beat = -1;
      rate = 0;
      times.length = 0;
      lit[CROSS] = 0.75;
      show();
    },
    step(dt) {
      clock += dt;
      let live = false;
      down = Math.max(0, down - dt * 7);
      const goal = down > 0 ? 1 : 0;
      const p = press + (goal - press) * (1 - Math.exp(-(goal ? 34 : 15) * dt));
      if (Math.abs(p - press) > 1e-4 || down > 0) live = true;
      press = Math.abs(p) < 1e-3 && !goal ? 0 : p;
      dent.w = press * 0.034;
      const base = lit[4];
      if (beat >= 0) {
        live = true;
        beat += dt;
        quiet += dt;
        while (beat >= BEAT) {
          beat -= BEAT;
          count++;
          o.sound.knock(count % 2 ? 1180 : 1180, 0.22, 0.05);
        }
        if (quiet > 7) {
          beat = -1;
          rate = 0;
          times.length = 0;
          show();
        }
        const k = Math.exp(-Math.max(0, beat) * 7);
        lit[CROSS] = (0.32 + 0.95 * k) * base;
        lit[RING] = (0.45 + 0.75 * k) * base;
        const s = 1 + 0.16 * (1 - k);
        ring.scale.set(s, s, 1);
        ring.position.set(-PUSH[0] * (s - 1), -PUSH[1] * (s - 1), 0);
      } else {
        // still, but breathing once when you arrive so you see where to push
        if (lead > 0) {
          lead = Math.max(0, lead - dt * 0.55);
          live = true;
        }
        const w = o.reduced ? 0 : Math.abs(Math.sin(lead * 9.4)) * Math.min(1, lead * 2);
        const to = (0.75 + 0.3 * w + (over ? 0.3 : 0)) * base;
        if (Math.abs(lit[RING] - to) > 2e-3) live = true;
        lit[RING] += (to - lit[RING]) * Math.min(1, dt * 14);
        lit[CROSS] = 0.75 * base;
        const s = 1 + 0.14 * w;
        ring.scale.set(s, s, 1);
        ring.position.set(-PUSH[0] * (s - 1), -PUSH[1] * (s - 1), 0);
      }
      return live;
    },
  };
}

import { clamp, damp } from "../../../../_worlds/kit/motion";
import { blob, disc, rod, tight, wrap, type G } from "../art";
import { W } from "../shapes";
import { row, words, type Ctx, type Play, type Spec, type Stretch, type Tools } from "../spec";

/* ReSource: leftover parts as a sheet of stamps. Pull one and it tears off
 * along its holes, hangs from the hand, and is yours once it is over on the
 * claimed side. The first two are the ones the project's own words name, the
 * others are listings in its own screens. */

const PX: [number, number] = [1240, 870];
const RATIO = PX[0] / PX[1];
const PEACH = "#f8dfd2";
const SAGE = "#8b9f5c";
const INK = "#4a2233";

const PARTS = ["Dead hard drive", "Half a spool of filament", "Stain pen", "“SUS IT?” sticker"];
/** A stamp, in the sheet's pixels, and the middle of each one's place. */
const SW = 326;
const SH = 392;
const HOME = [
  [44 + SW / 2, 43 + SH / 2],
  [44 + SW * 1.5, 43 + SH / 2],
  [44 + SW / 2, 43 + SH * 1.5],
  [44 + SW * 1.5, 43 + SH * 1.5],
];
const MINE = [
  [880, 348, -0.12],
  [1090, 372, 0.09],
  [868, 652, 0.07],
  [1086, 672, -0.08],
];

const COLOR = ["#c98a96", "#a9bd73", "#f2b48f", "#b7c9c4"];

function art(g: G, i: number, w: number, h: number, family: string) {
  g.fillStyle = "#fff3ea";
  g.fillRect(0, 0, w, h);
  blob(g, w * 0.09, h * 0.075, w * 0.82, h * 0.85, 4, COLOR[i]);
  g.save();
  g.translate(w / 2, h * 0.37);
  g.scale(w / 326, w / 326);
  if (i === 0) {
    g.rotate(-0.16);
    blob(g, -74, -92, 160, 190, 10, "rgb(74 34 51 / 0.3)");
    blob(g, -82, -100, 160, 190, 10, "#e9e2dc");
    disc(g, -4, -20, 66, "#b9b2b4");
    disc(g, -4, -20, 54, "#d6d0d0");
    disc(g, -4, -20, 17, "#8d8488");
    disc(g, -4, -20, 8, "#e9e2dc");
    rod(g, [[56, 66], [22, 12]], 12, INK);
    disc(g, 56, 66, 15, INK);
    blob(g, -70, 58, 74, 20, 4, SAGE);
    for (const [x, y] of [[-70, -88], [66, -88], [-70, 78], [66, 78]]) disc(g, x, y, 5, "#8d8488");
  } else if (i === 1) {
    g.beginPath();
    g.ellipse(10, 14, 94, 96, 0, 0, Math.PI * 2);
    g.fillStyle = "rgb(74 34 51 / 0.28)";
    g.fill();
    disc(g, 0, 0, 94, "#fff3ea");
    disc(g, 0, 0, 72, "#e2633f");
    for (let r = 34; r < 72; r += 7) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.lineWidth = 2.4;
      g.strokeStyle = "#b8472a";
      g.stroke();
    }
    disc(g, 0, 0, 32, "#fff3ea");
    disc(g, 0, 0, 18, COLOR[i]);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094 + 0.4;
      disc(g, Math.cos(a) * 82, Math.sin(a) * 82, 7, COLOR[i]);
    }
    g.beginPath();
    g.moveTo(70, 14);
    g.bezierCurveTo(120, 40, 60, 92, 118, 104);
    g.lineWidth = 7;
    g.lineCap = "round";
    g.strokeStyle = "#e2633f";
    g.stroke();
  } else if (i === 2) {
    g.rotate(-0.62);
    blob(g, -108, -16, 230, 46, 22, "rgb(74 34 51 / 0.28)");
    blob(g, -116, -26, 150, 46, 14, "#fffaf4");
    blob(g, 20, -26, 96, 46, [6, 22, 22, 6] as unknown as number, "#e2502f");
    blob(g, -140, -14, 30, 22, 8, "#fffaf4");
    blob(g, 40, -34, 62, 9, 4, "#b93a1f");
    blob(g, -96, -12, 88, 8, 4, "#e2502f");
    blob(g, -96, 4, 60, 8, 4, "#f0a03c");
  } else {
    g.rotate(0.1);
    disc(g, 6, 8, 96, "rgb(74 34 51 / 0.24)");
    disc(g, 0, 0, 96, "#fffaf4");
    disc(g, 0, 0, 86, "#6f8a45");
    g.fillStyle = "#fffaf4";
    tight(g, "SUS", 0, -2, 98, family, { align: "center" });
    tight(g, "IT?", 0, 62, 98, family, { align: "center" });
  }
  g.restore();
  g.fillStyle = INK;
  const lines = wrap(g, PARTS[i], w * 0.74, h * 0.105, family);
  lines.forEach((l, k) => tight(g, l, w * 0.13, h * 0.875 - (lines.length - 1 - k) * h * 0.083, h * 0.105, family));
}

export function stretch(c: Ctx): Stretch {
  const w = W * RATIO * 0.96;
  const s = c.narrow ? -w * 0.36 : -w + 1.6;
  const r = row(s + w + 0.25, c.story.shots, false);
  // the stamps lie on the board as pieces of their own
  const stamps: Spec[] = HOME.map(([x, y], i) => ({
    s: s + ((x - SW / 2) / PX[0]) * w,
    w: (SW / PX[0]) * w,
    v: [0.96 - ((y + SH / 2) / PX[1]) * 1.92, 0.96 - ((y - SH / 2) / PX[1]) * 1.92],
    look: { up: 0.03, bites: ((SW / PX[0]) * w) / 11, sheen: 0.45 },
    loose: i,
    draw: { px: [440, Math.round((440 * SH) / SW)], fn: (g, aw, ah) => art(g, i, aw, ah, c.family) },
  }));
  return {
    a: s - 14.5,
    b: r.end + 1.8,
    specs: [
      { s, w, v: [-0.96, 0.96], look: { round: 0.06, sheen: 0.45 }, sheet: 0 },
      ...stamps,
      ...r.specs,
      words(c, [c.story.name], s - 0.5, W * 1.02, c.dye.print, { side: "right" }),
    ],
  };
}

export function make(t: Tools): Play {
  const x = HOME.map((h) => h[0]);
  const y = HOME.map((h) => h[1]);
  const turn = [0, 0, 0, 0];
  const lift = [0, 0, 0, 0];
  const mine = [false, false, false, false];
  let held = -1;
  let grab = [0, 0];
  let at = [0, 0];
  let torn = 0; // how far it has been pulled before it gives
  let vx = 0;

  const say = () => {
    const n = mine.filter(Boolean).length;
    t.tell("claimed", n ? `Yours: ${PARTS.filter((_, i) => mine[i]).join(", ")}.` : "");
    t.redraw();
  };

  return {
    px: PX,
    cursor: "grab",
    draw(g, w, h) {
      g.fillStyle = PEACH;
      g.fillRect(0, 0, w, h);
      // where stamps were: the page behind, and the holes
      HOME.forEach(([cx, cy]) => {
        g.fillStyle = "#ecc3b2";
        g.fillRect(cx - SW / 2, cy - SH / 2, SW, SH);
      });
      g.fillStyle = PEACH;
      for (let k = 0; k <= 2; k++) {
        for (let q = 0; q <= 22; q++) disc(g, 44 + k * SW, 43 + (q * SH * 2) / 22, 7, k === 1 ? "#ecc3b2" : PEACH);
      }
      blob(g, 736, 43, 464, h - 86, 6, SAGE);
      g.fillStyle = "#fff3ea";
      tight(g, "Claimed", 768, 146, 116, t.family);
      if (!mine.some(Boolean)) {
        g.globalAlpha = 0.85;
        ["Tear one off", "and drop it here"].forEach((l, k) => tight(g, l, 770, 430 + k * 52, 58, t.family, { weight: 800, track: -0.02 }));
        g.globalAlpha = 1;
      }
    },
    press(u, v, first) {
      at = [u * PX[0], v * PX[1]];
      if (first) {
        held = -1;
        for (let i = 0; i < 4; i++) {
          const k = mine[i] ? 0.62 : 1;
          if (Math.abs(at[0] - x[i]) < (SW / 2) * k && Math.abs(at[1] - y[i]) < (SH / 2) * k) held = i;
        }
        if (held < 0) return;
        grab = [at[0] - x[held], at[1] - y[held]];
        torn = mine[held] ? 1 : 0;
      }
      t.wake();
    },
    release() {
      if (held < 0) return;
      const was = mine[held];
      // over on the claimed side, or only tapped: it is yours
      mine[held] = torn < 1 ? true : x[held] > 660;
      if (torn < 1) t.press.tear();
      if (mine[held] && !was) t.press.tick(980);
      held = -1;
      say();
      t.wake();
    },
    set(name, v) {
      if (name === "claim") {
        const i = Number(v);
        mine[i] = !mine[i];
        t.press.tear();
        say();
      }
    },
    open: say,
    frame(dt) {
      let moving = false;
      for (let i = 0; i < 4; i++) {
        let [gx, gy, gt] = mine[i] ? MINE[i] : [HOME[i][0], HOME[i][1], 0];
        let gl = 0;
        if (i === held) {
          const dx = at[0] - grab[0] - gx;
          const dy = at[1] - grab[1] - gy;
          const far = Math.hypot(dx, dy);
          if (torn < 1 && far > 70) {
            torn = 1;
            t.press.tear();
          }
          // the holes hold on at first
          const give = torn < 1 ? 0.22 : 1;
          gx += dx * give;
          gy += dy * give;
          vx = damp(vx, clamp((gx - x[i]) / 120, -1, 1), 12, dt);
          gt = torn < 1 ? dx * 0.0006 : -vx * 0.5;
          gl = torn < 1 ? 0.25 : 1;
          moving = true;
        }
        const rate = i === held ? 22 : 9;
        const k = t.reduced ? 1 : 1 - Math.exp(-rate * dt);
        if (Math.abs(gx - x[i]) + Math.abs(gy - y[i]) > 0.4 || Math.abs(gl - lift[i]) > 0.004 || Math.abs(gt - turn[i]) > 0.002) moving = true;
        x[i] += (gx - x[i]) * k;
        y[i] += (gy - y[i]) * k;
        turn[i] += (gt - turn[i]) * k;
        lift[i] += (gl - lift[i]) * k;
        const size = (mine[i] && i !== held ? 0.62 : mine[i] ? 0.72 : 1) * (1 + lift[i] * 0.06);
        const p = t.parts[i];
        if (!p) continue;
        p.size = damp(p.size || size, size, 14, dt);
        p.x = x[i] / PX[0];
        p.y = y[i] / PX[1];
        p.turn = turn[i];
        p.z = 0.03 + lift[i] * 0.5 + (mine[i] ? 0.02 : 0);
        p.curl = lift[i] * 0.55 + (mine[i] ? 0.08 : 0);
        if (Math.abs(p.size - size) > 0.003) moving = true;
      }
      return moving;
    },
  };
}

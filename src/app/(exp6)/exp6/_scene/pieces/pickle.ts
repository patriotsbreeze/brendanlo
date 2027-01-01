import { clamp, damp, lerp, smooth, span } from "../../../../_worlds/kit/motion";
import { blob, disc, rod, tight, type G } from "../art";
import { W } from "../shapes";
import { row, words, type Ctx, type Play, type Stretch, type Tools } from "../spec";

/* Pickle AI: one swing as a strip of film. Drag along it and the player goes
 * through the swing, joints marked as the app marks them, and at the hit it
 * shows the one fix it gave: lower your contact point. */

const PX: [number, number] = [1240, 870];
const RATIO = PX[0] / PX[1];
const HIT = 0.62;
const PALE = "#f3f5ea";
const BALL = "#f6dc3b";
const COURT = "#2d6a4f";
const DARK = "#1b4735";
const FAR = "#b7d2bf";
const JOINT = "#3f9d74";

export function stretch(c: Ctx): Stretch {
  const w = W * 0.94 * RATIO;
  const s = c.narrow ? -w / 2 : -w + 0.5;
  const r = row(s + w + 0.2, c.story.shots, true);
  return {
    a: s - 15,
    b: r.end + 1.8,
    specs: [{ s, w, v: [-0.94, 0.94], look: { round: 0.08, sheen: 0.45 }, sheet: 0 }, ...r.specs, words(c, [c.story.name], s - 0.6, W * 1.02, c.dye.print, { side: "right" })],
  };
}

/* One pose: hip, neck, head, hitting elbow and wrist, the other elbow and
 * wrist, front knee and foot, back knee and foot, and the paddle's angle. */
type Pose = { at: number; j: [number, number][]; a: number };
const POSES: Pose[] = [
  { at: 0, a: -62, j: [[430, 348], [468, 214], [490, 158], [486, 312], [556, 288], [520, 306], [574, 282], [502, 446], [494, 566], [398, 454], [356, 566]] },
  { at: 0.3, a: 158, j: [[416, 356], [440, 220], [464, 166], [376, 300], [312, 344], [512, 280], [580, 262], [496, 450], [500, 566], [376, 460], [334, 566]] },
  { at: 0.48, a: 104, j: [[428, 368], [462, 232], [488, 180], [408, 336], [416, 424], [540, 300], [604, 262], [508, 456], [508, 566], [388, 470], [338, 566]] },
  { at: HIT, a: 14, j: [[446, 356], [490, 220], [518, 168], [512, 316], [592, 338], [520, 320], [556, 262], [524, 452], [518, 566], [412, 466], [354, 560]] },
  { at: 0.82, a: -58, j: [[458, 344], [500, 208], [528, 156], [566, 238], [628, 178], [500, 318], [548, 290], [530, 448], [522, 566], [438, 462], [372, 552]] },
  { at: 1, a: -96, j: [[462, 340], [502, 204], [530, 152], [566, 206], [590, 116], [494, 316], [540, 300], [530, 446], [524, 566], [446, 462], [384, 550]] },
];

function poseAt(t: number): Pose {
  let i = 0;
  while (i < POSES.length - 2 && POSES[i + 1].at < t) i++;
  const [a, b] = [POSES[i], POSES[i + 1]];
  const k = smooth(span(t, a.at, b.at));
  return { at: t, a: lerp(a.a, b.a, k), j: a.j.map((p, n) => [lerp(p[0], b.j[n][0], k), lerp(p[1], b.j[n][1], k)]) };
}

/** Where the ball is: in over the net, off the ground, up to the paddle, away. */
function ballAt(t: number): [number, number] {
  if (t < 0.38) {
    const k = t / 0.38;
    return [lerp(1190, 830, k), 150 + 400 * k * k];
  }
  if (t < HIT) {
    const k = span(t, 0.38, HIT);
    return [lerp(830, 668, k), 550 - 208 * Math.sin((k * Math.PI) / 2)];
  }
  const k = span(t, HIT, 1);
  return [lerp(668, 1080, k), 342 - 330 * k + 250 * k * k];
}

function paddle(g: G, p: Pose, alpha = 1) {
  const [x, y] = p.j[4];
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.rotate((p.a * Math.PI) / 180);
  blob(g, -14, -8, 52, 16, 8, DARK);
  blob(g, 30, -36, 88, 72, 26, "#ef4e2f");
  blob(g, 38, -28, 72, 56, 19, "#ff7a55");
  g.restore();
}

function player(g: G, p: Pose, dots: boolean) {
  const [hip, neck, head, elbow, wrist, elbow2, wrist2, knee, foot, knee2, foot2] = p.j;
  const toe = (f: [number, number]): [number, number] => [f[0] + 34, f[1] + 2];
  g.beginPath();
  g.ellipse((foot[0] + foot2[0]) / 2 + 20, 580, 150, 15, 0, 0, Math.PI * 2);
  g.fillStyle = "rgb(12 48 34 / 0.55)";
  g.fill();
  // the far side first, in shade
  rod(g, [neck, elbow2, wrist2], 27, FAR);
  rod(g, [hip, knee2, foot2, toe(foot2)], 33, FAR);
  rod(g, [hip, [lerp(hip[0], knee2[0], 0.55), lerp(hip[1], knee2[1], 0.55)]], 46, "#173d2d");
  rod(g, [hip, knee, foot, toe(foot)], 36, PALE);
  rod(g, [hip, [lerp(hip[0], knee[0], 0.55), lerp(hip[1], knee[1], 0.55)]], 52, "#235640");
  rod(g, [hip, neck], 74, "#6aa5f3");
  rod(g, [neck, head], 24, PALE);
  g.beginPath();
  g.ellipse(head[0], head[1], 32, 38, 0.16, 0, Math.PI * 2);
  g.fillStyle = PALE;
  g.fill();
  // a visor
  g.beginPath();
  g.ellipse(head[0], head[1] - 9, 34, 31, 0.16, Math.PI * 1.02, Math.PI * 2.03);
  g.fillStyle = BALL;
  g.fill();
  rod(g, [[head[0] + 20, head[1] - 8], [head[0] + 58, head[1] - 3]], 11, BALL);
  paddle(g, p);
  rod(g, [neck, elbow, wrist], 29, PALE);
  rod(g, [neck, [lerp(neck[0], elbow[0], 0.5), lerp(neck[1], elbow[1], 0.5)]], 40, "#6aa5f3");
  if (dots) for (const q of [neck, elbow, wrist, hip, knee, foot, knee2, foot2, wrist2, elbow2]) {
    disc(g, q[0], q[1], 11, PALE);
    disc(g, q[0], q[1], 8, JOINT);
  }
}

function court(g: G, w: number, h: number) {
  g.fillStyle = "#3f8fd8";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#9fd0ff";
  g.fillRect(0, 0, w, 250);
  g.fillStyle = "#1f5a43";
  for (let x = -20; x < w; x += 96) disc(g, x + 40, 262, 62 + ((x * 13) % 23), "#1f5a43");
  g.fillRect(0, 262, w, 80);
  g.fillStyle = COURT;
  g.fillRect(0, 336, w, h);
  g.fillStyle = "#3b8363";
  g.beginPath();
  g.moveTo(0, 470);
  g.lineTo(w, 470);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.fill();
  rod(g, [[-20, 470], [w + 20, 470]], 9, PALE);
  rod(g, [[700, 470], [560, 700]], 9, PALE);
  // the net
  g.fillStyle = "rgb(16 52 38 / 0.45)";
  g.fillRect(940, 372, w, 176);
  g.strokeStyle = "rgb(243 245 234 / 0.5)";
  g.lineWidth = 2;
  g.beginPath();
  for (let x = 950; x < w; x += 17) {
    g.moveTo(x, 372);
    g.lineTo(x, 548);
  }
  for (let y = 388; y < 548; y += 17) {
    g.moveTo(940, y);
    g.lineTo(w, y);
  }
  g.stroke();
  rod(g, [[940, 372], [w + 10, 372]], 16, PALE);
  rod(g, [[940, 366], [940, 562]], 15, DARK);
}

export function make(t: Tools): Play {
  let at = HIT;
  let want = HIT;
  let run = -1; // playing through once, when the sheet comes up
  let ticked = true;
  let film: HTMLCanvasElement | null = null;
  const STRIP = 636;
  const CELLS = 8;

  function strip(w: number, h: number) {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h - STRIP });
    const g = c.getContext("2d")!;
    g.fillStyle = DARK;
    g.fillRect(0, 0, w, c.height);
    const cw = w / CELLS;
    for (let i = 0; i < CELLS; i++) {
      g.save();
      g.beginPath();
      g.roundRect(i * cw + 5, 34, cw - 10, c.height - 68, 7);
      g.clip();
      g.translate(i * cw + 5, 34);
      const s = (c.height - 68) / 560;
      g.scale(s, s);
      g.translate(-190, -52);
      court(g, w, 900);
      player(g, poseAt((i + 0.5) / CELLS), false);
      disc(g, ...ballAt((i + 0.5) / CELLS), 20, BALL);
      g.restore();
    }
    g.fillStyle = "#6aa5f3";
    for (let x = 12; x < w; x += 38.75) {
      blob(g, x, 9, 20, 15, 4, PALE);
      blob(g, x, c.height - 24, 20, 15, 4, PALE);
    }
    return c;
  }

  function draw(g: G, w: number, h: number) {
    film ??= strip(w, h);
    g.save();
    g.beginPath();
    g.rect(0, 0, w, STRIP);
    g.clip();
    court(g, w, h);
    const b = ballAt(at);
    // where the paddle and the ball have just been
    for (let i = 7; i > 0; i--) {
      const u = at - i * 0.022;
      if (u > 0) paddle(g, poseAt(u), 0.07 + (7 - i) * 0.022);
    }
    g.save();
    for (let i = 14; i > 0; i--) {
      const u = at - i * 0.016;
      if (u < 0) continue;
      const q = ballAt(u);
      disc(g, q[0], q[1], 17 - i, `rgb(246 220 59 / ${0.5 - i * 0.032})`);
    }
    g.restore();
    player(g, poseAt(at), true);
    const k = span(at, HIT - 0.03, HIT + 0.02);
    if (k > 0) {
      const line = (y: number, text: string, c: string, dash: number[]) => {
        g.setLineDash(dash);
        g.beginPath();
        g.moveTo(668 - 30, y);
        g.lineTo(lerp(660, 880, k), y);
        g.lineWidth = 8;
        g.strokeStyle = c;
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = c;
        g.globalAlpha = k;
        tight(g, text, 700, y - 16, 56, t.family);
        g.globalAlpha = 1;
      };
      line(342, "Too high", PALE, [16, 12]);
      line(456, "Hit it here", BALL, []);
    }
    disc(g, b[0], b[1], 22, BALL);
    disc(g, b[0] - 6, b[1] - 6, 4, "#d8b91e");
    disc(g, b[0] + 7, b[1] - 2, 4, "#d8b91e");
    disc(g, b[0] - 1, b[1] + 9, 4, "#d8b91e");
    g.restore();
    g.drawImage(film, 0, STRIP);
    // where in the film
    const x = clamp(at, 0.012, 0.988) * w;
    g.fillStyle = BALL;
    g.fillRect(x - 5, STRIP - 8, 10, h - STRIP + 8);
    g.beginPath();
    g.moveTo(x - 30, STRIP - 22);
    g.lineTo(x + 30, STRIP - 22);
    g.lineTo(x + 30, STRIP + 6);
    g.lineTo(x, STRIP + 36);
    g.lineTo(x - 30, STRIP + 6);
    g.fill();
  }

  return {
    px: PX,
    cursor: "ew-resize",
    draw,
    open() {
      if (!t.reduced) {
        run = 0;
        ticked = false;
      }
      t.tell("swing", at);
    },
    press(u) {
      run = -1;
      want = clamp(u);
      t.wake();
    },
    set(name, v) {
      if (name !== "swing") return;
      run = -1;
      want = clamp(Number(v));
    },
    frame(dt) {
      if (run >= 0) {
        run += dt;
        want = clamp((run - 0.7) / 1.5) * (HIT + 0.03);
        if (run > 2.3) run = -1;
      } else if (Math.abs(want - at) < 0.001) return false;
      const was = at;
      at = t.reduced ? want : damp(at, want, 16, dt);
      if (Math.abs(want - at) < 0.001) at = want;
      if ((was < HIT) !== (at < HIT)) {
        if (!ticked || run < 0) t.press.tick(520);
        ticked = true;
      }
      t.redraw();
      t.tell("swing", at.toFixed(3));
      return true;
    },
  };
}

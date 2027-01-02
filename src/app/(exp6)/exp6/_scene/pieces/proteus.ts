import { clamp, damp, lerp, smooth, span } from "../../../../_worlds/kit/motion";
import { disc, rod, tight, type G } from "../art";
import { W } from "../shapes";
import { words, type Ctx, type Play, type Stretch, type Tools } from "../spec";

/* PROTEUS: a drug in a protein's pocket, cut from paper. Bring the phosphate
 * tag in beside it: the wall of the pocket moves, some of the holds let go,
 * the drug slides, and the grip is not what it was. Only the idea, drawn; the
 * paper's own numbers are in the words. */

const PX: [number, number] = [1240, 870];
const RATIO = PX[0] / PX[1];
const PAPER = ["#8d83ee", "#6f64d8", "#5a4fc6", "#4a3fb5"];
const HOLE = "#2b2280";
const DRUG = "#ffb562";
const TAG = "#ff6f91";
const PALE = "#ffe9d2";

export function stretch(c: Ctx): Stretch {
  const w = W * RATIO;
  const s = c.narrow ? -w / 2 : -w * 0.42;
  return {
    a: s - 15.5,
    b: s + w + 3,
    specs: [{ s, w, v: [-1, 1], look: { sheen: 1 }, sheet: 0 }, words(c, [c.story.name], s - 0.3, W * 1.02, c.dye.print, { side: "right" })],
  };
}

/** A soft closed outline through points round a middle. */
function lump(g: G, cx: number, cy: number, r: number[], squash: number, fill: string) {
  const n = r.length;
  const p = r.map((q, i): [number, number] => [cx + Math.cos((i / n) * Math.PI * 2) * q, cy + Math.sin((i / n) * Math.PI * 2) * q * squash]);
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const [a, b] = [p[i], p[(i + 1) % n]];
    const m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!i) g.moveTo(m[0], m[1]);
    else g.quadraticCurveTo(a[0], a[1], m[0], m[1]);
  }
  const [a, b] = [p[0], p[1]];
  g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  g.fillStyle = fill;
  g.fill();
}

const HOLDS: [number, number, number, number, boolean][] = [
  // from the pocket's wall, to the drug (from its middle); does it survive
  [360, 262, -120, -52, true],
  [330, 462, -128, 34, true],
  [500, 590, -14, 92, false],
  [648, 562, 84, 72, false],
  [560, 210, 34, -96, false],
];

export function make(t: Tools): Play {
  let tag = 0;
  let want = 0;

  function molecule(g: G, x: number, y: number, a: number) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const hex = (cx: number, cy: number, r: number) => Array.from({ length: 6 }, (_, i): [number, number] => [cx + Math.cos((i * Math.PI) / 3 + 0.52) * r, cy + Math.sin((i * Math.PI) / 3 + 0.52) * r]);
    const [one, two] = [hex(-64, -8, 58), hex(52, 22, 58)];
    const ring = (h: [number, number][]) => rod(g, [...h, h[0], h[1]], 17, DRUG);
    ring(one);
    ring(two);
    rod(g, [one[0], two[2]], 17, DRUG);
    rod(g, [two[4], [92, -76]], 17, DRUG);
    rod(g, [one[2], [-140, 44]], 17, DRUG);
    for (const h of [one, two]) for (const p of h) disc(g, p[0], p[1], 14, DRUG);
    disc(g, 92, -80, 24, PALE);
    disc(g, -144, 48, 24, PALE);
    disc(g, one[0][0], one[0][1], 18, TAG);
    g.restore();
  }

  return {
    px: PX,
    cursor: "grab",
    draw(g, w, h) {
      const k = smooth(tag);
      const near = smooth(span(tag, 0.55, 1));
      g.fillStyle = PAPER[3];
      g.fillRect(0, 0, w, h);
      // sheets of paper, each with a smaller hole
      const base = [430, 452, 402, 438, 470, 420, 392, 446, 428, 410];
      const layer = (d: number, fill: string) =>
        lump(g, 500 + d * 0.2, 430, base.map((r, i) => r - d + 16 * Math.sin(i * 2.3 + d)), 0.98, fill);
      layer(0, PAPER[2]);
      layer(58, PAPER[1]);
      layer(122, PAPER[0]);
      // the pocket: its near wall swings in when the tag is beside it
      const wall = [262, 236, 214, 236, 252, 240, 222, 238, 226, 240].map((r, i) => r + (i === 0 || i === 9 ? -78 * near : i === 1 ? -30 * near : i > 4 && i < 7 ? 26 * near : 0));
      lump(g, 494, 414, wall.map((r) => r + 22), 0.92, "#3b319f");
      lump(g, 500, 424, wall, 0.92, HOLE);
      // the folded chain, seen at the edge
      g.setLineDash([]);
      for (const [x, y, a] of [[142, 640, -0.5], [168, 180, 0.6], [716, 760, 0.12]]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          g.ellipse(i * 27 - 66, 0, 13, 36, 0.42, 0, Math.PI * 2);
          g.fillStyle = i % 2 ? PAPER[2] : PALE;
          g.globalAlpha = i % 2 ? 1 : 0.82;
          g.fill();
        }
        g.globalAlpha = 1;
        g.restore();
      }
      const dx = lerp(500, 446, near);
      const dy = lerp(414, 372, near);
      const a = lerp(0.04, -0.34, near);
      for (const [x0, y0, x1, y1, stays] of HOLDS) {
        const on = stays ? 1 : 1 - near;
        if (on <= 0.02) continue;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const [ex, ey] = [dx + x1 * c - y1 * s, dy + x1 * s + y1 * c];
        g.setLineDash([3, 19]);
        g.globalAlpha = on;
        rod(g, [[x0, y0], [ex, ey]], 9, PALE);
        g.globalAlpha = 1;
        g.setLineDash([]);
      }
      molecule(g, dx, dy, a);
      // the tag, on its way in
      const tx = lerp(1086, 790, k);
      const ty = lerp(640, 398, k) - Math.sin(k * Math.PI) * 60;
      for (let i = 0; i < 4; i++) {
        const b = i * 1.571 + 0.6 + k * 1.6;
        const q: [number, number] = [tx + Math.cos(b) * 78, ty + Math.sin(b) * 78];
        rod(g, [[tx, ty], q], 15, TAG);
        disc(g, q[0], q[1], 26, PALE);
      }
      disc(g, tx, ty, 50, TAG);
      g.fillStyle = "#4a1030";
      tight(g, "P", tx - 1, ty + 24, 84, t.family, { align: "center" });
      // grip, before and after
      g.fillStyle = PALE;
      tight(g, "Grip", 960, 130, 104, t.family);
      for (let i = 0; i < 5; i++) {
        const on = i < 2 ? 1 : 1 - near;
        disc(g, 984 + i * 46, 178, 17, "#372c9b");
        if (on > 0.02) disc(g, 984 + i * 46, 178, 17 * on, DRUG);
      }
      g.fillStyle = PALE;
      if (tag < 0.12) {
        g.globalAlpha = 1 - tag / 0.12;
        tight(g, "Drag the tag in", 1160, 800, 58, t.family, { weight: 800, track: -0.02, align: "right" });
        g.globalAlpha = 1;
      }
    },
    open() {
      t.tell("tag", tag);
    },
    press(u, v) {
      // along the tag's way in
      const x = u * PX[0];
      const y = v * PX[1];
      want = clamp(((1086 - x) * 296 + (640 - y) * 242) / (296 ** 2 + 242 ** 2));
      t.wake();
    },
    release() {
      want = want > 0.5 ? 1 : 0;
    },
    set(name, v) {
      if (name === "tag") want = clamp(Number(v));
    },
    frame(dt) {
      if (Math.abs(want - tag) < 0.002) return false;
      const was = tag;
      tag = t.reduced ? want : damp(tag, want, 11, dt);
      if (Math.abs(want - tag) < 0.002) tag = want;
      if (was < 0.9 && tag >= 0.9) t.press.tick(380);
      t.redraw();
      t.tell("tag", tag.toFixed(3));
      return true;
    },
  };
}

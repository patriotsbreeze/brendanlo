import { clamp, damp, span } from "../../../../_worlds/kit/motion";
import { tight, type G } from "../art";
import { DYES } from "../palette";
import { W } from "../shapes";
import { row, words, type Ctx, type Play, type Stretch, type Tools } from "../spec";

/* VizWeight: a plate printed in one ink, as dots. A scan line goes down it.
 * Above the line the plate is in full colour, the fruit stands up out of the
 * cloth, and each food has its weight. The plate is cut from the app's own
 * scan screen; the weights are the app's own answer to it (106 g of banana,
 * 210 g eaten in all). */

const PX: [number, number] = [1240, 870];
const RATIO = PX[0] / PX[1];
/** The plate's part of the capture (942 by 2048), and where it goes. */
const CROP = { y: 612, w: 942, h: 804 };
const K = PX[1] / CROP.h;

export function stretch(c: Ctx): Stretch {
  const w = W * RATIO;
  const s = c.narrow ? -2.3 : -4.4;
  const r = row(s + w + 0.1, c.story.shots, true);
  return {
    a: -c.gap - 9,
    b: r.end + 1.6,
    specs: [
      { s, w, v: [-1, 1], look: { sheen: 1 }, sheet: 0 },
      ...r.specs,
      words(c, [c.story.name], -c.gap - 0.4, c.narrow ? 1.7 : 2.55, c.dye.print),
    ],
  };
}

const FOOD = [
  { name: "Raw red apple", g: "104 g", top: 0.05, low: 0.44, y: 0.2, bump: [0.338, 0.265, 0.123, 0.21, 0], up: 0.62 },
  { name: "Raw banana", g: "106 g", top: 0.44, low: 0.97, y: 0.52, bump: [0.41, 0.72, 0.25, 0.17, 0.1], up: 0.4 },
] as const;

export function make(t: Tools): Play {
  const dye = DYES.vizweight;
  let shot: ImageBitmap | null = null;
  let dots: HTMLCanvasElement | null = null;
  let full: HTMLCanvasElement | null = null;
  let scan = 0.47;
  let want = scan;
  let done = false;

  const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  /** The plate on the ribbon's own orange, so no edge of a picture shows. */
  function colour(from: ImageBitmap) {
    const c = canvas(...PX);
    const g = c.getContext("2d")!;
    g.fillStyle = dye.front;
    g.fillRect(0, 0, ...PX);
    g.save();
    g.beginPath();
    g.ellipse(472 * K, (1080 - CROP.y) * K, 431 * K, 428 * K, 0, 0, Math.PI * 2);
    g.clip();
    g.drawImage(from, 0, CROP.y, CROP.w, CROP.h, 0, 0, CROP.w * K, CROP.h * K);
    g.restore();
    return c;
  }
  /** The same in one ink, a dot for each patch, bigger where it is darker. */
  function screen(from: HTMLCanvasElement) {
    const cell = 13;
    const [w, h] = [Math.ceil(PX[0] / cell), Math.ceil(PX[1] / cell)];
    const small = canvas(w, h);
    const s = small.getContext("2d", { willReadFrequently: true })!;
    s.imageSmoothingQuality = "high";
    s.drawImage(from, 0, 0, w, h);
    const d = s.getImageData(0, 0, w, h).data;
    const c = canvas(...PX);
    const g = c.getContext("2d")!;
    g.fillStyle = dye.front;
    g.fillRect(0, 0, ...PX);
    g.save();
    g.beginPath();
    g.ellipse(472 * K, (1080 - CROP.y) * K, 431 * K, 428 * K, 0, 0, Math.PI * 2);
    g.fillStyle = "#ffd27a";
    g.fill();
    g.clip();
    g.fillStyle = dye.print;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
        const r = cell * 0.74 * Math.sqrt(clamp(1.02 - l, 0, 0.9));
        if (r < 0.8) continue;
        g.beginPath();
        g.arc((x + 0.5 + (y % 2 ? 0.25 : -0.25)) * cell, (y + 0.5) * cell, r, 0, Math.PI * 2);
        g.fill();
      }
    g.restore();
    return c;
  }

  function draw(g: G, w: number, h: number) {
    if (!dots || !full) return;
    const y = scan * h;
    g.drawImage(dots, 0, 0);
    if (y > 0) g.drawImage(full, 0, 0, w, y, 0, 0, w, y);
    const x = w * 0.765;
    g.fillStyle = dye.print;
    for (const f of FOOD) {
      const k = span(scan, f.low - 0.08, f.low);
      if (k <= 0) continue;
      g.globalAlpha = k;
      tight(g, f.g, x, f.y * h + 60, 118 * (0.9 + 0.1 * k), t.family);
      tight(g, f.name, x + 3, f.y * h - 32, 38, t.family, { weight: 800, track: -0.01 });
      g.globalAlpha = 1;
    }
    const all = span(scan, 0.93, 1);
    if (all > 0) {
      g.globalAlpha = all;
      g.fillRect(x, h * 0.7, w * 0.17, 7);
      tight(g, "116", x, h * 0.86, 118, t.family);
      tight(g, "calories eaten", x + 3, h * 0.91, 38, t.family, { weight: 800, track: -0.01 });
      g.globalAlpha = 1;
    }
    if (scan < 0.995) {
      // the scan line: a strip of light ahead of a hard edge
      const f = g.createLinearGradient(0, y - 90, 0, y);
      f.addColorStop(0, "rgb(0 122 255 / 0)");
      f.addColorStop(1, "rgb(0 122 255 / 0.38)");
      g.fillStyle = f;
      g.fillRect(0, y - 90, w, 90);
      g.fillStyle = "#0a6cf0";
      g.fillRect(0, y - 5, w, 10);
      // and something to hold it by
      g.beginPath();
      g.roundRect(w - 118, y - 30, 96, 60, 30);
      g.fill();
      g.fillStyle = "#fff4e2";
      for (const dx of [-14, 0, 14]) g.fillRect(w - 72 + dx, y - 12, 5, 24);
    }
  }

  const relief = () => {
    const p = t.print();
    const size = p.u.uSize.value.x as number;
    FOOD.forEach((f, i) => {
      p.u.uBumps.value[i].set(f.bump[0], f.bump[1], f.bump[2], f.bump[3]);
      p.u.uBumpTurn.value[i] = f.bump[4];
      p.u.uBumpUp.value[i] = f.up * (size / 7) * span(scan, f.top, f.low);
    });
  };

  return {
    px: PX,
    cursor: "ns-resize",
    async ready() {
      const r = await fetch(t.story.shots[0].big);
      shot = await createImageBitmap(await r.blob());
      full = colour(shot);
      dots = screen(full);
      shot.close();
      shot = null;
    },
    draw,
    open() {
      t.tell("scan", scan);
    },
    press(_u, v) {
      want = clamp((v - 0.0) / 1);
      t.wake();
    },
    set(name, v) {
      if (name === "scan") want = clamp(Number(v));
    },
    frame(dt) {
      relief();
      if (Math.abs(want - scan) < 0.0015) return false;
      scan = t.reduced ? want : damp(scan, want, 14, dt);
      if (Math.abs(want - scan) < 0.0015) scan = want;
      const now = scan > 0.96;
      if (now && !done) t.press.tick(1200);
      done = now;
      t.redraw();
      t.tell("scan", scan.toFixed(3));
      relief();
      return true;
    },
  };
}

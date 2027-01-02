import { mix } from "./palette";

/* Sign painting on a 2D canvas: letters with a block shade, letters on a
 * curve, and grounds that show the brush. */

type G = CanvasRenderingContext2D;

export type Lettering = {
  font: string;
  size: number;
  weight?: number | string;
  fill?: string;
  /** The block shade down and to the right. */
  shade?: [number, number, string];
  line?: [number, string];
  /** A thin line of light inside the letter. */
  inline?: string;
  track?: number;
  max?: number;
  align?: CanvasTextAlign;
  /** Squeeze or stretch the letters sideways. */
  wide?: number;
};

const setType = (g: G, o: Lettering, size: number) => {
  g.font = `${o.weight ?? 400} ${size}px ${o.font}`;
  g.letterSpacing = `${o.track ?? 0}px`;
};

/** One line of lettering, y at its middle. Returns how wide it came out. */
export function letter(g: G, text: string, x: number, y: number, o: Lettering) {
  g.save();
  let size = o.size;
  setType(g, o, size);
  const k = o.wide ?? 1;
  let w = g.measureText(text).width * k;
  if (o.max && w > o.max) {
    size *= o.max / w;
    setType(g, o, size);
    w = g.measureText(text).width * k;
  }
  g.textAlign = o.align ?? "center";
  g.textBaseline = "alphabetic";
  g.lineJoin = "round";
  g.translate(x, y + size * 0.35);
  g.scale(k, 1);
  if (o.shade) {
    const [dx, dy, c] = o.shade;
    g.fillStyle = g.strokeStyle = c;
    g.lineWidth = o.line ? o.line[0] : 1;
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)));
    for (let i = n; i > 0; i -= 1) {
      g.fillText(text, (dx * i) / n / k, (dy * i) / n);
      if (o.line) g.strokeText(text, (dx * i) / n / k, (dy * i) / n);
    }
  }
  if (o.line) {
    g.strokeStyle = o.line[1];
    g.lineWidth = o.line[0];
    g.strokeText(text, 0, 0);
  }
  g.fillStyle = o.fill ?? "#fff";
  g.fillText(text, 0, 0);
  if (o.inline) {
    g.strokeStyle = o.inline;
    g.lineWidth = Math.max(1.5, size * 0.016);
    g.save();
    g.translate(-size * 0.012, -size * 0.014);
    g.globalAlpha = 0.85;
    g.strokeText(text, 0, 0);
    g.restore();
  }
  g.restore();
  return w;
}

/** Letters standing on a circle: r above the middle, spread over the arc they need. */
export function curved(g: G, text: string, cx: number, cy: number, r: number, o: Lettering) {
  g.save();
  setType(g, o, o.size);
  const ws = [...text].map((c) => g.measureText(c).width + (o.track ?? 0));
  const total = ws.reduce((a, b) => a + b, 0);
  let a = -total / 2 / r;
  [...text].forEach((c, i) => {
    a += ws[i] / 2 / r;
    g.save();
    g.translate(cx + Math.sin(a) * r, cy - Math.cos(a) * r);
    g.rotate(a);
    letter(g, c, 0, 0, { ...o, align: "center", track: 0 });
    g.restore();
    a += ws[i] / 2 / r;
  });
  g.restore();
}

/** A painted ground: the color, uneven, with the brush's own lines. */
export function ground(g: G, w: number, h: number, color: string, o: { strokes?: number; seed?: number; flat?: boolean } = {}) {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  let s = o.seed ?? 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < (o.strokes ?? 60); i++) {
    g.globalAlpha = 0.05 + r() * 0.07;
    g.strokeStyle = r() < 0.5 ? mix(color, "#ffffff", 0.5) : mix(color, "#1a1b3a", 0.6);
    g.lineWidth = 2 + r() * h * 0.05;
    const y = r() * h;
    const x = r() * w - w * 0.2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + w * 0.2, y + (r() - 0.5) * 10, x + w * (0.2 + r() * 0.5), y + (r() - 0.5) * 14);
    g.stroke();
  }
  g.globalAlpha = 1;
}

export function box(g: G, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string, lw = 2) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
}

/** Text broken to a width. Returns the lines. */
export function wrap(g: G, text: string, max: number) {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > max && line) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** The clock, notch and bars at the top of a phone's screen. */
export function phoneTop(g: G, w: number, ink: string) {
  g.fillStyle = ink;
  g.font = "600 19px -apple-system, system-ui, sans-serif";
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillText("9:41", 48, 34);
  box(g, w / 2 - 58, 16, 116, 34, 17, "#000");
  for (let i = 0; i < 4; i++) g.fillRect(w - 96 + i * 6, 40 - 4 - i * 3, 4, 4 + i * 3);
  box(g, w - 66, 26, 26, 14, 4, undefined, ink, 1.6);
  g.fillRect(w - 63, 29, 18, 8);
}

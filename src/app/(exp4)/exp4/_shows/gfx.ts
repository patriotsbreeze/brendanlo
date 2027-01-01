import type { Box, Frame, G } from "./types";

/* Drawing for the shows: broadcast titles with stacked outlines, sunbursts,
 * ident stripes, a phone with the real app on it. */

export const C = {
  phosphor: "#f4e8cc",
  mustard: "#e2a11f",
  rust: "#b8431a",
  red: "#dc4a1e",
  teal: "#1b7370",
  deep: "#0c3d3e",
  walnut: "#2a120a",
};
export const TAU = Math.PI * 2;

/** #rrggbb as the light it gives, linear. */
export function lin(hex: string, k = 1): [number, number, number] {
  return [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * k) as [number, number, number];
}
export const mix3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};
export const circle = (g: G, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
};
export const inside = (b: Box, x: number, y: number, pad = 0) => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad;

export function radial(g: G, x: number, y: number, r0: number, r1: number, stops: [number, string][], x1 = x, y1 = y) {
  const k = g.createRadialGradient(x1, y1, r0, x, y, r1);
  for (const [t, c] of stops) k.addColorStop(t, c);
  return k;
}
export function down(g: G, y0: number, y1: number, stops: [number, string][]) {
  const k = g.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stops) k.addColorStop(t, c);
  return k;
}

export type TitleStyle = { fill: string; lines?: [string, number][]; align?: CanvasTextAlign; maxW?: number; drop?: [string, number, number] };
/** Broadcast lettering: the word over its own outlines, widest first. Widths
 * are parts of the size. Gives back the size it was set at. */
export function title(g: G, family: string, s: string, x: number, y: number, size: number, o: TitleStyle) {
  g.font = `400 ${size}px ${family}`;
  g.textAlign = o.align ?? "left";
  g.textBaseline = "alphabetic";
  if (o.maxW) {
    const w = g.measureText(s).width;
    if (w > o.maxW) {
      size *= o.maxW / w;
      g.font = `400 ${size}px ${family}`;
    }
  }
  g.lineJoin = "round";
  if (o.drop) {
    g.fillStyle = g.strokeStyle = o.drop[0];
    const k = Math.max(0, ...(o.lines ?? []).map((l) => l[1]));
    g.lineWidth = size * k;
    if (k) g.strokeText(s, x + o.drop[1] * size, y + o.drop[2] * size);
    g.fillText(s, x + o.drop[1] * size, y + o.drop[2] * size);
  }
  for (const [c, w] of o.lines ?? []) {
    g.strokeStyle = c;
    g.lineWidth = size * w;
    g.strokeText(s, x, y);
  }
  g.fillStyle = o.fill;
  g.fillText(s, x, y);
  return size;
}

export function label(g: G, family: string, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left", weight = 700, maxW?: number) {
  g.font = `${weight} ${size}px ${family}`;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  if (maxW) {
    const w = g.measureText(s).width;
    if (w > maxW) g.font = `${weight} ${(size * maxW) / w}px ${family}`;
  }
  g.fillStyle = color;
  g.fillText(s, x, y);
}

/** Lines of s that fit in w at the font now set. */
export function wrap(g: G, s: string, w: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > w) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

export function sunburst(g: G, x: number, y: number, r: number, n: number, color: string, turn: number) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU;
    g.moveTo(x, y);
    g.arc(x, y, r, a, a + TAU / n / 2);
  }
  g.fill();
}

/** A seal: a ring of points, for a price or a flash. */
export function seal(g: G, x: number, y: number, r: number, n: number, deep = 0.14) {
  g.beginPath();
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * TAU;
    const k = i % 2 ? r : r * (1 - deep);
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.closePath();
}

/** The station's stripes, running off both sides, with the name on them.
 * This is how every set in the room says what it is showing. */
export function nameplate(g: G, f: Frame, family: string, name: string, colors: string[], ink: string, o: { y?: number; size?: number } = {}) {
  const size = o.size ?? 92;
  const y = o.y ?? f.h - 48;
  const n = colors.length;
  const t = 9;
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[i];
    g.fillRect(0, y - size * 0.98 - (n - i) * t, f.w, t + 0.5);
  }
  g.fillStyle = colors[n - 1];
  g.fillRect(0, y - size * 0.98, f.w, f.h);
  title(g, family, name, 40, y, size, { fill: ink, maxW: f.w - 80 });
}

/** Channel number, top left, as a tape machine writes it. */
export function osd(g: G, f: Frame, family: string, n: number) {
  g.font = `400 58px ${family}`;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.lineJoin = "round";
  g.strokeStyle = "rgba(20,9,5,.75)";
  g.lineWidth = 10;
  g.strokeText(String(n), 44, 84);
  g.fillStyle = C.phosphor;
  g.fillText(String(n), 44, 84);
}

/** The phone with one of the app's real screens. h is the whole phone's.
 * next slides in from the right as k goes 0 to 1. */
export function phone(g: G, x: number, y: number, h: number, now: ImageBitmap | undefined, next?: ImageBitmap, k = 0, tilt = 0) {
  const w = h * 0.4735;
  const b = w * 0.032;
  g.save();
  g.translate(x + w / 2, y + h / 2);
  g.rotate(tilt);
  g.translate(-w / 2, -h / 2);
  g.fillStyle = "rgba(20,6,2,.28)";
  rr(g, w * 0.05, h * 0.03, w, h, w * 0.15);
  g.fill();
  g.fillStyle = "#14100e";
  rr(g, 0, 0, w, h, w * 0.145);
  g.fill();
  g.strokeStyle = "rgba(255,240,215,.28)";
  g.lineWidth = Math.max(1, w * 0.006);
  rr(g, w * 0.006, w * 0.006, w - w * 0.012, h - w * 0.012, w * 0.14);
  g.stroke();
  rr(g, b, b, w - 2 * b, h - 2 * b, w * 0.115);
  g.clip();
  g.fillStyle = "#2a211c";
  g.fillRect(0, 0, w, h);
  g.imageSmoothingQuality = "high";
  const put = (im: ImageBitmap | undefined, dx: number) => im && g.drawImage(im, b + dx, b, w - 2 * b, h - 2 * b);
  put(now, -k * w * 0.3);
  if (next && k > 0) put(next, (1 - k) * w);
  g.restore();
  return w;
}

/** A soft dark pool under something standing at x, y. */
export function pool(g: G, x: number, y: number, rx: number, ry: number, a = 0.3, tint = "40,10,0") {
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  g.fillStyle = radial(g, 0, 0, 0, rx, [
    [0, `rgba(${tint},${a})`],
    [0.55, `rgba(${tint},${a * 0.7})`],
    [1, `rgba(${tint},0)`],
  ]);
  circle(g, 0, 0, rx);
  g.fill();
  g.restore();
}

/** The pointing ring that shows where to put a finger. */
export function hint(g: G, x: number, y: number, r: number, t: number, color = C.phosphor) {
  const k = (t * 0.9) % 1;
  g.lineWidth = Math.max(3, r * 0.1);
  g.strokeStyle = color;
  g.globalAlpha = 0.9;
  circle(g, x, y, r * 0.5);
  g.stroke();
  g.globalAlpha = 1 - k;
  circle(g, x, y, r * (0.5 + k * 0.7));
  g.stroke();
  g.globalAlpha = 1;
}

export const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
export const back = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
};

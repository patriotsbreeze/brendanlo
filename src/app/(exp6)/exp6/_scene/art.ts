/* Drawing by hand on a 2D canvas: type set tight, and a few shapes. */

export type G = CanvasRenderingContext2D;

/** Set a line with its letters closed up. track is in ems. Returns its width.
 * Letter by letter, because letterSpacing on a canvas is not everywhere yet;
 * each pair is measured, so kerning stays. */
export function tight(g: G, text: string, x: number, y: number, size: number, family: string, o: { weight?: number; track?: number; align?: "left" | "center" | "right"; draw?: boolean } = {}): number {
  const { weight = 900, track = -0.035, align = "left", draw = true } = o;
  g.font = `${weight} ${size}px ${family}`;
  const chars = [...text];
  const at: number[] = [];
  let w = 0;
  chars.forEach((c, i) => {
    at.push(w);
    const next = chars[i + 1];
    w += next ? g.measureText(c + next).width - g.measureText(next).width + track * size : g.measureText(c).width;
  });
  const x0 = align === "left" ? x : align === "center" ? x - w / 2 : x - w;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  if (draw) chars.forEach((c, i) => g.fillText(c, x0 + at[i], y));
  return w;
}

/** The same, broken into lines no wider than max. */
export function wrap(g: G, text: string, max: number, size: number, family: string, weight = 900, track = -0.035): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && tight(g, next, 0, 0, size, family, { weight, track, draw: false }) > max) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

export function blob(g: G, x: number, y: number, w: number, h: number, r: number, fill?: string) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
}

export function disc(g: G, x: number, y: number, r: number, fill: string) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

/** A limb, a stem, a road: a line with round ends. */
export function rod(g: G, pts: [number, number][], width: number, stroke: string) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = stroke;
  g.stroke();
}

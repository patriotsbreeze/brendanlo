/* The feast arch across the street, spelling the name in light bulbs. Plain
 * numbers, in metres from the middle of the road, because it is drawn twice:
 * as an SVG that is there with the first paint (Arch.tsx) and as the real
 * thing in the scene (gl/feast.ts). The two have to land on each other. */

export type P = [number, number];
export type Shape = "wide" | "tall";

/** Where the camera stands when you arrive. up: how far down the screen the
 * horizon is. The SVG's size and place in block.module.css come from these. */
export const START = {
  wide: { fov: 40, back: 17, up: 0.665 },
  tall: { fov: 52, back: 24, up: 0.5 },
};
/** Narrower than this and the arch is the tall one (block.module.css has the same number). */
export const TALL = 28 / 25;
export const EYE = 1.65;
export const ARCH_Z = -1;
/** Bulbs along a letter are this far apart. */
export const STEP = 0.145;

const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 14): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry];
  });

// one unit tall, y up
const FONT: Record<string, { w: number; s: P[][] }> = {
  B: { w: 0.62, s: [[[0, 0], [0, 1], ...arc(0.32, 0.76, 0.24, 0.24, 90, -90), [0, 0.52]], [[0, 0], ...arc(0.36, 0.26, 0.26, 0.26, -90, 90), [0, 0.52]]] },
  R: { w: 0.64, s: [[[0, 0], [0, 1], ...arc(0.34, 0.74, 0.27, 0.26, 90, -90), [0, 0.48]], [[0.3, 0.48], [0.64, 0]]] },
  E: { w: 0.54, s: [[[0.54, 1], [0, 1], [0, 0], [0.54, 0]], [[0, 0.52], [0.44, 0.52]]] },
  N: { w: 0.66, s: [[[0, 0], [0, 1], [0.66, 0], [0.66, 1]]] },
  D: { w: 0.66, s: [[[0, 0], [0, 1], ...arc(0.22, 0.5, 0.44, 0.5, 90, -90, 18), [0, 0]]] },
  A: { w: 0.72, s: [[[0, 0], [0.36, 1], [0.72, 0]], [[0.13, 0.34], [0.59, 0.34]]] },
  L: { w: 0.52, s: [[[0, 1], [0, 0], [0.52, 0]]] },
  O: { w: 0.74, s: [arc(0.37, 0.5, 0.37, 0.5, 90, 450, 30)] },
};

export type Letter = { ch: string; strokes: P[][] };

/** A row of letters, high tall, centred on 0, its feet on a gentle curve. */
function row(text: string, high: number, gap: number, y: number, rise: number, half: number): Letter[] {
  const total = [...text].reduce((s, c) => s + (c === " " ? 0.36 : FONT[c].w) * high + gap, -gap);
  let x = -total / 2;
  const out: Letter[] = [];
  for (const c of text) {
    if (c === " ") {
      x += 0.36 * high + gap;
      continue;
    }
    const f = FONT[c];
    const cx = x + (f.w * high) / 2;
    const lift = y + rise * (1 - (cx / half) ** 2);
    const lean = (-2 * rise * cx) / half ** 2;
    out.push({
      ch: c,
      strokes: f.s.map((s) =>
        s.map(([px, py]): P => {
          const dx = (px - f.w / 2) * high;
          const dy = py * high;
          return [cx + dx - dy * lean * 0.9, lift + dy + dx * lean];
        }),
      ),
    });
    x += f.w * high + gap;
  }
  return out;
}

const bow = (half: number, y: number, rise: number, n = 40): P[] => Array.from({ length: n + 1 }, (_, i) => {
  const x = (i / n - 0.5) * 2 * half;
  return [x, y + rise * (1 - (x / half) ** 2)];
});
const ring = (cx: number, cy: number, r: number): P[] => arc(cx, cy, r, r, 90, 450, 22);

export type String_ = { path: P[]; color: string; step: number; r: number };
export type Arch = {
  half: number;
  letters: Letter[];
  /** How wide a letter's painted channel is. */
  thick: number;
  /** Painted beams the bulbs sit on. */
  beams: { path: P[]; w: number; color: string }[];
  strings: String_[];
};

const GOLD = "#ffd27a";
const RED = "#ff6a4d";
const GREEN = "#7fd69a";
const BLUE = "#9fd4e6";

export function arch(shape: Shape): Arch {
  if (shape === "wide") {
    const half = 6.35;
    return {
      half,
      thick: 0.3,
      letters: row("BRENDAN LO", 1.42, 0.36, 5.05, 0.75, half),
      beams: [
        { path: bow(half, 4.6, 0.75), w: 0.16, color: "#f2dcb4" },
        { path: bow(half, 5.95, 1.55), w: 0.16, color: "#f2dcb4" },
      ],
      strings: [
        { path: bow(half, 4.6, 0.75), color: GOLD, step: 0.2, r: 0.045 },
        { path: bow(half, 5.95, 1.55), color: GOLD, step: 0.2, r: 0.045 },
        ...scallops(half, 5.95, 1.55, 13, 0.42, [RED, GREEN, BLUE]),
      ],
    };
  }
  const half = 4.7;
  return {
    half,
    thick: 0.32,
    letters: [...row("BRENDAN", 1.62, 0.3, 6.5, 0.45, half), ...row("LO", 1.62, 0.34, 4.42, 0.4, half)],
    beams: [
      { path: bow(half, 5.95, 0.42), w: 0.15, color: "#f2dcb4" },
      { path: bow(half, 8.05, 0.75), w: 0.15, color: "#f2dcb4" },
      { path: ring(-2.55, 5.2, 0.62), w: 0.13, color: "#d8432f" },
      { path: ring(2.55, 5.2, 0.62), w: 0.13, color: "#d8432f" },
    ],
    strings: [
      { path: bow(half, 5.95, 0.42), color: GOLD, step: 0.22, r: 0.05 },
      { path: bow(half, 8.05, 0.75), color: GOLD, step: 0.22, r: 0.05 },
      ...scallops(half, 8.05, 0.75, 9, 0.46, [RED, GREEN, BLUE]),
      ...[-2.55, 2.55].flatMap((x): String_[] => [
        { path: ring(x, 5.2, 0.62), color: RED, step: 0.2, r: 0.05 },
        { path: ring(x, 5.2, 0.36), color: GOLD, step: 0.18, r: 0.045 },
        { path: ring(x, 5.2, 0.14), color: GREEN, step: 0.18, r: 0.045 },
      ]),
    ],
  };
}

/** Half rounds standing along the top beam, in turning colors. */
function scallops(half: number, y: number, rise: number, n: number, high: number, colors: string[]): String_[] {
  const w = (half * 2) / n;
  return Array.from({ length: n }, (_, i) => {
    const cx = (i + 0.5) * w - half;
    const cy = y + rise * (1 - (cx / half) ** 2) + 0.06;
    const lean = (-2 * rise * cx) / half ** 2;
    const mid = i === (n - 1) / 2;
    return {
      path: arc(cx, cy, w * 0.46, mid ? high * 2 : high, 180, 0, 16).map(([x, yy]): P => [x, yy + (x - cx) * lean]),
      color: colors[Math.abs(i - (n - 1) / 2) % colors.length],
      step: 0.17,
      r: 0.042,
    };
  });
}

/** Points every step along a path, as an SVG dash of 0 and that gap lands them. */
export function beads(path: P[], step: number): P[] {
  const out: P[] = [];
  let left = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    const l = Math.hypot(bx - ax, by - ay);
    while (left <= l) {
      out.push([ax + ((bx - ax) * left) / l, ay + ((by - ay) * left) / l]);
      left += step;
    }
    left -= l;
  }
  return out;
}

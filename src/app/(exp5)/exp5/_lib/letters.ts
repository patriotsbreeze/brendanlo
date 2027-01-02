import type { Paint } from "./look";

/* His name as wooden blocks, each letter two to four of them. The same shapes
 * draw the flat poster (an SVG, in the page from the first paint) and the
 * toy it turns into, so the two can sit exactly on top of each other. */

export type Pt = [number, number];
/** One block: its outline, any holes drilled through it, its paint. */
export type Block = { paint: Paint; outline: Pt[]; holes?: Pt[][] };
export type Letter = { w: number; blocks: Block[]; /** where a marble lands on top */ top: Pt };

const TAU = Math.PI * 2;
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
const bar = (paint: Paint, x: number, y: number, w: number, h: number): Block => ({
  paint,
  outline: [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ],
});
const disc = (cx: number, cy: number, r: number): Pt[] => arc(cx, cy, r, 0, TAU, 40).slice(0, -1);
/** Flat on the left, half round on the right. */
const dee = (paint: Paint, x: number, y: number, w: number, h: number, hole: number): Block => ({
  paint,
  outline: [[x, y], ...arc(x + w - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2, 26), [x, y + h]],
  holes: [disc(x + (w - h / 2) * 0.86, y + h / 2, hole)],
});

export const H = 3;
const G = 0.05; // the seam between two blocks

const LETTERS: Record<string, (p: Paint[]) => Letter> = {
  B: ([a, b, c]) => ({
    w: 2.2,
    top: [1, 3],
    blocks: [bar(a, 0, 0, 0.8, 3), dee(b, 0.8 + G, 1.52, 1.2, 1.48, 0.3), dee(c, 0.8 + G, 0, 1.35, 1.48, 0.3)],
  }),
  R: ([a, b, c]) => ({
    w: 2.2,
    top: [1, 3],
    blocks: [
      bar(a, 0, 0, 0.8, 3),
      dee(b, 0.8 + G, 1.3, 1.3, 1.7, 0.36),
      {
        paint: c,
        outline: [
          [0.8 + G, 1.3 - G],
          [0.8 + G, 0.62],
          [1.22, 0],
          [2.2, 0],
          [1.45, 1.3 - G],
        ],
      },
    ],
  }),
  E: ([a, b, c, d]) => ({
    w: 1.95,
    top: [0.95, 3],
    blocks: [bar(a, 0, 0, 0.8, 3), bar(b, 0.8 + G, 2.2, 1.1, 0.8), bar(c, 0.8 + G, 1.14, 0.88, 0.72), bar(d, 0.8 + G, 0, 1.1, 0.8)],
  }),
  N: ([a, b, c]) => ({
    w: 2.42,
    top: [1.2, 2.35],
    blocks: [
      bar(a, 0, 0, 0.72, 3),
      {
        paint: b,
        outline: [
          [0.72 + G, 3],
          [0.72 + G, 1.78],
          [1.7 - G, 0],
          [1.7 - G, 1.22],
        ],
      },
      bar(c, 1.7, 0, 0.72, 3),
    ],
  }),
  D: ([a, b]) => ({
    w: 2.4,
    top: [1, 3],
    blocks: [bar(a, 0, 0, 0.8, 3), { ...dee(b, 0.8 + G, 0, 1.55, 3, 0.3), holes: [[...arc(1.22, 1.5, 0.66, -Math.PI / 2, Math.PI / 2, 22)]] }],
  }),
  A: ([a, b]) => ({
    w: 2.7,
    top: [1.35, 3],
    blocks: [
      {
        paint: a,
        outline: [[0, 0], [0.87, 0], ...arc(1.35, 0, 0.48, Math.PI, 0, 18), [1.83, 0], [2.7, 0], [2.06, 2.02], [0.64, 2.02]],
        holes: [disc(1.35, 1.28, 0.3)],
      },
      {
        paint: b,
        outline: [
          [0.655, 2.02 + G],
          [2.045, 2.02 + G],
          [1.735, 3],
          [0.965, 3],
        ],
      },
    ],
  }),
  L: ([a, b]) => ({ w: 2, top: [0.4, 3], blocks: [bar(a, 0, 0, 0.85, 3), bar(b, 0.85 + G, 0, 1.1, 0.85)] }),
  O: ([a, b]) => ({
    w: 3,
    top: [1.5, 3],
    blocks: [
      { paint: a, outline: [...arc(1.5 - G / 2, 1.5, 1.5, Math.PI / 2, Math.PI * 1.5, 36), ...arc(1.5 - G / 2, 1.5, 0.6, Math.PI * 1.5, Math.PI / 2, 24)] },
      { paint: b, outline: [...arc(1.5 + G / 2, 1.5, 1.5, -Math.PI / 2, Math.PI / 2, 36), ...arc(1.5 + G / 2, 1.5, 0.6, Math.PI / 2, -Math.PI / 2, 24)] },
    ],
  }),
};

const NAME: [string, Paint[]][] = [
  ["B", ["tomato", "marigold", "pink"]],
  ["R", ["cream", "tomato", "sky"]],
  ["E", ["marigold", "pink", "cream", "tomato"]],
  ["N", ["pink", "cream", "marigold"]],
  ["D", ["jade", "cream"]],
  ["A", ["marigold", "tomato"]],
  ["N", ["cream", "tomato", "sky"]],
  ["L", ["pink", "marigold"]],
  ["O", ["tomato", "cream"]],
];

export type Placed = Letter & { char: string; x: number; row: number };
const SPACE = 0.24;
export const ROW = 3.55; // from one row's floor to the next, on the poster

/** The letters set in rows. wide: BRENDAN, then LO at the right, which leaves
 * the bottom left for words. narrow: BREN DAN LO, so they stay big on a phone. */
export function poster(narrow: boolean): { w: number; h: number; letters: Placed[]; rows: number } {
  const rows = narrow ? [4, 3, 2] : [7, 2];
  const letters: Placed[] = [];
  let i = 0;
  let w = 0;
  rows.forEach((n, row) => {
    let x = 0;
    for (let k = 0; k < n; k++, i++) {
      const [char, paints] = NAME[i];
      const l = LETTERS[char](paints);
      letters.push({ ...l, char, x, row });
      x += l.w + SPACE;
    }
    w = Math.max(w, x - SPACE);
  });
  if (!narrow) {
    const lo = letters.filter((l) => l.row === 1);
    const last = lo[lo.length - 1];
    const by = w - (last.x + last.w);
    lo.forEach((l) => (l.x += by));
  }
  return { w, h: (rows.length - 1) * ROW + H, letters, rows: rows.length };
}

/** Two brass wires over the first row, on a peg a letter, falling to the
 * right. y is the marble's middle, from that row's floor. */
export function rail(p: { letters: Placed[] }) {
  const over = p.letters.filter((l) => l.row === 0);
  const end = over[over.length - 1];
  const a: Pt = [0.55, 4.72];
  const b: Pt = [end.x + end.w - 0.36, 3.62];
  const at = (x: number) => a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  const pegs = over.map((l, i) => l.x + (i === over.length - 1 ? l.w - 0.36 : l.char === "A" ? 1.35 : 0.4));
  /** Where a small arm holds the marble until the page is scrolled. */
  const gate = over[2].x + over[2].w - 0.1;
  return { a, b, at, pegs, gate };
}

const n2 = (n: number) => String(Math.round(n * 100) / 100);
const n3 = (n: number) => String(Math.round(n * 1000) / 1000);
/** The curves above are short straight lines, for the saw. Drawn flat and big
 * those corners show, so a run of points is joined with a curve through them
 * (Catmull-Rom) wherever it bends only a little. */
function smooth(o: Pt[]) {
  const n = o.length;
  const at = (i: number) => o[(i + n) % n];
  const soft = (i: number) => {
    const [a, b, c] = [at(i - 1), at(i), at(i + 1)];
    const u = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const v = Math.atan2(c[1] - b[1], c[0] - b[0]);
    const turn = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u)));
    return turn > 1e-3 && turn < 0.3;
  };
  let d = `M${n2(at(0)[0])} ${n2(H - at(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const [p, q] = [soft(i), soft(i + 1)];
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if ((!p && !q) || len > 0.5) {
      d += `L${n2(c[0])} ${n2(H - c[1])}`;
      continue;
    }
    // at the end of a curve the line leaves the way the curve was going
    const t1 = p ? [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6] : [(c[0] - b[0]) / 3, (c[1] - b[1]) / 3];
    const t2 = q ? [(e[0] - b[0]) / 6, (e[1] - b[1]) / 6] : [(c[0] - b[0]) / 3, (c[1] - b[1]) / 3];
    const k = (t: number[]) => Math.min(1, (len * 0.42) / (Math.hypot(t[0], t[1]) || 1));
    d += `C${n3(b[0] + t1[0] * k(t1))} ${n3(H - b[1] - t1[1] * k(t1))} ${n3(c[0] - t2[0] * k(t2))} ${n3(H - c[1] + t2[1] * k(t2))} ${n3(c[0])} ${n3(H - c[1])}`;
  }
  return `${d}Z`;
}
/** A block as an SVG path, y down, for a letter whose top left is 0, 0. */
export const pathOf = (b: Block) => [b.outline, ...(b.holes ?? [])].map(smooth).join("");

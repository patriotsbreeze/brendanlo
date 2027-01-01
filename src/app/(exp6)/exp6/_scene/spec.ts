import type { Press } from "./press";
import type { Print, Look } from "./prints";
import type { G } from "./art";
import { tight, wrap } from "./art";
import type { Dye } from "./palette";
import { W } from "./shapes";
import type { Data, StopId } from "./types";

/* How a stretch of ribbon is described: what is printed on it and where,
 * measured from the point that stands at the anchor when it is shown. */

export type Spec = {
  /** its left edge and its width along the ribbon */
  s: number;
  w: number;
  /** from and to across it, -1..1; most pictures leave the same margin */
  v?: [number, number];
  look?: Look;
  /** a picture, no wider than px, or something drawn */
  pic?: { url: string; px: number };
  draw?: { px: [number, number]; pics?: string[]; fn: (g: G, w: number, h: number, pics: ImageBitmap[]) => void };
  /** it can be taken off: which sheet of its story it is; 0 is the play */
  sheet?: number;
  /** a piece that lies on the play and can be moved about on it */
  loose?: number;
  /** a tap on it follows this stop's own link */
  link?: StopId;
};

/** One project's stretch: how far it runs either side of its anchor. */
export type Stretch = { a: number; b: number; specs: Spec[] };

export type Ctx = {
  narrow: boolean;
  /** the view's width where the ribbon is 3.3 of 10 high */
  vw: number;
  family: string;
  dye: Dye;
  story: Data["stories"][number];
  gap: number;
};

/** A loose piece on a sheet: its middle, 0..1 from the sheet's top left, how
 * far it stands off, how it is turned and curled, and its scale. */
export type Part = { x: number; y: number; z: number; turn: number; curl: number; size: number };

/** What a play may use to change its sheet and the ribbon behind it. */
export type Tools = {
  family: string;
  reduced: boolean;
  wake(): void;
  redraw(): void;
  print(): Print;
  pulse(strength: number): void;
  tell(name: string, value: number | string): void;
  press: Press;
  story: Data["stories"][number];
  parts: Part[];
};

/** The first sheet of a story: the part you play with. u and v run 0..1 from
 * its top left corner. */
export type Play = {
  px: [number, number];
  draw(g: G, w: number, h: number): void;
  press?(u: number, v: number, first: boolean): void;
  release?(): void;
  set?(name: string, value: number | string): void;
  open?(): void;
  close?(): void;
  frame?(dt: number): boolean;
  /** Its pictures, before it is first drawn. */
  ready?(): Promise<void>;
  cursor?: string;
  dispose?(): void;
};

let probe: G | null = null;
const measure = () => (probe ??= document.createElement("canvas").getContext("2d")!);

/** Type printed along the ribbon. s is its middle unless side says otherwise. */
export function words(c: { family: string }, lines: string[], s: number, size: number, color: string, o: { side?: "left" | "right" | "center"; lead?: number; weight?: number; track?: number; px?: number; y?: number } = {}): Spec {
  const { side = "center", lead = 0.76, weight = 900, track = -0.035, px = 150, y = 0 } = o;
  const g = measure();
  const wide = Math.max(...lines.map((t) => tight(g, t, 0, 0, 100, c.family, { weight, track, draw: false }))) / 100;
  const w = (wide + 0.06) * size;
  const h = (0.98 + (lines.length - 1) * lead) * size;
  const scale = Math.min(px, 2048 / w);
  const top = (y + h / 2) / (W / 2);
  return {
    s: side === "center" ? s - w / 2 : side === "left" ? s : s - w,
    w,
    v: [top - (2 * h) / W, top],
    draw: {
      px: [Math.round(w * scale), Math.round(h * scale)],
      fn(g, cw) {
        const f = size * (cw / w);
        g.fillStyle = color;
        // capitals sit in the middle of the band
        lines.forEach((t, i) => tight(g, t, 0.03 * f, f * (0.49 + 0.289 + i * lead), f, c.family, { weight, track }));
      },
    },
  };
}

export const breakLines = (c: { family: string }, text: string, wide: number, size: number, weight = 900) => wrap(measure(), text, (wide / size) * 100, 100, c.family, weight);

/** The margin pictures leave to the ribbon's edges. */
export const V = 0.88;
/** A picture as tall as the ribbon allows. */
export function shotSpec(s: number, shot: { small: string; aspect: number }, sheet: number, phone: boolean): Spec {
  const w = V * W * shot.aspect;
  return { s, w, v: [-V, V], pic: { url: shot.small, px: phone ? 471 : 1024 }, look: { round: phone ? 0.2 : 0.1, sheen: 0.35 }, sheet };
}

/** Pictures side by side from s on. */
export function row(from: number, shots: { small: string; aspect: number }[], phone: boolean, first = 1, gap = 0.2): { specs: Spec[]; end: number } {
  let s = from;
  const specs = shots.map((shot, i) => {
    const spec = shotSpec(s, shot, first + i, phone);
    s += spec.w + gap;
    return spec;
  });
  return { specs, end: s - gap };
}

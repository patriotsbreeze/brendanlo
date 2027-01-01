/* A show is what is on one channel. The same object draws it small, by
 * itself, on its set in the room, and full size for a visitor to play with. */

export type G = CanvasRenderingContext2D;
export type Box = { x: number; y: number; w: number; h: number };

/** Where a show may put things. free leaves out what the page lays over it. */
export type Frame = { w: number; h: number; free: Box; full: boolean; wide: boolean };

export type Fonts = { big: string; text: string };
export type Pics = Record<string, ImageBitmap | undefined>;

export type Show = {
  /** The picture's color just now, which is the light it throws. */
  glow: [number, number, number];
  draw(g: G, f: Frame, t: number, dt: number): void;
  /** A finger or the mouse, in the frame's own units. True if it took hold. */
  press?(x: number, y: number, f: Frame): boolean;
  drag?(x: number, y: number, f: Frame): void;
  release?(): void;
  hover?(x: number, y: number, f: Frame): boolean;
  /** The remote's OK key. */
  act?(): void;
  key?(digit: number): boolean;
  /** What to do, and what OK does, for the remote's display. */
  say(): string;
  ok(): string | null;
  /** Reduced motion: hold still at the frame that says the most. */
  still?: boolean;
};

export type Sfx = { knock(hz?: number, vel?: number, fall?: number): void; puff(hz?: number, vel?: number, fall?: number, q?: number): void };

export type Ctx = { fonts: Fonts; pics: Pics; sfx: Sfx; still: boolean; takes: { text: string; why: string[] }[]; small: string[] };

import type { PerspectiveCamera, Scene, Texture, WebGLRenderer } from "three";

/* The shapes shared by the page (Theater, GlBox) and the 3d engine. The
 * page side only ever imports types from here, so three stays in the lazy
 * engine chunk. */

export type SceneId = "vizweight" | "pickle-ai" | "sidewalk";

export type Screens = { big: string; small: string }[];

/** What a box hands the engine: serializable, strings and numbers only. */
export type SceneCfg =
  | { id: "vizweight"; screens: Screens; plate: string; start: number }
  | { id: "pickle-ai"; screens: Screens; start: number }
  | { id: "sidewalk"; labels: Record<string, string> }; // status -> legend label (the hover readout)

export type Rect = { x: number; y: number; w: number; h: number }; // box px
/** How far the canvas runs past the box on each side, in px (desktop phone
 * stages: out to the stage's edges, so a court isn't cut at the box). The
 * scene composes for the box and draws the rest around it. */
export type Bleed = {
  l: number;
  t: number;
  r: number;
  b: number;
  /** a part of the box (box px) the scene keeps clear: the street map's
   * inset, or a phone stage's step list on desktop */
  keep?: Rect | null;
};
export type PinPos = { x: number; y: number }; // anchor, box px
export type FrameInfo = {
  id: SceneId;
  pins: Record<string, PinPos>;
  hit: Rect | null;
  /** other drawn things a label must not cover (the plate) */
  avoid?: Rect[];
};

export interface GlScene {
  readonly id: SceneId;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** Settles when the textures the current step needs are on the GPU. */
  ready(): Promise<void>;
  /** Aspect class and fit for a w x h box (the canvas is that plus the
   * bleed); ignored while w < 2 or h < 2. */
  layout(w: number, h: number, bleed: Bleed): void;
  /** -1..1 over the stage, null when the pointer leaves. */
  point(nx: number | null, ny: number | null): void;
  /** 0..1 view progress of the box (phones). */
  scroll(p: number): void;
  step(k: number, animate: boolean): void;
  /** Each row's status (sidewalk); snap skips the rise. */
  statuses?(s: string[], snap: boolean): void;
  /** The row under box px (x, y), or -1. */
  hover?(x: number, y: number): number;
  /** The readout for a row. */
  readout?(i: number): string | null;
  /** Start the arrival settle (desktop switch from another 3d stage). */
  arrive(): void;
  /** Advance springs by dt seconds; true while anything still moves. */
  update(dt: number): boolean;
  /** Pin anchors and the hit rect, in box px, after update(). */
  frame(w: number, h: number): FrameInfo;
  /** Screen urls the scene shows now (kept out of texture eviction). */
  showing(): string[];
  dispose(): void;
}

/** What the engine gives a scene. */
export type SceneCtx = {
  renderer: WebGLRenderer;
  env: Texture;
  reduced: boolean;
  narrow: boolean;
  tier: "mid" | "high";
  /** A screen texture from the LRU (shared across scenes). */
  screen(url: string): Promise<Texture>;
  /** That screen texture if it is loaded and still held, else null. Scenes keep
   * no references of their own: the LRU may dispose anything they don't show. */
  peek(url: string): Texture | null;
  /** A texture outside the LRU, owned by the scene. */
  texture(url: string): Promise<Texture>;
  /** Ask for a frame. */
  invalidate(): void;
};

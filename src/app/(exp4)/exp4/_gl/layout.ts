/* Which sets there are, what each one is tuned to, and where it stands: once
 * for a wide screen (a heap) and once for a phone (a tower two sets wide). */

export type Model = "console" | "silver" | "portable" | "ball" | "monitor" | "table" | "cube" | "pocket";
export type Spot = { x: number; y: number; z: number; ry?: number; rz?: number; s?: number };
export type SetPlan = {
  /** 1 to 7 stories, 8 smaller things, 9 takes. */
  ch: number;
  /** For channel 8: which of the smaller things. */
  item?: number;
  model: Model;
  color?: string;
  panel?: string;
  legs?: boolean;
  ear?: boolean;
  /** Its letter when the heap spells his name: wide, tall. */
  letter?: [string, string];
  wide: Spot;
  tall: Spot;
};

export const WALL_Z = -0.12;

export const SETS: SetPlan[] = [
  { ch: 1, model: "console", letter: ["O", "L"], wide: { x: -0.04, y: 0, z: 0.86 }, tall: { x: -0.5, y: 0, z: 0.8, s: 0.94 } },
  { ch: 4, model: "silver", letter: ["L", "D"], wide: { x: -1.3, y: 0, z: 0.82, ry: 0.1 }, tall: { x: -0.76, y: 0.922, z: 0.74, ry: 0.05, s: 0.9 } },
  { ch: 2, model: "table", color: "#1b7370", letter: [" ", "O"], legs: true, wide: { x: 1.24, y: 0, z: 0.84, ry: -0.09 }, tall: { x: 0.72, y: 0, z: 0.8, ry: -0.05, s: 0.92 } },
  { ch: 3, model: "monitor", letter: ["A", "N"], wide: { x: -0.4, y: 0.982, z: 0.74, ry: 0.04 }, tall: { x: 0.73, y: 0.738, z: 0.72, ry: -0.04, s: 0.96 } },
  { ch: 5, model: "portable", color: "#e2a11f", letter: ["D", "E"], wide: { x: -1.32, y: 0.942, z: 0.74, ry: 0.17, s: 1.06 }, tall: { x: -0.76, y: 1.768, z: 0.72, ry: 0.08 } },
  { ch: 6, model: "ball", color: "#d8481a", letter: ["N", "R"], wide: { x: 0.54, y: 0.982, z: 0.86, ry: -0.05 }, tall: { x: 0.75, y: 2.198, z: 0.74, ry: -0.06, s: 0.84 } },
  { ch: 7, model: "cube", color: "#8e2b16", letter: [" ", "N"], wide: { x: 1.42, y: 0.802, z: 0.76, ry: -0.15, s: 1.3 }, tall: { x: 0.74, y: 1.448, z: 0.72, ry: -0.08, s: 1.22 } },
  { ch: 9, model: "table", color: "#3b6b4d", letter: ["B", "B"], legs: false, wide: { x: -0.46, y: 1.724, z: 0.72, ry: 0.05, s: 0.94 }, tall: { x: -0.74, y: 2.41, z: 0.7, ry: 0.04, s: 0.86 } },
  // the smaller things
  { ch: 8, item: 0, model: "cube", color: "#efe2c6", panel: "#2b1b13", letter: ["N", " "], wide: { x: 1.46, y: 1.6, z: 0.72, ry: -0.2, s: 1.0 }, tall: { x: -0.07, y: 1.855, z: 0.7, ry: 0.06, s: 0.6 } },
  { ch: 8, item: 1, model: "portable", color: "#1b7370", wide: { x: 0.36, y: 2.398, z: 0.68, ry: -0.08, s: 0.82 }, tall: { x: -0.06, y: 2.224, z: 0.68, ry: -0.05, s: 0.52 } },
  { ch: 8, item: 2, model: "cube", color: "#c58a2a", letter: ["R", " "], wide: { x: 0.5, y: 1.862, z: 0.66, ry: 0.05, s: 0.88 }, tall: { x: -0.09, y: 1.412, z: 0.7, ry: -0.05, s: 0.72 } },
  { ch: 8, item: 3, model: "pocket", color: "#e2a11f", wide: { x: 2.02, y: 0.505, z: 0.94, ry: -0.22, s: 1.1 }, tall: { x: -0.98, y: 3.364, z: 0.7, ry: 0.1, s: 0.56 } },
  { ch: 8, item: 4, model: "cube", color: "#2f5a46", ear: true, wide: { x: 1.42, y: 2.215, z: 0.7, ry: -0.05, s: 0.78 }, tall: { x: -0.98, y: 2.995, z: 0.68, ry: 0.06, s: 0.6 } },
  { ch: 8, item: 5, model: "pocket", color: "#d8481a", letter: ["E", " "], wide: { x: 0.965, y: 1.6, z: 0.9, ry: 0.1, s: 1.12 }, tall: { x: -0.67, y: 2.995, z: 0.78, ry: 0.12, s: 0.66 } },
  { ch: 8, item: 6, model: "cube", color: "#a3672f", panel: "#2b1b13", letter: [" ", "A"], wide: { x: 2.04, y: 0, z: 0.96, ry: -0.3, s: 0.82 }, tall: { x: -0.08, y: 0.922, z: 0.74, ry: 0.03, s: 0.8 } },
  { ch: 8, item: 7, model: "pocket", color: "#7fa39a", wide: { x: 0.05, y: 0.982, z: 0.84, ry: 0.16, s: 0.82 }, tall: { x: 1.2, y: 0, z: 1.02, ry: -0.3, s: 0.8 } },
];

/** Where else things stand. */
export const PLACES = {
  wide: { sitter: { x: 0.36, z: 2.62, s: 0.86, ry: 0.04 }, cat: { x: -0.72, y: 2.37, z: 0.52, ry: 0.3, s: 1.25 }, window: { x: 2.5, y: 2.36 }, wall: 4.4, half: 6.2 },
  tall: { sitter: { x: -0.02, z: 2.0, s: 0.72, ry: 0 }, cat: { x: -0.44, y: 2.995, z: 0.5, ry: -0.2, s: 0.95 }, window: { x: 0.62, y: 3.36 }, wall: 6.4, half: 3 },
};

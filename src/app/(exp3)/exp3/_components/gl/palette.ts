import { Color } from "three";

/* Every color on the street. Shadows, fog and reflections come from the sky's
 * own colors (paint.ts), so nothing here is grey. */

export const SKY = { zenith: "#0d4658", upper: "#267080", middle: "#74659c", low: "#f08059", horizon: "#ffb257", sun: "#fff0c4", back: "#4a6480" };

export const C = {
  asphalt: "#2a2d4d",
  slab: "#5a5070",
  kerb: "#8a7a86",
  plum: "#7a3a4b",
  brick: "#a8483f",
  ochre: "#c58a3e",
  teal: "#2a6b70",
  rose: "#bf6a6d",
  bottle: "#1c5449",
  ink: "#2a2f5b",
  stone: "#e6c8a2",
  iron: "#243048",
  wood: "#7b4a35",
  walnut: "#4c2c2c",
  lamp: "#ffc268",
  bulb: "#ffdc94",
  sign: "#0b5a45",
  white: "#f2efe4",
  taxi: "#ffbe3d",
  dark: "#14233a",
  red: "#d8432f",
  pink: "#ef7f86",
  leaf: "#5d7a35",
  leaf2: "#c79a35",
  skin: "#c8875c",
} as const;

/** A palette color as linear r, g, b, the way shaders add light. */
export const lin = (hex: string): [number, number, number] => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};
/** Two colors mixed. */
export const mix = (a: string, b: string, t: number) => `#${new Color(a).lerp(new Color(b), t).getHexString()}`;
export const glsl = (hex: string, k = 1) => {
  const [r, g, b] = lin(hex);
  return `vec3(${(r * k).toFixed(4)}, ${(g * k).toFixed(4)}, ${(b * k).toFixed(4)})`;
};

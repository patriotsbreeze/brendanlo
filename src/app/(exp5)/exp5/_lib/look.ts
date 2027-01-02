/* The run's colors, once, for the page's CSS and for the scene. One ground at
 * a time; the paints on the toys are the same few everywhere. */

export const PAINT = {
  cobalt: "#2347D6",
  tomato: "#E9432B",
  marigold: "#F8AE1C",
  jade: "#17966B",
  pink: "#F59DB6",
  cream: "#F6EEDF",
  navy: "#17235C",
  sky: "#8CC8F2",
} as const;
export type Paint = keyof typeof PAINT;

/** The stops, in order. The last is the end of the run. */
export const STOPS = [
  "top",
  "vizweight",
  "sidewalk",
  "healthar",
  "pickle-ai",
  "resource",
  "proteus",
  "trading",
  "smaller",
  "takes",
  "end",
] as const;
export type StopId = (typeof STOPS)[number];

/** Stops whose words stand at the right, so the marble crosses the window. */
export const RIGHT: ReadonlySet<StopId> = new Set<StopId>(["sidewalk", "pickle-ai", "proteus", "smaller"]);

/** ground, the words on it (4.5:1 or better), and its shadow: always a darker
 * version of the ground, never gray. */
export type Look = { ground: string; ink: string; shade: string };
export const LOOKS: Record<StopId, Look> = {
  top: { ground: "#2B50E2", ink: "#FFF1D6", shade: "#1630A0" },
  vizweight: { ground: "#FDB51F", ink: "#1B2370", shade: "#DD8708" },
  sidewalk: { ground: "#F9A9BF", ink: "#6B0F2A", shade: "#DD7594" },
  healthar: { ground: "#F2543C", ink: "#2E0406", shade: "#BE2C1B" },
  "pickle-ai": { ground: "#2FB887", ink: "#05302A", shade: "#158560" },
  resource: { ground: "#9BD2F7", ink: "#12307F", shade: "#64A5DA" },
  proteus: { ground: "#FF8B3D", ink: "#4A1002", shade: "#D95F12" },
  trading: { ground: "#B5E6CE", ink: "#0B4A38", shade: "#7DC2A3" },
  smaller: { ground: "#FFDD55", ink: "#7A1B0E", shade: "#E5B31C" },
  takes: { ground: "#CF2149", ink: "#FFF1E4", shade: "#96102F" },
  end: { ground: "#2B50E2", ink: "#FFF1D6", shade: "#1630A0" },
};

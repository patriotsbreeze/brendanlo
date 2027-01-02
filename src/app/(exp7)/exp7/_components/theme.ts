/** Each project's sheet, kerb and square on the card: ground, ink on it, and
 * a third color for buttons. The course's own paints (scene/look.ts). */
export const THEME: Record<string, { ground: string; ink: string; pop: string }> = {
  vizweight: { ground: "#ffbb22", ink: "#4a0d30", pop: "#e0301f" },
  sidewalk: { ground: "#1d5fd0", ink: "#fff0dc", pop: "#ffbb22" },
  healthar: { ground: "#c9261a", ink: "#fff0dc", pop: "#ffbb22" },
  "pickle-ai": { ground: "#0d6a45", ink: "#fff0dc", pop: "#ffbb22" },
  resource: { ground: "#7fd0ea", ink: "#4a0d30", pop: "#ffbb22" },
  proteus: { ground: "#4a0d30", ink: "#fff0dc", pop: "#f4849c" },
  trading: { ground: "#b81a55", ink: "#fff0dc", pop: "#ffbb22" },
  takes: { ground: "#f4849c", ink: "#4a0d30", pop: "#ffbb22" },
  club: { ground: "#fff0dc", ink: "#4a0d30", pop: "#ffbb22" },
};

/** The plaza's color at each stop; pink where it isn't said. */
export const COAT: Record<string, "pink" | "sky" | "yellow"> = { vizweight: "sky", sidewalk: "yellow", "pickle-ai": "sky", resource: "yellow", trading: "sky", club: "sky" };

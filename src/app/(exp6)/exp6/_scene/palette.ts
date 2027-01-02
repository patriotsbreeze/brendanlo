/* Every colour of the page, for the scene and for the CSS alike.
 *
 * field: the backdrop. shade: a shadow on it. ink: words on it (4.5:1).
 * front, back: the two sides of the ribbon. print: ink on the front.
 * Fronts are the projects' own colours (content.ts), some of them turned up
 * so that neighbours on the ribbon go together. */

export type Dye = { field: string; shade: string; ink: string; front: string; print: string; back: string };

export const DYES = {
  start: { field: "#ff9db8", shade: "#e5688c", ink: "#4a0620", front: "#d42a17", print: "#fff0e8", back: "#ffb23e" },
  vizweight: { field: "#8ccdf5", shade: "#3f8fd4", ink: "#0f1e3d", front: "#f29900", print: "#0f1e3d", back: "#2456d6" },
  sidewalk: { field: "#ffc93c", shade: "#dd8d08", ink: "#17301f", front: "#1c5a41", print: "#e2ebe3", back: "#ef4e2f" },
  healthar: { field: "#ff9482", shade: "#e0604b", ink: "#2c0907", front: "#3a3a3c", print: "#f4f2ef", back: "#2cbfe4" },
  "pickle-ai": { field: "#6aa5f3", shade: "#437bdb", ink: "#04132f", front: "#2d6a4f", print: "#f3f5ea", back: "#f6dc3b" },
  resource: { field: "#bcd47a", shade: "#7f9f31", ink: "#3a2230", front: "#a8566a", print: "#fff0ea", back: "#f6c3b0" },
  proteus: { field: "#ffb562", shade: "#e07c22", ink: "#22186b", front: "#4a3fb5", print: "#ffe9d2", back: "#ff6f91" },
  trading: { field: "#8edcc0", shade: "#43a888", ink: "#5a0c16", front: "#b3202c", print: "#fff1ec", back: "#ffc4c0" },
  smaller: { field: "#cdb0f2", shade: "#a27cda", ink: "#2b0b4e", front: "#ffd84d", print: "#5a1240", back: "#e0479b" },
  takes: { field: "#c9281a", shade: "#8f0f12", ink: "#fff1e8", front: "#ffc9d6", print: "#a3122a", back: "#8e0f2a" },
  end: { field: "#ff9db8", shade: "#e5688c", ink: "#4a0620", front: "#d42a17", print: "#fff0e8", back: "#ffb23e" },
} satisfies Record<string, Dye>;

export type Part = keyof typeof DYES;
export const PARTS = Object.keys(DYES) as Part[];

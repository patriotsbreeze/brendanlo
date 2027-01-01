/* What a tab was last filtered to, as this browser keeps it: in localStorage, for tab
 * clicks, and in a cookie the layout reads, so that a reload is drawn that way by the
 * server. Not "use client", as the layout calls it. */

export type Saved = { q: string; on: Record<string, string[]>; sort: string; desc: boolean; hideSkip: boolean };

/** What still makes sense of it, or null for nothing at all. Never throws: whatever
 * is in the cookie, the page has to open. */
export function sound(raw: string | null | undefined): Partial<Saved> | null {
  try {
    const s = JSON.parse(raw ?? "null") as Partial<Saved> | null;
    if (!s || typeof s !== "object") return null;
    const on =
      s.on && typeof s.on === "object"
        ? Object.entries(s.on).filter(([, v]) => Array.isArray(v) && v.every((x) => typeof x === "string"))
        : null;
    return {
      ...(typeof s.q === "string" && { q: s.q }),
      ...(on && { on: Object.fromEntries(on) }),
      ...(typeof s.sort === "string" && { sort: s.sort }),
      ...(typeof s.desc === "boolean" && { desc: s.desc }),
      ...(typeof s.hideSkip === "boolean" && { hideSkip: s.hideSkip }),
    };
  } catch {
    return null;
  }
}

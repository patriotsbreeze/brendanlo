import type { Rect } from "./walk";

/* Where on the page the picture is clear: beside the sign on a wide window,
 * above the sheet on a phone. block.module.css draws the same numbers. */

export const NAV = 76;
export const SIDE: Record<string, "left" | "right"> = { vizweight: "left", sidewalk: "right", healthar: "left", "pickle-ai": "right", resource: "left", proteus: "right", trading: "left", posters: "right", takes: "left", end: "left" };
const PHONE = new Set(["vizweight", "sidewalk", "healthar", "pickle-ai"]);

/** The sign is this wide, at this distance from the edge. */
export const signWidth = (w: number) => Math.min(460, Math.max(340, w * 0.31));
const GAP = 36;

function beside(id: string, w: number, h: number): Rect {
  if (w < 768) return { x: 10, y: 62, w: w - 20, h: h * 0.6 - 74 };
  const s = signWidth(w) + GAP * 2;
  return { x: SIDE[id] === "left" ? s - 12 : 24, y: NAV, w: w - s - 12, h: h - NAV - 34 };
}

export const frame = {
  /** All of the clear part, with your phone in its corner. */
  free: beside,
  /** What is left of it for the shop. */
  shop(id: string, w: number, h: number): Rect {
    const r = beside(id, w, h);
    if (w < 768 || !PHONE.has(id)) return r;
    return { ...r, w: r.w - Math.min(r.h * 0.6, 470) * 0.46 - 40 };
  },
  /** Where the phone is held up to be read. */
  full(w: number, h: number): Rect {
    return w < 768 ? { x: 14, y: 66, w: w - 28, h: h - 66 - 134 } : { x: 80, y: NAV + 6, w: w - 160, h: h - NAV - 26 };
  },
};

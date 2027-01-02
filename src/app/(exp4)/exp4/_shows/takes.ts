import { lin, osd, wrap } from "./gfx";
import type { Box, Ctx, Frame, G, Show } from "./types";

/* Channel 9, after everything else has gone off the air: teletext, and a
 * preacher made of its blocks. One take to a page, word for word. */

const INK = ["#ffd36a", "#7fe0c2", "#ff9a5c", "#f4e8cc", "#9fd06a"];
// 1 gown, 2 skin, 3 hair, 4 lectern, 5 lectern front, 6 book
const PREACHER = [
  "......333.......",
  ".....33333......",
  ".....32223......",
  ".....32222......",
  "......222....2..",
  ".....1112...22..",
  "...111111111.1..",
  "..1111111111111.",
  "..111111111111..",
  "..1111111111....",
  "..11.11111......",
  "..11.166666.....",
  "...4444444444...",
  "....55555555....",
  "....55544555....",
  "....55444455....",
  "....55544555....",
  "....55555555....",
];
const PIX = ["", "#1b7370", "#d08a55", "#4a2210", "#e2a11f", "#b8431a", "#fff3d6"];

export function takes(c: Ctx, auto: boolean): Show {
  let at = 0;
  let since = 0;
  let clock = 0;
  const all = c.takes;
  const show: Show = {
    glow: lin("#3d8f86", 0.7),
    say: () => `Page ${at + 1} of ${all.length}`,
    ok: () => "Next page",
    act() {
      at = (at + 1) % all.length;
      since = 0;
      c.sfx.knock(980, 0.3, 0.05);
      show.glow = lin(INK[at % INK.length], 0.45);
    },
    hover: () => true,
    press(x, y, f) {
      if (f.full && !f.wide && y > f.free.y + f.free.h) return false;
      show.act?.();
      return true;
    },
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      if (auto && since > 6) show.act?.();
      const q = f.free;
      g.fillStyle = "#08211f";
      g.fillRect(0, 0, f.w, f.h);
      const ink = INK[at % INK.length];
      const take = all[at];
      if (!take) return;
      const u = f.full ? (f.wide ? q.h / 480 : q.w / 420) : 1;
      // the head of the page, in blocks
      const hh = 52 * u;
      const hy = f.full ? q.y : 26;
      const hx = f.full ? q.x : 24;
      const hw = f.full ? q.w : f.w - 48;
      g.fillStyle = ink;
      g.fillRect(hx, hy, hw, hh);
      const bs = hh / 4;
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 9; x++) if ((x * 3 + y * 5 + at) % 9 < 9 - x) {
            g.fillStyle = INK[(at + 1 + ((x + y) % 2)) % INK.length];
            g.fillRect(hx + hw - (x + 1) * bs, hy + y * bs, bs + 0.5, bs + 0.5);
          }
      g.font = `400 ${hh * 0.66}px ${c.fonts.big}`;
      g.textAlign = "left";
      g.fillStyle = "#08211f";
      g.fillText("Takes", hx + (f.full ? 14 * u : 68), hy + hh * 0.75);
      // the preacher, bottom right
      const px = f.full ? (f.wide ? Math.min(q.h * 0.62, q.w * 0.3) / 18 : (q.w * 0.46) / 18) : 12.4;
      const pw = 16 * px;
      const ox = hx + hw - pw;
      const oy = (f.full ? q.y + q.h : f.h - 18) - 18 * px;
      const up = c.still ? 0 : Math.sin(clock * 2.2) > 0.3 ? 1 : 0;
      PREACHER.forEach((row, y) =>
        [...row].forEach((k, x) => {
          if (k === ".") return;
          const arm = x > 10 && y > 3 && y < 9;
          g.fillStyle = PIX[Number(k)];
          g.fillRect(ox + x * px, oy + (y - (arm ? up : 0)) * px, px + 0.6, px + 0.6);
        }),
      );
      // the take itself, as big as it will go
      const box: Box = f.full
        ? { x: q.x, y: hy + hh + 22 * u, w: f.wide ? q.w - pw - 40 * u : q.w, h: f.wide ? q.h - hh - 22 * u : q.h - hh - 18 * px - 24 * u }
        : { x: 24, y: 96, w: f.w - 48 - 150, h: 366 };
      words(g, f, box, take, ink, u);
      if (!f.full) osd(g, f, c.fonts.big, 9);
    },
  };
  function words(g: G, f: Frame, b: Box, take: { text: string; why: string[] }, ink: string, u: number) {
    let size = (f.full ? (f.wide ? 66 : 44) : 47) * u;
    let lines: string[] = [];
    for (; size > 14; size *= 0.94) {
      g.font = `700 ${size}px ${c.fonts.text}`;
      lines = wrap(g, take.text, b.w);
      if (lines.length * size * 1.16 <= b.h && lines.every((l) => g.measureText(l).width <= b.w)) break;
    }
    // it is typed onto the page a row at a time, as teletext came down
    const n = c.still ? 99 : Math.floor(since * 14);
    g.fillStyle = ink;
    g.textAlign = "left";
    lines.slice(0, n).forEach((l, i) => g.fillText(l, b.x, b.y + size * (0.9 + i * 1.16)));
  }
  return show;
}

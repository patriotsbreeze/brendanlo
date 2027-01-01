import { seeded } from "../../../_worlds/kit/motion";
import { C, circle, ease, lin, osd, rr, sunburst, title } from "./gfx";
import type { Ctx, Frame, G, Show } from "./types";

/* Channel 8: the smaller things, one after another, with a burst of nothing
 * between them as when you turn a dial. On the small sets each stays on its
 * own thing. */

const GROUND = ["#1b7370", "#b8431a", "#3b6b4d", "#c58a2a", "#8e2b16", "#2f6f78", "#7a4a1c", "#9a4a2c"];

export function surf(c: Ctx, auto: boolean, item: number): Show {
  let at = item;
  let since = 9;
  let clock = 0;
  const rnd = seeded(31 + item);
  const names = c.small;
  const show: Show = {
    glow: lin(GROUND[at % 8], 1),
    say: () => names[at] ?? "",
    ok: () => "Next one",
    act() {
      at = (at + 1) % names.length;
      since = 0;
      show.glow = lin(GROUND[at % 8], 1);
      c.sfx.puff(3000, 0.5, 0.12);
    },
    hover: () => true,
    press: (x, y, f) => {
      if (f.full && !f.wide && y > f.free.y + f.free.h) return false;
      show.act?.();
      return true;
    },
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      const q = f.free;
      const col = GROUND[at % 8];
      g.fillStyle = col;
      g.fillRect(0, 0, f.w, f.h);
      const im = c.pics[`small${at}`];
      const name = names[at] ?? "";
      if (!f.full) {
        if (im) cover(g, im, 0, 0, f.w, f.h - 118, c.still ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.16 + item));
        else logo(g, f, f.w / 2, 176, 300, t);
        g.fillStyle = "#ffcf3d";
        g.fillRect(0, f.h - 134, f.w, 12);
        g.fillStyle = col;
        g.fillRect(0, f.h - 122, f.w, 122);
        title(g, c.fonts.big, name, 48, f.h - 48, 80, { fill: C.phosphor, maxW: f.w - 96 });
      } else {
        sunburst(g, f.w * 0.5, f.h * 0.45, Math.hypot(f.w, f.h), 20, "rgba(255,240,205,.09)", c.still ? 0 : t * 0.04);
        const size = f.wide ? Math.min(q.h * 0.17, 110) : 46;
        const bh = q.h - size * 1.7;
        const bw = Math.min(q.w * (f.wide ? 0.86 : 1), f.wide ? bh * 1.75 : 9999);
        const h = im ? Math.min(bh, bw / (im.width / im.height)) : bh * 0.7;
        const w = im ? Math.min(bw, h * (im.width / im.height)) : bw * 0.8;
        const x = q.x + (q.w - w) / 2;
        const y = f.wide ? q.y : q.y + (bh - h) * 0.4;
        if (im) {
          g.fillStyle = "rgba(30,8,2,.35)";
          g.fillRect(x + 12, y + 14, w, h);
          g.fillStyle = "#f7efdd";
          g.fillRect(x - 6, y - 6, w + 12, h + 12);
          g.imageSmoothingQuality = "high";
          g.drawImage(im, x, y, w, h);
        } else logo(g, f, q.x + q.w / 2, y + h / 2, Math.min(w, h * 1.5), t);
        title(g, c.fonts.big, name, q.x + q.w / 2, y + h + size * 1.15, size, { fill: C.phosphor, align: "center", maxW: q.w });
      }
      const k = since < 0.35 && !c.still ? 1 - ease(since / 0.35) : 0;
      if (k > 0) {
        const s = Math.max(4, f.h / 90);
        g.globalAlpha = k;
        for (let y = 0; y < f.h; y += s)
          for (let x = 0; x < f.w; x += s * 3) {
            const v = 60 + rnd() * 170;
            g.fillStyle = `rgb(${v},${v * 0.96},${v * 0.88})`;
            g.fillRect(x, y, s * 3, s);
          }
        g.globalAlpha = 1;
      }
      if (!f.full && !auto) osd(g, f, c.fonts.big, 8);
    },
  };
  /** Web Dev Club has no picture here, so it gets a drawn window of its own. */
  function logo(g: G, f: Frame, x: number, y: number, w: number, t: number) {
    const h = w * 0.62;
    g.fillStyle = "rgba(20,30,20,.35)";
    rr(g, x - w / 2 + 12, y - h / 2 + 14, w, h, w * 0.03);
    g.fill();
    g.fillStyle = "#f7efdd";
    rr(g, x - w / 2, y - h / 2, w, h, w * 0.03);
    g.fill();
    g.fillStyle = "#e2a11f";
    rr(g, x - w / 2, y - h / 2, w, h * 0.14, w * 0.03);
    g.fill();
    ["#dc4a1e", "#f7efdd", "#1b7370"].forEach((k, i) => {
      g.fillStyle = k;
      circle(g, x - w / 2 + w * (0.05 + i * 0.05), y - h / 2 + h * 0.07, w * 0.014);
      g.fill();
    });
    g.lineCap = g.lineJoin = "round";
    g.strokeStyle = "#1b7370";
    g.lineWidth = w * 0.05;
    const s = w * 0.12;
    const o = c.still ? 0 : Math.sin(t * 2) * w * 0.008;
    g.beginPath();
    g.moveTo(x - w * 0.16 - o, y - s * 0.55);
    g.lineTo(x - w * 0.29 - o, y + s * 0.25);
    g.lineTo(x - w * 0.16 - o, y + s * 1.05);
    g.moveTo(x + w * 0.16 + o, y - s * 0.55);
    g.lineTo(x + w * 0.29 + o, y + s * 0.25);
    g.lineTo(x + w * 0.16 + o, y + s * 1.05);
    g.stroke();
    g.strokeStyle = "#dc4a1e";
    g.beginPath();
    g.moveTo(x + w * 0.05, y - s * 0.7);
    g.lineTo(x - w * 0.05, y + s * 1.2);
    g.stroke();
  }
  return show;
}

/** Fill a box with a picture, k along its spare length. */
function cover(g: G, im: ImageBitmap, x: number, y: number, w: number, h: number, k: number) {
  const s = Math.max(w / im.width, h / im.height) * 1.04;
  const W = im.width * s;
  const H = im.height * s;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.imageSmoothingQuality = "high";
  g.drawImage(im, x - (W - w) * k, y - (H - h) * k * 0.6, W, H);
  g.restore();
}

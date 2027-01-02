import { damp, lerp } from "../../../_worlds/kit/motion";
import { back, circle, down, ease, hint, label, lin, nameplate, osd, pool, radial, rr, TAU, title } from "./gfx";
import { board, drive, pen, spool } from "./things";
import type { Box, Ctx, Frame, G, Show } from "./types";

/* Channel 5, a swap shop. Something nobody wants turns on the stand; a photo
 * of it writes its own listing; claim it and it goes, and the next one comes
 * round. The kinds are the filters on the site's own map. */

const LOTS = [
  { name: "Dead hard drive", kind: "E-Waste", draw: drive },
  { name: "Half a spool of filament", kind: "Scrap", draw: spool },
  { name: "Stain pen", kind: "Other", draw: pen },
  { name: "Old circuit board", kind: "E-Waste", draw: board },
];
const GREEN = "#6f8f57";
const INK = "#3c1f27";

export function resource(c: Ctx, auto: boolean): Show {
  let at = 0;
  /** 0 on the stand, 1 listed, 2 claimed */
  let step = 0;
  let since = 0;
  let clock = 0;
  let flash = 0;
  let come = 1;
  let gone = 0;
  let drag: { x: number; dx: number } | null = null;
  let slide = 0;
  /** 0 alone in the middle of the stage, 1 moved over for its listing. */
  let aside = 0;
  let item = { x: 0, y: 0, r: 1 };
  let card: Box = { x: 0, y: 0, w: 0, h: 0 };
  const given: number[] = [];

  const next = () => {
    at = (at + 1) % LOTS.length;
    step = 0;
    since = 0;
    come = 0;
    gone = 0;
    slide = 0;
  };
  const snap = () => {
    step = 1;
    since = 0;
    flash = 1;
    c.sfx.puff(3800, 0.8, 0.05, 0.6);
  };
  const claim = () => {
    step = 2;
    since = 0;
    given.push(at);
    c.sfx.knock(150, 1, 0.16);
    c.sfx.puff(900, 0.5, 0.06);
  };
  const act = () => (step === 0 ? snap() : step === 1 ? claim() : next());

  function stage(g: G, f: Frame, x: number, y: number, u: number, t: number) {
    g.fillStyle = radial(g, x, y - u * 0.7, u * 0.2, Math.hypot(f.w, f.h) * 0.75, [[0, "#f0b9a6"], [0.45, "#c98083"], [1, "#7c3f4e"]]);
    g.fillRect(0, 0, f.w, f.h);
    // the curtain: folds, lit from the front
    const n = Math.max(12, Math.round(f.w / (u * 0.16)));
    const w = f.w / n;
    for (let i = 0; i < n; i++) {
      const k = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      const s = c.still ? 0 : Math.sin(t * 0.6 + i * 0.8) * 0.04;
      k.addColorStop(0, `rgba(70,20,36,${0.34 + s})`);
      k.addColorStop(0.45, "rgba(255,214,190,.17)");
      k.addColorStop(1, `rgba(70,20,36,${0.3 - s})`);
      g.fillStyle = k;
      g.fillRect(i * w, 0, w + 0.6, f.h);
    }
    // the back light
    g.fillStyle = radial(g, x, y - u * 0.55, 0, u * 1.15, [[0, "rgba(255,236,196,.9)"], [0.4, "rgba(255,214,164,.4)"], [1, "rgba(255,200,150,0)"]]);
    circle(g, x, y - u * 0.55, u * 1.15);
    g.fill();
    // floor
    g.fillStyle = down(g, y - u * 0.06, f.h, [[0, "#8a4653"], [1, "#4d2130"]]);
    g.fillRect(0, y + u * 0.06, f.w, f.h);
    // turntable
    pool(g, x, y + u * 0.2, u * 0.98, u * 0.2, 0.55, "46,10,22");
    for (const [dy, rx, c0, c1] of [[0.13, 0.82, "#4f6b3d", "#35492a"], [0.04, 0.76, "#93b076", "#5d7a48"]] as const) {
      g.fillStyle = c1;
      g.beginPath();
      g.ellipse(x, y + u * (dy + 0.07), u * rx, u * 0.17, 0, 0, TAU);
      g.fill();
      g.fillStyle = c0;
      g.beginPath();
      g.ellipse(x, y + u * dy, u * rx, u * 0.17, 0, 0, TAU);
      g.fill();
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + (c.still ? 0 : t * 0.4);
      if (Math.sin(a) < -0.1) continue;
      const lit = c.still ? 1 : 0.55 + 0.45 * Math.sin(t * 5 + i * 1.2);
      g.fillStyle = `rgba(255,226,150,${0.45 + lit * 0.55})`;
      circle(g, x + Math.cos(a) * u * 0.8, y + u * 0.165 + Math.sin(a) * u * 0.165, u * 0.018);
      g.fill();
    }
  }

  function listing(g: G, b: Box, k: number) {
    const { x, y, w, h } = b;
    const lot = LOTS[at];
    g.fillStyle = "rgba(50,14,26,.3)";
    rr(g, x + w * 0.02, y + h * 0.04, w, h, w * 0.06);
    g.fill();
    g.fillStyle = "#fbf3ea";
    rr(g, x, y, w, h, w * 0.06);
    g.fill();
    const p = w * 0.055;
    g.save();
    rr(g, x + p, y + p, w - 2 * p, h * 0.42, w * 0.035);
    g.clip();
    g.fillStyle = "#e9c9b8";
    g.fillRect(x, y, w, h);
    g.translate(x + w / 2, y + p + h * 0.21);
    lot.draw(g, h * 0.17);
    g.restore();
    // the words type themselves in
    const n = Math.floor(k * 60);
    const name = lot.name.slice(0, n);
    title(g, c.fonts.big, name, x + p, y + h * 0.61, w * 0.095, { fill: INK, maxW: n >= lot.name.length ? w - 2 * p : undefined });
    if (n > lot.name.length + 4) {
      g.font = `700 ${w * 0.062}px ${c.fonts.text}`;
      const tw = g.measureText(lot.kind).width;
      g.fillStyle = "#f0dccd";
      rr(g, x + p, y + h * 0.655, tw + w * 0.07, h * 0.1, h * 0.05);
      g.fill();
      label(g, c.fonts.text, lot.kind, x + p + w * 0.035, y + h * 0.723, w * 0.058, INK);
      label(g, c.fonts.text, "Free", x + w - p, y + h * 0.73, w * 0.075, "#4f6b3d", "right");
    }
    if (n > lot.name.length + 12) {
      g.fillStyle = GREEN;
      rr(g, x + p, y + h * 0.8, w - 2 * p, h * 0.145, w * 0.05);
      g.fill();
      label(g, c.fonts.text, "Claim for free", x + w / 2, y + h * 0.893, w * 0.072, "#fffaf0", "center");
    }
    if (step === 2) {
      const s = back(Math.min(1, since * 4));
      g.save();
      g.translate(x + w * 0.52, y + h * 0.4);
      g.rotate(-0.2);
      g.scale(2.4 - s * 1.4, 2.4 - s * 1.4);
      g.globalAlpha = Math.min(1, since * 6);
      g.strokeStyle = "#c2321a";
      g.lineWidth = w * 0.018;
      g.fillStyle = "rgba(251,243,234,.86)";
      rr(g, -w * 0.4, -h * 0.115, w * 0.8, h * 0.23, w * 0.03);
      g.fill();
      g.stroke();
      title(g, c.fonts.big, "Claimed", 0, h * 0.055, w * 0.155, { fill: "#c2321a", align: "center", maxW: w * 0.72 });
      g.restore();
      g.globalAlpha = 1;
    }
  }

  return {
    glow: lin("#e8a08c", 0.85),
    say: () => ["Somebody was going to bin this. Take its photo.", "It wrote its own listing. Want it?", "Yours. Here comes the next one."][step],
    ok: () => ["Take a photo", "Claim it", "Next thing"][step],
    act,
    hover: (x, y) => Math.hypot(x - item.x, y - item.y) < item.r * 1.5 || (step > 0 && x > card.x && x < card.x + card.w && y > card.y && y < card.y + card.h),
    press(x, y) {
      const on = Math.hypot(x - item.x, y - item.y) < item.r * 1.7 || (step > 0 && x > card.x && x < card.x + card.w && y > card.y && y < card.y + card.h);
      if (!on) return false;
      drag = { x, dx: 0 };
      return true;
    },
    drag(x) {
      if (!drag) return;
      drag.dx = x - drag.x;
      slide = drag.dx;
    },
    release() {
      if (!drag) return;
      if (Math.abs(drag.dx) > item.r * 0.6) next();
      else act();
      drag = null;
    },
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      flash = Math.max(0, flash - dt * 2.8);
      come = c.still ? 1 : Math.min(1, come + dt * 1.7);
      if (!drag) slide = damp(slide, 0, 12, dt);
      if (step === 2) gone = c.still ? 1 : Math.min(1, gone + dt * 1.1);
      if (step === 2 && since > (auto ? 1.6 : 2.6) && !c.still) next();
      if (auto && step === 0 && since > 1.7) snap();
      if (auto && step === 1 && since > 2.4) claim();
      aside = c.still || !f.full ? Math.min(1, step) : damp(aside, Math.min(1, step), 6, dt);
      const q = f.free;
      let x: number, y: number, u: number;
      if (!f.full) {
        u = 250;
        x = 214;
        y = 286;
      } else if (f.wide) {
        u = Math.min(q.h * 0.72, q.w * 0.3) * lerp(1.12, 1, aside);
        x = q.x + q.w * lerp(0.5, 0.33, aside);
        y = q.y + q.h * lerp(0.8, 0.78, aside);
      } else {
        u = Math.min(q.w * 0.56, q.h * 0.4) * lerp(1.18, 1, aside);
        x = q.x + q.w * 0.5;
        y = q.y + q.h * lerp(0.7, 0.42, aside);
      }
      stage(g, f, x, y, u, clock);
      const lot = LOTS[at];
      const r = u * 0.42;
      const inn = back(come);
      const ix = x + slide + (1 - inn) * f.w * 0.6;
      const iy = y - r * 0.98 - (c.still ? 0 : Math.sin(clock * 1.6) * u * 0.014);
      item = { x: ix, y: iy, r };
      const lift = ease(gone);
      if (lift < 1) {
        pool(g, ix, y + u * 0.02, r * 0.95 * (1 - lift), u * 0.08 * (1 - lift), 0.5, "20,30,10");
        g.save();
        g.translate(lerp(ix, card.x + card.w / 2, lift), lerp(iy, -r * 1.4, lift * lift));
        const turn = (c.still ? 0 : Math.sin(clock * 0.9) * 0.1) + slide * 0.001;
        g.rotate(turn);
        g.scale((1 - lift * 0.6) * 1, 1 - lift * 0.6);
        lot.draw(g, r);
        g.restore();
      }
      if (f.full && step === 0 && come >= 1 && !drag) hint(g, ix, iy, r * 0.42, clock, "#fff3d6");
      const pop = step ? back(Math.min(1, since * (step === 1 ? 2.4 : 99))) : 0;
      if (!f.full) {
        card = { x: 402, y: 30 + (1 - pop) * 460, w: 216, h: 286 };
        if (step) listing(g, card, step === 2 ? 2 : since - 0.3);
        nameplate(g, f, c.fonts.big, "ReSource", ["#93b076", "#fbf3ea", "#6b2f3d"], "#ffd9c4");
        osd(g, f, c.fonts.big, 5);
      } else if (f.wide) {
        const h = Math.min(q.h * 0.94, q.w * 0.42);
        const w = h * 0.76;
        card = { x: q.x + q.w * 0.66, y: q.y + (q.h - h) / 2 + (1 - pop) * f.h, w, h };
        if (step) listing(g, card, step === 2 ? 2 : since - 0.3);
      } else {
        const h = q.h * 0.46;
        const w = Math.min(q.w * 0.86, h * 1.0);
        card = { x: q.x + (q.w - w) / 2, y: q.y + q.h - h + (1 - pop) * f.h * 0.7, w, h };
        if (step) listing(g, card, step === 2 ? 2 : since - 0.3);
      }
      if (flash > 0) {
        g.fillStyle = `rgba(255,248,230,${flash * 0.9})`;
        g.fillRect(0, 0, f.w, f.h);
      }
    },
  };
}

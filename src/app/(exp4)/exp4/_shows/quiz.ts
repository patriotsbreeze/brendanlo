import { seeded } from "../../../_worlds/kit/motion";
import { back, circle, down, lin, nameplate, osd, radial, rr, sunburst, title } from "./gfx";
import type { Ctx, G, Show } from "./types";

/* Channel 7, a quiz show with one contestant. The sums are Zetamath's kind;
 * the keys on the page's remote, or the number keys, are the answer buttons.
 * The ticker says only what is true of the two sites. */

const TICKER = ["Zetamath", "36 tricks for doing it faster", "Trader", "guides to 24 firms’ tests", "timed copies to practice on"];

export function quiz(c: Ctx, auto: boolean): Show {
  const rnd = auto ? seeded(9) : Math.random;
  let clock = 0;
  let since = 0;
  let typed = "";
  let right = 0;
  let glad = 0;
  let sad = 0;
  let first = true;
  let sum = { a: 376, op: "÷", b: 4, is: 94 };
  const pick = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
  function next() {
    const k = pick(0, 3);
    if (k < 2) {
      const a = pick(2, 100);
      const b = pick(2, 100);
      sum = k ? { a: a + b, op: "−", b: a, is: b } : { a, op: "+", b, is: a + b };
    } else {
      const a = pick(2, 12);
      const b = pick(2, 100);
      sum = k === 2 ? { a, op: "×", b, is: a * b } : { a: a * b, op: "÷", b: a, is: b };
    }
    typed = "";
    since = 0;
  }
  function key(d: number) {
    if (glad > 0.25) return true;
    typed += String(d);
    c.sfx.knock(620 + d * 40, 0.4, 0.06);
    const want = String(sum.is);
    if (typed === want) {
      right++;
      glad = 1;
      c.sfx.knock(880, 0.7, 0.3);
      setTimeout(() => c.sfx.knock(1320, 0.7, 0.4), 110);
    } else if (typed.length >= want.length) {
      sad = 1;
      c.sfx.knock(120, 0.9, 0.25);
    }
    return true;
  }

  function bulbs(g: G, x: number, y: number, w: number, h: number, t: number, r: number) {
    const nx = Math.round(w / (r * 5.2));
    const ny = Math.round(h / (r * 5.2));
    const put = (px: number, py: number, i: number) => {
      const on = c.still ? i % 2 === 0 : glad > 0 ? Math.sin(clock * 26 + i * 1.6) > 0 : (i + Math.floor(t * 3)) % 3 !== 0;
      if (on) {
        g.fillStyle = radial(g, px, py, 0, r * 2.6, [[0, "rgba(255,226,140,.6)"], [1, "rgba(255,210,100,0)"]]);
        circle(g, px, py, r * 2.6);
        g.fill();
      }
      g.fillStyle = on ? "#fff0b8" : "#b0641c";
      circle(g, px, py, r);
      g.fill();
    };
    let i = 0;
    for (let k = 0; k <= nx; k++) put(x + (w * k) / nx, y, i++);
    for (let k = 1; k <= ny; k++) put(x + w, y + (h * k) / ny, i++);
    for (let k = 1; k <= nx; k++) put(x + w - (w * k) / nx, y + h, i++);
    for (let k = 1; k < ny; k++) put(x, y + h - (h * k) / ny, i++);
  }

  return {
    glow: lin("#d8402f", 0.9),
    say: () => (glad > 0 ? "Right." : right ? `${right} right so far. Type the next one.` : "Type the answer. The keys on here work."),
    ok: () => "Skip it",
    act() {
      next();
    },
    key,
    press: () => false,
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      if (first && !auto) first = false;
      if (glad > 0) {
        glad -= dt * (auto ? 0.8 : 1.5);
        if (glad <= 0) {
          glad = 0;
          next();
        }
      }
      if (sad > 0) {
        sad -= dt * 2.4;
        if (sad <= 0) {
          sad = 0;
          typed = "";
        }
      }
      if (auto && glad <= 0 && since > 1.6 + typed.length * 0.4) key(Number(String(sum.is)[typed.length]));
      const q = f.free;
      const full = f.full;
      const cx = full ? q.x + q.w / 2 : f.w / 2;
      const W = full ? Math.min(q.w * (f.wide ? 0.72 : 0.96), q.h * 1.9) : 520;
      const H = full ? Math.min(q.h * (f.wide ? 0.6 : 0.42), W * 0.56) : 214;
      const y0 = full ? q.y + (f.wide ? q.h * 0.12 : q.h * 0.16) : 44;
      const cy = y0 + H / 2;
      g.fillStyle = "#a81f26";
      g.fillRect(0, 0, f.w, f.h);
      sunburst(g, cx, cy, Math.hypot(f.w, f.h), 24, "#bd2f2c", c.still ? 0 : t * 0.08);
      g.fillStyle = radial(g, cx, cy, H * 0.4, Math.hypot(f.w, f.h) * 0.62, [[0, "rgba(255,150,60,.5)"], [0.5, "rgba(190,40,30,0)"], [1, "rgba(70,6,14,.62)"]]);
      g.fillRect(0, 0, f.w, f.h);
      // stage and steps
      const sy = y0 + H * 1.14;
      for (let i = 0; i < 4; i++) {
        g.fillStyle = ["#f2b33a", "#d9701f", "#b04416", "#7d2712"][i];
        const w = W * (0.94 + i * 0.16);
        rr(g, cx - w / 2, sy + i * H * 0.11, w, H * 0.6, H * 0.05);
        g.fill();
      }
      const jog = sad > 0 && !c.still ? Math.sin(clock * 60) * sad * H * 0.03 : 0;
      const x0 = cx - W / 2 + jog;
      g.fillStyle = "rgba(60,4,10,.45)";
      rr(g, x0 + W * 0.015, y0 + H * 0.06, W, H, H * 0.12);
      g.fill();
      g.fillStyle = down(g, y0, y0 + H, [[0, "#f7bd45"], [1, "#c9761a"]]);
      rr(g, x0, y0, W, H, H * 0.12);
      g.fill();
      const p = H * 0.11;
      g.fillStyle = down(g, y0, y0 + H, [[0, "#3a0d12"], [1, "#57141a"]]);
      rr(g, x0 + p, y0 + p, W - 2 * p, H - 2 * p, H * 0.06);
      g.fill();
      bulbs(g, x0 + p / 2, y0 + p / 2, W - p, H - p, t, H * 0.024);
      const s = `${sum.a} ${sum.op} ${sum.b}`;
      const size = H * 0.44;
      const by = y0 + H * 0.655;
      g.font = `400 ${size}px ${c.fonts.big}`;
      const slot = size * 0.84 * Math.max(2, String(sum.is).length);
      const gap = size * 0.34;
      const total = g.measureText(s).width + gap * 2 + size * 0.62 + slot;
      const k = Math.min(1, (W - 2.8 * p) / total);
      let x = cx + jog - (total * k) / 2;
      const Z = size * k;
      title(g, c.fonts.big, s, x, by, Z, { fill: "#ffe9b8" });
      x += g.measureText(s).width + gap * k;
      title(g, c.fonts.big, "=", x, by, Z, { fill: "#e2a11f" });
      x += Z * 0.62 + gap * k;
      g.fillStyle = sad > 0 ? "#dc4a1e" : glad > 0 ? "#2f9b77" : "#1c0508";
      const pop = glad > 0 ? back(Math.min(1, (1 - glad) * 6)) * 0.06 : 0;
      rr(g, x - Z * 0.08 - slot * pop * k, by - Z * 0.92 - Z * pop, slot * k * (1 + pop * 2) + Z * 0.16, Z * (1.14 + pop * 2), Z * 0.12);
      g.fill();
      if (typed) title(g, c.fonts.big, typed, x + (slot * k) / 2, by, Z, { fill: "#fff8e2", align: "center" });
      else if (c.still || Math.sin(clock * 6) > -0.2) {
        g.fillStyle = "#e2a11f";
        g.fillRect(x + (slot * k) / 2 - Z * 0.03, by - Z * 0.72, Z * 0.06, Z * 0.78);
      }
      if (full) {
        // a lamp for each one right, on the front of the stage
        const n = 10;
        for (let i = 0; i < n; i++) {
          const lx = cx + (i - (n - 1) / 2) * W * 0.078;
          const ly = sy + H * 0.055;
          const on = i < (right % n || (right ? n : 0));
          g.fillStyle = on ? "#fff3c4" : "#a8621a";
          circle(g, lx, ly, H * 0.026);
          g.fill();
        }
      }
      // the ticker
      const th = full ? Math.max(30, Math.min(q.h * 0.085, 54)) : 40;
      const ty = full ? (f.wide ? q.y + q.h - th : q.y + q.h * 0.86) : 262;
      g.fillStyle = "#1c0508";
      g.fillRect(0, ty, f.w, th);
      g.font = `700 ${th * 0.58}px ${c.fonts.text}`;
      g.textAlign = "left";
      const w = TICKER.reduce((n, m) => n + g.measureText(m).width + th * 1.7, 0);
      let tx = c.still ? 16 : -((t * th * 1.5) % w);
      while (tx < f.w) {
        for (let i = 0; i < TICKER.length; i++) {
          g.fillStyle = i === 0 || i === 2 ? "#ffcf3d" : "#f4e8cc";
          g.fillText(TICKER[i], tx, ty + th * 0.7);
          tx += g.measureText(TICKER[i]).width + th * 0.85;
          g.fillStyle = "#3cb08c";
          g.beginPath();
          g.moveTo(tx - th * 0.22, ty + th * 0.68);
          g.lineTo(tx, ty + th * 0.3);
          g.lineTo(tx + th * 0.22, ty + th * 0.68);
          g.fill();
          tx += th * 0.85;
        }
      }
      if (!full) {
        nameplate(g, f, c.fonts.big, "Zetamath and Trader", ["#ffcf3d", "#f4e8cc", "#5c0f16"], "#ffd98a", { size: 84, y: f.h - 54 });
        osd(g, f, c.fonts.big, 7);
      }
    },
  };
}

import { circle, ease, hint, inside, label, lin, nameplate, osd, phone, radial, rr, TAU, title } from "./gfx";
import type { Box, Ctx, G, Show } from "./types";

/* Channel 3, a public service film. Ask, put the hands down, then press on
 * the beat: it reads your own rate back. It always says it is a simulation. */

const BEAT = 60 / 110;
const CYAN = "#3cc4e6";

export function healthar(c: Ctx, auto: boolean): Show {
  /** 0 ask, 1 hands, 2 push */
  let step = 0;
  let since = 0;
  let clock = 0;
  let push = 0;
  let presses: number[] = [];
  let screen = 0;
  let rings: number[] = [];
  let chest = { x: 0, y: 0, r: 1 };
  let hitBox: Box = { x: 0, y: 0, w: 0, h: 0 };
  let nudge = 0;

  const go = (n: number) => {
    step = n;
    since = 0;
    if (n < 2) presses = [];
  };
  function press() {
    if (step === 0) {
      nudge = 1;
      c.sfx.knock(180, 0.5, 0.1);
      if (since > 0.1) go(1);
      return;
    }
    if (step === 1) {
      go(2);
    }
    push = 1;
    rings.push(0);
    c.sfx.knock(92, 1, 0.16);
    presses.push(clock);
    presses = presses.filter((p) => clock - p < 5).slice(-8);
  }
  const rate = () => {
    if (presses.length < 3 || clock - presses[presses.length - 1] > 2) return 0;
    return Math.round((60 * (presses.length - 1)) / (presses[presses.length - 1] - presses[0]));
  };
  const verdict = (r: number) => (!r ? "Press with the beat" : r < 100 ? "A bit faster" : r > 120 ? "A bit slower" : "That’s the beat");

  /** Somebody on their back, seen from above. s: shoulder to shoulder. */
  function person(g: G, x: number, y: number, s: number, squash: number) {
    const skin = "#a9693f";
    const skinD = "#7d4423";
    g.save();
    g.translate(x, y);
    // shadow on the floor
    g.fillStyle = "rgba(5,22,26,.4)";
    rr(g, -s * 0.72, -s * 0.36, s * 1.5, s * 2.1, s * 0.3);
    g.fill();
    // arms, a little out
    for (const m of [-1, 1]) {
      g.save();
      g.scale(m, 1);
      g.rotate(-0.16);
      g.fillStyle = m < 0 ? "#d9941b" : "#c17f10";
      rr(g, s * 0.36, -s * 0.36, s * 0.29, s * 0.72, s * 0.14);
      g.fill();
      g.fillStyle = m < 0 ? skin : skinD;
      rr(g, s * 0.4, s * 0.3, s * 0.21, s * 0.76, s * 0.1);
      g.fill();
      circle(g, s * 0.505, s * 1.12, s * 0.125);
      g.fill();
      for (let i = 0; i < 4; i++) {
        rr(g, s * (0.405 + i * 0.052), s * 1.12, s * 0.047, s * (0.2 + (i === 1 || i === 2 ? 0.03 : 0)), s * 0.024);
        g.fill();
      }
      g.restore();
    }
    // neck and head
    g.fillStyle = skinD;
    rr(g, -s * 0.13, -s * 0.62, s * 0.26, s * 0.36, s * 0.08);
    g.fill();
    g.fillStyle = "#23130c";
    g.beginPath();
    g.ellipse(0, -s * 0.9, s * 0.285, s * 0.33, 0, 0, TAU);
    g.fill();
    g.fillStyle = radial(g, 0, -s * 0.8, s * 0.05, s * 0.34, [[0, "#c58453"], [0.7, skin], [1, skinD]], -s * 0.06, -s * 0.86);
    g.beginPath();
    g.ellipse(0, -s * 0.8, s * 0.232, s * 0.285, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#23130c";
    g.beginPath();
    g.moveTo(-s * 0.24, -s * 0.86);
    g.quadraticCurveTo(-s * 0.18, -s * 1.13, s * 0.03, -s * 1.1);
    g.quadraticCurveTo(s * 0.23, -s * 1.1, s * 0.24, -s * 0.84);
    g.quadraticCurveTo(s * 0.12, -s * 1.0, -s * 0.05, -s * 0.97);
    g.quadraticCurveTo(-s * 0.18, -s * 0.96, -s * 0.24, -s * 0.86);
    g.fill();
    g.strokeStyle = "#3a1c0e";
    g.lineWidth = s * 0.018;
    g.lineCap = "round";
    for (const m of [-1, 1]) {
      g.beginPath();
      g.arc(m * s * 0.1, -s * 0.8, s * 0.045, 0.2, Math.PI - 0.2);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-s * 0.02, -s * 0.76);
    g.quadraticCurveTo(-s * 0.035, -s * 0.7, s * 0.015, -s * 0.695);
    g.stroke();
    g.beginPath();
    g.moveTo(-s * 0.05, -s * 0.625);
    g.quadraticCurveTo(0, -s * 0.61, s * 0.05, -s * 0.625);
    g.stroke();
    // trousers, on down out of the picture
    g.fillStyle = "#1d3b4d";
    for (const m of [-1, 1]) {
      rr(g, m * s * 0.205 - s * 0.2, s * 0.9, s * 0.4, s * 2.6, s * 0.06);
      g.fill();
    }
    // shirt
    const body = new Path2D();
    body.moveTo(-s * 0.17, -s * 0.47);
    body.quadraticCurveTo(-s * 0.46, -s * 0.42, -s * 0.52, -s * 0.24);
    body.quadraticCurveTo(-s * 0.42, s * 0.2, -s * 0.42, s * 0.98);
    body.lineTo(s * 0.42, s * 0.98);
    body.quadraticCurveTo(s * 0.42, s * 0.2, s * 0.52, -s * 0.24);
    body.quadraticCurveTo(s * 0.46, -s * 0.42, s * 0.17, -s * 0.47);
    body.quadraticCurveTo(0, -s * 0.33, -s * 0.17, -s * 0.47);
    g.fillStyle = "#eda92c";
    g.fill(body);
    g.save();
    g.clip(body);
    g.fillStyle = "#f7ead0";
    for (let i = 0; i < 6; i++) {
      // stripes that bow in where the chest is pressed
      const yy = s * (-0.2 + i * 0.22);
      const k = squash * s * 0.06 * Math.exp(-((i - 1.6) ** 2) * 0.5);
      g.beginPath();
      g.moveTo(-s * 0.6, yy);
      g.quadraticCurveTo(0, yy + k * 2.2, s * 0.6, yy);
      g.lineTo(s * 0.6, yy + s * 0.09);
      g.quadraticCurveTo(0, yy + s * 0.09 + k * 2.2, -s * 0.6, yy + s * 0.09);
      g.fill();
    }
    const sh = g.createLinearGradient(-s * 0.5, 0, s * 0.5, 0);
    sh.addColorStop(0, "rgba(255,240,200,.25)");
    sh.addColorStop(0.35, "rgba(255,240,200,0)");
    sh.addColorStop(1, "rgba(110,40,0,.42)");
    g.fillStyle = sh;
    g.fillRect(-s, -s, s * 2, s * 3);
    if (squash > 0.01) {
      g.fillStyle = radial(g, 0, s * 0.1, 0, s * 0.36, [[0, `rgba(90,30,0,${0.5 * squash})`], [1, "rgba(90,30,0,0)"]]);
      g.fillRect(-s, -s, s * 2, s * 2);
    }
    g.restore();
    g.restore();
  }

  /** Two hands, one on the other, heel down. */
  function hands(g: G, x: number, y: number, s: number, dn: number) {
    g.save();
    g.translate(x, y - (1 - dn) * s * 0.16);
    const k = 1.06 - dn * 0.08;
    g.scale(k, k);
    g.fillStyle = `rgba(60,16,0,${0.18 + dn * 0.2})`;
    g.beginPath();
    g.ellipse(s * 0.03, s * (0.1 + (1 - dn) * 0.2), s * 0.5, s * 0.34, 0, 0, TAU);
    g.fill();
    for (const [rot, fill, edge, dx] of [[0.42, "#e0a577", "#a9683c", 0.02], [-0.42, "#eeb98c", "#b97646", -0.02]] as const) {
      g.save();
      g.rotate(rot);
      g.translate(dx * s, 0);
      g.fillStyle = fill;
      g.strokeStyle = edge;
      g.lineWidth = s * 0.018;
      g.lineJoin = "round";
      const h = new Path2D();
      // cuff to knuckles to fingertips
      h.roundRect(-s * 0.15, -s * 0.05, s * 0.3, s * 0.95, s * 0.1);
      g.fill(h);
      g.stroke(h);
      const p = new Path2D();
      p.roundRect(-s * 0.21, -s * 0.34, s * 0.42, s * 0.46, s * 0.14);
      for (let i = 0; i < 4; i++) p.roundRect(-s * 0.2 + i * s * 0.102, -s * (0.56 + (i === 1 || i === 2 ? 0.05 : 0)), s * 0.092, s * 0.36, s * 0.046);
      g.stroke(p);
      g.fill(p);
      g.restore();
    }
    g.fillStyle = "#1b7370";
    for (const rot of [0.42, -0.42]) {
      g.save();
      g.rotate(rot);
      rr(g, -s * 0.2, s * 0.56, s * 0.4, s * 0.6, s * 0.07);
      g.fill();
      g.restore();
    }
    g.restore();
  }

  function meter(g: G, b: Box, r: number) {
    // the beat coming down the line toward the mark
    const y = b.y + b.h / 2;
    const m = b.x + b.w * 0.2;
    g.fillStyle = "rgba(6,26,30,.55)";
    rr(g, b.x, b.y, b.w, b.h, b.h / 2);
    g.fill();
    g.save();
    rr(g, b.x, b.y, b.w, b.h, b.h / 2);
    g.clip();
    const since_ = ((clock % BEAT) + BEAT) % BEAT;
    for (let i = 0; i < 9; i++) {
      const x = m + (i * BEAT - since_) * b.w * 0.42;
      g.fillStyle = "#f4e8cc";
      circle(g, x, y, b.h * 0.13);
      g.fill();
    }
    g.restore();
    g.strokeStyle = r && r >= 100 && r <= 120 ? "#ffcf4d" : CYAN;
    g.lineWidth = b.h * 0.09;
    circle(g, m, y, b.h * (0.32 + push * 0.1));
    g.stroke();
  }

  return {
    glow: lin("#3f8f97", 0.85),
    say: () => ["Tap their shoulders and shout.", "No answer. Press where the ring is.", verdict(rate())][step],
    ok: () => ["Tap their shoulders", "Hands here", "Press"][step],
    act: press,
    hover: (x, y) => inside(hitBox, x, y),
    press(x, y) {
      if (!inside(hitBox, x, y)) return false;
      if (step === 2 || step === 0 || Math.hypot(x - chest.x, y - chest.y) < chest.r * 2.4) press();
      return true;
    },
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      push = Math.max(0, push - dt * 5.5);
      nudge = Math.max(0, nudge - dt * 3);
      rings = rings.map((r) => r + dt * 1.8).filter((r) => r < 1);
      if (auto) {
        if (step === 0 && since > 2) go(1);
        else if (step === 1 && since > 1.6) press();
        else if (step === 2) {
          if (Math.floor(clock / BEAT) !== Math.floor((clock - dt) / BEAT)) press();
          if (since > 9) go(0);
        }
      }
      const want = step;
      screen = c.still ? want : screen + (want - screen) * (1 - Math.exp(-7 * dt));
      const q = f.free;
      const u = f.full ? Math.min(q.w, q.h * 1.4) / 480 : 1;
      // floor of the film: teal, big quiet shapes
      g.fillStyle = "#1f6a70";
      g.fillRect(0, 0, f.w, f.h);
      let px: number, py: number, s: number;
      if (!f.full) {
        px = 214;
        py = 196;
        s = 206;
      } else if (f.wide) {
        s = Math.min(q.h * 0.52, q.w * 0.3);
        px = q.x + q.w * 0.36;
        py = q.y + q.h * 0.5;
      } else {
        s = Math.min(q.w * 0.62, q.h * 0.38);
        px = q.x + q.w * 0.42;
        py = q.y + q.h * 0.44;
      }
      const R = Math.hypot(f.w, f.h);
      const beat = 1 - (((clock % BEAT) + BEAT) % BEAT) / BEAT;
      for (const [k, col] of [[0.62, "#24767b"], [0.44, "#2b8487"], [0.27, "#35959a"]] as const) {
        g.fillStyle = col;
        circle(g, px, py + s * 0.1, R * k * (1 + (c.still || step < 2 ? 0 : beat * 0.02)));
        g.fill();
      }
      person(g, px + Math.sin(clock * 40) * nudge * 5 * u, py, s, step === 2 ? ease(push) : 0);
      const cx = px;
      const cy = py + s * 0.12;
      chest = { x: cx, y: cy, r: s * 0.26 };
      hitBox = { x: px - s * 0.75, y: py - s * 1.15, w: s * 1.5, h: s * 2.2 };
      if (step === 0) for (const m of [-1, 1]) hint(g, px + m * s * 0.42, py - s * 0.24, s * 0.13, clock + (m > 0 ? 0.2 : 0), "#ffe9b8");
      if (step >= 1) {
        // the ring the app draws
        const r = s * 0.25;
        g.fillStyle = "rgba(60,196,230,.28)";
        circle(g, cx, cy, r * 0.62);
        g.fill();
        g.strokeStyle = "#0b2c33";
        g.lineWidth = s * 0.075;
        circle(g, cx, cy, r);
        g.stroke();
        g.strokeStyle = CYAN;
        g.lineWidth = s * 0.045;
        circle(g, cx, cy, r);
        g.stroke();
        for (const k of rings) {
          g.globalAlpha = 1 - k;
          g.lineWidth = s * 0.03 * (1 - k);
          circle(g, cx, cy, r * (1 + k * 1.3));
          g.stroke();
          g.globalAlpha = 1;
        }
      }
      if (step === 2) hands(g, cx, cy, s * 0.62, ease(push * 1.2));
      const shots = [c.pics.healthar0, c.pics.healthar1, c.pics.healthar2];
      const i = Math.min(2, Math.floor(screen + 0.02));
      const m = ease(screen - i);
      const r = auto ? 110 : rate();
      if (!f.full) {
        phone(g, 444, 26, 332, shots[i], shots[i + 1], m, 0.05);
        nameplate(g, f, c.fonts.big, "HealthAR", ["#3cc4e6", "#f4e8cc", "#dc4a1e"], "#fff3d6");
        osd(g, f, c.fonts.big, 3);
      } else {
        if (f.wide) {
          const h = Math.min(q.h, q.w * 0.6);
          phone(g, q.x + q.w * 0.71, q.y + (q.h - h) / 2, h, shots[i], shots[i + 1], m, 0.03);
          if (step === 2) {
            // beside the head when the arms leave no room below
            const at = q.w / q.h < 1.5 ? 0.12 : 0.7;
            const b = { x: q.x, y: q.y + q.h * (at + 0.1), w: q.w * 0.2, h: q.h * 0.09 };
            reading(g, q.x, q.y + q.h * at, q.h * 0.16, r, q.w * 0.2);
            meter(g, b, r);
          }
          label(g, c.fonts.text, "Simulation demo", q.x, q.y + q.h * 0.98, Math.max(16, q.h * 0.026), "#e4f3ee");
        } else {
          const h = q.h * 0.5;
          phone(g, q.x + q.w - h * 0.4735, q.y + q.h - h, h, shots[i], shots[i + 1], m, 0.04);
          if (step === 2) {
            reading(g, q.x, q.y + q.h * 0.86, q.h * 0.11, r, q.w * 0.5);
            meter(g, { x: q.x, y: q.y + q.h * 0.885, w: q.w * 0.5, h: q.h * 0.07 }, r);
          }
          label(g, c.fonts.text, "Simulation demo", q.x, q.y + q.h, 16, "#e4f3ee");
        }
      }
    },
  };

  function reading(g: G, x: number, y: number, size: number, r: number, maxW: number) {
    title(g, c.fonts.big, r ? String(r) : "Press", x, y, size, { fill: "#fff3d6", maxW: maxW });
    if (r) label(g, c.fonts.text, "a minute", x + g.measureText("000").width * 0 + 2, y + size * 0.36, size * 0.27, "#e4f3ee");
  }
}

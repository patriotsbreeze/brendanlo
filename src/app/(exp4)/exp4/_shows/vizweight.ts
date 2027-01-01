import { damp, seeded } from "../../../_worlds/kit/motion";
import { back, C, circle, ease, hint, inside, label, lin, nameplate, osd, phone, pool, radial, rr, sunburst, TAU, title } from "./gfx";
import type { Box, Ctx, Frame, G, Show } from "./types";

/* Channel 1, a cooking show shot from overhead. Rub over the plate and the
 * scan lands on the food; press it and the scale settles; eat; it counts
 * only what is gone. The numbers are the ones on the app's own screens. */

const FULL = 359;
const LEFT = 149; // 359 less the 210 g eaten
const S = 512; // the food's own canvas

type Food = { path: Path2D; bites: number; at: [number, number]; r: number; spots: [number, number][] };

function banana(): Path2D {
  const p = new Path2D();
  p.moveTo(378, 92);
  p.bezierCurveTo(420, 170, 424, 280, 352, 356);
  p.bezierCurveTo(300, 410, 220, 430, 158, 414);
  p.bezierCurveTo(140, 408, 134, 392, 146, 382);
  p.bezierCurveTo(214, 376, 268, 344, 300, 292);
  p.bezierCurveTo(336, 232, 344, 170, 338, 104);
  p.bezierCurveTo(338, 84, 366, 76, 378, 92);
  p.closePath();
  return p;
}
function apple(): Path2D {
  const p = new Path2D();
  p.moveTo(176, 118);
  p.bezierCurveTo(232, 92, 292, 132, 290, 200);
  p.bezierCurveTo(288, 262, 236, 300, 184, 294);
  p.bezierCurveTo(124, 290, 82, 242, 90, 186);
  p.bezierCurveTo(96, 138, 134, 104, 176, 118);
  p.closePath();
  return p;
}

export function vizweight(c: Ctx, auto: boolean): Show {
  const food = document.createElement("canvas");
  food.width = food.height = S;
  const fg = food.getContext("2d")!;
  const A: Food = { path: apple(), bites: 0, at: [190, 200], r: 100, spots: [[258, 162], [122, 218], [204, 262], [190, 190]] };
  const B: Food = { path: banana(), bites: 0, at: [320, 300], r: 110, spots: [[366, 150], [356, 262], [286, 372], [184, 398]] };

  // where the scan can land
  const rnd = seeded(12);
  const dots: { x: number; y: number; on: number }[] = [];
  for (let y = 80; y < 440; y += 11.5)
    for (let x = 80; x < 440; x += 11.5) {
      const px = x + (rnd() - 0.5) * 4 + (Math.round(y / 11.5) % 2) * 5.7;
      const py = y + (rnd() - 0.5) * 4;
      if (fg.isPointInPath(A.path, px, py) || fg.isPointInPath(B.path, px, py)) dots.push({ x: px, y: py, on: 0 });
    }

  function paintFood() {
    const g = fg;
    g.clearRect(0, 0, S, S);
    // banana
    if (B.bites < 4) paintBanana(g);
    if (A.bites < 4) paintApple(g);
    bitten(g);
  }
  function paintBanana(g: G) {
    g.save();
    g.fillStyle = "#f6c21c";
    g.fill(B.path);
    g.clip(B.path);
    const bg = g.createLinearGradient(230, 250, 400, 370);
    bg.addColorStop(0, "#c98a10");
    bg.addColorStop(0.28, "#f0b416");
    bg.addColorStop(0.55, "#ffd943");
    bg.addColorStop(0.82, "#f3b81a");
    bg.addColorStop(1, "#b87408");
    g.fillStyle = bg;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = "rgba(140,82,6,.55)";
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(360, 96);
    g.bezierCurveTo(392, 180, 384, 268, 326, 332);
    g.bezierCurveTo(284, 378, 214, 402, 150, 400);
    g.stroke();
    g.strokeStyle = "rgba(255,240,150,.75)";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(392, 170);
    g.bezierCurveTo(398, 250, 372, 312, 318, 362);
    g.stroke();
    g.fillStyle = "rgba(90,48,8,.7)";
    for (const [x, y, r] of [[352, 210, 4], [338, 288, 6], [300, 346, 3], [250, 390, 5], [368, 250, 3], [220, 396, 3]]) {
      g.beginPath();
      g.ellipse(x, y, r * 1.8, r, 0.9, 0, TAU);
      g.fill();
    }
    g.restore();
    g.fillStyle = "#4d2f12";
    g.beginPath();
    g.roundRect(338, 66, 32, 36, 9);
    g.fill();
    g.beginPath();
    g.ellipse(150, 399, 13, 16, 0.5, 0, TAU);
    g.fill();
  }
  function paintApple(g: G) {
    g.save();
    g.clip(A.path);
    g.fillStyle = radial(g, 190, 204, 6, 122, [[0, "#f0573a"], [0.45, "#cf2418"], [0.8, "#9c1210"], [1, "#5d0709"]], 158, 164);
    g.fillRect(0, 0, S, S);
    const r2 = seeded(3);
    for (let i = 0; i < 90; i++) {
      const a = r2() * TAU;
      g.strokeStyle = `rgba(255,${190 + r2() * 50},110,${0.08 + r2() * 0.22})`;
      g.lineWidth = 1 + r2() * 2.4;
      const r0 = 14 + r2() * 14;
      const r1 = r0 + 22 + r2() * 60;
      g.beginPath();
      g.moveTo(186 + Math.cos(a) * r0, 184 + Math.sin(a) * r0);
      g.quadraticCurveTo(188 + Math.cos(a + 0.1) * (r0 + r1) * 0.5, 190 + Math.sin(a + 0.1) * (r0 + r1) * 0.5, 190 + Math.cos(a) * r1, 200 + Math.sin(a) * r1);
      g.stroke();
    }
    g.fillStyle = radial(g, 186, 182, 0, 34, [[0, "#4b1207"], [0.5, "rgba(140,60,20,.8)"], [1, "rgba(200,120,40,0)"]]);
    circle(g, 186, 182, 34);
    g.fill();
    g.fillStyle = radial(g, 142, 148, 0, 40, [[0, "rgba(255,246,226,.9)"], [0.4, "rgba(255,230,200,.35)"], [1, "rgba(255,230,200,0)"]]);
    g.beginPath();
    g.ellipse(142, 148, 40, 24, -0.7, 0, TAU);
    g.fill();
    g.restore();
    g.strokeStyle = "#3f2410";
    g.lineWidth = 8;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(186, 184);
    g.quadraticCurveTo(190, 160, 204, 146);
    g.stroke();
  }
  // what has been bitten off
  function bitten(g: G) {
    for (const f of [A, B]) {
      if (f.bites >= 4) continue;
      const flesh = f === A ? "#f7e7b4" : "#f8ecc4";
      for (let i = 0; i < f.bites; i++) {
        const [x, y] = f.spots[i];
        const R = f === A ? 50 : 58;
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = flesh;
        for (const [a, k] of [[0, 1], [1.5, 0.9], [-1.5, 0.9], [3, 0.9]]) {
          circle(g, x + Math.cos(a) * R * 0.35, y + Math.sin(a) * R * 0.35, R * 0.86 * k + 9);
          g.fill();
        }
        g.globalCompositeOperation = "destination-out";
        for (const [a, k] of [[0, 1], [1.5, 0.9], [-1.5, 0.9], [3, 0.9]]) {
          circle(g, x + Math.cos(a) * R * 0.35, y + Math.sin(a) * R * 0.35, R * 0.86 * k);
          g.fill();
        }
        g.globalCompositeOperation = "source-over";
      }
    }
  }
  paintFood();

  /** 0 scan, 1 weigh, 2 eat, 3 answer */
  let step = 0;
  let since = 0;
  let weight = 0;
  let to = 0;
  let sweep = -1;
  let shake = 0;
  let screen = 0; // which app screen the phone is on, moves toward want
  let clock = 0;
  let down = false;
  let plate: Box & { r: number } = { x: 0, y: 0, w: 0, h: 0, r: 1 };

  const got = () => dots.filter((d) => d.on > 0).length / dots.length;
  const go = (n: number) => {
    step = n;
    since = 0;
    if (n === 0) {
      dots.forEach((d) => (d.on = 0));
      A.bites = B.bites = 0;
      paintFood();
      to = 0;
      sweep = -1;
    }
  };
  function weigh() {
    to = FULL;
    shake = 1;
    c.sfx.knock(210, 0.9, 0.18);
    go(2);
  }
  function bite(f: Food) {
    if (f.bites >= 4) f = f === A ? B : A;
    if (f.bites >= 4) return;
    f.bites++;
    paintFood();
    shake = 0.5;
    to = FULL - ((A.bites + B.bites) / 8) * (FULL - LEFT);
    c.sfx.puff(1500, 0.7, 0.07, 1.4);
    if (A.bites + B.bites >= 8) go(3);
  }
  function rub(x: number, y: number) {
    const k = S / (plate.r * 2 * 0.98);
    const fx = (x - plate.x) * k + S / 2;
    const fy = (y - plate.y) * k + S / 2;
    let hit = 0;
    for (const d of dots) {
      if (d.on || Math.hypot(d.x - fx, d.y - fy) >= 52) continue;
      d.on = 0.01;
      hit++;
    }
    if (hit) c.sfx.knock(1300 + got() * 900, 0.12, 0.03);
    if (got() > 0.82) {
      dots.forEach((d) => (d.on ||= 0.01));
      go(1);
    }
  }

  function drawPlate(g: G, x: number, y: number, r: number) {
    pool(g, x + r * 0.05, y + r * 0.12, r * 1.16, r * 1.12, 0.5, "90,40,0");
    g.fillStyle = radial(g, x, y, r * 0.2, r, [[0, "#f3ecdc"], [0.7, "#efe6d2"], [0.735, "#cfc3aa"], [0.76, "#f6f0e2"], [0.94, "#f1e9d6"], [1, "#c9bb9d"]], x - r * 0.1, y - r * 0.14);
    circle(g, x, y, r);
    g.fill();
    // the blue border his plate has
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      g.save();
      g.translate(x + Math.cos(a) * r * 0.865, y + Math.sin(a) * r * 0.865);
      g.rotate(a);
      g.fillStyle = i % 2 ? "#24487c" : "#4d78a8";
      g.beginPath();
      g.moveTo(-r * 0.045, 0);
      g.lineTo(0, -r * 0.022);
      g.lineTo(r * 0.045, 0);
      g.lineTo(0, r * 0.022);
      g.fill();
      g.restore();
    }
    g.strokeStyle = "rgba(36,72,124,.75)";
    g.lineWidth = r * 0.012;
    circle(g, x, y, r * 0.795);
    g.stroke();
  }

  function drawScale(g: G, x: number, y: number, r: number) {
    // body under the plate, dial toward us
    const w = r * 1.9;
    const top = y - r * 0.5;
    const h = r * 2.02;
    pool(g, x, top + h * 0.96, w * 0.62, r * 0.3, 0.45, "90,40,0");
    g.fillStyle = down_(g, top, top + h);
    rr(g, x - w / 2, top, w, h, r * 0.3);
    g.fill();
    g.fillStyle = "rgba(255,240,210,.18)";
    rr(g, x - w / 2 + r * 0.05, top + r * 0.05, w - r * 0.1, r * 0.06, r * 0.03);
    g.fill();
    const cy = y + r * 1.42;
    const dr = r * 0.52;
    g.save();
    rr(g, x - r * 0.8, y + r * 1.0, r * 1.6, r * 0.43, r * 0.1);
    g.fillStyle = "#f1e8d2";
    g.fill();
    g.clip();
    g.strokeStyle = "#0f1e3d";
    const a = (v: number) => -Math.PI + (v / 500) * Math.PI;
    for (let i = 0; i <= 50; i++) {
      const t = a(i * 10);
      const big = i % 10 === 0;
      const rx = r * 0.72;
      const ry = dr * 0.68;
      g.lineWidth = r * (big ? 0.016 : 0.008);
      g.beginPath();
      g.moveTo(x + Math.cos(t) * rx, cy + Math.sin(t) * ry);
      g.lineTo(x + Math.cos(t) * rx * (big ? 0.88 : 0.93), cy + Math.sin(t) * ry * (big ? 0.84 : 0.92));
      g.stroke();
    }
    const t = a(weight);
    g.strokeStyle = C.red;
    g.lineWidth = r * 0.026;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, cy + r * 0.02);
    g.lineTo(x + Math.cos(t) * r * 0.66, cy + Math.sin(t) * dr * 0.62);
    g.stroke();
    g.restore();
    g.fillStyle = C.red;
    circle(g, x, y + r * 1.42, r * 0.05);
    g.fill();
  }
  const down_ = (g: G, y0: number, y1: number) => {
    const k = g.createLinearGradient(0, y0, 0, y1);
    k.addColorStop(0, "#1c3a6b");
    k.addColorStop(0.7, "#13274d");
    k.addColorStop(1, "#0a1630");
    return k;
  };

  function table(g: G, f: Frame, t: number, cx: number, cy: number) {
    g.fillStyle = "#f29900";
    g.fillRect(0, 0, f.w, f.h);
    sunburst(g, cx, cy, Math.hypot(f.w, f.h), 22, "#f7ae22", c.still ? 0 : t * 0.05);
    const v = radial(g, cx, cy, 0, Math.hypot(f.w, f.h) * 0.62, [[0, "rgba(255,206,92,.55)"], [0.5, "rgba(242,153,0,0)"], [1, "rgba(150,64,0,.5)"]]);
    g.fillStyle = v;
    g.fillRect(0, 0, f.w, f.h);
  }

  const say = ["Rub over the plate to scan it.", "Now press the plate to weigh it.", "Eat. It weighs what is left.", "It counts only what you ate."];
  const oks = ["Scan it", "Weigh it", "Take a bite", "Eat it again"];

  return {
    glow: lin("#f5a51c", 1.15),
    say: () => say[step],
    ok: () => oks[step],
    act() {
      if (step === 0) sweep = 0;
      else if (step === 1) weigh();
      else if (step === 2) bite(A.bites <= B.bites ? A : B);
      else go(0);
    },
    hover: (x, y) => Math.hypot(x - plate.x, y - plate.y) < plate.r,
    press(x, y) {
      const on = Math.hypot(x - plate.x, y - plate.y) < plate.r * 1.05 || inside(plate, x, y);
      if (!on) return false;
      down = true;
      if (step === 0) rub(x, y);
      else if (step === 1) weigh();
      else if (step === 2) {
        const k = S / (plate.r * 1.96);
        const fx = (x - plate.x) * k + S / 2;
        const fy = (y - plate.y) * k + S / 2;
        bite(Math.hypot(fx - A.at[0], fy - A.at[1]) < Math.hypot(fx - B.at[0], fy - B.at[1]) * 0.9 ? A : B);
      } else go(0);
      return true;
    },
    drag(x, y) {
      if (down && step === 0) rub(x, y);
    },
    release() {
      down = false;
    },
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      if (auto) {
        if (step === 0 && since > 1.4 && sweep < 0) sweep = 0;
        else if (step === 1 && since > 1.2) weigh();
        else if (step === 2 && since > 1.8 + (A.bites + B.bites) * 0.42) bite(A.bites <= B.bites ? A : B);
        else if (step === 3 && since > 5) go(0);
      }
      if (sweep >= 0) {
        sweep += dt * 0.75;
        for (const d of dots) if (!d.on && d.x < sweep * S) d.on = 0.01;
        if (sweep > 1) {
          sweep = -1;
          go(1);
        }
      }
      for (const d of dots) if (d.on > 0 && d.on < 1) d.on = Math.min(1, d.on + dt * 5);
      weight = c.still ? to : damp(weight, to + Math.sin(clock * 22) * shake * 26, 7, dt);
      shake = Math.max(0, shake - dt * 1.4);
      const want = step === 0 ? 0 : step === 1 ? 1 : step === 2 ? 2 : 3;
      screen = c.still ? want : want < screen - 1 ? want : damp(screen, want, 6, dt);

      // where things go
      const q = f.free;
      let r: number;
      let x: number;
      let y: number;
      if (!f.full) {
        r = 148;
        x = f.w * 0.4;
        y = 166;
      } else if (f.wide) {
        r = Math.min(q.h / 2.75, q.w * 0.22);
        x = q.x + q.w * 0.36;
        y = q.y + q.h * 0.42;
      } else {
        r = Math.min(q.w * 0.43, q.h / 3.2);
        x = q.x + q.w * 0.46;
        y = q.y + r * 1.04;
      }
      plate = { x, y, w: 0, h: 0, r };
      table(g, f, t, x, y);
      const jx = Math.sin(clock * 50) * shake * r * 0.012;
      drawScale(g, x, y, r);
      drawPlate(g, x + jx, y, r);
      const k = (r * 2 * 0.98) / S;
      g.save();
      g.translate(x + jx - (S / 2) * k, y - (S / 2) * k);
      g.scale(k, k);
      g.globalAlpha = 0.3;
      g.filter = "none";
      g.save();
      g.translate(12, 16);
      g.fillStyle = "#6b3a08";
      if (!A.bites) g.fill(A.path);
      if (!B.bites) g.fill(B.path);
      g.restore();
      g.globalAlpha = 1;
      g.drawImage(food, 0, 0);
      if (step < 2 || (step === 2 && since < 0.6)) {
        const fade = step === 2 ? 1 - since / 0.6 : 1;
        for (const d of dots) {
          if (!d.on) continue;
          const b = back(d.on);
          g.globalAlpha = fade;
          g.fillStyle = "#fff7e6";
          circle(g, d.x, d.y, 4.6 * b);
          g.fill();
          g.fillStyle = "#1668f0";
          circle(g, d.x, d.y, 3.5 * b);
          g.fill();
        }
        g.globalAlpha = 1;
      }
      if (sweep >= 0) {
        const sx = sweep * S;
        const lg = g.createLinearGradient(sx - 90, 0, sx, 0);
        lg.addColorStop(0, "rgba(22,104,240,0)");
        lg.addColorStop(1, "rgba(22,104,240,.45)");
        g.fillStyle = lg;
        g.beginPath();
        g.arc(S / 2, S / 2, S * 0.5, 0, TAU);
        g.save();
        g.clip();
        g.fillRect(sx - 90, 0, 90, S);
        g.fillStyle = "#fff7e6";
        g.fillRect(sx - 3, 0, 5, S);
        g.restore();
      }
      g.restore();
      if (f.full && step === 0 && !down && sweep < 0 && got() < 0.02) hint(g, x + Math.sin(t * 1.4) * r * 0.42, y + Math.cos(t * 1.1) * r * 0.2, r * 0.2, t, "#fff7e6");

      const shots = [c.pics.vizweight0, c.pics.vizweight1, c.pics.vizweight2, c.pics.vizweight3];
      const i = Math.min(3, Math.floor(screen + 0.001));
      const m = ease(screen - i);
      const done = step === 3 ? ease(since * 1.6) : 0;
      if (!f.full) {
        phone(g, 452 - done * 10, 30 - done * 6, 330, shots[i], shots[i + 1], m, 0.06);
        if (step === 3) burst116(g, 96, 96, 78 * back(since * 1.8));
        nameplate(g, f, c.fonts.big, "VizWeight", ["#fbe3ab", "#d94a12", "#0f1e3d"], "#ffb32c");
        osd(g, f, c.fonts.big, 1);
      } else if (f.wide) {
        const h = Math.min(q.h * 1.0, q.w * 0.6);
        phone(g, q.x + q.w * 0.7, q.y + (q.h - h) / 2, h, shots[i], shots[i + 1], m, 0.03);
        if (step === 3) burst116(g, x - r * 0.95, y - r * 0.62, r * 0.62 * back(since * 1.8));
      } else {
        // small beside the scale, and up over everything for the answer
        const h0 = q.h * 0.42;
        const h1 = q.h * 0.98;
        const h = h0 + (h1 - h0) * done;
        const w = h * 0.4735;
        phone(g, q.x + (q.w - w) * (1 - done * 0.5), q.y + (q.h - h) * (1 - done * 0.5), h, shots[i], shots[i + 1], m, 0.05 * (1 - done));
        if (step === 3 && since > 0.5) burst116(g, q.x + q.w * 0.17, q.y + q.h * 0.2, q.w * 0.18 * back((since - 0.5) * 1.8));
      }
    },
  };

  function burst116(g: G, x: number, y: number, r: number) {
    if (r <= 1) return;
    g.save();
    g.translate(x, y);
    g.rotate(-0.12);
    g.fillStyle = "#0f1e3d";
    g.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * TAU;
      const k = i % 2 ? r : r * 0.86;
      g.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    }
    g.fill();
    title(g, c.fonts.big, "116", 0, r * 0.2, r * 0.74, { fill: "#ffc04a", align: "center" });
    label(g, c.fonts.text, "calories", 0, r * 0.5, r * 0.27, "#fff3d6", "center");
    g.restore();
  }
}

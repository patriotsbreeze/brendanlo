import { lerp } from "../../../_worlds/kit/motion";
import { back, C, circle, down, ease, hint, inside, label, lin, nameplate, osd, pool, radial, rr, TAU, title } from "./gfx";
import type { Box, Ctx, Frame, G, Show } from "./types";

/* Channel 2, a shopping channel after dark. Photograph the menu and its lines
 * fly into a store; put something in the bag; the ticket goes to the cart on
 * the map. Drawn, because there are no captures of the app. */

const ITEMS = [
  { name: "Pork tamal", price: 4, color: "#d8481a" },
  { name: "Rajas tamal", price: 4, color: "#5f8f3a" },
  { name: "Champurrado", price: 3, color: "#7a4320" },
];
const INK = "#17241e";
const PAPER = "#e9efdc";

export function sidewalk(c: Ctx, auto: boolean): Show {
  /** 0 photo, 1 store, 2 on the map, 3 ready */
  let step = 0;
  let since = 0;
  let flash = 0;
  let fly = 0;
  let clock = 0;
  let ride = 0;
  const bag = [0, 0, 0];
  const pop = [0, 0, 0];
  let menuBox: Box = { x: 0, y: 0, w: 0, h: 0 };
  let rows: Box[] = [];
  let order: Box = { x: 0, y: 0, w: 0, h: 0 };
  let phoneBox: Box = { x: 0, y: 0, w: 0, h: 0 };

  const count = () => bag[0] + bag[1] + bag[2];
  const total = () => bag.reduce((n, b, i) => n + b * ITEMS[i].price, 0);
  function go(n: number) {
    step = n;
    since = 0;
    if (n === 0) {
      bag.fill(0);
      fly = 0;
      ride = 0;
    }
  }
  function shoot() {
    flash = 1;
    c.sfx.puff(3800, 0.8, 0.05, 0.6);
    c.sfx.knock(900, 0.4, 0.05);
    go(1);
  }
  function add(i: number) {
    bag[i]++;
    pop[i] = 1;
    c.sfx.knock(520 + i * 130, 0.6, 0.12);
  }
  function send() {
    if (!count()) add(0);
    c.sfx.knock(700, 0.6, 0.2);
    go(2);
  }

  /** Rosa's menu: chalk on a green board, propped on the cart. */
  function menu(g: G, x: number, y: number, w: number, h: number, tilt: number, gone: number) {
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate(tilt);
    g.translate(-w / 2, -h / 2);
    g.fillStyle = "rgba(4,12,8,.4)";
    rr(g, w * 0.03, h * 0.04, w, h, w * 0.04);
    g.fill();
    g.fillStyle = down(g, 0, h, [[0, "#b9702f"], [1, "#7c4216"]]);
    rr(g, 0, 0, w, h, w * 0.04);
    g.fill();
    g.fillStyle = down(g, 0, h, [[0, "#24503f"], [1, "#1a3d30"]]);
    rr(g, w * 0.045, w * 0.045, w * 0.91, h - w * 0.09, w * 0.02);
    g.fill();
    title(g, c.fonts.big, "Rosa’s", w * 0.5, h * 0.24, w * 0.17, { fill: "#ffd36a", align: "center", maxW: w * 0.8 });
    title(g, c.fonts.big, "Tamales", w * 0.5, h * 0.39, w * 0.17, { fill: "#ffd36a", align: "center", maxW: w * 0.8 });
    g.strokeStyle = "rgba(233,239,220,.6)";
    g.lineWidth = w * 0.008;
    g.beginPath();
    g.moveTo(w * 0.14, h * 0.46);
    g.quadraticCurveTo(w * 0.5, h * 0.44, w * 0.86, h * 0.46);
    g.stroke();
    ITEMS.forEach((it, i) => {
      g.globalAlpha = 1 - gone * 0.55;
      const yy = h * (0.585 + i * 0.13);
      label(g, c.fonts.text, it.name, w * 0.12, yy, w * 0.088, PAPER);
      label(g, c.fonts.text, `$${it.price}`, w * 0.88, yy, w * 0.1, "#ffd36a", "right");
    });
    g.globalAlpha = 1;
    g.restore();
  }

  function cart(g: G, x: number, y: number, s: number, t: number) {
    // x, y: the ground under its middle
    pool(g, x, y, s * 0.85, s * 0.14, 0.55, "3,12,8");
    const sway = c.still ? 0 : Math.sin(t * 1.2) * 0.012;
    // pole and umbrella
    g.fillStyle = "#c9b98f";
    g.fillRect(x - s * 0.018, y - s * 1.62, s * 0.036, s * 1.1);
    g.save();
    g.translate(x, y - s * 1.55);
    g.rotate(sway);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a0 = -1 + (2 * i) / n;
      const a1 = -1 + (2 * (i + 1)) / n;
      g.fillStyle = i % 2 ? "#f0e4c4" : C.red;
      g.beginPath();
      g.moveTo(0, -s * 0.3);
      g.quadraticCurveTo(a0 * s * 0.62, -s * 0.25, a0 * s * 0.8, s * 0.12);
      g.quadraticCurveTo(((a0 + a1) / 2) * s * 0.8, s * 0.2, a1 * s * 0.8, s * 0.12);
      g.quadraticCurveTo(a1 * s * 0.62, -s * 0.25, 0, -s * 0.3);
      g.fill();
    }
    const sh = down(g, -s * 0.3, s * 0.2, [[0, "rgba(255,230,170,.25)"], [0.5, "rgba(0,0,0,0)"], [1, "rgba(60,10,0,.4)"]]);
    g.fillStyle = sh;
    g.beginPath();
    g.moveTo(-s * 0.8, s * 0.12);
    g.quadraticCurveTo(-s * 0.5, -s * 0.28, 0, -s * 0.3);
    g.quadraticCurveTo(s * 0.5, -s * 0.28, s * 0.8, s * 0.12);
    g.quadraticCurveTo(0, s * 0.26, -s * 0.8, s * 0.12);
    g.fill();
    g.restore();
    // the lamp's light on the counter
    g.fillStyle = radial(g, x, y - s * 0.85, 0, s * 0.9, [[0, "rgba(255,210,120,.55)"], [1, "rgba(255,190,90,0)"]]);
    circle(g, x, y - s * 0.85, s * 0.9);
    g.fill();
    // steamer pots with steam
    for (const [dx, w, h] of [[-0.34, 0.3, 0.26], [0.02, 0.24, 0.2]]) {
      g.fillStyle = down(g, y - s * (0.62 + h), y - s * 0.62, [[0, "#e8e0cf"], [0.4, "#b7ab98"], [1, "#6f6455"]]);
      rr(g, x + s * (dx - w / 2), y - s * (0.6 + h), s * w, s * h, s * 0.03);
      g.fill();
      g.fillStyle = "#4b4236";
      rr(g, x + s * (dx - w / 2 - 0.02), y - s * (0.62 + h), s * (w + 0.04), s * 0.04, s * 0.02);
      g.fill();
      for (let i = 0; i < 3; i++) {
        const k = ((c.still ? 0.4 : t * 0.35) + i / 3) % 1;
        g.fillStyle = `rgba(240,240,220,${0.28 * (1 - k)})`;
        circle(g, x + s * (dx + Math.sin(k * 5 + i) * 0.05), y - s * (0.68 + h + k * 0.42), s * (0.04 + k * 0.09));
        g.fill();
      }
    }
    // box
    g.fillStyle = down(g, y - s * 0.62, y - s * 0.12, [[0, "#2b8b7f"], [1, "#145049"]]);
    rr(g, x - s * 0.66, y - s * 0.6, s * 1.32, s * 0.46, s * 0.04);
    g.fill();
    g.fillStyle = "#f0e4c4";
    rr(g, x - s * 0.7, y - s * 0.64, s * 1.4, s * 0.07, s * 0.03);
    g.fill();
    g.fillStyle = "#ffd36a";
    rr(g, x - s * 0.56, y - s * 0.49, s * 1.12, s * 0.24, s * 0.03);
    g.fill();
    title(g, c.fonts.big, "Rosa’s Tamales", x, y - s * 0.33, s * 0.13, { fill: "#8c2a10", align: "center", maxW: s * 1.02 });
    for (const dx of [-0.4, 0.4]) {
      g.fillStyle = "#17100c";
      circle(g, x + s * dx, y - s * 0.08, s * 0.14);
      g.fill();
      g.strokeStyle = "#c9b98f";
      g.lineWidth = s * 0.018;
      circle(g, x + s * dx, y - s * 0.08, s * 0.1);
      g.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + ride * 8;
        g.beginPath();
        g.moveTo(x + s * dx, y - s * 0.08);
        g.lineTo(x + s * dx + Math.cos(a) * s * 0.1, y - s * 0.08 + Math.sin(a) * s * 0.1);
        g.stroke();
      }
    }
  }

  /** The street at night: a band of shopfronts out of focus, a string of bulbs. */
  function street(g: G, f: Frame, t: number, ground: number) {
    g.fillStyle = down(g, 0, ground, [[0, "#12382f"], [1, "#256a52"]]);
    g.fillRect(0, 0, f.w, f.h);
    const u = Math.max(f.h, 480) / 480;
    const blobs = ["#f2b33a", "#dc4a1e", "#2fa08c", "#f4e8cc"];
    for (let i = 0; i < 16; i++) {
      const x = ((i * 137.5) % 100) / 100;
      const y = 0.3 + (((i * 61) % 100) / 100) * 0.55;
      const r = (18 + ((i * 29) % 34)) * u;
      g.fillStyle = blobs[i % 4];
      g.globalAlpha = 0.1 + 0.06 * (c.still ? 0.5 : Math.sin(t * 0.8 + i * 2) * 0.5 + 0.5);
      circle(g, x * f.w, y * ground, r);
      g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = "#0b1f19";
    g.lineWidth = 3 * u;
    for (const [y0, sag, n] of [[0.1, 0.12, 12]]) {
      g.beginPath();
      g.moveTo(-10, y0 * ground);
      g.quadraticCurveTo(f.w / 2, (y0 + sag * 2) * ground, f.w + 10, y0 * ground);
      g.stroke();
      for (let i = 1; i < n; i++) {
        const k = i / n;
        const x = k * f.w;
        const y = (y0 + sag * 4 * k * (1 - k)) * ground + 8 * u;
        const lit = c.still ? 1 : 0.8 + 0.2 * Math.sin(t * 3 + i * 1.7);
        g.fillStyle = radial(g, x, y, 0, 34 * u, [[0, `rgba(255,214,120,${0.6 * lit})`], [1, "rgba(255,200,90,0)"]]);
        circle(g, x, y, 34 * u);
        g.fill();
        g.fillStyle = "#ffe6a6";
        circle(g, x, y, 6 * u);
        g.fill();
      }
    }
    g.fillStyle = down(g, ground, f.h, [[0, "#0f2a22"], [1, "#0a1c17"]]);
    g.fillRect(0, ground, f.w, f.h);
    g.fillStyle = "#3b7d63";
    g.fillRect(0, ground, f.w, 5 * u);
  }

  /** The app, drawn: the store it makes, then where the order is. */
  function app(g: G, b: Box, t: number) {
    const { x, y, w, h } = b;
    const p = w * 0.034;
    g.fillStyle = "rgba(4,12,8,.4)";
    rr(g, x + w * 0.05, y + h * 0.03, w, h, w * 0.13);
    g.fill();
    g.fillStyle = "#120f0c";
    rr(g, x, y, w, h, w * 0.13);
    g.fill();
    g.save();
    rr(g, x + p, y + p, w - 2 * p, h - 2 * p, w * 0.1);
    g.clip();
    g.fillStyle = PAPER;
    g.fillRect(x, y, w, h);
    const ix = x + w * 0.09;
    const iw = w * 0.82;
    if (step < 2) {
      g.fillStyle = C.red;
      g.fillRect(x, y, w, h * 0.23);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i % 2 ? PAPER : "#ffd36a";
        g.beginPath();
        g.moveTo(x + (w * i) / 9, y + h * 0.23);
        g.arc(x + (w * (i + 0.5)) / 9, y + h * 0.23, w / 18, Math.PI, 0, true);
        g.fill();
      }
      title(g, c.fonts.big, "Rosa’s Tamales", ix, y + h * 0.18, w * 0.12, { fill: "#fff3d6", maxW: iw });
      rows = ITEMS.map((_, i) => ({ x: ix, y: y + h * (0.3 + i * 0.165), w: iw, h: h * 0.145 }));
      ITEMS.forEach((it, i) => {
        const r = rows[i];
        const k = ease((fly - 0.25 - i * 0.12) / 0.35);
        if (k <= 0) return;
        g.globalAlpha = k;
        g.fillStyle = "#fbfcf3";
        rr(g, r.x, r.y, r.w, r.h, w * 0.04);
        g.fill();
        food(g, r.x + r.h * 0.5, r.y + r.h * 0.5, r.h * 0.36, i);
        label(g, c.fonts.text, it.name, r.x + r.h * 1.02, r.y + r.h * 0.46, w * 0.064, INK, "left", 700, r.w - r.h * 2.1);
        label(g, c.fonts.text, `$${it.price}`, r.x + r.h * 1.02, r.y + r.h * 0.82, w * 0.066, "#a33412");
        const br = r.h * 0.3 * (1 + pop[i] * 0.35);
        g.fillStyle = bag[i] ? "#1b7370" : INK;
        circle(g, r.x + r.w - r.h * 0.5, r.y + r.h * 0.5, br);
        g.fill();
        label(g, c.fonts.text, bag[i] ? String(bag[i]) : "+", r.x + r.w - r.h * 0.5, r.y + r.h * 0.5 + w * 0.03, w * 0.085, "#fff8e6", "center");
        g.globalAlpha = 1;
      });
      order = { x: ix, y: y + h * 0.83, w: iw, h: h * 0.105 };
      const k = ease((fly - 0.7) / 0.3);
      g.globalAlpha = k;
      g.fillStyle = count() ? C.red : "#9fb09c";
      rr(g, order.x, order.y, order.w, order.h, w * 0.05);
      g.fill();
      label(g, c.fonts.text, count() ? `Order ahead, $${total()}` : "Order ahead", order.x + order.w / 2, order.y + order.h * 0.63, w * 0.07, count() ? "#fff8e6" : INK, "center", 700, order.w * 0.9);
      g.globalAlpha = 1;
    } else {
      // the map
      g.fillStyle = "#cfe0c8";
      g.fillRect(x, y, w, h);
      g.strokeStyle = "#f7fbef";
      g.lineCap = "round";
      for (const [x0, y0, x1, y1, lw] of [[0, 0.2, 1, 0.34, 0.07], [0, 0.55, 1, 0.68, 0.09], [0.22, 0, 0.12, 1, 0.06], [0.55, 0, 0.44, 1, 0.09], [0.86, 0, 0.78, 1, 0.05], [0, 0.86, 1, 0.97, 0.05]]) {
        g.lineWidth = w * lw;
        g.beginPath();
        g.moveTo(x + x0 * w, y + y0 * h * 0.8);
        g.lineTo(x + x1 * w, y + y1 * h * 0.8);
        g.stroke();
      }
      g.fillStyle = "#9cc48f";
      rr(g, x + w * 0.6, y + h * 0.29, w * 0.2, h * 0.17, w * 0.03);
      g.fill();
      const A = [x + w * 0.16, y + h * 0.7];
      const M = [x + w * 0.47, y + h * 0.49];
      const Z = [x + w * 0.515, y + h * 0.215];
      const k = ease(ride);
      g.strokeStyle = "#1b7370";
      g.lineWidth = w * 0.03;
      g.setLineDash([w * 0.001, w * 0.055]);
      g.beginPath();
      g.moveTo(A[0], A[1]);
      g.lineTo(M[0], M[1]);
      g.lineTo(Z[0], Z[1]);
      g.stroke();
      g.setLineDash([]);
      const at = k < 0.5 ? [lerp(A[0], M[0], k * 2), lerp(A[1], M[1], k * 2)] : [lerp(M[0], Z[0], k * 2 - 1), lerp(M[1], Z[1], k * 2 - 1)];
      g.fillStyle = "#fff8e6";
      circle(g, at[0], at[1], w * 0.055);
      g.fill();
      g.fillStyle = "#1b7370";
      circle(g, at[0], at[1], w * 0.036);
      g.fill();
      const b2 = c.still ? 0 : Math.abs(Math.sin(t * 3)) * w * 0.03 * (step === 3 ? 1 : 0.3);
      const s = w * 0.12;
      g.fillStyle = C.red;
      g.beginPath();
      g.arc(Z[0], Z[1] - s * 1.15 - b2, s * 0.8, Math.PI * 0.85, Math.PI * 0.15);
      g.quadraticCurveTo(Z[0] + s * 0.2, Z[1] - s * 0.4 - b2, Z[0], Z[1] - b2);
      g.quadraticCurveTo(Z[0] - s * 0.2, Z[1] - s * 0.4 - b2, Z[0] - s * 0.77, Z[1] - s * 0.8 - b2);
      g.fill();
      g.fillStyle = "#fff8e6";
      circle(g, Z[0], Z[1] - s * 1.15 - b2, s * 0.42);
      g.fill();
      g.fillStyle = "#fbfcf3";
      rr(g, x + w * 0.07, y + h * 0.75, w * 0.86, h * 0.19, w * 0.06);
      g.fill();
      title(g, c.fonts.big, step === 3 ? "It’s ready" : "Order sent", x + w * 0.13, y + h * 0.835, w * 0.105, { fill: INK, maxW: w * 0.74 });
      label(g, c.fonts.text, step === 3 ? "Pick it up at the cart" : "Rosa’s Tamales", x + w * 0.13, y + h * 0.895, w * 0.062, "#3b5548", "left", 700, w * 0.74);
    }
    g.restore();
  }

  function food(g: G, x: number, y: number, r: number, i: number) {
    g.fillStyle = "#e4d9b5";
    circle(g, x, y, r * 1.1);
    g.fill();
    if (i < 2) {
      g.save();
      g.translate(x, y);
      g.rotate(-0.6);
      g.fillStyle = "#e9c765";
      rr(g, -r * 0.8, -r * 0.42, r * 1.6, r * 0.84, r * 0.3);
      g.fill();
      g.fillStyle = "#cfa945";
      for (const k of [-0.2, 0.12]) g.fillRect(-r * 0.75, r * k, r * 1.5, r * 0.06);
      g.fillStyle = ITEMS[i].color;
      rr(g, -r * 0.34, -r * 0.44, r * 0.68, r * 0.88, r * 0.1);
      g.fill();
      g.restore();
    } else {
      g.fillStyle = "#b8431a";
      rr(g, x - r * 0.5, y - r * 0.55, r, r * 1.15, r * 0.24);
      g.fill();
      g.fillStyle = "#4b2510";
      g.beginPath();
      g.ellipse(x, y - r * 0.5, r * 0.5, r * 0.2, 0, 0, TAU);
      g.fill();
    }
  }

  return {
    glow: lin("#3f9a74", 0.9),
    say: () => ["Take a photo of Rosa’s menu.", "That’s her store now. Put something in the bag.", "Your order is on its way to the cart.", "Ready. Pick it up at the cart."][step],
    ok: () => (step === 0 ? "Take the photo" : step === 1 ? (count() ? "Order" : "Add a tamal") : "Start over"),
    act() {
      if (step === 0) shoot();
      else if (step === 1) {
        if (count()) send();
        else add(0);
      } else go(0);
    },
    hover: (x, y) => (step === 0 ? inside(menuBox, x, y) : step === 1 ? rows.some((r) => inside(r, x, y)) || inside(order, x, y) : inside(phoneBox, x, y)),
    press(x, y) {
      if (step === 0 && inside(menuBox, x, y, 20)) return shoot(), true;
      if (step === 1) {
        const i = rows.findIndex((r) => inside(r, x, y, 2));
        if (i >= 0) return add(i), true;
        if (inside(order, x, y, 6)) return send(), true;
      }
      if (step >= 2 && inside(phoneBox, x, y)) return go(0), true;
      return false;
    },
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      flash = Math.max(0, flash - dt * 2.6);
      if (step >= 1) fly = c.still ? 2 : Math.min(2, fly + dt * 0.9);
      pop.forEach((p, i) => (pop[i] = Math.max(0, p - dt * 4)));
      if (step >= 2) ride = c.still ? 1 : Math.min(1, ride + dt * 0.42);
      if (step === 2 && ride >= 1) {
        go(3);
        c.sfx.knock(1200, 0.5, 0.4);
      }
      if (auto) {
        if (step === 0 && since > 2.4) shoot();
        else if (step === 1 && since > 2.4 && !count()) add(0);
        else if (step === 1 && since > 3.1 && count() < 2) add(2);
        else if (step === 1 && since > 4.4) send();
        else if (step === 3 && since > 3.4) go(0);
      }
      const q = f.free;
      const ground = f.full ? (f.wide ? q.y + q.h * 0.9 : q.y + q.h * 0.95) : 326;
      street(g, f, clock, ground);
      const k = c.still ? (step ? 1 : 0) : ease(Math.min(1, fly * 1.6));
      if (!f.full) {
        cart(g, 178, ground + 6, 168, clock);
        const mw = lerp(250, 150, k);
        menuBox = { x: lerp(330, 318, k), y: lerp(34, 60, k), w: mw, h: mw * 1.12 };
        menu(g, menuBox.x, menuBox.y, mw, mw * 1.12, lerp(0.04, -0.08, k), k);
        if (k > 0) {
          phoneBox = { x: 440, y: 330 - 306 * ease(fly * 2), w: 158, h: 312 };
          app(g, phoneBox, clock);
        }
        nameplate(g, f, c.fonts.big, "Sidewalk", ["#ffd36a", "#dc4a1e", "#e9efdc"], "#17513e");
        osd(g, f, c.fonts.big, 2);
      } else if (f.wide) {
        const s = Math.min(q.h * 0.46, q.w * 0.17);
        cart(g, q.x + q.w * 0.2, ground + 4, s * 1.12, clock);
        const mw = Math.min(q.h * 0.76, q.w * 0.32) * lerp(1, 0.72, k);
        menuBox = { x: lerp(q.x + q.w * 0.47, q.x + q.w * 0.42, k), y: q.y + q.h * lerp(0.03, 0.12, k), w: mw, h: mw * 1.12 };
        menu(g, menuBox.x, menuBox.y, mw, mw * 1.12, lerp(0.02, -0.05, k), k);
        const ph = Math.min(q.h * 0.99, (q.w * 0.33) / 0.49);
        phoneBox = { x: q.x + Math.min(q.w * 0.76, q.w - ph * 0.49), y: q.y + (q.h - ph) / 2 + lerp(q.h * 1.3, 0, back(Math.min(1, fly * 2))), w: ph * 0.49, h: ph };
        if (step) app(g, phoneBox, clock);
      } else {
        const s = Math.min(q.h * 0.3, q.w * 0.42);
        cart(g, q.x + q.w * lerp(0.5, 0.22, k), ground, s * lerp(1, 0.8, k), clock);
        const mw = Math.min(q.w * 0.72, q.h * 0.46) * lerp(1, 0.6, k);
        menuBox = { x: lerp(q.x + (q.w - mw) / 2, q.x, k), y: q.y + q.h * 0.02, w: mw, h: mw * 1.12 };
        menu(g, menuBox.x, menuBox.y, mw, mw * 1.12, lerp(0.02, -0.06, k), k);
        const ph = Math.min(q.h, q.w * 1.32);
        phoneBox = { x: q.x + q.w - ph * 0.49, y: q.y + (q.h - ph) + lerp(q.h * 1.3, 0, back(Math.min(1, fly * 2))), w: ph * 0.49, h: ph };
        if (step) app(g, phoneBox, clock);
      }
      // the finder over the menu, and the lines on their way
      if (step === 0) {
        const b = menuBox;
        const p = b.w * 0.07 + (c.still ? 0 : Math.sin(clock * 2.4) * b.w * 0.012);
        g.strokeStyle = "#ffd36a";
        g.lineWidth = Math.max(4, b.w * 0.022);
        g.lineCap = "round";
        g.lineJoin = "round";
        const L = b.w * 0.16;
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const cx = b.x + b.w / 2 + sx * (b.w / 2 + p);
          const cy = b.y + b.h / 2 + sy * (b.h / 2 + p);
          g.beginPath();
          g.moveTo(cx - sx * L, cy);
          g.lineTo(cx, cy);
          g.lineTo(cx, cy - sy * L);
          g.stroke();
        }
        if (f.full) hint(g, b.x + b.w / 2, b.y + b.h * 0.925, b.w * 0.075, clock, "#ffd36a");
      } else if (fly < 1.1 && !c.still) {
        ITEMS.forEach((it, i) => {
          const m = ease((fly - i * 0.12) / 0.5);
          if (m <= 0 || m >= 1) return;
          const r = rows[i] ?? phoneBox;
          const x0 = menuBox.x + menuBox.w * 0.12;
          const y0 = menuBox.y + menuBox.h * (0.58 + i * 0.13);
          const x = lerp(x0, r.x + r.h, m);
          const y = lerp(y0, r.y + r.h * 0.5, m) - Math.sin(m * Math.PI) * menuBox.h * 0.3;
          label(g, c.fonts.text, `${it.name}  $${it.price}`, x, y, lerp(menuBox.w * 0.088, r.h * 0.3, m), "#ffd36a");
        });
      }
      if (flash > 0) {
        g.fillStyle = `rgba(255,248,224,${flash * 0.85})`;
        g.fillRect(0, 0, f.w, f.h);
      }
    },
  };
}

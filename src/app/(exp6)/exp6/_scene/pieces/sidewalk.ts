import { clamp, easeInOut, smooth, span } from "../../../../_worlds/kit/motion";
import { blob, disc, rod, tight, type G } from "../art";
import { W } from "../shapes";
import { words, type Ctx, type Play, type Stretch, type Tools } from "../spec";

/* Sidewalk has no captures, so this draws what it does. A menu board in a
 * camera's view; press, and the picture folds into a shop: its top comes
 * forward as an awning and the menu's lines become things to order. Rosa's
 * Tamales is one of the made-up vendors of the prototype. */

const PX: [number, number] = [1240, 870];
const RATIO = PX[0] / PX[1];
/** Where the awning folds. */
const CREASE = 0.27;
const RED = "#ef4e2f";
const CORN = "#ffc93c";
const PALE = "#fff0d2";
const MINT = "#dcebdc";
const DARK = "#17382a";
const MENU = [
  { name: "Pork tamal", price: 4 },
  { name: "Rajas tamal", price: 4 },
  { name: "Champurrado", price: 3 },
];

export function stretch(c: Ctx): Stretch {
  const w = W * 0.9 * RATIO;
  const s = c.narrow ? -w / 2 : -w - 0.05;
  const size = c.narrow ? 1.7 : 2.5;
  return {
    a: -c.gap - 6,
    b: (c.narrow ? w / 2 + 0.2 : 0.15) + w + 1.8,
    specs: [
      { s, w, v: [-0.9, 0.9], look: { round: 0.12, sheen: 0.5 }, sheet: 0 },
      { s: s + w + 0.2, w, v: [-0.9, 0.9], look: { round: 0.12, sheen: 0.5 }, sheet: 1, draw: { px: PX, fn: (g, w, h) => map(g, w, h, c.family) } },
      words(c, [c.story.name], -c.gap, size, c.dye.print),
    ],
  };
}

function food(g: G, i: number, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  if (i < 2) {
    // a tamal: dough in an opened husk
    g.rotate(-0.42);
    g.beginPath();
    g.moveTo(-112, 6);
    g.bezierCurveTo(-60, -74, 40, -66, 128, -22);
    g.bezierCurveTo(96, -4, 104, 14, 134, 30);
    g.bezierCurveTo(40, 70, -64, 66, -112, 6);
    g.fillStyle = "#e9c46a";
    g.fill();
    for (const k of [-30, -12, 8, 28]) rod(g, [[-86, k * 0.25], [116, k * 0.9]], 2.5, "rgb(140 84 10 / 0.35)");
    g.beginPath();
    g.ellipse(-4, 0, 66, 31, 0.02, 0, Math.PI * 2);
    g.fillStyle = "#fff3cf";
    g.fill();
    const bits = i ? ["#3d8b4d", "#d8432b", "#3d8b4d", "#d8432b"] : ["#a4442a", "#8a3520", "#b9532f", "#8a3520"];
    [
      [-34, -6],
      [-8, 9],
      [14, -10],
      [36, 6],
    ].forEach(([a, b], k) => rod(g, [[a - 9, b], [a + 9, b - (k % 2 ? 5 : -5)]], 13, bits[k]));
    rod(g, [[-100, -8], [-88, 18]], 9, "#b98a2e");
  } else {
    // champurrado in a clay mug
    g.beginPath();
    g.arc(66, -2, 32, -1.4, 1.4);
    g.lineWidth = 15;
    g.strokeStyle = "#c2452a";
    g.stroke();
    blob(g, -66, -52, 126, 116, [8, 8, 46, 46] as unknown as number, "#dd5a37");
    blob(g, -66, -14, 126, 16, 0, CORN);
    g.beginPath();
    g.ellipse(-3, -52, 63, 17, 0, 0, Math.PI * 2);
    g.fillStyle = "#6b3318";
    g.fill();
    g.beginPath();
    g.ellipse(-14, -54, 26, 5, -0.1, 0, Math.PI * 2);
    g.fillStyle = "#a35c30";
    g.fill();
  }
  g.restore();
}

function board(g: G, w: number, h: number, family: string) {
  // the street behind, out of focus
  g.fillStyle = "#4f9c86";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#2f7f6d";
  g.fillRect(0, h * 0.72, w, h);
  const far: [number, number, number, string][] = [
    [110, 180, 120, "#f6a93a"],
    [1130, 140, 150, "#ef7b52"],
    [1010, 520, 110, "#ffd76b"],
    [60, 620, 130, "#e9583c"],
    [1190, 700, 120, "#8fd0b8"],
    [240, 60, 70, "#ffe2a1"],
  ];
  g.save();
  g.filter = "blur(14px)";
  far.forEach(([x, y, r, c]) => disc(g, x, y, r, c));
  g.restore();
  // the board, a little crooked, as someone would take it
  g.save();
  g.translate(w / 2, h / 2 - 20);
  g.rotate(-0.028);
  g.fillStyle = "rgb(8 50 40 / 0.45)";
  g.fillRect(-392, -336, 808, 716);
  blob(g, -404, -356, 808, 716, 10, "#8a3b1e");
  blob(g, -382, -334, 764, 672, 4, PALE);
  g.fillStyle = RED;
  tight(g, "Rosa’s", -12, -188, 168, family, { align: "center" });
  tight(g, "Tamales", 6, -74, 178, family, { align: "center" });
  rod(g, [[-330, -30], [-40, -22], [330, -34]], 9, CORN);
  MENU.forEach((m, i) => {
    const y = 60 + i * 96;
    g.fillStyle = DARK;
    const x0 = -336 + tight(g, m.name, -336, y, 84, family, { track: -0.02 }) + 26;
    tight(g, `$${m.price}`, 336, y - (i % 2) * 5, 96, family, { align: "right" });
    for (let x = x0; x < 226; x += 22) disc(g, x, y - 12 + ((x * 7) % 5) - 2, 4, "#c98d3b");
  });
  g.restore();
  // the camera's own marks
  g.strokeStyle = PALE;
  g.lineWidth = 8;
  g.lineCap = "round";
  for (const [x, y, a, b] of [
    [60, 60, 1, 1],
    [w - 60, 60, -1, 1],
    [60, h - 60, 1, -1],
    [w - 60, h - 60, -1, -1],
  ]) {
    g.beginPath();
    g.moveTo(x + a * 70, y);
    g.lineTo(x, y);
    g.lineTo(x, y + b * 70);
    g.stroke();
  }
  disc(g, w / 2, h - 74, 58, "rgb(23 56 42 / 0.4)");
  disc(g, w / 2, h - 78, 54, PALE);
  disc(g, w / 2, h - 78, 43, RED);
}

function shop(g: G, w: number, h: number, family: string, had: number[], sent: number, tap: { i: number; k: number }) {
  const top = CREASE * h;
  g.fillStyle = MINT;
  g.fillRect(0, 0, w, h);
  g.fillStyle = DARK;
  tight(g, "Rosa’s Tamales", 56, top + 156, 108, family);
  // three things to order
  MENU.forEach((m, i) => {
    const x = 56 + i * 382;
    const y = top + 186;
    const on = tap.i === i ? Math.sin(tap.k * Math.PI) * 10 : 0;
    blob(g, x, y + on, 364, 306, 14, [CORN, "#ff9a6b", "#9ccfb4"][i]);
    food(g, i, x + 178, y + 112 + on, 1.02 + on * 0.006);
    g.fillStyle = DARK;
    tight(g, m.name, x + 22, y + 250 + on, 54, family, { track: -0.02 });
    tight(g, `$${m.price}`, x + 22, y + 290 + on, 42, family, { weight: 800 });
    disc(g, x + 318, y + 46 + on, 32, had[i] ? RED : DARK);
    g.fillStyle = PALE;
    if (had[i]) tight(g, String(had[i]), x + 317, y + 62 + on, 50, family, { align: "center" });
    else {
      g.fillRect(x + 303, y + 42.5 + on, 30, 7);
      g.fillRect(x + 314.5, y + 31 + on, 7, 30);
    }
  });
  // the order
  const sum = had.reduce((s, n, i) => s + n * MENU[i].price, 0);
  g.fillStyle = DARK;
  g.fillRect(0, h - 122, w, 122);
  if (sent > 0) {
    g.fillStyle = CORN;
    g.fillRect(0, h - 122, w * easeInOut(sent), 122);
    g.fillStyle = DARK;
    if (sent > 0.6) tight(g, "Ordered. Pick it up at the cart.", 56, h - 40, 74, family, { track: -0.025 });
  } else {
    g.fillStyle = sum ? PALE : "rgb(255 240 210 / 0.62)";
    tight(g, sum ? "Order ahead" : "Tap something to order it", 56, h - 40, 74, family, { track: -0.025 });
    if (sum) tight(g, `$${sum}`, w - 56, h - 38, 92, family, { align: "right" });
  }
  awning(g, w, h);
}

function awning(g: G, w: number, h: number) {
  const top = CREASE * h;
  const n = 11;
  const s = w / n;
  g.fillStyle = "rgb(23 56 42 / 0.28)";
  g.fillRect(0, top, w, 70);
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? PALE : RED;
    g.beginPath();
    g.rect(i * s - 0.5, 0, s + 1, top + 14);
    g.arc((i + 0.5) * s, top + 12, s / 2 + 0.5, 0, Math.PI);
    g.fill();
  }
  g.fillStyle = "rgb(90 20 0 / 0.16)";
  g.fillRect(0, top - 3, w, 6);
}

/** The other side of it: where the carts are, and where they may not stand. */
function map(g: G, w: number, h: number, family: string) {
  g.fillStyle = "#23694c";
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  g.rotate(-0.5);
  const st = "#3f8b69";
  for (let y = -760; y <= 760; y += 128) rod(g, [[-900, y], [900, y]], y === 8 ? 40 : 26, st);
  for (let x = -840; x <= 840; x += 280) rod(g, [[x, -900], [x, 900]], 44, st);
  blob(g, -258, -238, 236, 212, 10, "#6fb56a");
  // no carts on this one
  rod(g, [[20, -876], [20, 0]], 0.1, st);
  g.setLineDash([26, 20]);
  g.lineCap = "butt";
  g.beginPath();
  g.moveTo(-840, 136);
  g.lineTo(840, 136);
  g.lineWidth = 18;
  g.strokeStyle = RED;
  g.stroke();
  g.setLineDash([]);
  g.restore();
  const cart = (x: number, y: number, s: number, a: string, b: string) => {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.beginPath();
    g.ellipse(6, 62, 62, 15, 0, 0, Math.PI * 2);
    g.fillStyle = "rgb(8 40 28 / 0.45)";
    g.fill();
    rod(g, [[0, -40], [0, 24]], 7, PALE);
    blob(g, -46, 12, 92, 40, 6, PALE);
    disc(g, -26, 56, 13, DARK);
    disc(g, 28, 56, 13, DARK);
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(0, -78);
      g.arc(0, -14, 70, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
      g.fillStyle = i % 2 ? b : a;
      g.fill();
    }
    g.restore();
  };
  cart(230, 250, 0.95, CORN, "#ff9a6b");
  cart(1010, 640, 0.95, "#8fd0ff", PALE);
  cart(980, 170, 0.8, "#ff9ab5", PALE);
  cart(300, 700, 0.8, CORN, PALE);
  cart(600, 400, 1.6, RED, PALE);
  g.fillStyle = PALE;
  g.beginPath();
  g.roundRect(700, 330, 408, 134, 12);
  g.moveTo(704, 380);
  g.lineTo(672, 398);
  g.lineTo(704, 416);
  g.fill();
  g.fillStyle = DARK;
  tight(g, "Rosa’s Tamales", 726, 392, 66, family);
  tight(g, "Read the menu, order ahead", 728, 436, 33, family, { weight: 700, track: -0.01 });
  disc(g, 770, 742, 30, "rgb(255 240 210 / 0.4)");
  disc(g, 770, 742, 17, PALE);
  g.fillStyle = PALE;
  tight(g, "You", 810, 758, 48, family);
  // what the dashes mean
  g.fillStyle = "#17382a";
  g.fillRect(0, h - 76, w, 76);
  g.fillStyle = RED;
  for (let x = 40; x < 170; x += 46) g.fillRect(x, h - 46, 28, 16);
  g.fillStyle = PALE;
  tight(g, "Vending restricted", 190, h - 24, 46, family, { weight: 800, track: -0.015 });
}

export function make(t: Tools): Play {
  let k = 0; // 0 the photo, 1 the shop
  let to = 0;
  let flash = 0;
  let sent = 0;
  let sending = false;
  const had = [0, 0, 0];
  const tap = { i: -1, k: 0 };

  const snap = () => {
    if (to === 1) return;
    to = 1;
    flash = 1;
    t.press.tick(2400);
    t.tell("shop", 1);
    t.wake();
  };
  const add = (i: number) => {
    if (sending) reset();
    had[i]++;
    tap.i = i;
    tap.k = 1;
    t.press.tick(700 + i * 120);
    told();
  };
  const reset = () => {
    had.fill(0);
    sending = false;
    sent = 0;
  };
  const told = () => {
    const sum = had.reduce((s, n, i) => s + n * MENU[i].price, 0);
    t.tell("order", sending ? "Ordered. Pick it up at the cart." : sum ? `Your order is $${sum}` : "");
    t.wake();
  };
  const send = () => {
    if (!had.some(Boolean) || sending) return;
    sending = true;
    t.press.tick(1500);
    told();
  };
  const again = () => {
    to = 0;
    reset();
    t.tell("shop", 0);
    told();
  };

  return {
    px: PX,
    cursor: "pointer",
    draw(g, w, h) {
      const e = easeInOut(k);
      if (e < 1) board(g, w, h, t.family);
      if (e > 0) {
        // the shop comes in from the crease, both ways
        const y = CREASE * h;
        g.save();
        g.beginPath();
        g.rect(0, y - y * smooth(span(e, 0, 0.7)), w, (h - y) * smooth(span(e, 0.15, 1)) + y * smooth(span(e, 0, 0.7)));
        g.clip();
        shop(g, w, h, t.family, had, sent, tap);
        g.restore();
      }
      if (flash > 0) {
        g.fillStyle = `rgb(255 246 226 / ${flash * 0.9})`;
        g.fillRect(0, 0, w, h);
      }
    },
    press(u, v, first) {
      if (!first) return;
      if (to === 0) return snap();
      const x = u * PX[0];
      const y = v * PX[1];
      if (y > PX[1] - 130) return send();
      if (y > CREASE * PX[1] + 160) add(clamp(Math.floor((x - 40) / 384), 0, 2));
    },
    set(name, v) {
      if (name === "shop") {
        if (Number(v)) snap();
        else again();
      }
      if (name === "add" && to === 1) add(Number(v));
      if (name === "send") send();
    },
    frame(dt) {
      let moving = false;
      if (k !== to) {
        k = t.reduced ? to : clamp(k + (to > k ? dt / 0.9 : -dt / 0.6));
        moving = true;
      }
      if (flash > 0) {
        flash = t.reduced ? 0 : Math.max(0, flash - dt * 4);
        moving = true;
      }
      if (tap.k > 0) {
        tap.k = Math.max(0, tap.k - dt * 4.5);
        moving = true;
      }
      if (sending && sent < 1) {
        sent = Math.min(1, sent + dt * 2);
        moving = true;
      }
      if (moving) t.redraw();
      const open = easeInOut(span(k, 0.25, 1));
      t.print().u.uFold.value.set(CREASE, open * 0.95, 0, 0);
      return moving;
    },
  };
}

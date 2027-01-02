import { PAINT } from "../../_lib/look";

/* Sidewalk has no captures, so its app is drawn: the photo of a menu, the
 * store made from it, the map, the order. The vendor is the prototype's own
 * made-up one. Phone screens are 471 by 1024. */

export const MENU: [string, string][] = [
  ["Pork tamal", "$4"],
  ["Rajas tamal", "$4"],
  ["Champurrado", "$3"],
];
const INK = "#17241e";
const PALE = "#e2ebe3";
const GREEN = "#1f7a4d";
type G = CanvasRenderingContext2D;

const round = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const text = (g: G, f: string, s: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = "left") => {
  g.font = `${weight} ${size}px ${f}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillText(s, x, y);
};

/** A tamal in its husk, or a cup, small. */
function dish(g: G, i: number, x: number, y: number, k: number) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (i < 2) {
    g.rotate(-0.35);
    g.fillStyle = "#e8cf94";
    g.beginPath();
    g.moveTo(-40, -8);
    g.quadraticCurveTo(-10, -26, 34, -14);
    g.lineTo(46, 0);
    g.lineTo(34, 16);
    g.quadraticCurveTo(-10, 26, -40, 8);
    g.closePath();
    g.fill();
    g.fillStyle = i ? PAINT.jade : PAINT.tomato;
    g.beginPath();
    g.ellipse(4, 0, 24, 9, 0, 0, 7);
    g.fill();
    g.strokeStyle = "#c39f57";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-24, -14);
    g.lineTo(-24, 14);
    g.stroke();
  } else {
    round(g, -20, -26, 40, 52, 8, PAINT.cream);
    round(g, -20, -8, 40, 20, 0, PAINT.tomato);
    g.fillStyle = "#7a4528";
    g.beginPath();
    g.ellipse(0, -25, 18, 6, 0, 0, 7);
    g.fill();
  }
  g.restore();
}

/** The chalk board outside the cart. */
export function board(g: G, f: string, w: number, h: number) {
  g.fillStyle = "#1c2a5e";
  g.fillRect(0, 0, w, h);
  const k = w / 400;
  g.save();
  g.scale(k, k);
  const H = h / k;
  text(g, f, "Rosa’s", 200, 82, 72, 700, PAINT.cream, "center");
  text(g, f, "Tamales", 200, 146, 72, 700, PAINT.marigold, "center");
  g.strokeStyle = PAINT.cream;
  g.lineWidth = 5;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(40, 182);
  for (let x = 40; x <= 360; x += 20) g.lineTo(x, 182 + ((x / 20) % 2 ? 9 : 0));
  g.stroke();
  MENU.forEach(([n, p], i) => {
    const y = 252 + i * ((H - 290) / 2.6);
    text(g, f, n, 34, y, 40, 600, PAINT.cream);
    text(g, f, p, 366, y, 44, 700, PAINT.pink, "right");
  });
  g.restore();
}

function status(g: G, f: string, c: string) {
  text(g, f, "9:41", 62, 52, 26, 600, c);
  round(g, 166, 22, 140, 40, 20, "#000");
}

export function camera(g: G, f: string) {
  // the street, out of focus, and the board in the middle of it
  g.fillStyle = PAINT.pink;
  g.fillRect(0, 0, 471, 1024);
  round(g, -40, 90, 260, 520, 30, "#e0405a");
  round(g, 330, 40, 220, 600, 30, PAINT.marigold);
  g.fillStyle = "#d97f97";
  g.fillRect(0, 610, 471, 420);
  g.save();
  g.translate(66, 190);
  g.rotate(-0.02);
  round(g, -14, -14, 368, 508, 14, "#c98d49");
  board(g, f, 340, 480);
  g.restore();
  g.strokeStyle = "#fff";
  g.lineWidth = 7;
  g.lineCap = "round";
  for (const [x, y, a, b] of [[36, 160, 1, 1], [435, 160, -1, 1], [36, 712, 1, -1], [435, 712, -1, -1]]) {
    g.beginPath();
    g.moveTo(x + a * 46, y);
    g.lineTo(x, y);
    g.lineTo(x, y + b * 46);
    g.stroke();
  }
  g.fillStyle = INK;
  g.fillRect(0, 790, 471, 234);
  text(g, f, "Get the whole menu in", 235, 846, 27, 600, "#fff", "center");
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(235, 930, 50, 0, 7);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(235, 930, 40, 0, 7);
  g.stroke();
  status(g, f, "#2a0c14");
}

export function store(g: G, f: string, picked: number) {
  g.fillStyle = PALE;
  g.fillRect(0, 0, 471, 1024);
  g.fillStyle = INK;
  g.fillRect(0, 0, 471, 268);
  status(g, f, "#fff");
  text(g, f, "Rosa’s", 34, 150, 62, 700, PALE);
  text(g, f, "Tamales", 34, 210, 62, 700, "#ffc93d");
  text(g, f, "Order ahead, pick up at the cart", 34, 249, 22, 500, PALE);
  MENU.forEach(([n, p], i) => {
    const y = 298 + i * 178;
    round(g, 22, y, 427, 160, 18, "#fff");
    round(g, 36, y + 14, 132, 132, 12, [PAINT.pink, "#bfe6cf", PAINT.marigold][i]);
    dish(g, i, 102, y + 80, 1.25);
    text(g, f, n, 188, y + 54, 31, 650, INK);
    text(g, f, p, 188, y + 92, 28, 500, INK);
    round(g, 188, y + 106, 118, 42, 10, picked === i ? "#ffc93d" : GREEN);
    text(g, f, picked === i ? "Added" : "Order", 247, y + 135, 23, 650, picked === i ? INK : "#fff", "center");
  });
  round(g, 22, 850, 427, 96, 18, INK);
  text(g, f, "See the cart on the map", 235, 908, 28, 600, "#fff", "center");
}

export function map(g: G, f: string) {
  g.fillStyle = "#dfeadf";
  g.fillRect(0, 0, 471, 1024);
  // a few blocks at the city's own slant
  g.save();
  g.translate(235, 500);
  g.rotate(-0.5);
  for (let i = -6; i < 7; i++)
    for (let k = -5; k < 6; k++) {
      const green = i === 1 && (k === 0 || k === 1);
      round(g, i * 96, k * 150, 78, 132, 7, green ? "#a7d9ae" : (i * 7 + k * 3) % 5 === 0 ? "#fbfdf8" : "#f1f6ee");
    }
  g.restore();
  g.fillStyle = "#a8d8f0";
  g.beginPath();
  g.moveTo(471, 90);
  g.quadraticCurveTo(380, 420, 471, 700);
  g.fill();
  const pin = (x: number, y: number, k: number, c: string) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.fillStyle = "rgba(23,36,30,.22)";
    g.beginPath();
    g.ellipse(14, 2, 24, 8, 0, 0, 7);
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-10, -26, -34, -34, -34, -62);
    g.arc(0, -62, 34, Math.PI, 0);
    g.bezierCurveTo(34, -34, 10, -26, 0, 0);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(0, -62, 13, 0, 7);
    g.fill();
    g.restore();
  };
  for (const [x, y] of [[92, 330], [330, 300], [120, 640], [384, 660], [290, 730]]) pin(x, y, 0.8, GREEN);
  pin(222, 540, 1.7, PAINT.tomato);
  g.fillStyle = "#dfeadf";
  g.fillRect(0, 0, 471, 80);
  status(g, f, INK);
  round(g, 22, 90, 427, 72, 18, "#fff");
  text(g, f, "Carts near you", 48, 137, 28, 600, INK);
  round(g, 22, 790, 427, 172, 22, "#fff");
  round(g, 40, 810, 132, 132, 14, PAINT.pink);
  dish(g, 0, 106, 876, 1.25);
  text(g, f, "Rosa’s Tamales", 192, 858, 32, 700, INK);
  text(g, f, "Pickup at the cart", 192, 896, 25, 500, INK);
}

export function ready(g: G, f: string, i: number) {
  const [n, p] = MENU[i];
  g.fillStyle = "#ffc93d";
  g.fillRect(0, 0, 471, 1024);
  status(g, f, INK);
  text(g, f, "It’s ready.", 34, 190, 78, 700, INK);
  text(g, f, "Pick it up at", 34, 250, 34, 500, INK);
  text(g, f, "Rosa’s Tamales", 34, 292, 34, 700, INK);
  // the bag
  g.fillStyle = "#c98f55";
  g.beginPath();
  g.moveTo(110, 380);
  for (let k = 0; k <= 10; k++) g.lineTo(110 + k * 25, k % 2 ? 366 : 384);
  g.lineTo(376, 760);
  g.lineTo(96, 760);
  g.closePath();
  g.fill();
  g.fillStyle = "#b47c43";
  g.beginPath();
  g.moveTo(360, 384);
  g.lineTo(376, 760);
  g.lineTo(326, 760);
  g.lineTo(330, 390);
  g.fill();
  round(g, 150, 500, 150, 150, 75, PALE);
  dish(g, i, 225, 575, 1.6);
  round(g, 22, 830, 427, 122, 20, INK);
  text(g, f, n, 48, 902, 32, 650, "#fff");
  text(g, f, p, 424, 902, 34, 700, "#ffc93d", "right");
}

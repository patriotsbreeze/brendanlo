import { circle, down, radial, rr, TAU } from "./gfx";
import type { G } from "./types";

/* What gets given away on channel 5, drawn at the origin, about 2 wide. */

export function drive(g: G, r: number) {
  // a dead hard drive with its lid off
  g.fillStyle = down(g, -r, r, [[0, "#c9c3b8"], [0.5, "#918a7f"], [1, "#5c564d"]]);
  rr(g, -r * 0.78, -r * 1.02, r * 1.56, r * 2.04, r * 0.1);
  g.fill();
  g.fillStyle = "#2e2a26";
  rr(g, -r * 0.7, -r * 0.94, r * 1.4, r * 1.88, r * 0.08);
  g.fill();
  const y = -r * 0.24;
  g.fillStyle = "#6d675e";
  circle(g, 0, y, r * 0.68);
  g.fill();
  const k = g.createConicGradient(0.6, 0, y);
  for (const [t, c] of [[0, "#fbf4e6"], [0.12, "#a79f92"], [0.25, "#efe6d6"], [0.38, "#8d8578"], [0.5, "#fbf4e6"], [0.62, "#a79f92"], [0.75, "#efe6d6"], [0.88, "#8d8578"], [1, "#fbf4e6"]] as const) k.addColorStop(t, c);
  g.fillStyle = k;
  circle(g, 0, y, r * 0.64);
  g.fill();
  g.strokeStyle = "rgba(60,50,40,.25)";
  g.lineWidth = r * 0.008;
  for (const q of [0.56, 0.46, 0.36]) {
    circle(g, 0, y, r * q);
    g.stroke();
  }
  g.fillStyle = "#3d3832";
  circle(g, 0, y, r * 0.2);
  g.fill();
  g.fillStyle = "#cfc7b8";
  circle(g, 0, y, r * 0.15);
  g.fill();
  for (let i = 0; i < 6; i++) {
    g.fillStyle = "#4b453d";
    circle(g, Math.cos((i / 6) * TAU) * r * 0.1, y + Math.sin((i / 6) * TAU) * r * 0.1, r * 0.02);
    g.fill();
  }
  // arm
  g.save();
  g.translate(r * 0.42, r * 0.62);
  g.rotate(-0.5);
  g.fillStyle = "#d9d1c2";
  g.beginPath();
  g.moveTo(-r * 0.15, 0);
  g.lineTo(-r * 0.05, -r * 0.84);
  g.lineTo(r * 0.03, -r * 0.84);
  g.lineTo(r * 0.16, 0);
  g.fill();
  circle(g, 0, 0, r * 0.19);
  g.fill();
  g.fillStyle = "#8b8376";
  circle(g, 0, 0, r * 0.09);
  g.fill();
  g.restore();
  g.fillStyle = "#e2a11f";
  rr(g, -r * 0.62, r * 0.54, r * 0.5, r * 0.32, r * 0.03);
  g.fill();
  g.fillStyle = "#b9b1a3";
  for (const [x, yy] of [[-0.64, -0.88], [0.64, -0.88], [-0.64, 0.88], [0.64, 0.88]]) {
    circle(g, x * r, yy * r, r * 0.045);
    g.fill();
  }
}

export function spool(g: G, r: number) {
  // half a spool of filament
  g.fillStyle = radial(g, 0, 0, r * 0.2, r, [[0, "#33302c"], [0.9, "#22201d"], [1, "#4a453f"]]);
  circle(g, 0, 0, r);
  g.fill();
  g.fillStyle = "#dc4a1e";
  circle(g, 0, 0, r * 0.74);
  g.fill();
  for (let i = 0; i < 15; i++) {
    g.strokeStyle = i % 2 ? "#f27a45" : "#b5340f";
    g.lineWidth = r * 0.014;
    circle(g, 0, 0, r * (0.36 + i * 0.026));
    g.stroke();
  }
  g.fillStyle = "rgba(255,220,180,.22)";
  g.beginPath();
  g.arc(0, 0, r * 0.74, -2.5, -1.4);
  g.arc(0, 0, r * 0.36, -1.4, -2.5, true);
  g.fill();
  g.fillStyle = "#2a2723";
  circle(g, 0, 0, r * 0.35);
  g.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    g.save();
    g.rotate(a);
    g.fillStyle = "#17140f";
    rr(g, r * 0.8, -r * 0.13, r * 0.12, r * 0.26, r * 0.05);
    g.fill();
    g.restore();
  }
  g.fillStyle = "#96616b";
  circle(g, 0, 0, r * 0.17);
  g.fill();
  g.strokeStyle = "#dc4a1e";
  g.lineWidth = r * 0.035;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(r * 0.52, r * 0.52);
  g.bezierCurveTo(r * 0.9, r * 0.9, r * 1.25, r * 0.5, r * 1.18, r * 1.0);
  g.stroke();
}

export function pen(g: G, r: number) {
  // the stain pen on the real listing
  g.save();
  g.rotate(-0.5);
  g.fillStyle = down(g, -r * 0.24, r * 0.24, [[0, "#ffffff"], [0.3, "#f6efe0"], [1, "#b9ad98"]]);
  rr(g, -r * 1.05, -r * 0.22, r * 1.5, r * 0.44, r * 0.1);
  g.fill();
  g.fillStyle = down(g, -r * 0.24, r * 0.24, [[0, "#ff7a4a"], [0.4, "#dc4a1e"], [1, "#8c240a"]]);
  rr(g, r * 0.3, -r * 0.245, r * 0.86, r * 0.49, r * 0.12);
  g.fill();
  g.fillStyle = "#b83a12";
  rr(g, r * 0.42, -r * 0.34, r * 0.6, r * 0.1, r * 0.04);
  g.fill();
  g.fillStyle = "#1c5fa8";
  g.beginPath();
  g.moveTo(-r * 0.86, -r * 0.2);
  g.lineTo(-r * 0.12, -r * 0.2);
  g.quadraticCurveTo(-r * 0.3, 0, -r * 0.12, r * 0.2);
  g.lineTo(-r * 0.86, r * 0.2);
  g.fill();
  g.fillStyle = "#f7c93a";
  circle(g, -r * 0.5, 0, r * 0.13);
  g.fill();
  g.restore();
}

export function board(g: G, r: number) {
  // an old circuit board, for scrap
  g.save();
  g.rotate(0.12);
  g.fillStyle = down(g, -r, r, [[0, "#2f8a6a"], [1, "#155040"]]);
  rr(g, -r * 1.05, -r * 0.76, r * 2.1, r * 1.52, r * 0.07);
  g.fill();
  g.strokeStyle = "rgba(240,205,110,.7)";
  g.lineWidth = r * 0.02;
  g.beginPath();
  for (let i = 0; i < 7; i++) {
    const y = -r * 0.56 + i * r * 0.17;
    g.moveTo(-r * 0.95, y);
    g.lineTo(-r * 0.5 + i * r * 0.05, y);
    g.lineTo(-r * 0.3 + i * r * 0.05, y + r * 0.14);
    g.lineTo(r * 0.9, y + r * 0.14);
  }
  g.stroke();
  const chip = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = "#d8c58a";
    for (let i = 0; i < 6; i++) {
      g.fillRect((x - w / 2 + (w * (i + 0.3)) / 6) * r, (y - h / 2 - 0.05) * r, (w / 6) * 0.45 * r, (h + 0.1) * r);
    }
    g.fillStyle = "#1c1815";
    rr(g, (x - w / 2) * r, (y - h / 2) * r, w * r, h * r, r * 0.03);
    g.fill();
    g.fillStyle = "rgba(255,240,210,.35)";
    circle(g, (x - w / 2 + 0.07) * r, (y - h / 2 + 0.07) * r, r * 0.025);
    g.fill();
  };
  chip(-0.1, -0.1, 0.62, 0.5);
  chip(0.62, 0.36, 0.4, 0.26);
  g.fillStyle = "#c9c3b8";
  rr(g, -r * 1.12, r * 0.1, r * 0.36, r * 0.42, r * 0.03);
  g.fill();
  for (const [x, y, c] of [[0.62, -0.4, "#e2a11f"], [0.84, -0.4, "#e2a11f"], [-0.62, -0.5, "#dc4a1e"]] as const) {
    g.fillStyle = c;
    circle(g, x * r, y * r, r * 0.1);
    g.fill();
    g.fillStyle = "rgba(255,245,220,.4)";
    circle(g, x * r - r * 0.02, y * r - r * 0.03, r * 0.05);
    g.fill();
  }
  g.restore();
}

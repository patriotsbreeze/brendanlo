import { circle, rr, TAU } from "./gfx";
import type { G } from "./types";

/* The pickleball player, drawn from the side: a skeleton that swings, with
 * clothes on it. Units are the player's height; feet at 0,0, y up. */

export type P = [number, number];
const mixP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Where the elbow or knee goes. */
function bend(a: P, b: P, l1: number, l2: number, side: number): P {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.min(l1 + l2 - 0.001, Math.max(0.02, Math.hypot(dx, dy)));
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * side;
  return [a[0] + (dx / d) * k - (dy / d) * h, a[1] + (dy / d) * k + (dx / d) * h];
}

export type Pose = { joints: P[]; hand: P; paddle: { at: P; turn: number }; contact: P };

/** s: the swing from drawn back (0) through contact (0.5) to finished (1).
 * high: the contact point, 1 too high, 0 where it should be. */
export function pose(s: number, high: number): Pose {
  const contact: P = [0.46, 0.4 + high * 0.24];
  const k = s < 0.5 ? s * 2 : (s - 0.5) * 2;
  const from: P = [-0.22, 0.3 + high * 0.16];
  const to: P = [0.36, 0.86 - high * 0.04];
  const low: P = [0.14, 0.22 + high * 0.24];
  const out: P = [0.56, 0.62 + high * 0.1];
  const q = (a: P, b: P, c: P, t: number): P => mixP(mixP(a, b, t), mixP(b, c, t), t);
  const e = s < 0.5 ? k * k * (3 - 2 * k) : 1 - (1 - k) ** 2;
  const paddle = s < 0.5 ? q(from, low, contact, e) : q(contact, out, to, e);
  const turn = s < 0.5 ? -2.4 + e * 1.55 + high * 0.2 * e : -0.85 + high * 0.2 + e * 1.7;
  const hand: P = [paddle[0] - Math.cos(turn) * 0.115, paddle[1] - Math.sin(turn) * 0.115];
  const lean = 0.1 + s * 0.05;
  const hip: P = [-0.02 + s * 0.05, 0.44 - (1 - high) * 0.045 * Math.sin(Math.min(1, s * 1.4) * Math.PI)];
  const neck: P = [hip[0] + lean, hip[1] + 0.33];
  const head: P = [neck[0] + 0.045, neck[1] + 0.115];
  const shoulder: P = [neck[0] - 0.01, neck[1] - 0.035];
  const elbow = bend(shoulder, hand, 0.165, 0.165, -1);
  const foot1: P = [-0.2, 0.02];
  const foot2: P = [0.2, 0.02];
  const knee1 = bend(hip, foot1, 0.225, 0.225, 1);
  const knee2 = bend(hip, foot2, 0.225, 0.225, 1);
  const off: P = [neck[0] + 0.2 - s * 0.18, neck[1] - 0.12 + s * 0.06];
  const elbow2 = bend(shoulder, off, 0.15, 0.15, -1);
  return { joints: [head, neck, shoulder, elbow, hand, hip, knee1, foot1, knee2, foot2, elbow2, off], hand, paddle: { at: paddle, turn }, contact };
}

export function drawPaddle(g: G, T: (p: P) => P, u: number, p: Pose["paddle"], fill: string, line: string) {
  const [x, y] = T(p.at);
  g.save();
  g.translate(x, y);
  g.rotate(-p.turn);
  g.fillStyle = "#1c120c";
  rr(g, -u * 0.155, -u * 0.014, u * 0.1, u * 0.028, u * 0.01);
  g.fill();
  g.fillStyle = fill;
  g.strokeStyle = line;
  g.lineWidth = u * 0.009;
  rr(g, -u * 0.075, -u * 0.058, u * 0.165, u * 0.116, u * 0.036);
  g.fill();
  g.stroke();
  g.restore();
}

export function drawPlayer(g: G, x: number, y: number, u: number, p: Pose, o: { shirt?: string; dots?: number } = {}) {
  const T = (q: P): P => [x + q[0] * u, y - q[1] * u];
  const [head, neck, shoulder, elbow, hand, hip, knee1, foot1, knee2, foot2, elbow2, off] = p.joints;
  const skin = "#c07a48";
  const skinD = "#8f5228";
  const shirt = o.shirt ?? "#f0a92a";
  const limb = (a: P, b: P, w0: number, w1: number, c: string) => {
    const [ax, ay] = T(a);
    const [bx, by] = T(b);
    const an = Math.atan2(by - ay, bx - ax);
    g.fillStyle = c;
    g.beginPath();
    g.arc(ax, ay, w0 * u, an + Math.PI / 2, an - Math.PI / 2);
    g.arc(bx, by, w1 * u, an - Math.PI / 2, an + Math.PI / 2);
    g.closePath();
    g.fill();
  };
  const shoe = (f: P, c: string) => {
    const [fx, fy] = T(f);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(fx - u * 0.04, fy - u * 0.03);
    g.quadraticCurveTo(fx + u * 0.02, fy - u * 0.05, fx + u * 0.05, fy - u * 0.022);
    g.quadraticCurveTo(fx + u * 0.1, fy - u * 0.012, fx + u * 0.098, fy + u * 0.012);
    g.lineTo(fx - u * 0.045, fy + u * 0.012);
    g.closePath();
    g.fill();
    g.fillStyle = "#dc4a1e";
    g.fillRect(fx - u * 0.045, fy + u * 0.008, u * 0.143, u * 0.014);
  };
  // far side first
  limb(shoulder, elbow2, 0.034, 0.028, "#c47f12");
  limb(elbow2, off, 0.024, 0.02, skinD);
  circle(g, ...T(off), u * 0.028);
  g.fill();
  limb(knee1, foot1, 0.036, 0.024, skinD);
  shoe(foot1, "#cfc4ae");
  limb(hip, knee1, 0.062, 0.05, "#102c3c");
  limb(knee2, foot2, 0.038, 0.025, skin);
  limb([foot2[0], foot2[1] + 0.06], foot2, 0.03, 0.026, "#f4ead2");
  shoe(foot2, "#fbf4e4");
  limb(hip, knee2, 0.068, 0.056, "#183f54");
  // body
  const [hx, hy] = T(hip);
  const [nx, ny] = T(neck);
  g.fillStyle = shirt;
  g.beginPath();
  g.moveTo(hx - u * 0.085, hy + u * 0.02);
  g.quadraticCurveTo(hx - u * 0.12, (hy + ny) / 2, nx - u * 0.095, ny + u * 0.035);
  g.quadraticCurveTo(nx - u * 0.03, ny - u * 0.03, nx + u * 0.05, ny + u * 0.005);
  g.quadraticCurveTo(nx + u * 0.1, (hy + ny) / 2 - u * 0.02, hx + u * 0.085, hy + u * 0.03);
  g.closePath();
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = "rgba(150,60,0,.28)";
  g.beginPath();
  g.ellipse(hx - u * 0.13, (hy + ny) / 2, u * 0.09, u * 0.24, 0.25, 0, TAU);
  g.fill();
  g.strokeStyle = "#fff3d6";
  g.lineWidth = u * 0.022;
  g.beginPath();
  g.moveTo(nx - u * 0.12, ny + u * 0.13);
  g.lineTo(nx + u * 0.14, ny + u * 0.1);
  g.stroke();
  g.restore();
  // head, visor
  limb(neck, [head[0] - 0.01, head[1] - 0.05], 0.034, 0.03, skinD);
  const [ex, ey] = T(head);
  g.fillStyle = "#24120a";
  circle(g, ex - u * 0.012, ey - u * 0.006, u * 0.074);
  g.fill();
  g.fillStyle = skin;
  g.beginPath();
  g.ellipse(ex + u * 0.016, ey + u * 0.012, u * 0.054, u * 0.066, -0.1, 0, TAU);
  g.fill();
  circle(g, ex + u * 0.072, ey + u * 0.018, u * 0.012);
  g.fill();
  g.fillStyle = "#24120a";
  circle(g, ex + u * 0.045, ey + u * 0.004, u * 0.0075);
  g.fill();
  g.fillStyle = "#fbf4e4";
  g.beginPath();
  g.moveTo(ex - u * 0.075, ey - u * 0.03);
  g.quadraticCurveTo(ex, ey - u * 0.062, ex + u * 0.062, ey - u * 0.026);
  g.quadraticCurveTo(ex + u * 0.13, ey - u * 0.012, ex + u * 0.136, ey - u * 0.002);
  g.quadraticCurveTo(ex + u * 0.08, ey - u * 0.008, ex + u * 0.05, ey - u * 0.004);
  g.quadraticCurveTo(ex, ey - u * 0.03, ex - u * 0.076, ey - u * 0.002);
  g.closePath();
  g.fill();
  // paddle, then the near arm over its grip
  drawPaddle(g, T, u, p.paddle, "#e6522a", "#7d210a");
  limb(elbow, hand, 0.027, 0.021, skin);
  limb(shoulder, elbow, 0.042, 0.034, shirt);
  limb(mixP(shoulder, elbow, 0.86), elbow, 0.031, 0.028, skin);
  g.fillStyle = skin;
  circle(g, ...T(hand), u * 0.028);
  g.fill();
  if (o.dots) {
    g.strokeStyle = `rgba(255,248,226,${0.95 * o.dots})`;
    g.lineWidth = u * 0.012;
    g.lineJoin = g.lineCap = "round";
    const line = (...q: P[]) => {
      g.beginPath();
      q.forEach((a, i) => (i ? g.lineTo(...T(a)) : g.moveTo(...T(a))));
      g.stroke();
    };
    line(head, neck, hip);
    line(shoulder, elbow, hand);
    line(shoulder, elbow2, off);
    line(hip, knee1, foot1);
    line(hip, knee2, foot2);
    for (const j of p.joints) {
      g.fillStyle = "#fff8e2";
      circle(g, ...T(j), u * 0.021 * o.dots);
      g.fill();
      g.fillStyle = "#1f8a5b";
      circle(g, ...T(j), u * 0.013 * o.dots);
      g.fill();
    }
  }
}

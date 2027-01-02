import { BRENDAN, LO } from "./name";

/* The station's card, the first thing anyone sees. Kept as numbers because it
 * is drawn twice: as SVG with the first paint, and on the big set's screen,
 * where the camera finds it when the scene takes over. 1600 by 1200. */

export const CARD = {
  w: 1600,
  h: 1200,
  ground: "#b8431a",
  ray: "#c9542a",
  rays: 18,
  /** degrees a second */
  turn: 6,
  rings: [
    { r: 560, fill: "#7d2a10" },
    { r: 536, fill: "#e2a11f" },
    { r: 470, fill: "#f4e8cc" },
    { r: 438, fill: "#1b7370" },
    { r: 372, fill: "#0c3d3e" },
  ],
  /** The clock hand that goes round while the room is being built. */
  sweep: { r: 372, fill: "#1b7370", degrees: 80, turn: 150 },
  bars: ["#f4e8cc", "#e2a11f", "#1b7370", "#0c3d3e", "#b8431a", "#dc4a1e", "#2a120a"],
  barY: 1040,
  ink: "#f4e8cc",
  line: "#2a120a",
};

/** The middle has to fit the narrow slice a phone shows of a 4:3 picture. */
export const midScale = (aspect: number) => (aspect < 0.75 ? 0.46 : aspect < 1.15 ? 0.74 : 1);

export const LINES = [
  { path: BRENDAN.d, w: BRENDAN.w, y: 550, size: 0.226 },
  { path: LO.d, w: LO.w, y: 824, size: 0.3 },
];

export const wedge = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `M0 0L0 ${-r}A${r} ${r} 0 0 1 ${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}Z`;
};
export const raysPath = (() => {
  let d = "";
  const R = 1400;
  for (let i = 0; i < CARD.rays; i++) {
    const a0 = (i / CARD.rays) * Math.PI * 2;
    const a1 = a0 + Math.PI / CARD.rays;
    d += `M0 0L${(Math.cos(a0) * R).toFixed(0)} ${(Math.sin(a0) * R).toFixed(0)}L${(Math.cos(a1) * R).toFixed(0)} ${(Math.sin(a1) * R).toFixed(0)}Z`;
  }
  return d;
})();

/** Draw it over a canvas. turn and sweep in degrees; zoom about the middle. */
export function drawCard(g: CanvasRenderingContext2D, W: number, H: number, turn: number, sweep: number, mid: number, zoom = 1) {
  const s = Math.max(W / CARD.w, H / CARD.h) * zoom;
  g.save();
  g.fillStyle = CARD.ground;
  g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2);
  g.scale(s, s);
  g.save();
  g.rotate((turn * Math.PI) / 180);
  g.fillStyle = CARD.ray;
  g.fill(new Path2D(raysPath));
  g.restore();
  const n = CARD.bars.length;
  CARD.bars.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(-CARD.w * 0.6 + (CARD.w * 1.2 * i) / n, CARD.barY - 600, (CARD.w * 1.2) / n + 1, 260);
  });
  g.scale(mid, mid);
  for (const r of CARD.rings) {
    g.fillStyle = r.fill;
    g.beginPath();
    g.arc(0, 0, r.r, 0, Math.PI * 2);
    g.fill();
  }
  g.save();
  g.rotate((sweep * Math.PI) / 180);
  g.fillStyle = CARD.sweep.fill;
  g.fill(new Path2D(wedge(CARD.sweep.r, CARD.sweep.degrees)));
  g.restore();
  g.lineJoin = "round";
  for (const l of LINES) {
    g.save();
    g.translate((-l.w * l.size) / 2, l.y - 600);
    g.scale(l.size, l.size);
    const p = new Path2D(l.path);
    g.strokeStyle = CARD.line;
    g.lineWidth = 190;
    g.stroke(p);
    g.fillStyle = CARD.ink;
    g.fill(p);
    g.restore();
  }
  g.restore();
}

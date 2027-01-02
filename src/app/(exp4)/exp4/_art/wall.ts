import { Vector4 } from "three";

/* His name spread over the heap, a letter to a set, on a sheet of sixteen. */

const LOOKS: [ground: string, ray: string, ink: string][] = [
  ["#c8461a", "#de6428", "#fff0cf"],
  ["#1b7370", "#2b8f88", "#ffe3a0"],
  ["#e2a11f", "#f2ba46", "#4a1708"],
  ["#8e2413", "#a93a1e", "#ffd98c"],
];
const BARS = ["#d9c9a2", "#c98c18", "#1b7370", "#0f4f50", "#b8431a", "#7a200c"];
const CELL = 256;

export type Letter = { cell: Vector4; glow: [number, number, number]; draw(g: CanvasRenderingContext2D, big: string): void };

const linear = (hex: string): [number, number, number] =>
  [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as [number, number, number];

export function letter(i: number, ch: string): Letter {
  const [ground, ray, ink] = LOOKS[(i + (i >> 2)) % 4];
  const cx = i % 4;
  const cy = i >> 2;
  const a = linear(ground);
  const b = linear(ink);
  const k = ch === " " ? 0.2 : 0.42;
  return {
    cell: new Vector4(cx / 4, 1 - (cy + 1) / 4, 1 / 4, 1 / 4),
    glow: [0, 1, 2].map((n) => a[n] * (1 - k) + b[n] * k) as [number, number, number],
    draw(g, big) {
      g.save();
      g.translate(cx * CELL, cy * CELL);
      g.beginPath();
      g.rect(0, 0, CELL, CELL);
      g.clip();
      g.fillStyle = ground;
      g.fillRect(0, 0, CELL, CELL);
      g.fillStyle = ray;
      g.beginPath();
      for (let n = 0; n < 12; n++) {
        const t = (n / 12) * Math.PI * 2;
        g.moveTo(CELL / 2, CELL / 2);
        g.arc(CELL / 2, CELL / 2, CELL, t, t + Math.PI / 12);
      }
      g.fill();
      if (ch === " ") {
        // the ones left over get the station's bars
        BARS.forEach((c, n) => {
          g.fillStyle = c;
          g.fillRect((n * CELL) / BARS.length, 0, CELL / BARS.length + 1, CELL);
        });
      } else {
        // the glass is wider than the cell is, so the letter is drawn narrow
        g.translate(CELL / 2, CELL / 2);
        g.scale(0.75, 1);
        g.font = `400 252px ${big}`;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.fillStyle = ink;
        g.fillText(ch, 0, 93);
      }
      g.restore();
    },
  };
}

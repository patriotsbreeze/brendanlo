import type { BufferGeometry } from "three";
import { Bag, bent, orb, rod, turned } from "../build";

/* Fruit, about a unit across. */

export function apple(): BufferGeometry {
  const b = new Bag();
  const p: [number, number][] = [];
  for (let i = 0; i <= 26; i++) {
    const a = -Math.PI / 2 + (i / 26) * Math.PI;
    // a cardioid of sorts: wide shoulders, a dimple at each end
    const r = 0.5 * Math.cos(a) ** 0.82 * (1 + 0.1 * Math.sin(a));
    const y = 0.44 * Math.sin(a) - 0.13 * Math.exp(-((r / 0.13) ** 2)) * Math.sign(Math.sin(a));
    p.push([Math.max(0, r), y]);
  }
  b.add(turned(p, 32), (x, y, z) => {
    const a = Math.atan2(z, x);
    const streak = Math.sin(a * 9 + Math.sin(y * 9) * 0.8) * 0.5 + 0.5;
    return y > 0.3 && streak > 0.62 ? "#f0a23a" : y > 0.12 && streak > 0.86 ? "#ea6a2c" : "#d7261e";
  });
  b.add(bent([[0, 0.27, 0], [0.02, 0.42, 0], [0.09, 0.56, 0]], (t) => 0.022 + t * 0.016, 8, 8), "#6a3b1e");
  b.add(orb(0.15, 14, 8), "#3f9f45", { x: 0.18, y: 0.5, rz: 0.35, ry: 0.4, s: [1.1, 0.16, 0.5] });
  return b.geometry();
}

export function banana(): BufferGeometry {
  const b = new Bag();
  const arc = Array.from({ length: 7 }, (_, i): [number, number, number] => {
    const a = -1.05 + (i / 6) * 2.1;
    return [Math.sin(a) * 0.72, 0, 0.62 - Math.cos(a) * 0.72];
  });
  const r = (t: number) => 0.05 + 0.13 * Math.sin(Math.min(1, Math.max(0, t * 1.04 - 0.02)) * Math.PI) ** 0.5;
  b.add(bent(arc, r, 30, 6), (x) => (Math.abs(x) > 0.59 ? "#7b5a1c" : "#ffc928"));
  b.add(rod(0.045, 0.12, 8), "#6d4c18", { x: 0.65, z: 0.24, rz: -Math.PI / 2, ry: 0.95 });
  return b.geometry();
}

export function pear(): BufferGeometry {
  const b = new Bag();
  const p: [number, number][] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const y = -0.42 + t * 0.98;
    const low = Math.sqrt(Math.max(0, 1 - ((y + 0.02) / 0.42) ** 2)) * 0.43;
    const top = Math.sqrt(Math.max(0, 1 - ((y - 0.3) / 0.26) ** 2)) * 0.22;
    p.push([Math.max(low, top, i % 26 ? 0.02 : 0), y]);
  }
  // soften the waist
  for (let k = 0; k < 4; k++) for (let i = 1; i < p.length - 1; i++) p[i][0] = (p[i - 1][0] + p[i][0] * 2 + p[i + 1][0]) / 4;
  b.add(turned(p, 28), (_x, y) => (y > 0.32 ? "#c9d64a" : "#a9c93a"));
  b.add(bent([[0, 0.5, 0], [0.02, 0.64, 0], [0.1, 0.76, 0]], 0.022, 8, 8), "#6a3b1e");
  b.add(orb(0.13, 14, 8), "#3f9f45", { x: -0.12, y: 0.62, rz: -0.4, s: [1.1, 0.16, 0.5] });
  return b.geometry();
}

import { BufferAttribute, BufferGeometry, Color } from "three";
import { PAT } from "./light";

/* Soft things (a person, a beanbag, a cat) are described by how far a point
 * is from them, which lets shapes melt into each other, and then skinned once
 * at load. Surface nets: one vertex in every cell the surface passes through. */

export type V = [number, number, number];
export type Field = (x: number, y: number, z: number) => number;
/** Color, rough, metal, pattern of the skin at a point. */
export type Paint = (x: number, y: number, z: number) => { color: string; rough?: number; metal?: number; pat?: keyof typeof PAT; shade?: number };

export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const ell = (x: number, y: number, z: number, c: V, r: V) => {
  const px = (x - c[0]) / r[0];
  const py = (y - c[1]) / r[1];
  const pz = (z - c[2]) / r[2];
  const k0 = Math.hypot(px, py, pz);
  const k1 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
/** A limb: from a to b, thick ra at one end and rb at the other. */
export const cap = (x: number, y: number, z: number, a: V, b: V, ra: number, rb = ra) => {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
};

const cache = new Map<string, [number, number, number]>();
const rgb = (c: string) => {
  let v = cache.get(c);
  if (!v) cache.set(c, (v = new Color(c).toArray() as [number, number, number]));
  return v;
};

export function skin(f: Field, lo: V, hi: V, step: number, paint: Paint): BufferGeometry {
  const nx = Math.ceil((hi[0] - lo[0]) / step) + 1;
  const ny = Math.ceil((hi[1] - lo[1]) / step) + 1;
  const nz = Math.ceil((hi[2] - lo[2]) / step) + 1;
  const d = new Float32Array(nx * ny * nz);
  for (let k = 0, i = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let q = 0; q < nx; q++, i++) d[i] = f(lo[0] + q * step, lo[1] + j * step, lo[2] + k * step);
  const at = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const O = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const E = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let q = 0; q < nx - 1; q++) {
        const i = q + j * nx + k * nx * ny;
        let mask = 0;
        for (let c = 0; c < 8; c++) if (d[i + O[c]] < 0) mask |= 1 << c;
        if (mask === 0 || mask === 255) continue;
        let x = 0;
        let y = 0;
        let z = 0;
        let n = 0;
        for (const [a, b] of E) {
          const da = d[i + O[a]];
          const db = d[i + O[b]];
          if (da < 0 === db < 0) continue;
          const t = da / (da - db);
          x += (a & 1) + ((b & 1) - (a & 1)) * t;
          y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          z += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
          n++;
        }
        at[i] = pos.length / 3;
        pos.push(lo[0] + (q + x / n) * step, lo[1] + (j + y / n) * step, lo[2] + (k + z / n) * step);
      }
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, e: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || e < 0) return;
    if (flip) idx.push(a, c, b, b, c, e);
    else idx.push(a, b, c, b, e, c);
  };
  const Y = nx;
  const Z = nx * ny;
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let q = 1; q < nx - 1; q++) {
        const i = q + j * nx + k * nx * ny;
        const s = d[i] < 0;
        if (s !== d[i + 1] < 0) quad(at[i - Y - Z], at[i - Z], at[i - Y], at[i], !s);
        if (s !== d[i + Y] < 0) quad(at[i - 1 - Z], at[i - 1], at[i - Z], at[i], !s);
        if (s !== d[i + Z] < 0) quad(at[i - 1 - Y], at[i - Y], at[i - 1], at[i], !s);
      }
  const n = pos.length / 3;
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const surf = new Float32Array(n * 3);
  const e = step * 0.6;
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    const gx = f(x + e, y, z) - f(x - e, y, z);
    const gy = f(x, y + e, z) - f(x, y - e, z);
    const gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    nor.set([gx / l, gy / l, gz / l], i * 3);
    const p = paint(x, y, z);
    // folds are dark: how soon does the skin come back out in front of it?
    let open = 0;
    for (const h of [step * 3, step * 8]) open += Math.min(1, Math.max(0, f(x + (gx / l) * h, y + (gy / l) * h, z + (gz / l) * h) / h));
    const k = (0.3 + 0.35 * open) * (p.shade ?? 1);
    const c = rgb(p.color);
    col.set([c[0] * k, c[1] * k, c[2] * k], i * 3);
    surf.set([p.rough ?? 0.8, p.metal ?? 0, PAT[p.pat ?? "plain"]], i * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setAttribute("color", new BufferAttribute(col, 3));
  g.setAttribute("surf", new BufferAttribute(surf, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

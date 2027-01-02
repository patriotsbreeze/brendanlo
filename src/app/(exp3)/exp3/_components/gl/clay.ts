import { BufferAttribute, BufferGeometry } from "three";

/* Soft shapes, made the way you would in clay: say how far any point is from
 * the surface, and this finds the surface (naive surface nets), then slides
 * each corner onto it, so a coarse grid still comes out smooth. */

export type Field = (x: number, y: number, z: number) => number;

/** Two shapes run together over about k. */
export const join = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** b taken out of a, the edge rounded over k. */
export const carve = (a: number, b: number, k: number) => -join(-a, b, k);
export const both = (a: number, b: number, k = 0.004) => -join(-a, -b, k);
export const egg = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) => {
  const [a, b, c] = [(x - cx) / rx, (y - cy) / ry, (z - cz) / rz];
  const k0 = Math.hypot(a, b, c);
  const k1 = Math.hypot(a / rx, b / ry, c / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const rod = (x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r0: number, r1 = r0) => {
  const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r0 + (r1 - r0) * t);
};

/** The fields are not exact distances: how much faster than one to one they may change. */
const SLACK = 3;

export function mold(f: Field, lo: [number, number, number], hi: [number, number, number], step: number): BufferGeometry {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / step) + 1);
  const [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // most of the grid is nowhere near the surface: ask once in the middle of
  // each block, and only go point by point where the surface could be in it
  const B = 4;
  const far = (((B - 1) / 2) * Math.sqrt(3) + 1) * step * SLACK;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const h = (B - 1) / 2;
        const mid = f(lo[0] + (i + h) * step, lo[1] + (j + h) * step, lo[2] + (k + h) * step);
        const skip = Math.abs(mid) > far;
        for (let c = k; c < Math.min(k + B, nz); c++)
          for (let b = j; b < Math.min(j + B, ny); b++)
            for (let a = i; a < Math.min(i + B, nx); a++) v[at(a, b, c)] = skip ? mid : f(lo[0] + a * step, lo[1] + b * step, lo[2] + c * step);
      }
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const E: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  // the slope from four points round this one, which is two fewer than in pairs
  const grad = (x: number, y: number, z: number) => {
    const e = step * 0.35;
    const [p, q, r, s] = [f(x + e, y - e, z - e), f(x - e, y - e, z + e), f(x - e, y + e, z - e), f(x + e, y + e, z + e)];
    const g = [p - q - r + s, r - p - q + s, q - p - r + s];
    const l = Math.hypot(g[0], g[1], g[2]) || 1;
    return [g[0] / l, g[1] / l, g[2] / l];
  };
  const c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let q = 0; q < 8; q++) {
          c[q] = v[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
          if (c[q] < 0) inside++;
        }
        if (!inside || inside === 8) continue;
        let [x, y, z, m] = [0, 0, 0, 0];
        for (const [a, b] of E) {
          if (c[a] < 0 === c[b] < 0) continue;
          const t = c[a] / (c[a] - c[b]);
          x += (a & 1) + ((b & 1) - (a & 1)) * t;
          y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          m++;
        }
        let p = [lo[0] + (i + x / m) * step, lo[1] + (j + y / m) * step, lo[2] + (k + z / m) * step];
        let g = grad(p[0], p[1], p[2]);
        for (let r = 0; r < 2; r++) {
          const d = Math.max(-step * 0.6, Math.min(step * 0.6, f(p[0], p[1], p[2])));
          p = [p[0] - g[0] * d, p[1] - g[1] * d, p[2] - g[2] * d];
        }
        g = grad(p[0], p[1], p[2]);
        cell[at(i, j, k)] = pos.length / 3;
        pos.push(p[0], p[1], p[2]);
        nor.push(g[0], g[1], g[2]);
      }
  const quad = (a: number, b: number, d: number, e: number, flip: boolean) => {
    if (a < 0 || b < 0 || d < 0 || e < 0) return;
    if (flip) idx.push(a, d, b, b, d, e);
    else idx.push(a, b, d, b, e, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = v[at(i, j, k)] < 0;
        if (s !== v[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j - 1, k)], cell[at(i, j, k)], !s);
        if (s !== v[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k - 1)], cell[at(i, j, k)], !s);
        if (s !== v[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i - 1, j, k)], cell[at(i, j, k)], !s);
      }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(pos.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(idx), 1) : new BufferAttribute(new Uint16Array(idx), 1));
  return g;
}

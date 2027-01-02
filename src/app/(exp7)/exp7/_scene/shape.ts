/* Outlines of greens as signed distances: negative inside, in units of the
 * ground. One function gives the turf, the kerb round it and the walls the
 * ball meets, so what you see is what you hit. */

export type Sdf = (x: number, z: number) => number;

export const circle =
  (cx: number, cz: number, r: number): Sdf =>
  (x, z) =>
    Math.hypot(x - cx, z - cz) - r;

/** A box from its middle, half sizes and corner radius. */
export const box =
  (cx: number, cz: number, hw: number, hd: number, r = 0.5): Sdf =>
  (x, z) => {
    const qx = Math.abs(x - cx) - hw + r;
    const qz = Math.abs(z - cz) - hd + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
  };

/** A line from a to b, w to each side. */
export const strip =
  (ax: number, az: number, bx: number, bz: number, w: number): Sdf =>
  (x, z) => {
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) - w;
  };

/** Joined, with the inside corners filled to about k. */
export const join =
  (k: number, ...all: Sdf[]): Sdf =>
  (x, z) =>
    all.map((f) => f(x, z)).reduce((a, b) => {
      const h = Math.max(k - Math.abs(a - b), 0) / k;
      return Math.min(a, b) - (h * h * k) / 4;
    });

export const cut =
  (k: number, from: Sdf, hole: Sdf): Sdf =>
  (x, z) => {
    const a = from(x, z);
    const b = -hole(x, z);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.max(a, b) + (h * h * k) / 4;
  };

export type Pt = { x: number; z: number };

export function slope(f: Sdf, x: number, z: number, e = 0.01): Pt {
  const gx = f(x + e, z) - f(x - e, z);
  const gz = f(x, z + e) - f(x, z - e);
  const l = Math.hypot(gx, gz) || 1;
  return { x: gx / l, z: gz / l };
}

/** The closed lines where f is 0, points about step apart. */
export function contour(f: Sdf, b: { x0: number; x1: number; z0: number; z1: number }, step = 0.14, cell = 0.12): Pt[][] {
  const nx = Math.ceil((b.x1 - b.x0) / cell);
  const nz = Math.ceil((b.z1 - b.z0) / cell);
  const v = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(b.x0 + i * cell, b.z0 + j * cell) || 1e-6;
  const at = (i: number, j: number) => v[j * (nx + 1) + i];
  // each crossed grid edge gets a key, each cell joins two of them
  const pts = new Map<number, Pt>();
  const next = new Map<number, number[]>();
  const edge = (i: number, j: number, down: boolean) => {
    const key = (j * (nx + 1) + i) * 2 + (down ? 1 : 0);
    if (!pts.has(key)) {
      const a = at(i, j);
      const c = down ? at(i, j + 1) : at(i + 1, j);
      const t = a / (a - c);
      pts.set(key, { x: b.x0 + (i + (down ? 0 : t)) * cell, z: b.z0 + (j + (down ? t : 0)) * cell });
    }
    return key;
  };
  const link = (p: number, q: number) => {
    (next.get(p) ?? next.set(p, []).get(p)!).push(q);
    (next.get(q) ?? next.set(q, []).get(q)!).push(p);
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const s = [at(i, j) < 0, at(i + 1, j) < 0, at(i + 1, j + 1) < 0, at(i, j + 1) < 0];
      const cross: number[] = [];
      if (s[0] !== s[1]) cross.push(edge(i, j, false));
      if (s[1] !== s[2]) cross.push(edge(i + 1, j, true));
      if (s[2] !== s[3]) cross.push(edge(i, j + 1, false));
      if (s[3] !== s[0]) cross.push(edge(i, j, true));
      if (cross.length >= 2) link(cross[0], cross[1]);
      if (cross.length === 4) link(cross[2], cross[3]);
    }
  const loops: Pt[][] = [];
  const done = new Set<number>();
  for (const start of pts.keys()) {
    if (done.has(start)) continue;
    const line: Pt[] = [];
    let k: number | undefined = start;
    while (k !== undefined && !done.has(k)) {
      done.add(k);
      line.push(pts.get(k)!);
      k = next.get(k)?.find((n) => !done.has(n));
    }
    if (line.length > 6) loops.push(even(line, step).map((p) => onto(f, p)));
  }
  // the outside line first
  return loops.sort((a, c) => Math.abs(area(c)) - Math.abs(area(a)));
}

const area = (p: Pt[]) => p.reduce((s, a, i) => s + a.x * p[(i + 1) % p.length].z - p[(i + 1) % p.length].x * a.z, 0) / 2;

function onto(f: Sdf, p: Pt): Pt {
  let { x, z } = p;
  for (let i = 0; i < 3; i++) {
    const g = slope(f, x, z);
    const d = f(x, z);
    x -= g.x * d;
    z -= g.z * d;
  }
  return { x, z };
}

function even(line: Pt[], step: number): Pt[] {
  const n = line.length;
  const len = [0];
  for (let i = 0; i < n; i++) len.push(len[i] + Math.hypot(line[(i + 1) % n].x - line[i].x, line[(i + 1) % n].z - line[i].z));
  const count = Math.max(12, Math.round(len[n] / step / 2) * 2);
  const out: Pt[] = [];
  let i = 0;
  for (let k = 0; k < count; k++) {
    const d = (k / count) * len[n];
    while (len[i + 1] < d) i++;
    const t = (d - len[i]) / (len[i + 1] - len[i] || 1);
    const a = line[i];
    const c = line[(i + 1) % n];
    out.push({ x: a.x + (c.x - a.x) * t, z: a.z + (c.z - a.z) * t });
  }
  return out;
}

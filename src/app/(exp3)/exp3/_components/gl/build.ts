import { BufferAttribute, BufferGeometry, Euler, Matrix3, Matrix4, Mesh, Vector2, Vector3, type Material } from "three";
import { extrude, type Outline } from "../../../../(exp)/exp/_gl/poly";
import { lin } from "./palette";
import { PAT } from "./paint";

/* Puts a whole building into one mesh. Everything is added in metres, in the
 * place the current transform says, with its paint: a color (or two, bottom
 * and top), gloss, glow, the lamp it glows with, a pattern, and how much sky
 * reaches it. */

export type Coat = {
  gloss?: number;
  /** 1 is as bright as its color when its lamp is on. */
  glow?: number;
  /** Which lamp switches it: 0 is always on. */
  lamp?: number;
  pat?: keyof typeof PAT;
  /** 0 deep indoors, 1 out in the open. */
  sky?: number;
  /** A second color at the top of the part. */
  top?: string;
};
type V3 = [number, number, number];
export type At = { p?: V3; r?: V3; s?: number | V3 };

const M = new Matrix4();
const N3 = new Matrix3();
const v = new Vector3();
const e = new Euler();

export class Build {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private tint: number[] = [];
  private mat: number[] = [];
  private idx: number[] = [];
  private stack: Matrix4[] = [new Matrix4()];
  /** Paint every later part starts from. */
  base: Coat = {};

  /** Everything added inside f is moved by at. */
  put(at: At, f: () => void) {
    this.stack.push(this.top().clone().multiply(place(at)));
    f();
    this.stack.pop();
    return this;
  }
  private top() {
    return this.stack[this.stack.length - 1];
  }
  get count() {
    return this.pos.length / 3;
  }
  get tris() {
    return this.idx.length / 3;
  }

  add(g: BufferGeometry, color: string, coat: Coat = {}, at: At = {}) {
    const k = { ...this.base, ...coat };
    M.copy(this.top()).multiply(place(at));
    N3.getNormalMatrix(M);
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const u = g.getAttribute("uv");
    const first = this.count;
    const a = lin(color);
    const b = k.top ? lin(k.top) : a;
    let lo = Infinity;
    let hi = -Infinity;
    if (k.top)
      for (let i = 0; i < p.count; i++) {
        lo = Math.min(lo, p.getY(i));
        hi = Math.max(hi, p.getY(i));
      }
    for (let i = 0; i < p.count; i++) {
      const t = k.top ? (p.getY(i) - lo) / Math.max(1e-5, hi - lo) : 0;
      v.fromBufferAttribute(p, i).applyMatrix4(M);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(N3).normalize();
      this.nor.push(v.x, v.y, v.z);
      this.uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      this.tint.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, k.sky ?? 1);
      this.mat.push(k.gloss ?? 0.04, k.glow ?? 0, k.lamp ?? 0, PAT[k.pat ?? "none"]);
    }
    const ix = g.index;
    const count = ix ? ix.count : p.count;
    const flip = M.determinant() < 0;
    for (let i = 0; i < count; i += 3) {
      const [x, y, z] = [0, 1, 2].map((j) => first + (ix ? ix.getX(i + j) : i + j));
      if (flip) this.idx.push(x, z, y);
      else this.idx.push(x, y, z);
    }
    return this;
  }

  /** A box, its edges cut by bevel (0 for a plain one). Centred on x and z, standing on y. */
  box(w: number, h: number, d: number, at: V3, color: string, o: Coat & { bevel?: number; r?: V3; mid?: boolean } = {}) {
    const g = chamfer(w, h, d, Math.min(o.bevel ?? 0.012, w / 2.2, h / 2.2, d / 2.2));
    if (!o.mid) g.translate(0, h / 2, 0);
    return this.add(g, color, o, { p: at, r: o.r });
  }
  /** A round post, cone or disc standing on y. */
  cyl(r0: number, r1: number, h: number, at: V3, color: string, o: Coat & { seg?: number; r?: V3; bevel?: number } = {}) {
    const b = Math.min(o.bevel ?? 0.006, h / 3, r0 / 2 || 1, r1 / 2 || 1);
    const prof: [number, number][] = [
      [0, 0],
      [Math.max(0, r0 - b), 0],
      [r0, b],
      [r1, h - b],
      [Math.max(0, r1 - b), h],
      [0, h],
    ];
    return this.add(lathe(prof, o.seg ?? 14), color, o, { p: at, r: o.r });
  }
  /** Turned on a wheel: [radius, height] pairs from the bottom up. */
  turn(prof: [number, number][], at: V3, color: string, o: Coat & { seg?: number; r?: V3; s?: number | V3 } = {}) {
    return this.add(lathe(prof, o.seg ?? 16), color, o, { p: at, r: o.r, s: o.s });
  }
  ball(r: number | V3, at: V3, color: string, o: Coat & { seg?: number; r?: V3 } = {}) {
    return this.add(sphere(o.seg ?? 12), color, o, { p: at, r: o.r, s: r });
  }
  /** A bar bent through points. */
  tube(pts: V3[], r: number | ((t: number) => number), color: string, o: Coat & { seg?: number; smooth?: number } = {}) {
    return this.add(tube(o.smooth ? curve(pts, o.smooth) : pts, r, o.seg ?? 6), color, o);
  }
  /** An outline given depth, its edges rounded. */
  cut(outline: Outline | [number, number][], depth: number, at: V3, color: string, o: Coat & { bevel?: number; r?: V3; s?: number | V3; segs?: number } = {}) {
    const pts = (outline as (Vector2 | [number, number])[]).map((p) => (Array.isArray(p) ? new Vector2(p[0], p[1]) : p));
    const b = o.bevel ?? 0.01;
    const g = extrude([pts], Math.max(0.001, depth - 2 * b), { size: b, thick: b, segs: o.segs ?? 2 });
    g.translate(0, 0, b);
    return this.add(g, color, o, { p: at, r: o.r, s: o.s });
  }
  /** Four corners, counterclockwise from the front. */
  quad(a: V3, b: V3, c: V3, d: V3, color: string, o: Coat & { color2?: string } = {}) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([...a, ...b, ...c, ...d]), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return this.add(g, color, o);
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute("tint", new BufferAttribute(new Float32Array(this.tint), 4));
    g.setAttribute("mat", new BufferAttribute(new Float32Array(this.mat), 4));
    g.setIndex(this.count > 65535 ? new BufferAttribute(new Uint32Array(this.idx), 1) : new BufferAttribute(new Uint16Array(this.idx), 1));
    return g;
  }
  mesh(material: Material, o: { cast?: boolean } = {}) {
    const m = new Mesh(this.geometry(), material);
    m.castShadow = o.cast ?? true;
    m.receiveShadow = true;
    return m;
  }
}

function place(at: At) {
  const m = new Matrix4();
  const s = at.s ?? 1;
  const [x, y, z] = typeof s === "number" ? [s, s, s] : s;
  if (at.r) m.makeRotationFromEuler(e.set(...at.r));
  m.scale(v.set(x, y, z));
  if (at.p) m.setPosition(...at.p);
  return m;
}

/** A coat on a geometry made elsewhere, so paint() can draw it. */
export function dress(g: BufferGeometry, color: string, k: Coat = {}) {
  const n = g.getAttribute("position").count;
  const c = lin(color);
  const t = new Float32Array(n * 4);
  const m = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    t.set([...c, k.sky ?? 1], i * 4);
    m.set([k.gloss ?? 0.04, k.glow ?? 0, k.lamp ?? 0, PAT[k.pat ?? "none"]], i * 4);
  }
  g.setAttribute("tint", new BufferAttribute(t, 4));
  g.setAttribute("mat", new BufferAttribute(m, 4));
  return g;
}

const boxes = new Map<string, BufferGeometry>();
/** A box centred on 0 with every edge cut at 45 degrees. */
export function chamfer(w: number, h: number, d: number, b: number): BufferGeometry {
  const key = [w, h, d, b].map((x) => x.toFixed(4)).join();
  const had = boxes.get(key);
  if (had) return had.clone();
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const [X, Y, Z] = [w / 2, h / 2, d / 2];
  const face = (pts: V3[], n: V3) => {
    const i = pos.length / 3;
    // wound to face its normal, whichever way the points came
    const [p, q, r] = pts;
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2];
    const wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
    const dot = (uy * wz - uz * wy) * n[0] + (uz * wx - ux * wz) * n[1] + (ux * wy - uy * wx) * n[2];
    const use = dot < 0 ? [...pts].reverse() : pts;
    const l = Math.hypot(...n);
    for (const t of use) {
      pos.push(...t);
      nor.push(n[0] / l, n[1] / l, n[2] / l);
    }
    for (let k = 2; k < pts.length; k++) idx.push(i, i + k - 1, i + k);
  };
  const S = [-1, 1];
  for (const s of S) {
    face([[s * X, -Y + b, -Z + b], [s * X, Y - b, -Z + b], [s * X, Y - b, Z - b], [s * X, -Y + b, Z - b]], [s, 0, 0]);
    face([[-X + b, s * Y, -Z + b], [X - b, s * Y, -Z + b], [X - b, s * Y, Z - b], [-X + b, s * Y, Z - b]], [0, s, 0]);
    face([[-X + b, -Y + b, s * Z], [X - b, -Y + b, s * Z], [X - b, Y - b, s * Z], [-X + b, Y - b, s * Z]], [0, 0, s]);
  }
  if (b > 0)
    for (const s of S)
      for (const t of S) {
        face([[-X + b, s * Y, t * (Z - b)], [X - b, s * Y, t * (Z - b)], [X - b, s * (Y - b), t * Z], [-X + b, s * (Y - b), t * Z]], [0, s, t]);
        face([[s * X, -Y + b, t * (Z - b)], [s * X, Y - b, t * (Z - b)], [s * (X - b), Y - b, t * Z], [s * (X - b), -Y + b, t * Z]], [s, 0, t]);
        face([[s * X, t * (Y - b), -Z + b], [s * X, t * (Y - b), Z - b], [s * (X - b), t * Y, Z - b], [s * (X - b), t * Y, -Z + b]], [s, t, 0]);
        for (const q of S) face([[s * X, t * (Y - b), q * (Z - b)], [s * (X - b), t * Y, q * (Z - b)], [s * (X - b), t * (Y - b), q * Z]], [s, t, q]);
      }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  boxes.set(key, g);
  return g.clone();
}

/** Turned round y. Creases where the profile bends sharply. */
export function lathe(prof: [number, number][], seg: number): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const dir = prof.slice(1).map(([r, y], i) => {
    const dr = r - prof[i][0];
    const dy = y - prof[i][1];
    const l = Math.hypot(dr, dy) || 1;
    return [dy / l, -dr / l];
  });
  const ring = (r: number, y: number, n: number[], t: number) => {
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
      nor.push(Math.sin(a) * n[0], n[1], Math.cos(a) * n[0]);
      uv.push(s / seg, t);
    }
  };
  const avg = (a: number[], b: number[]) => {
    const x = a[0] + b[0];
    const y = a[1] + b[1];
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  for (let i = 0; i < dir.length; i++) {
    const n = dir[i];
    const p = dir[i - 1];
    const q = dir[i + 1];
    const soft = (m?: number[]) => (m && m[0] * n[0] + m[1] * n[1] > 0.72 ? avg(m, n) : n);
    const at = pos.length / 3;
    ring(prof[i][0], prof[i][1], soft(p), i / dir.length);
    ring(prof[i + 1][0], prof[i + 1][1], soft(q), (i + 1) / dir.length);
    for (let s = 0; s < seg; s++) {
      const a = at + s;
      const b = at + seg + 1 + s;
      if (prof[i][0] > 1e-5) idx.push(a, a + 1, b + 1);
      if (prof[i + 1][0] > 1e-5) idx.push(a, b + 1, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

const balls = new Map<number, BufferGeometry>();
export function sphere(seg: number) {
  const had = balls.get(seg);
  if (had) return had;
  const n = Math.max(4, Math.round(seg * 0.6));
  const g = lathe(
    Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = (i / n) * Math.PI;
      return [Math.sin(a), -Math.cos(a)];
    }),
    seg,
  );
  balls.set(seg, g);
  return g;
}

/** More points along a bend: Catmull-Rom, n to each piece. */
export function curve(p: V3[], n: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push(
        [0, 1, 2].map(
          (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3),
        ) as V3,
      );
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

/** A round bar through points. radius may change along it. */
export function tube(p: V3[], radius: number | ((t: number) => number), seg = 6): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const t = new Vector3();
  const side = new Vector3();
  const up = new Vector3();
  let last: Vector3 | null = null;
  p.forEach((q, i) => {
    const a = p[Math.max(0, i - 1)];
    const b = p[Math.min(p.length - 1, i + 1)];
    t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    if (!last) side.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0).cross(t).normalize();
    else side.copy(last).addScaledVector(t, -last.dot(t)).normalize();
    last = side.clone();
    up.crossVectors(t, side);
    const r = typeof radius === "number" ? radius : radius(i / (p.length - 1));
    for (let s = 0; s <= seg; s++) {
      const w = (s / seg) * Math.PI * 2;
      const c = Math.cos(w);
      const n = Math.sin(w);
      const x = side.x * c + up.x * n;
      const y = side.y * c + up.y * n;
      const z = side.z * c + up.z * n;
      pos.push(q[0] + x * r, q[1] + y * r, q[2] + z * r);
      nor.push(x, y, z);
      uv.push(s / seg, i / (p.length - 1));
      if (i && s < seg) {
        const k = i * (seg + 1) + s;
        const j = k - seg - 1;
        idx.push(j, j + 1, k + 1, j, k + 1, k);
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

/** A rounded rectangle, w by h, centred on 0. */
export function round(w: number, h: number, r: number, seg = 5): [number, number][] {
  const out: [number, number][] = [];
  for (const [cx, cy, a] of [
    [w / 2 - r, -h / 2 + r, -Math.PI / 2],
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, Math.PI / 2],
    [-w / 2 + r, -h / 2 + r, Math.PI],
  ])
    for (let i = 0; i <= seg; i++) {
      const t = a + (i / seg) * (Math.PI / 2);
      out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    }
  return out;
}

import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/* Things are built out of a few turned, sawn and bent shapes, each painted
 * one color (or by a function of where the point is), and poured into one
 * mesh to a material. Every edge has a round on it, as painted wood does. */

export type Paint = string | ((x: number, y: number, z: number) => string);
export type At = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number | [number, number, number]; under?: Matrix4 };

const e = new Euler();
const q = new Quaternion();
const cache = new Map<string, Color>();
const tint = (c: string) => cache.get(c) ?? cache.set(c, new Color(c)).get(c)!;

export function matrix(at: At): Matrix4 {
  const m = new Matrix4();
  const s = at.s ?? 1;
  m.compose(
    new Vector3(at.x ?? 0, at.y ?? 0, at.z ?? 0),
    q.setFromEuler(e.set(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0, "YXZ")),
    typeof s === "number" ? new Vector3(s, s, s) : new Vector3(...s),
  );
  return at.under ? at.under.clone().multiply(m) : m;
}

export class Bag {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];

  /** Paint is asked about points before they are put in place. */
  add(g: BufferGeometry, paint: Paint, at: At = {}): this {
    const m = matrix(at);
    const base = this.pos.length / 3;
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const v = new Vector3();
    const nm = new Matrix4().copy(m).invert().transpose();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const c = tint(typeof paint === "string" ? paint : paint(v.x, v.y, v.z));
      this.col.push(c.r, c.g, c.b);
      v.applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).transformDirection(nm);
      this.nor.push(v.x, v.y, v.z);
    }
    const flip = m.determinant() < 0;
    const count = g.index?.count ?? p.count;
    for (let i = 0; i < count; i += 3) {
      const t = [0, 1, 2].map((k) => base + (g.index ? g.index.getX(i + k) : i + k));
      if (flip) t.reverse();
      this.idx.push(...t);
    }
    g.dispose();
    return this;
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(this.col), 3));
    g.setIndex(this.idx);
    return g;
  }

  mesh(m: Material, cast = true, receive = true): Mesh {
    const o = new Mesh(this.geometry(), m);
    o.castShadow = cast;
    o.receiveShadow = receive;
    return o;
  }
}

export const block = (w: number, h: number, d: number, r = 0.04, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** Turned on a lathe: [radius, height] from the bottom up. */
export const turned = (p: [number, number][], seg = 28) => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), seg);

/** A post with softened ends, standing on y = 0. top: radius at the top. */
export function post(r: number, h: number, top = r, round = 0.04, seg = 20) {
  const b = Math.min(round, r * 0.9, h / 2);
  const t = Math.min(round, top * 0.9, h / 2);
  const p: [number, number][] = [[0, 0], [r - b, 0]];
  for (let i = 1; i <= 3; i++) p.push([r - b + b * Math.sin((i / 3) * 1.5708), b - b * Math.cos((i / 3) * 1.5708)]);
  for (let i = 0; i <= 3; i++) p.push([top - t + t * Math.cos((i / 3) * 1.5708), h - t + t * Math.sin((i / 3) * 1.5708)]);
  p.push([0, h]);
  return turned(p, seg);
}
export const orb = (r: number, w = 24, h = 16) => new SphereGeometry(r, w, h);
export const rod = (r: number, h: number, seg = 10) => new CylinderGeometry(r, r, h, seg);
export const pill = (r: number, len: number, seg = 14) => new CapsuleGeometry(r, len, 6, seg);
export const ring = (r: number, t: number, seg = 32, sides = 10) => new TorusGeometry(r, t, sides, seg);

/** Sawn from a board d thick, standing in x, y, its middle at z = 0. */
export function sawn(outline: [number, number][] | Shape, d: number, bevel = 0.02, curve = 8) {
  const s = outline instanceof Shape ? outline : new Shape(outline.map(([x, y]) => new Vector2(x, y)));
  const g = new ExtrudeGeometry(s, { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, bevelOffset: -bevel, curveSegments: curve });
  g.translate(0, 0, -d / 2 + bevel);
  return g;
}
export const sheet = (s: Shape, curve = 12) => new ShapeGeometry(s, curve);

/** A bent bar through the points; r may change along it (0..1). */
export function bent(points: [number, number, number][], r: number | ((t: number) => number), seg = 32, sides = 12, closed = false): BufferGeometry {
  const c = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed);
  const fr = c.computeFrenetFrames(seg, closed);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const p = new Vector3();
  const n = new Vector3();
  for (let i = 0; i <= seg; i++) {
    c.getPointAt(i / seg, p);
    const w = typeof r === "number" ? r : r(i / seg);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      n.copy(fr.normals[i]).multiplyScalar(-Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)).normalize();
      pos.push(p.x + n.x * w, p.y + n.y * w, p.z + n.z * w);
      nor.push(n.x, n.y, n.z);
    }
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j;
      const b = a + sides + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  return g;
}

/** A rounded rectangle to saw or paint. */
export function rounded(w: number, h: number, r: number, cx = 0, cy = 0): Shape {
  const s = new Shape();
  const x = cx - w / 2;
  const y = cy - h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** A scalloped edge along the bottom of a w x h valance, n bites. */
export function valance(w: number, h: number, n: number): Shape {
  const s = new Shape();
  const r = w / n / 2;
  s.moveTo(-w / 2, h);
  s.lineTo(-w / 2, 0);
  for (let i = 0; i < n; i++) s.absarc(-w / 2 + r + i * 2 * r, 0, r, Math.PI, Math.PI * 2, false);
  s.lineTo(w / 2, h);
  return s;
}

/** Shade with alpha, laid on the ground. */
export class Shades {
  private pos: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  constructor(private y = FLAT) {}
  private point(x: number, y: number, z: number, c: Color, a: number) {
    this.pos.push(x, y, z);
    this.col.push(c.r, c.g, c.b, a);
    return this.pos.length / 3 - 1;
  }
  /** A soft patch, dark in the middle. */
  pool(x: number, z: number, rx: number, rz: number, color: string, a = 0.5, y = this.y, seg = 24): this {
    const c = tint(color);
    const mid = this.point(x, y, z, c, a);
    const rows: number[][] = [];
    for (const [k, w] of [[0.45, 0.8], [0.75, 0.3], [1, 0]])
      rows.push(Array.from({ length: seg }, (_, i) => this.point(x + Math.cos((i / seg) * 6.2832) * rx * k, y, z + Math.sin((i / seg) * 6.2832) * rz * k, c, a * w)));
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      this.idx.push(mid, rows[0][j], rows[0][i]);
      for (let k = 0; k < 2; k++) this.idx.push(rows[k][i], rows[k][j], rows[k + 1][i], rows[k][j], rows[k + 1][j], rows[k + 1][i]);
    }
    return this;
  }
  /** A band along a closed line, fading from a at the line to nothing at w out. */
  band(line: { x: number; z: number; nx: number; nz: number }[], w: number, color: string, a: number, y = this.y): this {
    const c = tint(color);
    const rows = [0, 0.4, 1].map((k) => line.map((p) => this.point(p.x + p.nx * w * k, y, p.z + p.nz * w * k, c, a * (1 - k) ** 1.6)));
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < line.length; i++) {
        const j = (i + 1) % line.length;
        const [p, r, s, t] = [rows[k][i], rows[k][j], rows[k + 1][i], rows[k + 1][j]];
        // either way up: the material doesn't cull
        this.idx.push(p, s, r, r, s, t);
      }
    return this;
  }
  mesh(m: Material): Mesh {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(this.col), 4));
    g.setIndex(this.idx);
    const o = new Mesh(g, m);
    o.renderOrder = 1;
    return o;
  }
}
const FLAT = -0.296;

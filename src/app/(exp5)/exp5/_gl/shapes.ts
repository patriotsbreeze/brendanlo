import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Curve,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Pt } from "../_lib/letters";
import { PAINT, type Paint } from "../_lib/look";

/* The workshop: every solid in the run is turned, sawn or bent here. Each
 * comes out with the same four attributes, so parts that move together merge
 * into one mesh: position, normal, color (its paint), and grain, which is
 * where the point sat in its own piece of beech (x along the grain) and, in
 * w, what covers it: 0 lacquer, 1 bare wood, 2 felt. */

export type Metal = "toy" | "brass";
export type Geo = { g: BufferGeometry; of: Metal };
export type Cover = {
  paint?: Paint;
  /** Which faces show the wood: across an axis, all of them, or none. */
  bare?: "x" | "y" | "z" | "xz" | "all" | "none" | ((n: Vector3, p: Vector3) => boolean);
  felt?: boolean;
  /** The way the grain runs. Longest side if not given. */
  grain?: "x" | "y" | "z";
};

let piece = 1;
const ab = new Vector3();
const ac = new Vector3();
const mid = new Vector3();

function dress(src: BufferGeometry, c: Cover): Geo {
  const g = src.index ? src.toNonIndexed() : src;
  if (g !== src) src.dispose();
  for (const n of Object.keys(g.attributes)) if (n !== "position" && n !== "normal") g.deleteAttribute(n);
  g.computeBoundingBox();
  const box = g.boundingBox!.getSize(new Vector3());
  const axis = c.grain ?? (box.x >= box.y && box.x >= box.z ? "x" : box.y >= box.z ? "y" : "z");
  const pos = g.attributes.position;
  const n = pos.count;
  const col = new Float32Array(n * 3);
  const grain = new Float32Array(n * 4);
  const paint = new Color(PAINT[c.paint ?? "cream"]);
  // each piece is cut from another part of the tree
  piece++;
  const ox = (piece * 7.31) % 50;
  const oy = ((piece * 3.17) % 3) - 1.5;
  const oz = ((piece * 5.03) % 3) + 1.2;
  const bare = c.bare ?? (c.paint ? "none" : "all");
  const test = (nn: Vector3, p: Vector3) => {
    if (typeof bare === "function") return bare(nn, p);
    if (bare === "all") return true;
    if (bare === "none") return false;
    return [...bare].some((k) => Math.abs(nn[k as "x"]) > 0.93);
  };
  const v = [new Vector3(), new Vector3(), new Vector3()];
  const face = new Vector3();
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, i + k);
    face.crossVectors(ab.subVectors(v[1], v[0]), ac.subVectors(v[2], v[0])).normalize();
    mid.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3);
    const w = c.felt ? 2 : test(face, mid) ? 1 : 0;
    for (let k = 0; k < 3; k++) {
      const p = v[k];
      col.set([paint.r, paint.g, paint.b], (i + k) * 3);
      const q = axis === "x" ? [p.x, p.y, p.z] : axis === "y" ? [p.y, p.x, p.z] : [p.z, p.y, p.x];
      grain.set([q[0] + ox, q[1] + oy, q[2] + oz, w], (i + k) * 4);
    }
  }
  g.setAttribute("color", new BufferAttribute(col, 3));
  g.setAttribute("grain", new BufferAttribute(grain, 4));
  return { g, of: "toy" };
}

/** Brass keeps position and normal only. */
function brassed(src: BufferGeometry): Geo {
  const g = src.index ? src.toNonIndexed() : src;
  if (g !== src) src.dispose();
  for (const n of Object.keys(g.attributes)) if (n !== "position" && n !== "normal") g.deleteAttribute(n);
  return { g, of: "brass" };
}
const cover = (g: BufferGeometry, c: Cover | "brass") => (c === "brass" ? brassed(g) : dress(g, c));

export function box(w: number, h: number, d: number, c: Cover | "brass" = {}, r = 0.08, seg = 3): Geo {
  const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  return cover(rr > 0.004 ? new RoundedBoxGeometry(w, h, d, seg, rr) : new BoxGeometry(w, h, d), c);
}

/** Round off a profile's corners, so nothing turned has a knife edge. */
function eased(p: Pt[], r: number): Vector2[] {
  const out: Vector2[] = [];
  p.forEach((b, i) => {
    const a = p[i - 1];
    const c = p[i + 1];
    if (!a || !c || r <= 0) return void out.push(new Vector2(...b));
    const B = new Vector2(...b);
    const u = new Vector2(...a).sub(B);
    const v = new Vector2(...c).sub(B);
    const cut = Math.min(r, u.length() * 0.45, v.length() * 0.45);
    if (Math.abs(u.clone().normalize().dot(v.clone().normalize()) + 1) < 0.06) return void out.push(B);
    u.setLength(cut).add(B);
    v.setLength(cut).add(B);
    for (let k = 0; k <= 3; k++) {
      const t = k / 3;
      out.push(
        new Vector2(
          (1 - t) * (1 - t) * u.x + 2 * t * (1 - t) * B.x + t * t * v.x,
          (1 - t) * (1 - t) * u.y + 2 * t * (1 - t) * B.y + t * t * v.y,
        ),
      );
    }
  });
  return out;
}

/** Turned on a lathe round y. profile runs from the bottom up, [radius, y]. */
export function turned(profile: Pt[], c: Cover | "brass" = {}, o: { seg?: number; ease?: number } = {}): Geo {
  const l = new LatheGeometry(eased(profile, o.ease ?? 0.06), o.seg ?? 36);
  const flat = l.toNonIndexed();
  l.dispose();
  flat.deleteAttribute("uv");
  return cover(toCreasedNormals(flat, 0.6), c);
}
export const rod = (r: number, len: number, c: Cover | "brass" = "brass", seg = 14): Geo =>
  turned([[0, 0], [r, 0], [r, len], [0, len]], c, { seg, ease: r * 0.35 });
export const ball = (r: number, c: Cover | "brass" = {}, seg = 28): Geo => cover(new SphereGeometry(r, seg, Math.round(seg * 0.65)), c);
/** A post with a foot and a rounded head, standing on y = 0. */
export const post = (h: number, paint?: Paint, r = 0.16): Geo[] => [
  turned([[0, 0], [r * 2.6, 0], [r * 2.6, 0.18], [r * 1.5, 0.3], [0, 0.3]], { paint: paint ?? "cream", bare: paint ? "none" : "all" }, { seg: 28 }),
  turned([[0, 0.2], [r, 0.2], [r, h - r], [r * 0.7, h - r * 0.25], [0, h]], { grain: "y" }, { seg: 20 }),
];

/** An outline cut from a board, thickness d, from z = -d/2 to d/2. */
export function sawn(outline: Pt[], d: number, c: Cover = {}, o: { holes?: Pt[][]; bevel?: number; seg?: number } = {}): Geo {
  const b = o.bevel ?? 0.06;
  const s = new Shape(outline.map((p) => new Vector2(...p)));
  s.holes = (o.holes ?? []).map((h) => new Shape(h.map((p) => new Vector2(...p))));
  const e = new ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: o.seg ?? 3, curveSegments: 1 });
  e.translate(0, 0, -(d - 2 * b) / 2);
  e.deleteAttribute("uv");
  e.clearGroups();
  const g = toCreasedNormals(e, 0.5);
  // the two flat faces stay flat right up to the rounded edge
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  for (let i = 0; i < pos.count; i += 3) {
    const z = pos.getZ(i);
    if (Math.abs(z - pos.getZ(i + 1)) + Math.abs(z - pos.getZ(i + 2)) < 1e-5) for (let k = 0; k < 3; k++) nor.setXYZ(i + k, 0, 0, Math.sign(z));
  }
  return dress(g, c);
}

export const wire = (points: Vector3[] | Curve<Vector3>, r = 0.05, seg = 60, closed = false): Geo =>
  brassed(new TubeGeometry(Array.isArray(points) ? new CatmullRomCurve3(points, closed, "centripetal") : points, seg, r, 8, closed));

export const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, n = 24): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as Pt;
  });
export const roundRect = (w: number, h: number, r: number, n = 8): Pt[] => [
  ...arcPts(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, n),
  ...arcPts(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, n),
  ...arcPts(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, n),
  ...arcPts(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, n),
];

const UP = new Vector3(0, 1, 0);
/** A trough bent along the line the marble's middle takes. */
export function gutter(line: Curve<Vector3>, paint: Paint, o: { n?: number; lip?: number } = {}): Geo {
  const lip = o.lip ?? 0.08;
  // the groove first, left to right, then round the outside back again
  const groove = arcPts(0, 0.03, 0.46, Math.PI * 1.0 + lip, Math.PI * 2 - lip, 10);
  const [ex, ey] = groove[groove.length - 1];
  const out = eased([[ex, ey], [0.62, ey], [0.62, -0.74], [-0.62, -0.74], [-0.62, ey], [-ex, ey]], 0.09).map((v) => [v.x, v.y] as Pt);
  const ring = [...groove, ...out.slice(1, -1)];
  const wood = ring.map((_, i) => i < groove.length - 1);
  const n = o.n ?? 40;
  const P: Vector3[][] = [];
  const p = new Vector3();
  for (let i = 0; i <= n; i++) {
    line.getPointAt(i / n, p);
    const t = line.getTangentAt(i / n);
    const s = new Vector3().crossVectors(t, UP).normalize();
    const u = new Vector3().crossVectors(s, t);
    P.push(ring.map(([x, y]) => new Vector3().copy(p).addScaledVector(s, x).addScaledVector(u, y)));
  }
  const pos: number[] = [];
  const bare: boolean[] = [];
  const tri = (a: Vector3, b: Vector3, c: Vector3, w: boolean) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    bare.push(w);
  };
  const m = ring.length;
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++) {
      const j = (k + 1) % m;
      tri(P[i][k], P[i][j], P[i + 1][k], wood[k]);
      tri(P[i][j], P[i + 1][j], P[i + 1][k], wood[k]);
    }
  // the sawn ends: a fan from under the groove
  for (const [i, turn] of [[0, 1], [n, 0]]) {
    const low = new Vector3().addVectors(P[i][groove.length + 3], P[i][m - 4]).multiplyScalar(0.5);
    for (let k = 0; k < m; k++) {
      const j = (k + 1) % m;
      if (turn) tri(P[i][j], P[i][k], low, true);
      else tri(P[i][k], P[i][j], low, true);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  let f = 0;
  return dress(toCreasedNormals(g, 0.7), { paint, bare: () => bare[f++] });
}

/** Two brass rails under the same line, with a wooden sleeper now and then. */
export function rails(line: Curve<Vector3>, o: { n?: number; ties?: number; paint?: Paint } = {}): Geo[] {
  const n = o.n ?? 48;
  const side = [-1, 1].map((k) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = line.getTangentAt(i / n);
      const s = new Vector3().crossVectors(t, UP).normalize();
      const u = new Vector3().crossVectors(s, t);
      return line.getPointAt(i / n).addScaledVector(s, 0.29 * k).addScaledVector(u, -0.36);
    }),
  );
  const out = side.map((pts) => wire(pts, 0.055, n));
  const ties = o.ties ?? 4;
  for (let i = 0; i < ties; i++) {
    const at = (i + 0.5) / ties;
    const t = line.getTangentAt(at);
    const s = new Vector3().crossVectors(t, UP).normalize();
    const u = new Vector3().crossVectors(s, t);
    const b = box(0.86, 0.14, 0.24, { paint: o.paint, bare: o.paint ? "x" : "all" }, 0.05);
    out.push(move(b, new Matrix4().makeBasis(s, u, t.clone().negate()).setPosition(line.getPointAt(at).addScaledVector(u, -0.47))));
  }
  return out;
}

const M = new Matrix4();
/** Move a piece where it goes. Chains: at(box(..), x, y, z, turn). */
export function move(a: Geo, m: Matrix4): Geo {
  a.g.applyMatrix4(m);
  return a;
}
export function at(a: Geo, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Geo {
  if (rx) a.g.applyMatrix4(M.makeRotationX(rx));
  if (rz) a.g.applyMatrix4(M.makeRotationZ(rz));
  if (ry) a.g.applyMatrix4(M.makeRotationY(ry));
  a.g.translate(x, y, z);
  return a;
}
export const all = (gs: Geo[], x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => gs.map((g) => at(g, x, y, z, rx, ry, rz));

/** One geometry from parts that share a material. */
export function join(parts: BufferGeometry[]): BufferGeometry {
  const out = new BufferGeometry();
  for (const n of Object.keys(parts[0].attributes)) {
    const size = parts[0].attributes[n].itemSize;
    const arr = new Float32Array(parts.reduce((s, g) => s + g.attributes[n].count * size, 0));
    let o = 0;
    for (const g of parts) {
      arr.set(g.attributes[n].array as Float32Array, o);
      o += g.attributes[n].count * size;
    }
    out.setAttribute(n, new BufferAttribute(arr, size));
  }
  parts.forEach((p) => p.dispose());
  return out;
}
/** Any other geometry, painted. */
export const painted = (g: BufferGeometry, paint: Paint = "marigold"): Geo => dress(g, { paint });

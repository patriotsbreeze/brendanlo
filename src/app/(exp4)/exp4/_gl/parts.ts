import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Vector2,
  Vector3,
  CapsuleGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  CatmullRomCurve3,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { PAT } from "./light";

/* Builds an object out of shapes and hands back one geometry. */

export type Stuff = { color: string; rough?: number; metal?: number; pat?: keyof typeof PAT };
export type Place = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number | [number, number, number] };

/** One outline of a loft: a rounded rectangle w by h at depth z. */
export type Ring = { w: number; h: number; r: number; z: number; x?: number; y?: number };

/** Points to a corner: as many as its size on screen can show. */
const sideOf = (r: number) => (r < 0.0035 ? 1 : r < 0.007 ? 2 : r < 0.02 ? 4 : r < 0.05 ? 6 : 10);
function outline({ w, h, r, z, x = 0, y = 0 }: Ring, side: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const a = Math.min(r, w / 2, h / 2);
  for (let q = 0; q < 4; q++) {
    const cx = (q === 0 || q === 3 ? 1 : -1) * (w / 2 - a);
    const cy = (q < 2 ? 1 : -1) * (h / 2 - a);
    for (let i = 0; i <= side; i++) {
      const t = ((q + i / side) * Math.PI) / 2;
      out.push([x + cx + Math.cos(t) * a, y + cy + Math.sin(t) * a, z]);
    }
  }
  return out;
}

/** Skin over a row of outlines, back to front. Closed at an end when asked. */
export function loft(rings: Ring[], o: { back?: boolean; front?: boolean; crease?: number } = {}): BufferGeometry {
  const side = sideOf(Math.max(...rings.map((r) => Math.min(r.r, r.w / 2, r.h / 2))));
  const rows = rings.map((r) => outline(r, side));
  const n = rows[0].length;
  const pos: number[] = [];
  const idx: number[] = [];
  rows.forEach((r) => r.forEach((p) => pos.push(...p)));
  for (let k = 0; k < rows.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const a = k * n + i;
      const b = k * n + ((i + 1) % n);
      idx.push(a, b, b + n, a, b + n, a + n);
    }
  const cap = (k: number, flip: boolean) => {
    const g = rings[k];
    const c = pos.length / 3;
    pos.push(g.x ?? 0, g.y ?? 0, g.z);
    for (let i = 0; i < n; i++) {
      const a = k * n + i;
      const b = k * n + ((i + 1) % n);
      if (flip) idx.push(c, b, a);
      else idx.push(c, a, b);
    }
  };
  if (o.back) cap(0, true);
  if (o.front) cap(rows.length - 1, false);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  const c = toCreasedNormals(g, o.crease ?? 0.7);
  g.dispose();
  return c;
}

/** A box with rounded corners (r, seen from the front) and a soft edge all round. */
export function slab(w: number, h: number, d: number, r: number, bevel = 0.012): BufferGeometry {
  const b = Math.min(bevel, w / 3, h / 3, d / 3);
  const q = b * 0.3;
  // a small thing's edge is one step, not three
  if (b < 0.0045)
    return loft(
      [
        { w, h, r: r + 0.001, z: -d },
        { w, h, r: r + 0.001, z: -b },
        { w: w - 2 * b, h: h - 2 * b, r: Math.max(0.001, r - b), z: 0 },
      ],
      { back: d > 0.008, front: true, crease: 0.95 },
    );
  return loft(
    [
      { w: w - 2 * b, h: h - 2 * b, r: Math.max(0.001, r - b), z: -d },
      { w: w - 2 * q, h: h - 2 * q, r: Math.max(0.002, r - q), z: -d + q },
      { w, h, r: r + 0.001, z: -d + b },
      { w, h, r: r + 0.001, z: -b },
      { w: w - 2 * q, h: h - 2 * q, r: Math.max(0.002, r - q), z: -q },
      { w: w - 2 * b, h: h - 2 * b, r: Math.max(0.001, r - b), z: 0 },
    ],
    { back: true, front: true, crease: 0.95 },
  );
}

const M = new Matrix4();
const at = (p: Place) => {
  const s = p.s ?? 1;
  return M.compose(
    new Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0),
    new Quaternion().setFromEuler(new Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)),
    Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s),
  );
};

export class Parts {
  private list: BufferGeometry[] = [];
  private c = new Color();

  add(geo: BufferGeometry, stuff: Stuff, place: Place = {}): this {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const clean = new BufferGeometry();
    clean.setAttribute("position", g.attributes.position);
    clean.setAttribute("normal", g.attributes.normal);
    g = clean;
    g.applyMatrix4(at(place));
    this.c.set(stuff.color);
    const col = new Float32Array(n * 3);
    const surf = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      this.c.toArray(col, i * 3);
      surf[i * 3] = stuff.rough ?? 0.5;
      surf[i * 3 + 1] = stuff.metal ?? 0;
      surf[i * 3 + 2] = PAT[stuff.pat ?? "plain"];
    }
    g.setAttribute("color", new BufferAttribute(col, 3));
    g.setAttribute("surf", new BufferAttribute(surf, 3));
    this.list.push(g);
    return this;
  }

  slab(w: number, h: number, d: number, r: number, stuff: Stuff, place: Place = {}, bevel?: number) {
    return this.add(slab(w, h, d, r, bevel), stuff, place);
  }
  /** Upright unless turned; ends have a soft edge. */
  rod(r: number, len: number, stuff: Stuff, place: Place = {}, r2 = r) {
    const b = Math.min(r, r2, len) * 0.18;
    const pts = [
      [0, 0],
      [r - b, 0],
      [r, b],
      [r2, len - b],
      [r2 - b, len],
      [0, len],
    ].map(([x, y]) => new Vector2(x, y));
    const g = new LatheGeometry(pts, r > 0.03 ? 28 : r > 0.012 ? 14 : 8);
    return this.add(toCreasedNormals(g, 0.9), stuff, place);
  }
  pipe(points: [number, number, number][], r: number, stuff: Stuff, place: Place = {}, seg = 40) {
    return this.add(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), seg, r, r < 0.012 ? 5 : 8), stuff, place);
  }
  ball(r: number, stuff: Stuff, place: Place = {}) {
    return this.add(new SphereGeometry(r, r < 0.02 ? 10 : 28, r < 0.02 ? 7 : 18), stuff, place);
  }
  ring(r: number, tube: number, stuff: Stuff, place: Place = {}, arc = Math.PI * 2) {
    return this.add(new TorusGeometry(r, tube, r < 0.05 ? 6 : 8, r < 0.05 ? 24 : 40, arc), stuff, place);
  }
  pill(r: number, len: number, stuff: Stuff, place: Place = {}) {
    return this.add(new CapsuleGeometry(r, len, r < 0.02 ? 3 : 6, r < 0.02 ? 8 : 16), stuff, place);
  }
  disc(r: number, d: number, stuff: Stuff, place: Place = {}) {
    return this.add(new CylinderGeometry(r, r, d, r < 0.02 ? 12 : 28), stuff, place);
  }
  done(): BufferGeometry {
    const g = mergeGeometries(this.list);
    this.list.forEach((x) => x.dispose());
    this.list = [];
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

import { BufferAttribute, BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";

/* Flat and extruded outlines, in place of three's Shape, ShapeGeometry and
 * ExtrudeGeometry. Those pull in three's whole curve family (paths, arcs,
 * splines) for outlines that here are only ever straight segments: about
 * 6 KB gzip of the engine chunk. Caps are triangulated by three's
 * ShapeUtils (earcut), so concave outlines (the city's land) work too.
 *
 * Outlines are arrays of points, counterclockwise or not (they are
 * turned counterclockwise here). An extrusion runs from z = -bevel.thick to
 * depth + bevel.thick, its outline grown by bevel.size at the sides, as
 * ExtrudeGeometry's does; its sides are smooth-shaded round the outline
 * and the caps flat. Every geometry has position, normal and uv, so they
 * merge with three's own (merge, below). */

export type Outline = Vector2[];
export type Bevel = { size: number; thick: number; segs: number };

/** One geometry from several with the same attributes (boxes, cylinders),
 * indexed, no groups. Stands in for three's mergeGeometries, whose checks
 * and messages cost more of the engine chunk than the merge itself. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const out = new BufferGeometry();
  for (const n of Object.keys(parts[0].attributes)) {
    const all = parts.map((g) => g.getAttribute(n).array as Float32Array);
    const arr = new Float32Array(all.reduce((s, a) => s + a.length, 0));
    all.reduce((o, a) => (arr.set(a, o), o + a.length), 0);
    out.setAttribute(n, new BufferAttribute(arr, parts[0].getAttribute(n).itemSize));
  }
  const index: number[] = [];
  let base = 0;
  for (const g of parts) {
    const count = g.getAttribute("position").count;
    for (let i = 0; i < (g.index?.count ?? count); i++) index.push((g.index ? g.index.getX(i) : i) + base);
    base += count;
  }
  out.setIndex(index);
  return out;
}

/** A rounded rectangle w x h centred on 0 with superellipse corners (n = 5
 * reads as an iphone's) of radius r, seg points to a corner. */
export function squircle(w: number, h: number, r: number, n = 5, seg = 14): Outline {
  const hw = w / 2;
  const hh = h / 2;
  const e = Math.min(r * 1.25, hw, hh);
  const pts: Outline = [];
  for (const [cx, cy, a0] of [
    [hw - e, -hh + e, -Math.PI / 2],
    [hw - e, hh - e, 0],
    [-hw + e, hh - e, Math.PI / 2],
    [-hw + e, -hh + e, Math.PI],
  ])
    for (let k = 0; k <= seg; k++) {
      const t = a0 + (k / seg) * (Math.PI / 2);
      const c = Math.cos(t);
      const s = Math.sin(t);
      pts.push(new Vector2(cx + Math.sign(c) * Math.abs(c) ** (2 / n) * e, cy + Math.sign(s) * Math.abs(s) ** (2 / n) * e));
    }
  return pts;
}

/** A circle of radius r, seg points. */
export const circle = (r: number, seg: number): Outline =>
  Array.from({ length: seg }, (_, k) => new Vector2(Math.cos((k / seg) * 2 * Math.PI) * r, Math.sin((k / seg) * 2 * Math.PI) * r));

/** Counterclockwise, with no repeated points. */
function clean(o: Outline, ccw = true): Outline {
  const p = o.filter((v, i) => v.distanceToSquared(o[(i + 1) % o.length]) > 1e-12);
  return ShapeUtils.isClockWise(p) === ccw ? p.reverse() : p;
}

/** Cap triangles, wound to face +z (or -z with back). */
function cap(o: Outline, holes: Outline[], pos: number[], nor: number[], uv: number[], idx: number[], z: number, back: boolean) {
  const base = pos.length / 3;
  for (const v of [o, ...holes].flat()) {
    pos.push(v.x, v.y, z);
    nor.push(0, 0, back ? -1 : 1);
    uv.push(v.x, v.y);
  }
  for (const [a, b, c] of ShapeUtils.triangulateShape(o, holes)) idx.push(base + a, base + (back ? c : b), base + (back ? b : c));
}

/** A flat outline, facing +z, with any holes (as three's ShapeGeometry). */
export function flat(outline: Outline, holes: Outline[] = []): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  cap(clean(outline), holes.map((h) => clean(h, false)), pos, nor, uv, idx, 0, false);
  return build(pos, nor, uv, idx);
}

function build(pos: number[], nor: number[], uv: number[], idx: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Outlines extruded depth deep, with an optional rounded bevel (as three's
 * ExtrudeGeometry with bevelSegments segs). */
export function extrude(outlines: Outline[], depth: number, bevel: Bevel = { size: 0, thick: 0, segs: 0 }): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (const raw of outlines) {
    const o = clean(raw);
    const n = o.length;
    // each point's outward normal, mitred so a grown outline stays parallel
    const N = o.map((p, i) => {
      const a = o[(i + n - 1) % n];
      const b = o[(i + 1) % n];
      const e1 = new Vector2(p.y - a.y, a.x - p.x).normalize();
      const e2 = new Vector2(b.y - p.y, p.x - b.x).normalize();
      const m = e1.clone().add(e2).normalize();
      return m.multiplyScalar(1 / Math.max(0.3, m.dot(e1)));
    });
    // rings from the front cap's edge round the bevel, down the side, and
    // round the back bevel: [z, growth]
    const rings: [number, number][] = [];
    const { size, thick, segs } = bevel;
    for (let b = 0; b <= segs; b++) {
      const t = ((segs ? b / segs : 1) * Math.PI) / 2;
      rings.push([depth + thick * Math.cos(t), size * Math.sin(t)]);
    }
    for (let b = segs; b >= 0; b--) {
      const t = ((segs ? b / segs : 1) * Math.PI) / 2;
      rings.push([-thick * Math.cos(t), size * Math.sin(t)]);
    }
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    rings.forEach(([z, g], r) => {
      o.forEach((p, i) => {
        pos.push(p.x + N[i].x * g, p.y + N[i].y * g, z);
        uv.push(i / n, r / (rings.length - 1));
        if (r < rings.length - 1) {
          const a = r * n + i;
          const b = r * n + ((i + 1) % n);
          const c = b + n;
          const d = a + n;
          idx.push(a, d, b, b, d, c);
        }
      });
    });
    const side = build(pos, pos.slice(), uv, idx);
    side.computeVertexNormals();
    const cp: number[] = [];
    const cn: number[] = [];
    const cu: number[] = [];
    const ci: number[] = [];
    cap(o, [], cp, cn, cu, ci, depth + thick, false);
    cap(o, [], cp, cn, cu, ci, -thick, true);
    parts.push(side, build(cp, cn, cu, ci));
  }
  const out = merge(parts);
  parts.forEach((p) => p.dispose());
  return out;
}

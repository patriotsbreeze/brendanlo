import { BufferAttribute, BufferGeometry, Mesh, ShapeUtils, Vector2 } from "three";
import { Bag, turned, type Shades } from "./build";
import { C, type Look } from "./look";
import { CUP, FLOOR, KERB } from "./physics";
import { contour, slope, type Pt, type Sdf } from "./shape";

/* The turf inside an outline, the painted kerb round it and the cups cut in
 * it. The kerb is swept along the very line the ball bounces off. */

type Edge = Pt & { nx: number; nz: number };
export const KERB_W = 0.25;

export type GreenOptions = {
  wall: Sdf;
  bounds: { x0: number; x1: number; z0: number; z1: number };
  cups: Pt[];
  /** The kerb's two paints, and how long each stripe is. */
  kerb: [string, string, number];
  /** Paint on the turf: a color where it isn't plain grass, or null. */
  turf?: Mesh["material"];
  /** Leave the turf out here (a plate or a hump lies there instead). */
  skip?: Sdf;
};

export function makeGreen(look: Look, bag: Bag, shades: Shades, o: GreenOptions): { turf: Mesh; edges: Edge[][] } {
  const loops = contour(o.wall, o.bounds);
  const edges = loops.map((l) =>
    l.map((p) => {
      const g = slope(o.wall, p.x, p.z);
      return { ...p, nx: g.x, nz: g.z };
    }),
  );
  for (const e of edges) kerb(bag, e, o.kerb);
  for (const e of edges) {
    shades.band(
      e.map((p) => ({ ...p, nx: -p.nx, nz: -p.nz })),
      0.34,
      "#033d2a",
      0.62,
      0.004,
    );
    shades.band(
      e.map((p) => ({ ...p, x: p.x + p.nx * KERB_W, z: p.z + p.nz * KERB_W })),
      0.42,
      "#7d1440",
      0.5,
    );
  }

  const holes = [
    ...loops.slice(1),
    ...o.cups.map((c) => Array.from({ length: 40 }, (_, i) => ({ x: c.x + Math.cos((i / 40) * 6.2832) * CUP, z: c.z + Math.sin((i / 40) * 6.2832) * CUP }))),
    ...(o.skip ? contour(o.skip, o.bounds, 0.1) : []),
  ];
  const turf = new Mesh(flat(loops[0], holes, 0, 4), o.turf ?? look.turf);
  turf.receiveShadow = true;

  for (const c of o.cups) {
    // the liner: a white lip, dark below
    bag.add(
      turned(
        [
          [CUP, 0.002],
          [CUP - 0.005, -0.05],
          [CUP - 0.006, -0.07],
          [CUP - 0.012, -0.5],
          [0, -0.5],
        ].map(([r, y]) => [r, y]),
        36,
      ),
      (_x, y) => (y > -0.06 ? C.white : y > -0.2 ? "#4a1026" : "#22050f"),
      { x: c.x, z: c.z, s: [-1, 1, 1] },
    );
    shades.band(
      Array.from({ length: 40 }, (_, i) => {
        const nx = Math.cos((i / 40) * 6.2832);
        const nz = Math.sin((i / 40) * 6.2832);
        return { x: c.x + nx * CUP, z: c.z + nz * CUP, nx, nz };
      }),
      0.1,
      "#eafff0",
      0.75,
      0.004,
    );
  }
  return { turf, edges };
}

/** A flat face with holes, facing up, its picture `tile` units to a side. */
export function flat(outer: Pt[], holes: Pt[][], y: number, tile: number): BufferGeometry {
  const v = (p: Pt) => new Vector2(p.x, p.z);
  const o = outer.map(v);
  if (ShapeUtils.isClockWise(o)) o.reverse();
  const h = holes.map((l) => {
    const a = l.map(v);
    return ShapeUtils.isClockWise(a) ? a : a.reverse();
  });
  const tri = ShapeUtils.triangulateShape(o, h);
  const all = [o, ...h].flat();
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(all.flatMap((p) => [p.x, y, p.y])), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(all.flatMap(() => [0, 1, 0])), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(all.flatMap((p) => [p.x / tile, p.y / tile])), 2));
  g.setIndex(tri.flatMap(([a, b, c]) => [a, c, b]));
  return g;
}

/** The kerb's outline, from its foot inside, over the top, to its foot outside. */
const PROFILE = (() => {
  const r = 0.07;
  const p: [number, number, number, number][] = [[0, FLOOR, -1, 0]];
  const arc = (cx: number, cy: number, a0: number, a1: number) => {
    for (let i = 0; i <= 3; i++) {
      const a = a0 + ((a1 - a0) * i) / 3;
      p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
    }
  };
  arc(r, KERB - r, Math.PI, Math.PI / 2);
  arc(KERB_W - r, KERB - r, Math.PI / 2, 0);
  p.push([KERB_W, FLOOR, 1, 0]);
  return p;
})();

function kerb(bag: Bag, e: Edge[], [a, b, len]: [string, string, number]) {
  const n = e.length;
  let total = 0;
  const at = e.map((p, i) => {
    const d = total;
    const q = e[(i + 1) % n];
    total += Math.hypot(q.x - p.x, q.z - p.z);
    return d;
  });
  // an even number of stripes, so the join doesn't show
  const stripes = Math.max(2, Math.round(total / len / 2) * 2);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const which: string[] = [];
  const w = PROFILE.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const color = Math.floor((at[i] / total) * stripes + 0.01) % 2 ? b : a;
    const base = pos.length / 3;
    for (const p of [e[i], e[j]])
      for (const [u, y, nu, ny] of PROFILE) {
        pos.push(p.x + p.nx * u, y, p.z + p.nz * u);
        nor.push(p.nx * nu, ny, p.nz * nu);
        which.push(color);
      }
    for (let k = 0; k < w - 1; k++) {
      const [p, q, r, s] = [base + k, base + k + 1, base + w + k, base + w + k + 1];
      idx.push(p, r, q, r, s, q);
    }
  }
  // which way round the line runs decides which way the faces look
  const turn = e[0].nx * (e[1].z - e[0].z) - e[0].nz * (e[1].x - e[0].x);
  if (turn < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  // paint by vertex, in order
  let i = 0;
  bag.add(g, () => which[i++]);
}

import type { Vector3 } from "three";
import data from "../exp/_data/sidewalk.json";

/* Where the city sits in the world, with no three in it, so the server can
 * use it too.
 *
 * Metres. The map's units come from scripts/exp-sidewalk-data.mjs's
 * projection: proj.s units a degree, geo.js's earth radius. The world is
 * turned so midtown's streets run along x: 29.7 degrees, the bearing of the
 * list's own 47th street row (fifth to sixth avenue), whose ends these
 * numbers were read from, along with the avenues' and streets' spacing. */

export const UNIT_M = (6371008.8 * Math.PI) / 180 / data.proj.s;

const turn = (29.7 * Math.PI) / 180;
const c = Math.cos(turn);
const s = Math.sin(turn);
// sunny halal, one of the app's made-up sample carts, by 47th street
const [vx, vy] = data.vendors.find((v) => v.name === "Sunny Halal")!.pt;

export const GRID = {
  turn,
  /** the cart in the world */
  cart: [10, 0, 13] as [number, number, number],
  spot: [vx, vy] as [number, number],
  // 47th street, 53 m from the cart, and the next streets every 80.5 m
  street0: 13 - 53,
  pitch: 80.5,
  // eighth to third avenue, from the rows that end on them
  avenues: [-683, -411, -138, 170, 325, 455, 580, 730].map((x) => x + 10),
};

export type Seg = { i: number; x: number; z: number; l: number; a: number };

let cache: Seg[] | null = null;
/** Every row's pieces in the world, the cart at `at`. */
export function rowSegments(at: Pick<Vector3, "x" | "z">): Seg[] {
  cache ??= build();
  return cache.map((g) => ({ ...g, x: g.x + at.x, z: g.z + at.z }));
}

function build(): Seg[] {
  const W = (x: number, y: number) => {
    const dx = (x - vx) * UNIT_M;
    const dy = (y - vy) * UNIT_M;
    return [dx * c + dy * s, dy * c - dx * s];
  };
  const out: Seg[] = [];
  data.rows.forEach((row, i) => {
    const r = row as typeof row & { d?: string; pt?: number[] };
    if (r.d) {
      for (const sub of r.d.split("M").filter(Boolean)) {
        const p = sub.split("L").map((q) => {
          const [x, y] = q.trim().split(/\s+/).map(Number);
          return W(x, y);
        });
        for (let k = 1; k < p.length; k++) {
          const dx = p[k][0] - p[k - 1][0];
          const dz = p[k][1] - p[k - 1][1];
          const l = Math.hypot(dx, dz);
          if (l > 0.5) out.push({ i, x: (p[k][0] + p[k - 1][0]) / 2, z: (p[k][1] + p[k - 1][1]) / 2, l, a: Math.atan2(dz, dx) });
        }
      }
    } else if (r.pt) {
      const [x, z] = W(r.pt[0], r.pt[1]);
      out.push({ i, x, z, l: 12, a: 0 });
    }
  });
  return out;
}

/** The rows within m metres of the cart, as the app's check counts them. */
export function rowsNear(m: number): number[] {
  const hit = new Set<number>();
  for (const g of rowSegments({ x: 0, z: 0 })) {
    const u = Math.max(-g.l / 2, Math.min(g.l / 2, -g.x * Math.cos(g.a) - g.z * Math.sin(g.a)));
    if (Math.hypot(g.x + u * Math.cos(g.a), g.z + u * Math.sin(g.a)) <= m) hit.add(g.i);
  }
  return [...hit].sort((a, b) => a - b);
}

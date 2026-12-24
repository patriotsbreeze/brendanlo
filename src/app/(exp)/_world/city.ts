import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Vector2,
  Vector3,
  type Plane,
} from "three";
import data from "../exp/_data/sidewalk.json";
import { circle, flat } from "../exp/_gl/poly";
import { HUE, bin, flatInk } from "./props";
import { GRID, UNIT_M, rowSegments } from "./street";

/* sidewalk's map in metres: the boroughs, and every row of the city's
 * restricted-streets list at its own place, turned so manhattan's streets run
 * along x (street.ts GRID). A row restricted at the minute shown stands up
 * as a red wall, as in /exp's city.ts.
 *
 * makeBlocks() is the neighborhood round one spot, for /exp1's middle
 * distance: the real rows, and between them plain boxes on midtown's street
 * grid. The boxes are massing, not real buildings (the page says so). */

const STATUS: Record<string, string> = {
  restricted_now: HUE.red,
  restricted_later_today: "#c98a12",
  not_restricted_today: "#0d7a5f",
  out_of_season: "#7ba895",
  unknown: "#7b847f",
};

export type Walls = {
  /** Wall sizes in metres at this viewing distance. */
  size(d: number): void;
  statuses(s: string[]): void;
  /** Light only these rows (null: all of them), as far as k. */
  only(rows: Set<number> | null, k: number): void;
};

export function makeCity({ at, clip, thick = 40 }: { at: Vector3; clip?: Plane[]; thick?: number }) {
  const { own, dispose } = bin();
  const group = new Group();
  const landMat = own(new MeshLambertMaterial({ color: HUE.land, clippingPlanes: clip ?? null }));
  const shapes: Vector2[][] = [];
  for (const d of data.boroughs)
    for (const sub of d.split("M").filter(Boolean)) {
      const pts = sub
        .replace("Z", "")
        .split("L")
        .map((c) => c.trim().split(/\s+/).map(Number));
      if (pts.length > 2) shapes.push(pts.map(([x, y]) => new Vector2(x, -y)));
    }
  // the map's units, x east and y south, onto the world's grid
  const map = new Group();
  map.rotation.y = GRID.turn;
  map.scale.set(UNIT_M, 1, UNIT_M);
  map.position.copy(at).sub(new Vector3(GRID.spot[0] * UNIT_M, 0, GRID.spot[1] * UNIT_M).applyAxisAngle(new Vector3(0, 1, 0), GRID.turn));
  map.position.y = 0;
  const land = new Group();
  const shore = own(new MeshLambertMaterial({ color: HUE.edge, clippingPlanes: clip ?? null }));
  for (const s of shapes) {
    const g = own(flat(s));
    g.rotateX(-Math.PI / 2);
    const top = new Mesh(g, landMat);
    top.receiveShadow = true;
    // a darker copy just below reads as the shoreline's edge
    const low = new Mesh(g, shore);
    low.position.set(0.6, -thick, 0.9);
    land.add(low, top);
  }
  map.add(land);
  group.add(map);

  const segs = rowSegments(at);
  const box = own(new BoxGeometry(1, 1, 1));
  box.translate(0, 0.5, 0);
  const mesh = new InstancedMesh(box, own(new MeshLambertMaterial({ color: 0xffffff, clippingPlanes: clip ?? null })), segs.length);
  own({ dispose: () => mesh.dispose() });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);

  let st: string[] = [];
  let set: Set<number> | null = null;
  let k = 1;
  let dist = 1;
  let dirty = true;
  // each row's rise, 0 to 1, damped toward its status
  const rise = new Float32Array(data.rows.length);
  const o = new Object3D();
  const col = new Color();
  const quiet = new Color("#a9bcae");
  function write() {
    dirty = false;
    const w = Math.max(9, dist * 0.0021);
    const tall = Math.max(9, dist * 0.03);
    const low = Math.max(0.8, dist * 0.0016);
    segs.forEach((g, i) => {
      const on = set ? (set.has(g.i) ? k : 0) : 1;
      o.position.set(g.x, 0.02, g.z);
      o.rotation.y = -g.a;
      o.scale.set(g.l + w * 0.9, low + (tall - low) * rise[g.i] * on, w);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(STATUS[st[g.i]] ?? STATUS.unknown).lerp(quiet, 1 - on));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  const walls: Walls & { update(dt: number): boolean } = {
    size(d) {
      if (Math.abs(d - dist) / dist < 0.004) return;
      dist = d;
      dirty = true;
    },
    statuses(s) {
      st = s;
      dirty = true;
    },
    only(rows, kk) {
      if (rows === set && Math.abs(kk - k) < 0.003) return;
      set = rows;
      k = kk;
      dirty = true;
    },
    /** dt 0 or less: no animation, straight there. */
    update(dt) {
      let moving = false;
      for (let i = 0; i < rise.length; i++) {
        const t = st[i] === "restricted_now" ? 1 : 0;
        const x = dt > 0 ? rise[i] + (t - rise[i]) * (1 - Math.exp(-9 * dt)) : t;
        const y = Math.abs(t - x) < 0.004 ? t : x;
        if (y !== rise[i]) {
          rise[i] = y;
          dirty = true;
          moving = moving || y !== t;
        }
      }
      if (dirty) write();
      return moving;
    },
  };
  return { group, land, mesh, walls, dispose };
}

/** The blocks round the lot: street strips and plain boxes. grow(k) raises
 * them from the ground, 0 to 1. */
export function makeBlocks(clearR: number) {
  const { own, dispose } = bin();
  const group = new Group();
  const ground = new Mesh(own(new PlaneGeometry(4200, 4200)), own(new MeshLambertMaterial({ color: HUE.land })));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  ground.receiveShadow = true;
  group.add(ground);

  const R = 760;
  const road = own(new MeshLambertMaterial({ color: "#cbd8cd" }));
  const strip = (x: number, z: number, w: number, d: number) => {
    const m = new Mesh(own(new PlaneGeometry(w, d)), road);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, -0.08, z);
    m.receiveShadow = true;
    group.add(m);
  };
  const streets: number[] = [];
  for (let z = GRID.street0 - GRID.pitch * 10; z <= R; z += GRID.pitch) if (z > -R) streets.push(z);
  const [x0, x1] = [GRID.avenues[0] - 12, GRID.avenues[GRID.avenues.length - 1] + 12];
  for (const z of streets) strip((x0 + x1) / 2, z, x1 - x0, 15);
  for (const x of GRID.avenues) strip(x, 0, 24, R * 2.1);

  // boxes on the lots between them, off every listed street
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const segs = rowSegments(new Vector3(...GRID.cart)).filter((s) => Math.hypot(s.x, s.z) < R * 1.4);
  const clear = (x: number, z: number, r: number) =>
    segs.every((s) => {
      const c = Math.cos(s.a);
      const n = Math.sin(s.a);
      const u = Math.max(-s.l / 2, Math.min(s.l / 2, (x - s.x) * c + (z - s.z) * n));
      return Math.hypot(x - s.x - u * c, z - s.z - u * n) > r;
    });
  const lots: { x: number; z: number; w: number; d: number; h: number }[] = [];
  for (let a = 0; a + 1 < GRID.avenues.length; a++) {
    const l = GRID.avenues[a] + 15;
    const r = GRID.avenues[a + 1] - 15;
    for (let b = 0; b + 1 < streets.length; b++) {
      const t = streets[b] + 9.5;
      const depth = (streets[b + 1] - 9.5 - t) / 2;
      for (const row of [0, 1])
        for (let x = l; x < r - 8; ) {
          const w = Math.min(r - x, 16 + rnd() * 30);
          const z = t + depth * (row + 0.5);
          const cx = x + w / 2;
          const near = Math.hypot(cx, z);
          const ave = Math.min(cx - l, r - cx) < 36 ? 1.5 : 1;
          const h = (14 + rnd() ** 2.2 * 62) * ave;
          if (near < R && !(Math.abs(cx) < clearR + w / 2 && z > streets[b] && Math.abs(z) < 42) && clear(cx, z, 17))
            lots.push({ x: cx, z, w: w - 1.4, d: depth - 1.4, h });
          x += w;
        }
    }
  }
  const box = own(new BoxGeometry(1, 1, 1));
  box.translate(0, 0.5, 0);
  const mesh = new InstancedMesh(box, own(new MeshLambertMaterial({ color: "#f3f7f2" })), lots.length);
  own({ dispose: () => mesh.dispose() });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);
  const o = new Object3D();
  let was = -1;
  return {
    group,
    mesh,
    grow(k: number) {
      if (Math.abs(k - was) < 0.002) return;
      was = k;
      mesh.visible = k > 0.003;
      lots.forEach((b, i) => {
        o.position.set(b.x, -0.1, b.z);
        o.scale.set(b.w, Math.max(0.01, b.h * k), b.d);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose,
  };
}

/** The app's 120 m ring, as a flat band, its front sweeping out with k. */
export function makeRing(r: number) {
  const { own, dispose } = bin();
  const mesh = new Group();
  const fill = new Mesh(own(flat(circle(r, 128))), own(flatInk(HUE.city, { transparent: true, opacity: 0.12, depthWrite: false, depthTest: false })));
  const line = new Mesh(own(flat(circle(r, 128), [circle(r * 0.975, 128)])), own(flatInk(HUE.city, { transparent: true, depthWrite: false, depthTest: false })));
  fill.renderOrder = 4;
  line.renderOrder = 5;
  mesh.add(fill, line);
  mesh.rotation.x = -Math.PI / 2;
  return {
    mesh,
    sweep(k: number) {
      mesh.visible = k > 0.002;
      mesh.scale.setScalar(Math.max(1e-3, k));
    },
    dispose,
  };
}

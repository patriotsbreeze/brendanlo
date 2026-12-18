import type { Fog, InstancedMesh, Intersection, Vector2, Vector3 } from "three";
import { arrival } from "./carry";
import type * as Kit from "./kit";
import type { SceneBase } from "./later";
import type { Spot } from "./spot";
import type { Bleed, FrameInfo, GlScene, SceneCfg, SceneCtx } from "./types";

/* sidewalk: the map's frame cut out of the city as a tile, and every row of
 * the city's restricted-streets list drawn on it as a low box in its status
 * color. Height carries one fact: a row restricted at this minute stands up
 * as a wall. The time scrubber and "play the day" raise and lower them.
 *
 * A port of the concept prototype (redesign3d concept-A-proto/city.js) with
 * its settled values. The statuses are not computed here: show.ts reads them
 * off the street map's data-s attributes, which StreetClock already
 * rewrites, so the 3d tile and the flat map can never disagree.
 *
 * Map units throughout (the frame is 360 wide). Every material is unlit or
 * Lambert, and none is tone mapped, so the colors are the map's own. One
 * sun casts the walls' shadows; the shadow map is redrawn only on frames
 * where a height moved.
 *
 * The app's sample carts stand on the tile as its map pins, and a spot
 * check (spot.ts, its own chunk, loaded with the data) dives the camera to
 * the spot: the look-at point glides there, the camera comes down to where
 * the app's 120 m ring is about 42% of the room beside the card, the walls
 * sink to street height and the ring sweeps out. pick() turns a click into
 * map units (the page decides the answer, SpotCheck.tsx). */

type Cfg = Extract<SceneCfg, { id: "sidewalk" }>;
type Data = typeof import("../_data/sidewalk.json");

// Sidewalk's STATUS_COLOR, src/components/marketplace/StreetRulesMap.jsx:26-31,
// the same as street.module.css
const STATUS_COLOR: Record<string, string> = {
  restricted_now: "#c0271c",
  restricted_later_today: "#c98a12",
  not_restricted_today: "#0d7a5f",
  out_of_season: "#7ba895",
  unknown: "#7b847f",
};
const WATER = "#17241e"; // the selected-street stroke, StreetRulesMap.jsx:190 (the stage's field)
const LAND = "#e2ebe3"; // the borough fill, StreetRulesMap.jsx:103
const EDGE = "#c3d2c6"; // the borough outline, same line: here the cut sides

const TALL = 20; // a restricted-now wall
const FLAT = 0.5;
const WIDTH = 1.5;
const LAND_D = 2.2;
const SLAB_D = 10;
const RIM = 1.6;
const ROT = 29; // the tile's turn, so the avenues run into the picture

type Pose = { az: number; el: number };
const LANDSCAPE: Pose = { az: -18, el: 44 };
// Portrait looks down more steeply and nearer the tile's own north, so the
// tile stands taller in a phone's tall box and fills it (at the concept's
// 52 degrees, from -18, it filled half the box). The five-borough inset
// sits at the box's top left on phones (street.module.css), where this
// tile leaves room.
const PORTRAIT: Pose = { az: 12, el: 66 };

/** M/L/Z paths (all the data uses) as subpaths of [x, y]. */
function parse(d: string): [number, number][][] {
  const out: [number, number][][] = [];
  let cur: [number, number][] | null = null;
  for (const m of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    const [, c, rest] = m;
    if (c === "M") {
      cur = [];
      out.push(cur);
    }
    if (c === "Z") {
      cur = null;
      continue;
    }
    const n = rest.trim().split(/[\s,]+/).map(Number);
    for (let k = 0; k + 1 < n.length; k += 2) cur?.push([n[k], n[k + 1]]);
  }
  return out;
}

/** Sutherland-Hodgman against the frame (convex), for the land. */
function clip(pts: [number, number][], x0: number, y0: number, x1: number, y1: number): [number, number][] {
  type P = [number, number];
  const inside = [(p: P) => p[0] >= x0, (p: P) => p[0] <= x1, (p: P) => p[1] >= y0, (p: P) => p[1] <= y1];
  const cut = [
    (a: P, b: P): P => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])],
    (a: P, b: P): P => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])],
    (a: P, b: P): P => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0],
    (a: P, b: P): P => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1],
  ];
  let out = pts;
  for (let e = 0; e < 4 && out.length; e++) {
    const inp = out;
    out = [];
    for (let k = 0; k < inp.length; k++) {
      const a = inp[(k + inp.length - 1) % inp.length];
      const b = inp[k];
      const ia = inside[e](a);
      const ib = inside[e](b);
      if (ib) {
        if (!ia) out.push(cut[e](a, b));
        out.push(b);
      } else if (ia) out.push(cut[e](a, b));
    }
  }
  return out;
}

type Seg = { i: number; x: number; z: number; L: number; a: number; w: number };

export function createCity(kit: typeof Kit, ctx: SceneCtx, cfg: Cfg, { scene, camera }: SceneBase): GlScene {
  const {
    BoxGeometry,
    BufferAttribute,
    Color,
    DirectionalLight,
    Fog,
    HemisphereLight,
    InstancedMesh,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    MeshLambertMaterial,
    Object3D,
    PlaneGeometry,
    Ray,
    Vector2,
    Vector3,
    Group,
    clearOf,
    extrude,
  } = kit;
  const D = MathUtils.degToRad;
  const damp = MathUtils.damp;
  Object.assign(camera, { fov: 26, near: 150, far: 6000 }).updateProjectionMatrix(); // near 150: no z-fighting on the thin land
  const disposables: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => {
    disposables.push(x);
    return x;
  };
  const world = new Group();
  world.rotation.y = D(ROT);
  scene.add(world);

  // the water, the stage's exact field
  const water = new Mesh(
    own(new PlaneGeometry(4000, 4000)),
    own(new MeshBasicMaterial({ color: new Color(WATER), toneMapped: false })),
  );
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  scene.fog = new Fog(new Color(WATER), 600, 1000);

  // light: one sun from the south-west, high, and a sky fill
  // the ground color is a dark green bounce, the concept prototype's (city.js)
  scene.add(new HemisphereLight(0xffffff, 0x2a3a32, 1.55));
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.position.set(-160, 260, 140);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 50, far: 700 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.4;
  sun.shadow.radius = 3;
  scene.add(sun);
  own({ dispose: () => sun.shadow.dispose() });

  // ---- state
  let data: Data | null = null;
  let segs: Seg[] = [];
  let inst: InstancedMesh | null = null;
  // the land's outlines as drawn (clipped, tile coords), for pick()
  let landShapes: Vector2[][] = [];
  let hCur = new Float32Array(0);
  let hTgt = new Float32Array(0);
  let st: string[] = [];
  let frameW = 360;
  let frameH = 500;
  let w = 0;
  let h = 0;
  let bleed: Bleed = { l: 0, t: 0, r: 0, b: 0 };
  let pose = LANDSCAPE;
  let dist = 640;
  const S = {
    pa: 0, paT: 0, pe: 0, peT: 0, // the grab (hands.ts), set as it comes
    sa: 0, saT: 0, // scroll (phones), λ 10
    am: 1, aa: 0, ae: 0, // arrival (carry.ts's plain settle, by its q)
    k: 0, tx: 0, tz: 0, // a spot check: its weight and the look-at point (tile units), λ 6
  };
  // the check's pose (layout): distance, elevation, view offset (box px)
  const chk = { d: 64, el: 52, ox: 0, oy: 0 };
  let sp: Spot | null = null;
  let u = 1; // tile units per metre (sidewalk.json proj)
  let cx = 0;
  let cy = 0;
  const dummy = new Object3D();
  const col = new Color();
  const BASE = SLAB_D;

  function build(d: Data) {
    data = d;
    const f = d.frame;
    frameW = f.w;
    frameH = f.h;
    cx = f.x + f.w / 2;
    cy = f.y + f.h / 2;
    // the build script's projection: s units a degree; geo.js's earth radius
    u = d.proj.s / ((6371008.8 * Math.PI) / 180);

    // the tile: the frame cut out of the city, its top water with a pale rim
    const slabGeo = own(new BoxGeometry(f.w, SLAB_D, f.h));
    slabGeo.translate(0, SLAB_D / 2, 0);
    const slab = new Mesh(slabGeo, own(new MeshLambertMaterial({ color: new Color(EDGE), toneMapped: false })));
    slab.receiveShadow = true;
    world.add(slab);
    const top = new Mesh(
      own(new PlaneGeometry(f.w - RIM * 2, f.h - RIM * 2)),
      own(new MeshLambertMaterial({ color: new Color(WATER), toneMapped: false })),
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = SLAB_D + 0.3;
    top.receiveShadow = true;
    world.add(top);

    // land: every borough subpath inside the frame, extruded a little; one
    // draw call, the caps and the sides colored per vertex
    const shapes: Vector2[][] = [];
    for (const path of d.boroughs)
      for (const sp of parse(path)) {
        if (sp.length < 3) continue;
        const cp = clip(sp, f.x, f.y, f.x + f.w, f.y + f.h);
        if (cp.length < 3) continue;
        shapes.push(cp.map(([x, y]) => new Vector2(x - cx, -(y - cy))));
      }
    landShapes = shapes;
    const landGeo = own(extrude(shapes, LAND_D));
    landGeo.rotateX(-Math.PI / 2);
    landGeo.clearGroups();
    {
      const n = landGeo.attributes.normal;
      const c = new Float32Array(n.count * 3);
      const capC = new Color(LAND);
      const sideC = new Color(EDGE);
      for (let k = 0; k < n.count; k++) (n.getY(k) > 0.5 ? capC : sideC).toArray(c, k * 3);
      landGeo.setAttribute("color", new BufferAttribute(c, 3));
    }
    const land = new Mesh(landGeo, own(new MeshLambertMaterial({ vertexColors: true, toneMapped: false })));
    land.receiveShadow = true;
    land.position.y = BASE;
    world.add(land);

    // streets: one instanced box per segment inside the frame, all rows in one draw call
    const inFrame = (x: number, y: number) => x >= f.x + 1 && x <= f.x + f.w - 1 && y >= f.y + 1 && y <= f.y + f.h - 1;
    const out: Seg[] = [];
    d.rows.forEach((row, i) => {
      const r = row as typeof row & { d?: string; pt?: number[] };
      if (r.d) {
        for (const sp of parse(r.d))
          for (let k = 1; k < sp.length; k++) {
            const [x0, y0] = sp[k - 1];
            const [x1, y1] = sp[k];
            const dx = x1 - x0;
            const dz = y1 - y0;
            const L = Math.hypot(dx, dz);
            if (L < 0.05 || !inFrame((x0 + x1) / 2, (y0 + y1) / 2)) continue;
            out.push({ i, x: (x0 + x1) / 2 - cx, z: (y0 + y1) / 2 - cy, L: L + WIDTH * 0.9, a: Math.atan2(dz, dx), w: WIDTH });
          }
      } else if (r.pt && inFrame(r.pt[0], r.pt[1])) {
        // the 7 rows the list only places at one spot: a short pillar
        out.push({ i, x: r.pt[0] - cx, z: r.pt[1] - cy, L: WIDTH * 1.6, a: 0, w: WIDTH * 1.6 });
      }
    });
    segs = out;
    const box = own(new BoxGeometry(1, 1, 1));
    box.translate(0, 0.5, 0);
    inst = new InstancedMesh(box, own(new MeshLambertMaterial({ color: 0xffffff, toneMapped: false })), segs.length);
    own({ dispose: () => inst?.dispose() });
    inst.castShadow = true;
    inst.receiveShadow = true;
    world.add(inst);
    hCur = new Float32Array(d.rows.length).fill(FLAT);
    hTgt = new Float32Array(d.rows.length).fill(FLAT);
    if (st.length) setStatuses(st, true);
    else writeInstances(true);
    if (w > 1) layout(w, h, bleed);
  }

  function writeInstances(colors: boolean) {
    if (!inst) return;
    for (let k = 0; k < segs.length; k++) {
      const g = segs[k];
      dummy.position.set(g.x, BASE + LAND_D - 0.05, g.z);
      dummy.rotation.set(0, -g.a, 0);
      // narrower at street level (a check), so a block reads as a street
      dummy.scale.set(g.L, hCur[g.i], g.w * (1 - 0.6 * S.k));
      dummy.updateMatrix();
      inst.setMatrixAt(k, dummy.matrix);
      if (colors) paint(k, g.i);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (colors && inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    ctx.renderer.shadowMap.needsUpdate = true;
  }

  // A row's color: its status. (Hover is free, spec-final 3.2.8: the
  // pointer over a street names it in the readout and draws no frame.)
  function paint(k: number, i: number) {
    col.set(STATUS_COLOR[st[i]] ?? STATUS_COLOR.unknown);
    sp?.tint(i, col);
    inst!.setColorAt(k, col);
  }
  function repaint() {
    for (let k = 0; k < segs.length; k++) paint(k, segs[k].i);
    if (inst?.instanceColor) inst.instanceColor.needsUpdate = true;
  }

  function setStatuses(s: string[], snap: boolean) {
    st = s;
    if (!data) return;
    const tall = sp?.tall() ?? TALL;
    for (let i = 0; i < hTgt.length; i++) hTgt[i] = s[i] === "restricted_now" ? tall : FLAT;
    if (snap || ctx.reduced) hCur.set(hTgt);
    writeInstances(true);
    ctx.invalidate();
  }

  // ---- camera

  // the tile's 8 corners, walls standing, and its top edge, to keep out of the inset
  const pts: Vector3[] = [];
  const rim: Vector3[] = [];
  function corners() {
    pts.length = 0;
    rim.length = 0;
    for (const x of [-frameW / 2, frameW / 2])
      for (const z of [-frameH / 2, frameH / 2])
        for (const y of [0, BASE + LAND_D + TALL]) pts.push(world.localToWorld(new Vector3(x, y, z)));
    const y = BASE + LAND_D;
    for (let k = 0; k <= 12; k++) {
      const t = k / 12 - 0.5;
      rim.push(
        world.localToWorld(new Vector3(t * frameW, y, -frameH / 2)),
        world.localToWorld(new Vector3(t * frameW, y, frameH / 2)),
        world.localToWorld(new Vector3(-frameW / 2, y, t * frameH)),
        world.localToWorld(new Vector3(frameW / 2, y, t * frameH)),
      );
    }
  }

  const at = new Vector3();
  function place(az: number, el: number, d: number) {
    const a = D(az);
    const e = D(el);
    camera.position.set(d * Math.cos(e) * Math.sin(a), d * Math.sin(e), d * Math.cos(e) * Math.cos(a)).add(at);
    camera.lookAt(at);
    camera.updateMatrixWorld();
  }

  // the distance at which the tile's 8 corners, walls standing, sit inside
  // the frame, and none of the tile is under the inset
  const v = new Vector3();
  // The tile's centre need not be the box's: with the inset in one corner,
  // the tile slides away from it and grows. The fit tries the view a little
  // off centre each way (a view offset, in box px) and keeps the one that
  // lets the camera come nearest.
  let offX = 0;
  let offY = 0;
  function fitAt(ox: number, oy: number): number {
    if (ox || oy) camera.setViewOffset(w, h, ox, oy, w, h);
    else camera.clearViewOffset();
    let lo = 200;
    let hi = 6000;
    for (let it = 0; it < 30; it++) {
      const d = (lo + hi) / 2;
      place(pose.az, pose.el, d);
      const ok =
        pts.every((p) => {
          v.copy(p).project(camera);
          return Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.93;
        }) && clearOf(camera, w, h, [pts, rim], bleed.keep, 8);
      if (ok) hi = d;
      else lo = d;
    }
    return hi;
  }
  function fit() {
    world.updateMatrixWorld(true);
    corners();
    let best = Infinity;
    offX = offY = 0;
    for (let i = -4; i <= 4; i++)
      for (let j = -3; j <= 3; j++) {
        const ox = i * 0.05 * w;
        const oy = j * 0.05 * h;
        const d = fitAt(ox, oy);
        // nearer wins; a tie goes to the more central view
        if (d < best - 0.5 || (Math.abs(d - best) <= 0.5 && Math.hypot(i, j) < Math.hypot(offX / w / 0.05, offY / h / 0.05))) {
          best = d;
          offX = ox;
          offY = oy;
        }
      }
    camera.clearViewOffset();
    dist = best;
    const fog = scene.fog as Fog;
    fog.near = dist * 0.95;
    fog.far = dist * 1.7;
  }

  function layout(nw: number, nh: number, b: Bleed) {
    if (nw < 2 || nh < 2) return;
    w = nw;
    h = nh;
    bleed = b;
    camera.aspect = w / h;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    pose = w / h >= 0.9 ? LANDSCAPE : PORTRAIT;
    at.set(0, 0, 0);
    fit();
    // The check's pose (spec-sidewalk 3.3): the 120 m ring 42% of the room
    // beside the card (desktop: the box less the card's 360 + 48) or of a
    // phone's box, at the city's fov of 26; the spot in the middle of that
    // room (desktop), or at 42% down a phone's box.
    const desk = w / h >= 0.9 && w >= 600;
    chk.d = (240 * u * h) / (0.42 * Math.min(desk ? w - 408 : w, h) * 2 * Math.tan(D(13)));
    chk.el = desk ? 52 : 58;
    chk.ox = desk ? 204 : 0;
    chk.oy = desk ? 0 : 0.08 * h;
    if (b.l || b.t || b.r || b.b || offX || offY)
      camera.setViewOffset(w, h, offX - b.l, offY - b.t, w + b.l + b.r, h + b.t + b.b);
    apply();
    ctx.renderer.shadowMap.needsUpdate = true;
  }

  let wasK = 0;
  function apply() {
    const k = S.k;
    // the distance glides on a log scale, so the dive reads as one move
    const d = k ? dist * (chk.d / dist) ** k : dist;
    if (k || wasK) {
      // near, far and the fog follow the distance; the view offset slides
      // from the fit's to the check's
      const fog = scene.fog as Fog;
      fog.near = d * 0.95;
      fog.far = d * 1.7;
      camera.near = k ? d * 0.234 : 150;
      camera.far = k ? d * 9.4 : 6000;
      const ox = offX + (chk.ox - offX) * k;
      const oy = offY + (chk.oy - offY) * k;
      if (bleed.l || bleed.t || bleed.r || bleed.b || ox || oy)
        camera.setViewOffset(w, h, ox - bleed.l, oy - bleed.t, w + bleed.l + bleed.r, h + bleed.t + bleed.b);
      else camera.clearViewOffset();
    }
    wasK = k;
    world.localToWorld(at.set(S.tx, (BASE + LAND_D) * k, S.tz));
    // the grab's and the scroll's turns shrink while an answer shows (the
    // grab's to 4 and 2 degrees at most, spec-sidewalk 1.4; the scroll to 30%)
    place(
      pose.az + S.pa * (1 - (1 - 4 / 35) * k) + S.sa * (1 - 0.7 * k) + S.aa,
      pose.el + (chk.el - pose.el) * k + S.pe * (1 - (1 - 2 / 24) * k) + S.ae,
      d * S.am,
    );
    sp?.place();
  }

  let painted = false;
  function update(dt: number): boolean {
    let moving = false;
    const go = (key: keyof typeof S, tgt: number, lambda: number, eps = 0.01) => {
      const x = S[key];
      if (Math.abs(x - tgt) < eps) {
        S[key] = tgt;
        return;
      }
      S[key] = damp(x, tgt, lambda, dt);
      moving = true;
    };
    go("pa", S.paT, 6);
    go("pe", S.peT, 6);
    go("sa", S.saT, 10);
    if (arr.update(dt)) moving = true;
    const q = arr.q();
    S.am = 1 + 0.1 * q;
    S.aa = 5 * q;
    S.ae = 3 * q;
    // the dive: λ 6, or a cut under reduced motion
    const aim = sp?.aim;
    const lam = ctx.reduced ? Infinity : 6;
    go("k", aim?.on ? 1 : 0, lam, 1e-3);
    go("tx", aim?.on ? aim.x : 0, lam);
    go("tz", aim?.on ? aim.z : 0, lam);
    if (sp?.update(dt)) moving = true;
    const pnt = sp?.painting() ?? false;
    if (pnt || painted) repaint();
    painted = pnt;
    // heights: λ 12, about 280 ms
    let grew = false;
    for (let i = 0; i < hCur.length; i++) {
      const d = hTgt[i] - hCur[i];
      if (Math.abs(d) > 0.01) {
        hCur[i] = damp(hCur[i], hTgt[i], 12, dt);
        grew = true;
      } else hCur[i] = hTgt[i];
    }
    if (grew || S.k !== wasK) {
      writeInstances(false);
      moving = true;
    }
    apply();
    return moving;
  }

  // ---- hover: which row is under the pointer (box px), at most once a frame
  // what InstancedMesh.raycast reads of a Raycaster (ray, near, far): three's
  // Raycaster class itself costs the engine chunk more than these lines
  const ray = { ray: new Ray(), near: 0, far: Infinity } as unknown as Parameters<InstancedMesh["raycast"]>[0];
  const ndc = new Vector3();
  const hits: Intersection[] = [];
  // a cart's pin is -2 - its index
  function hover(x: number, y: number): number {
    const k = sp && x >= 0 ? sp.pinAt(x, y) : -1;
    return k >= 0 ? -2 - k : rowAt(x, y);
  }
  // the ray through box px (x, y), as Raycaster.setFromCamera does for a
  // perspective camera
  function cast(x: number, y: number) {
    const W = w + bleed.l + bleed.r;
    const H = h + bleed.t + bleed.b;
    ndc.set(((x + bleed.l) / W) * 2 - 1, -(((y + bleed.t) / H) * 2 - 1), 0.5);
    const r = ray.ray;
    r.origin.setFromMatrixPosition(camera.matrixWorld);
    r.direction.copy(ndc.unproject(camera)).sub(r.origin).normalize();
    return r;
  }
  /** Box px to map units on the land's top, or null off the tile. */
  function pick(x: number, y: number) {
    if (!data || w < 2) return null;
    const r = cast(x, y);
    const t = (BASE + LAND_D - r.origin.y) / r.direction.y;
    if (!(t > 0)) return null;
    world.worldToLocal(r.at(t, v));
    const p = { x: v.x + cx, y: v.z + cy };
    const f = data.frame;
    if (!(p.x >= f.x && p.x <= f.x + f.w && p.y >= f.y && p.y <= f.y + f.h)) return null;
    // only on land: a tap on the water does nothing (round-5 review S2: it
    // dove to a blank plane), as each shape is drawn, a solid of its own
    const qx = p.x - cx;
    const qy = -(p.y - cy);
    return landShapes.some((s) => {
      let inside = false;
      for (let a = 0, b = s.length - 1; a < s.length; b = a++)
        if (s[a].y > qy !== s[b].y > qy && qx < ((s[b].x - s[a].x) * (qy - s[a].y)) / (s[b].y - s[a].y) + s[a].x)
          inside = !inside;
      return inside;
    })
      ? p
      : null;
  }
  function rowAt(x: number, y: number): number {
    if (!inst || w < 2 || x < 0 || y < 0) return -1;
    cast(x, y);
    hits.length = 0;
    inst.raycast(ray, hits);
    const hit = hits.sort((a, b) => a.distance - b.distance)[0];
    return hit?.instanceId !== undefined ? segs[hit.instanceId].i : -1;
  }

  // where a point lands in box px (the pins' tap rects)
  const pv = new Vector3();
  const px = (p: Vector3) => {
    pv.copy(p).project(camera);
    return {
      x: ((pv.x + 1) / 2) * (w + bleed.l + bleed.r) - bleed.l,
      y: ((1 - pv.y) / 2) * (h + bleed.t + bleed.b) - bleed.t,
    };
  };

  const arr = arrival(null);

  let readyP: Promise<void> | null = null;
  function ready() {
    readyP ??= Promise.all([import("../_data/sidewalk.json"), import("./spot")]).then(([m, s]) => {
      const d = (m.default ?? m) as Data;
      build(d);
      sp = s.createSpot(kit, {
        ctx,
        world,
        camera,
        carts: d.vendors.map((x) => x.pt),
        cx,
        cy,
        top: BASE + LAND_D,
        u,
        px,
        H: () => h + bleed.t + bleed.b,
      });
      apply();
      ctx.invalidate();
    });
    return readyP;
  }

  return {
    id: "sidewalk",
    scene,
    camera,
    ready,
    layout,
    // the grab (hands.ts): n = 1 turns the tile 35 degrees round, and tips
    // it between 20 and 55 degrees of elevation (desktop's 44: 24 down, 11
    // up; the portrait pose only turns, as a phone drags sideways). Set,
    // not sprung: the hand is the spring.
    point(nx, ny) {
      if (ctx.reduced) return;
      const x = nx ?? 0;
      const y = ny ?? 0;
      const pe = y * (y > 0 ? Math.max(0, 55 - pose.el) : Math.max(0, pose.el - 20));
      if (S.paT === x * 35 && S.peT === pe) return;
      S.pa = S.paT = x * 35;
      S.pe = S.peT = pe;
      ctx.invalidate();
    },
    scroll(p) {
      if (ctx.reduced) return;
      S.saT = MathUtils.lerp(-8, 8, p);
      ctx.invalidate();
    },
    step() {},
    statuses: setStatuses,
    hover,
    readout(i) {
      // a cart: its name and what it is (the app's seed calls them invented)
      if (i <= -2) {
        const c = data?.vendors[-2 - i];
        return c ? `${c.name}${cfg.labels.cart ?? ""}`.toLowerCase().replace(/'/g, "’") : null;
      }
      const r = data?.rows[i];
      if (!r) return null;
      const label = cfg.labels[st[i]] ?? "";
      // the city's pdf capitalizes its street names; the page's voice is lowercase
      return `${r.street}, ${r.from} to ${r.to}. ${label}.`.toLowerCase();
    },
    arrive() {
      if (ctx.reduced) return;
      arr.start();
      ctx.invalidate();
    },
    update,
    frame(): FrameInfo {
      const state = sp?.state();
      return { id: "sidewalk", pins: {}, hit: null, taps: sp?.taps(), state: state === "off" ? undefined : state };
    },
    pick,
    spot(s) {
      return ready().then(() => {
        const p = sp!.show(s);
        // the walls sink to street height, or stand again
        setStatuses(st, false);
        return p;
      });
    },
    showing: () => [],
    dispose() {
      sp?.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

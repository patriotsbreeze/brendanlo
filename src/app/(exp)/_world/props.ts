import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  TorusGeometry,
  Vector2,
  Vector3,
  type Material,
  type Texture,
} from "three";
import { COURT, HEALTHAR } from "../exp/_data/facts";
import * as kit from "../exp/_gl/kit";
import { makeManikin } from "../exp/_gl/manikin";
import { BONES, makePlayer } from "../exp/_gl/player";
import mounds from "../exp/_data/mounds.json";
import { PLATE_VB } from "../exp/_lib/plate";

/* The things his projects point at, as models: vizweight's plate, healthar's
 * manikin, pickle-ai's court, a skip of scrap for resource. /exp1 and /exp2
 * both use them (the city is city.ts). Each is built in metres, standing on
 * y = 0, and comes in two parts:
 *
 * - group: the thing itself, as anyone would see it;
 * - app: only what the app draws on it (depth dots, pose joints, the chest
 *   ring, a map pin). /exp1 brings it in as you scroll; /exp2 shows it
 *   only through the phone.
 *
 * The court is to scale (facts.ts COURT). The manikin and the players are
 * /exp's stand-ins. The plate's food sits where vizweight's own hand-measured
 * mounds put it (_data/mounds.json); its width and the skip are drawn, not
 * measured, and the page says so. */

/** Overlay marks are unlit, so they read the same on every ground. */
export const APP_LAYER = 1;

export type Prop = {
  group: Group;
  app: Group;
  /** 0..1: how much of the app's marks are drawn. */
  reveal(q: number): void;
  dispose(): void;
};

export const HUE = {
  viz: "#f29900",
  pickle: "#2d6a4f",
  slab: "#1e4235",
  city: "#17241e",
  land: "#e2ebe3",
  edge: "#c3d2c6",
  har: "#3a3a3c",
  res: "#96616b",
  scan: "#0a6cff",
  cyan: "#3cd3fe",
  red: "#c0271c",
} as const;

export function bin() {
  const owned: { dispose(): void }[] = [];
  return {
    own<T extends { dispose(): void }>(x: T): T {
      owned.push(x);
      return x;
    },
    dispose: () => owned.forEach((o) => o.dispose()),
  };
}

export const lit = (c: string | number) => new MeshLambertMaterial({ color: new Color(c) });
export const flatInk = (c: string | number, o: Partial<MeshBasicMaterial> = {}) => {
  const m = new MeshBasicMaterial({ color: new Color(c), toneMapped: false });
  Object.assign(m, o);
  return m;
};

export function shadows(o: Object3D, cast = true, receive = true) {
  o.traverse((x) => {
    x.castShadow = cast;
    x.receiveShadow = receive;
  });
  return o;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0..1 over [a, b] of q, eased. */
export const span = (q: number, a: number, b: number) => {
  const t = clamp((q - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function tint(g: BufferGeometry, f: (p: Vector3, out: Color) => void) {
  const p = g.getAttribute("position");
  const c = new Float32Array(p.count * 3);
  const v = new Vector3();
  const col = new Color();
  for (let i = 0; i < p.count; i++) {
    f(v.fromBufferAttribute(p, i), col);
    col.toArray(c, i * 3);
  }
  g.setAttribute("color", new BufferAttribute(c, 3));
  return g;
}

/** Marks that show one after another as q runs 0 to 1, each at its own `at`. */
function dots(at: { p: Vector3; at: number }[], r: number, mat: Material, detail = 1) {
  const mesh = new InstancedMesh(new IcosahedronGeometry(r, detail), mat, at.length);
  mesh.frustumCulled = false;
  const m = new Matrix4();
  const one = new Quaternion();
  const s = new Vector3();
  let was = -1;
  const set = (q: number) => {
    if (q === was) return;
    was = q;
    at.forEach((d, i) => {
      const k = clamp((q - d.at) / 0.06);
      mesh.setMatrixAt(i, m.compose(d.p, one, s.setScalar(Math.max(1e-5, k * (1 + 0.8 * Math.sin(k * Math.PI))))));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  set(0);
  return { mesh, set };
}

// ---------------------------------------------------------------- vizweight

export const PLATE_R = 0.135;

export function makePlate(env: Texture): Prop & { scanLine: Mesh } {
  const { own, dispose } = bin();
  const group = new Group();
  const app = new Group();
  const at = (x: number, y: number) =>
    new Vector3(((x - PLATE_VB.cx) / PLATE_VB.r) * PLATE_R, 0, ((y - PLATE_VB.cy) / PLATE_VB.r) * PLATE_R);

  // the plate: a foot, a flat well and a raised rim
  const R = PLATE_R;
  const profile = [
    [0, 0.002], [0.58, 0.002], [0.6, 0], [0.64, 0.002], [0.98, 0.016], [1, 0.0185], [0.985, 0.0195],
    [0.7, 0.0085], [0.62, 0.006], [0, 0.0055],
  ].map(([r, y]) => new Vector2(r * R, y));
  const glaze = own(new MeshLambertMaterial({ color: "#f6f4ee", side: DoubleSide }));
  group.add(new Mesh(own(new LatheGeometry(profile, 96)), glaze));
  // the photo's plate has a dotted blue band on its rim
  const bandMat = own(flatInk("#46546c"));
  const band = new InstancedMesh(own(new BoxGeometry(0.0052, 0.0004, 0.0017)), bandMat, 3 * 64);
  {
    const o = new Object3D();
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 64; i++) {
        const a = ((i + k * 0.5) / 64) * Math.PI * 2;
        const r = R * (0.77 + k * 0.066);
        o.position.set(Math.cos(a) * r, 0.0114 + k * 0.0021, Math.sin(a) * r);
        o.rotation.set(0, -a + Math.PI / 2, 0);
        o.updateMatrix();
        band.setMatrixAt(k * 64 + i, o.matrix);
      }
  }
  own({ dispose: () => band.dispose() });
  group.add(band);

  // the apple, on mound 0
  const A = mounds.mounds[0];
  const ar = (((A.rx + A.ry) / 2 / PLATE_VB.r) * R) * 0.98;
  const apple = new Group();
  const appleR = (t: number) => {
    // t from the bottom dimple (0) to the top one (1): radius and height
    const a = t * Math.PI;
    const r = Math.sin(a) * (1 + 0.09 * Math.sin(a) + 0.05 * Math.cos(a) * -1);
    const y = -Math.cos(a) * 0.88 + (t > 0.8 ? -0.2 * ((t - 0.8) / 0.2) ** 2 : 0) + (t < 0.14 ? ((0.14 - t) / 0.14) ** 2 * 0.12 : 0);
    return new Vector2(Math.max(0, r) * ar, y * ar);
  };
  const skinGeo = own(new LatheGeometry(Array.from({ length: 41 }, (_, i) => appleR(i / 40)), 56));
  const red = new Color("#a51c22");
  const blush = new Color("#d4553a");
  const straw = new Color("#dcae5c");
  tint(skinGeo, (p, c) => {
    const a = Math.atan2(p.z, p.x);
    const up = p.y / ar;
    const streak = 0.5 + 0.5 * Math.sin(a * 23 + Math.sin(a * 7) * 2);
    c.copy(red).lerp(blush, 0.55 * streak * clamp(0.35 + up * 0.6) + 0.18 * (0.5 + 0.5 * Math.sin(a + 1)));
    const pit = Math.hypot(p.x, p.z) / ar;
    if (up > 0.3) c.lerp(straw, clamp(1 - pit / 0.34) * 0.85);
  });
  const skin = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, envMap: env, envMapIntensity: 0.4 }));
  apple.add(new Mesh(skinGeo, skin));
  const stem = new Mesh(own(new CylinderGeometry(0.0013, 0.0009, 0.019, 8)), own(lit("#4d3322")));
  stem.position.set(0.0015, ar * 0.78, 0);
  stem.rotation.z = -0.28;
  apple.add(stem);
  const foot = at(A.x, A.y);
  apple.position.set(foot.x, 0.006 + ar * 0.8, foot.z);
  apple.rotation.set(0.2, 0.6, -0.16);
  group.add(apple);

  // the banana, along mounds 1 to 6, swept as a rounded pentagon
  const mids = mounds.mounds.slice(1).map((m) => at(m.x, m.y));
  const way = [
    mids[0].clone().addScaledVector(mids[1].clone().sub(mids[0]), -0.62),
    ...mids,
    mids[5].clone().addScaledVector(mids[5].clone().sub(mids[4]), 0.62),
  ];
  const along = (t: number, out = new Vector3()) => {
    // Catmull-Rom by hand: way is short, and three's curves aren't in the kit
    const f = clamp(t) * (way.length - 1);
    const i = Math.min(way.length - 2, Math.floor(f));
    const u = f - i;
    const p = (k: number) => way[Math.min(way.length - 1, Math.max(0, k))];
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const w = (x: "x" | "z") =>
      0.5 * (2 * b[x] + (c[x] - a[x]) * u + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * u * u + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * u ** 3);
    return out.set(w("x"), 0, w("z"));
  };
  const NB = 64;
  const NA = 20;
  const br = 0.0172;
  const girth = (t: number) => {
    const body = Math.min(1, Math.sin(Math.PI * clamp(0.1 + t * 0.84)) * 1.45) ** 0.62;
    const neck = t < 0.12 ? 0.3 + 0.7 * span(t, 0.03, 0.14) : 1;
    const tip = t > 0.93 ? 1 - 0.62 * span(t, 0.93, 1) : 1;
    return br * body * neck * tip;
  };
  const surf = (t: number, a: number, out: Vector3) => {
    const c = along(t, new Vector3());
    const e = along(Math.min(1, t + 0.01), new Vector3()).sub(along(Math.max(0, t - 0.01), new Vector3())).normalize();
    const side = new Vector3(-e.z, 0, e.x);
    const g = girth(t) * (1 + 0.055 * Math.cos(5 * a + 0.4));
    const lift = 0.0066 + br * 0.94 + 0.012 * (2 * Math.abs(t - 0.52)) ** 2.4;
    return out
      .copy(c)
      .addScaledVector(side, Math.cos(a) * g)
      .setY(lift + Math.sin(a) * g);
  };
  const bg = new BufferGeometry();
  {
    const pos: number[] = [];
    const idx: number[] = [];
    const col: number[] = [];
    const v = new Vector3();
    const c = new Color();
    const yellow = new Color("#edc02f");
    const deep = new Color("#d39c1c");
    const green = new Color("#9da43a");
    const dark = new Color("#3a2a17");
    for (let i = 0; i <= NB; i++)
      for (let j = 0; j <= NA; j++) {
        const t = i / NB;
        const a = (j / NA) * Math.PI * 2;
        surf(t, a, v);
        pos.push(v.x, v.y, v.z);
        const ridge = 0.5 + 0.5 * Math.cos(5 * a + 0.4);
        c.copy(yellow).lerp(deep, 0.35 * (1 - ridge));
        if (t < 0.2) c.lerp(green, 0.75 * (1 - span(t, 0.05, 0.2)));
        if (t < 0.035 || t > 0.965) c.copy(dark);
        // a few freckles, always the same ones
        const n = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
        if (n - Math.floor(n) > 0.975 && t > 0.2) c.lerp(dark, 0.45);
        col.push(c.r, c.g, c.b);
        if (i < NB && j < NA) {
          const k = i * (NA + 1) + j;
          idx.push(k, k + 1, k + NA + 1, k + 1, k + NA + 2, k + NA + 1);
        }
      }
    // the two ends, closed
    for (const e of [0, NB]) {
      const m = pos.length / 3;
      along(e / NB, v).setY(surf(e / NB, 0, new Vector3()).y);
      pos.push(v.x, v.y, v.z);
      col.push(dark.r, dark.g, dark.b);
      for (let j = 0; j < NA; j++) {
        const k = e * (NA + 1) + j;
        idx.push(...(e ? [m, k, k + 1] : [m, k + 1, k]));
      }
    }
    bg.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    bg.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
    bg.setIndex(idx);
    bg.computeVertexNormals();
  }
  own(bg);
  group.add(new Mesh(bg, own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMap: env, envMapIntensity: 0.25, side: DoubleSide }))));
  shadows(group);
  band.castShadow = false;

  // the depth dots, on the food itself. Each waits for the scan line, which
  // crosses the plate left to right.
  const pts: { p: Vector3; at: number }[] = [];
  const when = (p: Vector3) => 0.06 + 0.8 * clamp((p.x + R) / (2 * R));
  apple.updateMatrixWorld(true);
  const ringsA = 15;
  for (let i = 0; i <= ringsA; i++) {
    const q = appleR(0.34 + (0.6 * i) / ringsA);
    const n = Math.max(1, Math.round((q.x * 2 * Math.PI) / 0.0068));
    for (let j = 0; j < n; j++) {
      const a = ((j + (i % 2) * 0.5) / n) * Math.PI * 2;
      const p = new Vector3(Math.cos(a) * q.x * 1.015, q.y * 1.015, Math.sin(a) * q.x * 1.015).applyMatrix4(apple.matrix);
      pts.push({ p, at: when(p) });
    }
  }
  for (let i = 1; i < 34; i++)
    for (let j = 0; j <= 7; j++) {
      const p = surf(0.05 + (0.9 * i) / 34, (-0.04 + 1.08 * (j / 7)) * Math.PI, new Vector3());
      p.y += 0.0006;
      pts.push({ p, at: when(p) });
    }
  const blue = own(flatInk(HUE.scan));
  const field = dots(pts, 0.00125, blue);
  own(field.mesh.geometry);
  own({ dispose: () => field.mesh.dispose() });
  app.add(field.mesh);
  const scanLine = new Mesh(own(new BoxGeometry(0.0016, 0.0016, R * 2.3)), blue);
  scanLine.visible = false;
  app.add(scanLine);

  return {
    group,
    app,
    scanLine,
    reveal(q) {
      field.set(q);
      const x = (q - 0.06) / 0.8;
      scanLine.visible = q > 0.02 && q < 0.9;
      scanLine.position.set(-R + 2 * R * x, 0.03, 0);
    },
    dispose,
  };
}

// ----------------------------------------------------------------- healthar

export function makeBody(): Prop & { press(p: number): void; chest: Vector3; beat(k: number): void } {
  const { own, dispose } = bin();
  const group = new Group();
  const app = new Group();
  const man = makeManikin(kit, 1, HEALTHAR.along, HEALTHAR.radius);
  own(man.geometry);
  const mat = own(new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const u = man.press(mat, HEALTHAR.depthCm / 100);
  const body = new Mesh(man.geometry, mat);
  body.castShadow = true;
  group.add(body);

  // ARPainter's four joints, the line down the torso, TorsoMap's ring
  const lift = (p: Vector3) => p.clone().setY(p.y + 0.09);
  const kp = man.keypoints.map(lift);
  const blue = own(flatInk(HUE.scan));
  const joints = dots(kp.map((p, i) => ({ p, at: 0.12 + i * 0.09 })), 0.02, blue, 2);
  own(joints.mesh.geometry);
  own({ dispose: () => joints.mesh.dispose() });
  const sh = kp[0].clone().lerp(kp[1], 0.5);
  const hp = kp[2].clone().lerp(kp[3], 0.5);
  sh.y = hp.y = 0.25;
  const len = sh.distanceTo(hp);
  const spine = new Mesh(own(new BoxGeometry(1, 0.004, 0.008)), blue);
  const cyan = own(flatInk(HUE.cyan));
  const ring = new Mesh(own(kit.flat(kit.circle(man.ringR, 64), [kit.circle(man.ringR * 0.86, 64)])), cyan);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(man.chest).setY(man.chest.y + 0.03);
  const pulse = new Mesh(ring.geometry, own(flatInk(HUE.cyan, { transparent: true, opacity: 0 })));
  pulse.rotation.copy(ring.rotation);
  pulse.position.copy(ring.position);
  app.add(joints.mesh, spine, ring, pulse);
  let q0 = 0;
  const reveal = (q: number) => {
    q0 = q;
    joints.set(q);
    const l = span(q, 0.5, 0.7);
    spine.visible = l > 0.01;
    spine.scale.x = Math.max(1e-3, len * l);
    spine.position.copy(sh).lerp(hp, l / 2);
    const r = span(q, 0.68, 0.86);
    ring.visible = r > 0.01;
    ring.scale.setScalar(Math.max(1e-3, r));
  };
  reveal(0);
  pulse.visible = false;
  return {
    group,
    app,
    chest: man.chest.clone(),
    reveal,
    press(p) {
      u.value = p;
      ring.position.y = man.chest.y + 0.03 - p * (HEALTHAR.depthCm / 100);
    },
    beat(k) {
      pulse.visible = k > 0 && k < 1 && q0 > 0.86;
      pulse.scale.setScalar(1 + k * 0.9);
      (pulse.material as MeshBasicMaterial).opacity = (1 - k) * 0.7;
    },
    dispose,
  };
}

// ---------------------------------------------------------------- pickle-ai

const FT = 0.3048;
export const COURT_M = { l: COURT.lengthFt * FT, w: COURT.widthFt * FT };

export function makeCourt(): Prop & { rally(t: number): void; players: Vector3[] } {
  const { own, dispose } = bin();
  const group = new Group();
  const app = new Group();
  const HX = COURT_M.l / 2;
  const HZ = COURT_M.w / 2;
  const K = COURT.kitchenFt * FT;
  const TOP = 0.04;
  const line = "#e8f4ec";

  const slab = new Mesh(own(new BoxGeometry(COURT_M.l + 3.2, TOP, COURT_M.w + 2.4)), own(lit(HUE.slab)));
  slab.position.y = TOP / 2;
  slab.receiveShadow = true;
  group.add(slab);
  // the kitchen, a shade lighter, as painted courts have it
  const kitchen = new Mesh(own(new PlaneGeometry(K * 2, COURT_M.w)), own(lit("#2f6d50")));
  kitchen.rotation.x = -Math.PI / 2;
  kitchen.position.y = TOP + 0.002;
  kitchen.receiveShadow = true;
  group.add(kitchen);
  const lw = (COURT.lineIn / 12) * FT * 1.5; // drawn half again as wide, to hold at a distance
  const quads: BufferGeometry[] = [];
  const quad = (x0: number, z0: number, x1: number, z1: number) => {
    const g = new PlaneGeometry(Math.abs(x1 - x0) + lw, Math.abs(z1 - z0) + lw);
    g.rotateX(-Math.PI / 2).translate((x0 + x1) / 2, TOP + 0.005, (z0 + z1) / 2);
    quads.push(g);
  };
  quad(-HX, -HZ, HX, -HZ);
  quad(-HX, HZ, HX, HZ);
  quad(-HX, -HZ, -HX, HZ);
  quad(HX, -HZ, HX, HZ);
  quad(-K, -HZ, -K, HZ);
  quad(K, -HZ, K, HZ);
  quad(-HX, 0, -K, 0);
  quad(K, 0, HX, 0);
  const lines = new Mesh(own(kit.merge(quads)), own(lit(line)));
  quads.forEach((g) => g.dispose());
  lines.receiveShadow = true;
  group.add(lines);

  // the net
  const NET = (COURT.netIn / 12) * FT;
  const POST = (COURT.postIn / 12) * FT;
  const tile = document.createElement("canvas");
  tile.width = tile.height = 32;
  const g2 = tile.getContext("2d")!;
  g2.fillStyle = "rgb(46 46 46)";
  g2.fillRect(0, 0, 32, 32);
  g2.fillStyle = "#fff";
  g2.fillRect(0, 0, 32, 3);
  g2.fillRect(0, 0, 3, 32);
  const tex = own(new CanvasTexture(tile));
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(90, 11);
  tex.anisotropy = 8;
  const net = new Mesh(
    own(new PlaneGeometry(COURT_M.w + 0.6, NET)),
    own(new MeshBasicMaterial({ color: "#0a0d10", alphaMap: tex, transparent: true, side: DoubleSide, depthWrite: false })),
  );
  net.rotation.y = Math.PI / 2;
  net.position.y = TOP + NET / 2;
  const tape = new Mesh(own(new BoxGeometry(0.05, 0.06, COURT_M.w + 0.6)), own(lit(line)));
  tape.position.y = TOP + NET;
  tape.castShadow = true;
  group.add(net, tape);
  for (const s of [-1, 1]) {
    const post = new Mesh(own(new CylinderGeometry(0.04, 0.04, POST, 14)), own(lit("#0a0d10")));
    post.position.set(0, TOP + POST / 2, s * (HZ + 0.3));
    post.castShadow = true;
    group.add(post);
  }

  // two stand-ins at their kitchen lines, facing each other
  const light = new Vector3(0.45, 0.85, 0.5);
  const figMat = own(new MeshBasicMaterial({ vertexColors: true }));
  const spots = [
    { x: -K - 0.55, z: 0.95, yaw: 0.16 },
    { x: K + 0.6, z: -0.75, yaw: Math.PI + 0.12 },
  ];
  const joint = own(flatInk("#8fe0b4"));
  const bone = own(flatInk("#ffffff"));
  const all: { p: Vector3; at: number }[] = [];
  const bones: { a: Vector3; b: Vector3; at: number }[] = [];
  const players: Vector3[] = [];
  spots.forEach((s, n) => {
    const p = makePlayer(kit, FT, new Color("#d9e2dc"), new Color("#0a0d10"), light.clone().applyAxisAngle(new Vector3(0, 1, 0), -s.yaw));
    own(p.geometry);
    const m = new Mesh(p.geometry, figMat);
    m.position.set(s.x, TOP, s.z);
    m.rotation.y = s.yaw;
    m.castShadow = true;
    m.updateMatrix();
    group.add(m);
    players.push(new Vector3(s.x, TOP, s.z));
    // the app grades one player, the one you tapped: the near one
    if (n) return;
    const j = p.joints.map((v) => v.clone().applyMatrix4(m.matrix));
    j.forEach((v, i) => all.push({ p: v, at: 0.1 + (i / j.length) * 0.4 }));
    BONES.forEach(([a, b], i) => bones.push({ a: j[a], b: j[b], at: 0.35 + (i / BONES.length) * 0.4 }));
  });
  const jd = dots(all, 0.052, joint, 2);
  own(jd.mesh.geometry);
  own({ dispose: () => jd.mesh.dispose() });
  jd.mesh.renderOrder = 6;
  joint.depthTest = bone.depthTest = false; // the pose is drawn over the picture
  joint.transparent = bone.transparent = true;
  const sticks = new InstancedMesh(own(new CylinderGeometry(0.02, 0.02, 1, 8)), bone, bones.length);
  own({ dispose: () => sticks.dispose() });
  sticks.renderOrder = 5;
  sticks.frustumCulled = false;
  app.add(sticks, jd.mesh);
  const setBones = (q: number) => {
    const m = new Matrix4();
    const r = new Quaternion();
    const up = new Vector3(0, 1, 0);
    bones.forEach((b, i) => {
      const k = span(q, b.at, b.at + 0.15);
      const d = b.b.clone().sub(b.a);
      const l = d.length();
      r.setFromUnitVectors(up, d.normalize());
      const mid = b.a.clone().addScaledVector(d, (l * k) / 2);
      sticks.setMatrixAt(i, m.compose(mid, r, new Vector3(1, Math.max(1e-4, l * k), 1)));
    });
    sticks.instanceMatrix.needsUpdate = true;
  };
  setBones(0);

  const ball = new Mesh(own(new IcosahedronGeometry(0.075, 2)), own(lit("#e6f04a"))); // twice a real ball, to be seen
  ball.castShadow = true;
  group.add(ball);
  const from = new Vector3(spots[0].x + 0.55, 1.15, spots[0].z + 0.1);
  const to = new Vector3(spots[1].x - 0.55, 1.15, spots[1].z - 0.1);
  const rally = (t: number) => {
    const n = Math.floor(t);
    const f = t - n;
    ball.position.copy(n % 2 ? to : from).lerp(n % 2 ? from : to, f);
    ball.position.y += 0.75 * 4 * f * (1 - f);
  };
  rally(0.36);
  return {
    group,
    app,
    players,
    rally,
    reveal(q) {
      jd.set(q);
      setBones(q);
    },
    dispose,
  };
}

// ----------------------------------------------------------------- resource

/** A skip of leftovers: boards, a monitor, pipe, a coil of cable. */
export function makeScrap(): Prop {
  const { own, dispose } = bin();
  const group = new Group();
  const app = new Group();
  const wall = own(lit(HUE.res));
  const dark = own(lit("#5d3a42"));
  const box = (w: number, h: number, d: number, m: Material, x: number, y: number, z: number, r: [number, number, number] = [0, 0, 0]) => {
    const b = new Mesh(own(new BoxGeometry(w, h, d)), m);
    b.position.set(x, y, z);
    b.rotation.set(...r);
    group.add(b);
    return b;
  };
  const W = 1.7;
  const D = 0.95;
  const H = 0.62;
  box(W, 0.05, D, dark, 0, 0.05, 0);
  box(W, H, 0.04, wall, 0, 0.05 + H / 2, D / 2);
  box(W, H, 0.04, wall, 0, 0.05 + H / 2, -D / 2);
  box(0.04, H, D, wall, -W / 2, 0.05 + H / 2, 0);
  box(0.04, H, D, wall, W / 2, 0.05 + H / 2, 0);
  box(W + 0.08, 0.05, 0.07, dark, 0, H + 0.06, D / 2);
  box(W + 0.08, 0.05, 0.07, dark, 0, H + 0.06, -D / 2);
  box(0.07, 0.05, D, dark, -W / 2, H + 0.06, 0);
  box(0.07, 0.05, D, dark, W / 2, H + 0.06, 0);
  for (const x of [-0.55, 0, 0.55]) box(0.05, H - 0.06, 0.03, dark, x, 0.05 + H / 2, D / 2 + 0.03);
  box(W - 0.08, 0.32, D - 0.08, own(lit("#3c2a2e")), 0, 0.24, 0);

  // the monitor, face up and out
  const shell = own(lit("#cfc8b8"));
  const mon = new Group();
  const tube = new Mesh(own(new BoxGeometry(0.5, 0.42, 0.14)), shell);
  const back = new Mesh(own(new CylinderGeometry(0.17, 0.29, 0.26, 4, 1)), shell);
  back.rotation.set(-Math.PI / 2, Math.PI / 4, 0);
  back.position.z = -0.19;
  const glass = new Mesh(own(new BoxGeometry(0.4, 0.31, 0.02)), own(lit("#26332f")));
  glass.position.z = 0.068;
  mon.add(tube, back, glass);
  mon.position.set(-0.42, 0.68, 0.05);
  mon.rotation.set(-0.62, 0.32, 0.14);
  group.add(mon);

  // circuit boards
  const pcb = own(lit("#1f7a4d"));
  const chip = own(lit("#17191b"));
  const gold = own(lit("#d8ac3f"));
  const board = (x: number, y: number, z: number, r: [number, number, number], s = 1) => {
    const b = new Group();
    const base = new Mesh(own(new BoxGeometry(0.36 * s, 0.012, 0.25 * s)), pcb);
    b.add(base);
    for (const [cx, cz, cw, cd] of [
      [-0.08, -0.04, 0.09, 0.09],
      [0.07, 0.05, 0.11, 0.035],
      [0.07, -0.02, 0.11, 0.035],
      [-0.1, 0.075, 0.05, 0.04],
    ]) {
      const c = new Mesh(own(new BoxGeometry(cw * s, 0.02, cd * s)), chip);
      c.position.set(cx * s, 0.014, cz * s);
      b.add(c);
    }
    const edge = new Mesh(own(new BoxGeometry(0.24 * s, 0.014, 0.015 * s)), gold);
    edge.position.set(0, 0.001, 0.12 * s);
    b.add(edge);
    b.position.set(x, y, z);
    b.rotation.set(...r);
    group.add(b);
  };
  board(0.16, 0.62, 0.2, [0.5, 0.3, 0.12]);
  board(0.52, 0.6, -0.12, [0.16, -0.6, -0.3], 0.9);
  board(0.02, 0.55, -0.22, [-0.3, 0.9, 0.2], 1.1);

  // pipe, timber, a coil
  const metal = own(lit("#aeb6ba"));
  for (const [x, z, a, l] of [
    [0.3, -0.05, 0.9, 1.15],
    [0.42, 0.02, 1.02, 0.95],
  ]) {
    const p = new Mesh(own(new CylinderGeometry(0.028, 0.028, l, 16, 1, true)), own(new MeshLambertMaterial({ color: "#aeb6ba", side: DoubleSide })));
    p.position.set(x, 0.72, z);
    p.rotation.set(0.25, 0, -a);
    group.add(p);
  }
  box(0.9, 0.035, 0.09, own(lit("#c79a5b")), 0.1, 0.72, -0.33, [0.1, 0.12, 0.24]);
  const cable = own(lit("#e2632d"));
  for (let i = 0; i < 4; i++) {
    const c = new Mesh(own(new TorusGeometry(0.115 - i * 0.006, 0.013, 8, 32)), cable);
    c.position.set(0.56, 0.62 + i * 0.022, 0.24);
    c.rotation.set(-Math.PI / 2 + 0.25, i * 0.08, 0);
    group.add(c);
  }
  const knob = new Mesh(own(new CylinderGeometry(0.055, 0.055, 0.16, 20)), metal);
  knob.position.set(-0.08, 0.63, 0.3);
  knob.rotation.set(1.2, 0, 0.5);
  group.add(knob);
  shadows(group);

  // the app's map pin (its green), dropped on the skip
  const pin = new Group();
  const green = own(flatInk("#15a05a"));
  const head = new Mesh(own(new IcosahedronGeometry(0.14, 4)), green);
  const tip = new Mesh(own(new CylinderGeometry(0.122, 0.004, 0.24, 28, 1, true)), green);
  tip.position.y = -0.175;
  const eye = new Mesh(own(new IcosahedronGeometry(0.06, 3)), own(flatInk("#ffffff")));
  eye.position.set(0, 0.03, 0.095);
  pin.add(head, tip, eye);
  app.add(pin);
  const reveal = (q: number) => {
    const k = span(q, 0.15, 0.6);
    pin.visible = k > 0.01;
    pin.position.set(0.02, 1.2 + (1 - k) * 0.7, 0.02);
    pin.scale.setScalar(Math.max(1e-3, Math.min(1, k * 1.6)));
  };
  reveal(0);
  return { group, app, reveal, dispose };
}

// ------------------------------------------------------------------ the cart

/** One of sidewalk's made-up sample carts. */
export function makeCart(): Prop {
  const { own, dispose } = bin();
  const group = new Group();
  const app = new Group();
  const steel = own(lit("#d5dcd8"));
  const body = new Mesh(own(new BoxGeometry(1.9, 0.85, 0.9)), steel);
  body.position.y = 0.78;
  const stripe = new Mesh(own(new BoxGeometry(1.92, 0.24, 0.92)), own(lit(HUE.red)));
  stripe.position.y = 0.96;
  const pole = new Mesh(own(new CylinderGeometry(0.025, 0.025, 1.3, 8)), steel);
  pole.position.y = 1.8;
  group.add(body, stripe, pole);
  const wheel = own(new CylinderGeometry(0.26, 0.26, 0.08, 24));
  const tyre = own(lit("#22282a"));
  for (const x of [-0.6, 0.6])
    for (const z of [-0.45, 0.45]) {
      const w = new Mesh(wheel, tyre);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.26, z);
      group.add(w);
    }
  // the umbrella: eight panels, two colors
  const n = 8;
  const top = new Vector3(0, 2.75, 0);
  for (const odd of [0, 1]) {
    const pos: number[] = [];
    for (let i = odd; i < n; i += 2) {
      const a = (i / n) * Math.PI * 2;
      const b = ((i + 1) / n) * Math.PI * 2;
      pos.push(top.x, top.y, top.z, Math.cos(b) * 1.35, 2.25, Math.sin(b) * 1.35, Math.cos(a) * 1.35, 2.25, Math.sin(a) * 1.35);
    }
    const g = own(new BufferGeometry());
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.computeVertexNormals();
    group.add(new Mesh(g, own(new MeshLambertMaterial({ color: odd ? "#fffefa" : "#f2b705", side: DoubleSide }))));
  }
  shadows(group);
  return { group, app, reveal: () => {}, dispose };
}

import type { Vector3 } from "three";
import { APPLE, PHOTO, PLATE_VB, plateDots } from "../_lib/plate";
import { arrival } from "./carry";
import type { Bounds, Orbit } from "./fit";
import type * as Kit from "./kit";
import type { SceneBase } from "./later";
import type { Scan } from "./scan";
import type { Bleed, FrameInfo, GlScene, Rect, SceneCfg, SceneCtx } from "./types";

/* vizweight: his test plate lying on the stage's orange, the blue dots over
 * the apple and banana, and the phone standing behind it on the right,
 * leaning back, showing the real confirm, weigh and answer captures. The
 * first step, scan, is the app's scan screen (scan.ts, its own chunk): the
 * phone lifts off the stand and is held over the plate, its own camera's
 * view on its screen, and the site's scan line draws the dots.
 *
 * Units: the phone is 1 wide. Poses from the concept prototype (its hero at
 * 920 x 900, and the judge's portrait pose a at 390 x 520). Lit only by the
 * room environment the engine bakes once; the ground and the screen are
 * unlit and not tone mapped, so the orange is the stage's exact field and
 * the screen is the capture's pixels.
 *
 * The authored motion is the scan's (scan.ts). The dots stay on after it;
 * on every other step they are simply on. Everything else is a spring on an
 * input, and nothing moves at rest. */

type Cfg = Extract<SceneCfg, { id: "vizweight" }>;

const R = 1.2; // plate radius
const DOT_H = 0.58; // the apple's peak above the plate

// the stage's field (_data/index.ts), so the ground meets the html with no seam
const FIELD = "#f29900";
// vizweight's scan blue, VizWeight docs/css/site.css:34 (--scan)
const SCAN = "#0a6cff";
// the plate's glaze, sampled from plate-before-700.webp's rim
const GLAZE = "#f1f0ec";

type Pose = {
  plateAt: Vector3;
  phonePos: Vector3;
  phoneYaw: number;
  at: Vector3;
  yaw: number;
  pitch: number;
  target: number; // phone height, as a fraction of the box's height
  /** centre the plate and phone vertically in the box (a view offset) */
  centre: boolean;
  bounds: Bounds;
  plateBounds: Bounds;
};

// The phone's height as a share of the box's. Landscape 0.74, not the
// concept's 0.58: its hero (B-hero-1440) was composed for the whole 900 px
// stage, and in this 700 px box 0.58 drew the scene at 80% of it.
const TARGET_LANDSCAPE = 0.74;
const TARGET_PORTRAIT = 0.64;

// three comes from kit (later.ts) at run time, so the poses are made per scene
function posesOf(Vector3: typeof Kit.Vector3) {
  const LANDSCAPE: Pose = {
    plateAt: new Vector3(-0.55, 0, -0.75),
    phonePos: new Vector3(1.05, 0, 0.55),
    phoneYaw: -9,
    at: new Vector3(0.15, 0.8, -0.1),
    yaw: 0,
    pitch: 29,
    target: TARGET_LANDSCAPE,
    centre: false,
    bounds: { x: 0.97, y: 0.95 },
    plateBounds: { x: 0.97, y: 0.95 },
  };

  const PORTRAIT: Pose = {
    plateAt: new Vector3(-0.5, 0, -1.3),
    phonePos: new Vector3(0.45, 0, 0.35),
    phoneYaw: -6,
    at: new Vector3(0, 0.9, -0.4),
    yaw: -6,
    pitch: 34,
    // The judge's pose a, centred: as composed it left the top of a phone's
    // first screen empty, and the plate is meant to fill the upper left. 0.64,
    // not the judge's 0.5: at 0.5 a 390 phone had 130 px of bare orange above
    // the scene and 120 below.
    target: TARGET_PORTRAIT,
    centre: true,
    bounds: { x: 0.97, y: 0.95 },
    // the plate's left rim may leave the frame a little; the phone wins
    plateBounds: { x: 0.97, y: 0.95, left: 0.97 + 0.15 },
  };
  return { LANDSCAPE, PORTRAIT };
}

// Pin points on the screen, measured on the 943 x 2048 captures (u, v from
// the top left). Each sits on a mark, never on the words it names, and is
// drawn as a hollow ring (_gl/pins.ts):
// - the answer screen's ring: centre (471, 833), its stroke 300 to 334 px
//   across on the centre's row, so the stroke's left side is u 0.336
// - the confirm screen's checked radio beside "Raw Red Apple": 80 to 115 by
//   1177 to 1211 px, centre (0.103, 0.583)
const RING = { u: 0.336, v: 0.407 };
const APPLE_ROW = { u: 0.103, v: 0.583 };

export function createViz(kit: typeof Kit, ctx: SceneCtx, cfg: Cfg, { scene, camera }: SceneBase): GlScene {
  const {
    CircleGeometry,
    Color,
    CylinderGeometry,
    Group,
    IcosahedronGeometry,
    InstancedMesh,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    Object3D,
    PlaneGeometry,
    Vector3,
    makePhone,
    boxProjector,
    clearOf,
    fitDist,
    frameView,
    offsets,
    place,
    rectOf,
    shift,
    makeBlobs,
    shadowPlane,
  } = kit;
  const D = MathUtils.degToRad;
  const damp = MathUtils.damp;
  const { LANDSCAPE, PORTRAIT } = posesOf(Vector3);
  scene.environment = ctx.env;
  Object.assign(camera, { fov: 26, near: 0.1, far: 200 }).updateProjectionMatrix();
  const blobs = makeBlobs();
  const disposables: { dispose(): void }[] = [blobs];
  const own = <T extends { dispose(): void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  // ---- ground
  const ground = new Mesh(
    own(new PlaneGeometry(400, 400)),
    own(new MeshBasicMaterial({ color: new Color(FIELD), toneMapped: false })),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // ---- the plate
  const plate = new Group();
  scene.add(plate);
  const rim = new Mesh(
    own(new CylinderGeometry(R, R * 0.86, 0.07, 96, 1, true)),
    own(new MeshStandardMaterial({ color: new Color(GLAZE), roughness: 0.35 })),
  );
  rim.position.y = 0.035;
  plate.add(rim);

  // The top: the photo's plate on a disc. The disc's +y is the far side
  // (it is turned flat), which is the photo's top; textures are unflipped,
  // so v runs down from the photo's top.
  const topGeo = own(new CircleGeometry(R, 128));
  {
    const p = topGeo.attributes.position;
    const uv = topGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) / R;
      const ly = p.getY(i) / R;
      uv.setXY(i, (PHOTO.cx + lx * PHOTO.r) / PHOTO.w, (PHOTO.cy - ly * PHOTO.r) / PHOTO.h);
    }
    uv.needsUpdate = true;
  }
  const topMat = own(new MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const top = new Mesh(topGeo, topMat);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.071;
  top.visible = false;
  plate.add(top);

  // ---- the dots (_lib/plate.ts), one instanced mesh
  const field = plateDots();
  const scanMat = own(new MeshBasicMaterial({ color: new Color(SCAN), toneMapped: false }));
  const dotMesh = new InstancedMesh(own(new IcosahedronGeometry(0.0115, 1)), scanMat, field.length);
  own({ dispose: () => dotMesh.dispose() });
  const dotPos = field.map(
    (d) =>
      new Vector3(((d.x - PLATE_VB.cx) / PLATE_VB.r) * R, 0.075 + d.h * DOT_H, ((d.y - PLATE_VB.cy) / PLATE_VB.r) * R),
  );
  const dotScale = new Float32Array(field.length);
  plate.add(dotMesh);

  const o3 = new Object3D();
  function writeDots() {
    for (let i = 0; i < dotPos.length; i++) {
      o3.position.copy(dotPos[i]);
      o3.scale.setScalar(Math.max(dotScale[i], 1e-4));
      o3.updateMatrix();
      dotMesh.setMatrixAt(i, o3.matrix);
    }
    dotMesh.instanceMatrix.needsUpdate = true;
    dotMesh.visible = dotScale.some((s) => s > 1e-3);
  }

  // ---- the phone: a rig on the ground, a lean, the phone on its bottom edge
  const phone = makePhone({ aspect: 943 / 2048 });
  own(phone);
  const rig = new Group();
  const lean = new Group();
  lean.rotation.x = -D(24);
  phone.group.position.y = phone.H / 2;
  lean.add(phone.group);
  rig.add(lean);
  // the carry (carry.ts) moves this, round the rig; identity at rest
  const carry = new Group();
  carry.add(rig);
  scene.add(carry);

  // ---- contact shadows
  const plateShadow = shadowPlane(blobs.round, 3.6, 3.6, 0, 0, 0.42);
  const baseShadow = shadowPlane(blobs.round, 1.9, 1.9, 0, 0, 0.38);
  const footShadow = shadowPlane(blobs.round, 1.5, 0.5, 0, 0, 0.5);
  for (const s of [plateShadow, baseShadow, footShadow]) {
    own(s.geometry);
    own(s.material);
    scene.add(s);
  }

  // ---- state
  let pose = LANDSCAPE;
  let dist = 8.4;
  const proj = boxProjector(camera);
  let w = 0;
  let h = 0;
  const S = {
    // pointer: phone (λ 8) and camera (λ 6)
    ry: 0, ryT: 0, rp: 0, rpT: 0,
    cy: 0, cyT: 0, cp: 0, cpT: 0,
    // scroll turn (phones), λ 10
    sy: 0, syT: 0,
    // step flick
    fy: 0, fyT: 0, fT: 0,
    // arrival
    am: 1, ay: 0, ap: 0,
    // dots: a common scale (damped)
    ds: 0, dsT: 0,
  };
  let flicking = false;
  // the rig's rest position (layout's fit); fitting: layout is placing it
  const rest = new Vector3();
  let fitting = false;

  // ---- the scan step (scan.ts), its own chunk as only this scene draws it;
  // the scene is ready once it is here (or failed: the step's still shows
  // on the phone at rest, with the dots on, and the step has no action)
  let scan: Scan | null = null;
  let gone = false;
  const scanP = import("./scan")
    .then(({ createScan }) => {
      if (gone) return;
      const s = createScan(kit, {
        ctx,
        scene,
        camera,
        phone,
        rig,
        lean,
        plate,
        R,
        dots: { mesh: dotMesh, pos: dotPos, scale: dotScale, write: writeDots },
        ink: scanMat,
        field: FIELD,
        hide: [rig, footShadow, baseShadow],
        foot: footShadow,
        base: baseShadow,
        hud: ctx.narrow || ctx.tier !== "high" ? cfg.hud.small : cfg.hud.big,
      });
      scan = s;
      if (w > 1) layout(w, h, lastBleed);
      if (k === 0) s.show(true, true);
      ctx.invalidate();
      return s.ready;
    })
    .catch(() => {});

  let k = cfg.start;
  let shownK = -1; // the step whose capture is on the screen
  let shownUrl = "";
  let pendingUrl = "";
  const has = (i: number) => Boolean(ctx.peek(urlOf(i)));
  const urlOf = (i: number) => (ctx.narrow || ctx.tier !== "high" ? cfg.screens[i].small : cfg.screens[i].big);

  let plateReady: Promise<void> | null = null;
  function loadPlate() {
    plateReady ??= ctx.texture(cfg.plate).then((t) => {
      topMat.map = t;
      topMat.needsUpdate = true;
      top.visible = true;
      ctx.invalidate();
    });
    return plateReady;
  }

  function showScreen(i: number) {
    const t = ctx.peek(urlOf(i));
    if (!t) return;
    phone.setScreen(t);
    shownK = i;
    shownUrl = urlOf(i);
  }

  function loadScreen(i: number): Promise<void> {
    const url = urlOf(i);
    pendingUrl = url;
    return ctx.screen(url).then(() => {
      // not flicking, or the step moved on while it loaded: show it now if current
      if (i === k && !flicking) showScreen(i);
      ctx.invalidate();
    });
  }

  /** All dots on, from wherever they are (damped), or at once. */
  function dotsOn(animate: boolean) {
    S.dsT = 1;
    S.ds = animate ? Math.max(...dotScale) : 1;
    dotScale.fill(S.ds);
    writeDots();
  }

  let lastBleed: Bleed = { l: 0, t: 0, r: 0, b: 0 };
  function layout(nw: number, nh: number, bleed: Bleed) {
    if (nw < 2 || nh < 2) return;
    lastBleed = bleed;
    fitting = true;
    w = nw;
    h = nh;
    camera.aspect = w / h;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    proj.set(w, h, bleed);
    pose = w / h >= 0.9 ? LANDSCAPE : PORTRAIT;
    plate.position.copy(pose.plateAt);
    plateShadow.position.set(pose.plateAt.x + 0.12, 0.004, pose.plateAt.z + 0.08);
    footShadow.rotation.z = D(pose.phoneYaw);
    const rimPts = Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2;
      return new Vector3(Math.cos(a) * R, 0.07, Math.sin(a) * R);
    });
    // Fit at rest. In a landscape box the phone may cover at most the
    // plate's right fifth: if it would cover more, it stands further right
    // (up to 0.4 more) before the camera backs off. On desktop the step list
    // at the box's top left (bleed.keep) stays clear: the picture slides
    // right and down, as little as it can, before the camera backs off.
    const keepR = bleed.keep;
    const rim = () => rimPts.map((q) => plate.localToWorld(q.clone()));
    let corners: Vector3[] = [];
    // the distance and phone x for one view offset (keep: mind the step list)
    const fitFor = (keep: Rect | null | undefined) => {
      for (let px = pose.phonePos.x; ; px += 0.05) {
        rig.position.set(px, 0, pose.phonePos.z);
        rig.rotation.y = D(pose.phoneYaw);
        lean.rotation.x = -D(24);
        scene.updateMatrixWorld(true);
        corners = phone.corners().map((c) => phone.group.localToWorld(c));
        const rw = rim();
        const d = fitDist(
          camera,
          { at: pose.at, yaw: pose.yaw, pitch: pose.pitch },
          corners,
          pose.target,
          [
            { pts: corners, bounds: pose.bounds },
            { pts: rw, bounds: pose.plateBounds },
          ],
          () => clearOf(camera, w, h, [corners, rw], keep),
        );
        dist = d;
        apply();
        if (pose !== LANDSCAPE || px >= pose.phonePos.x + 0.4 - 1e-6) return { d, px };
        let p0 = Infinity;
        let p1 = -Infinity;
        for (const q of rw) {
          const x = tmp.copy(q).project(camera).x;
          p0 = Math.min(p0, x);
          p1 = Math.max(p1, x);
        }
        const phoneLeft = Math.min(...corners.map((q) => tmp.copy(q).project(camera).x));
        if (phoneLeft >= (p0 + p1) / 2 + 0.6 * ((p1 - p0) / 2)) return { d, px };
      }
    };
    shift(camera, w, h, 0, 0);
    const open = fitFor(null); // as near as it gets with no step list
    let best = { ...open, dx: 0, dy: 0 };
    if (keepR) {
      best = { d: Infinity, px: 0, dx: 0, dy: 0 };
      for (const [dx, dy] of offsets(w, h)) {
        shift(camera, w, h, dx, dy);
        const r = fitFor(keepR);
        if (r.d < best.d - 1e-3) best = { ...r, dx, dy };
        if (r.d <= open.d * 1.001) break; // the step list costs nothing here
      }
    }
    const b = best;
    shift(camera, w, h, b.dx, b.dy);
    rig.position.set(b.px, 0, pose.phonePos.z);
    dist = b.d;
    apply();
    corners = phone.corners().map((c) => phone.group.localToWorld(c));
    baseShadow.position.set(rig.position.x - 0.05, 0.004, rig.position.z - 0.55);
    footShadow.position.set(rig.position.x, 0.004, rig.position.z + 0.05);
    const rimW = rim();
    let dy = b.dy;
    if (pose.centre && !keepR) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const q of [...corners, ...rimW]) {
        const y = tmp.copy(q).project(camera).y;
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      // move the view so the middle of what's drawn is the middle of the box
      dy = ((hi + lo) / 2) * (h / 2);
    }
    // the scan's orbit, fitted in the same framing (without the bleed)
    rest.copy(rig.position);
    fitting = false;
    if (scan) {
      shift(camera, w, h, b.dx, dy);
      scan.layout(w, h, pose === LANDSCAPE, pose.bounds, keepR, rimW);
    }
    apply();
    frameView(camera, w, h, bleed, dy, b.dx);
  }

  function apply() {
    rig.rotation.y = D(pose.phoneYaw + S.ry + S.sy + S.fy);
    lean.rotation.x = -D(24) + D(S.rp);
    const o: Orbit = {
      at: pose.at,
      yaw: pose.yaw + S.cy + S.ay,
      pitch: pose.pitch + S.cp + S.ap,
      dist: dist * S.am,
    };
    if (scan && !fitting) {
      // held over the plate by the scan's lift: a hand's turn (the pointer's
      // and the scroll's yaw), never its pitch, so the baked degrees hold
      rig.position.copy(rest);
      scan.pose(S.ry + S.sy);
      place(camera, scan.orbit(o, { at: pose.at, yaw: pose.yaw, pitch: pose.pitch, dist }));
    } else place(camera, o);
    scene.updateMatrixWorld();
  }

  function step(next: number, animate: boolean) {
    animate &&= !ctx.reduced;
    const prev = k;
    k = Math.max(0, Math.min(cfg.screens.length - 1, next));
    // the scan step draws its own dots (off, then swept); every other step
    // has them on, from wherever they were
    if (k === 0 && scan) {
      if (prev !== 0 || !animate) scan.show(true, !animate);
    } else {
      scan?.show(false, !animate);
      if (S.dsT < 1 || !animate || dotScale.some((x) => x < 1)) dotsOn(animate);
    }
    if (k !== shownK) {
      if (animate && shownK >= 0 && prev !== k) {
        flicking = true;
        S.fT = 0;
        S.fyT = k > prev ? 22 : -22;
      } else {
        flicking = false;
        S.fyT = 0;
      }
      if (has(k)) {
        if (!flicking) showScreen(k);
      } else void loadScreen(k);
    }
    ctx.invalidate();
  }

  // the screen and the plate for the start step, then its neighbours when idle
  let readyP: Promise<void> | null = null;
  function ready() {
    readyP ??= Promise.all([loadPlate(), has(k) ? Promise.resolve() : loadScreen(k), scanP]).then(() => {
      if (shownK !== k && has(k)) showScreen(k);
      const idle = (fn: () => void) =>
        typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 3000 }) : window.setTimeout(fn, 400);
      idle(() => {
        for (const n of [k - 1, k + 1])
          if (n >= 0 && n < cfg.screens.length && !has(n))
            ctx.screen(urlOf(n)).catch(() => {});
      });
    });
    return readyP;
  }

  function update(dt: number): boolean {
    let moving = false;
    const go = (key: keyof typeof S, tgt: number, lambda: number, eps = 1e-4) => {
      const x = S[key];
      if (Math.abs(x - tgt) < eps) {
        S[key] = tgt;
        return;
      }
      S[key] = damp(x, tgt, lambda, dt);
      moving = true;
    };
    // pointer, scroll (degrees; settled at 1e-4 rad ≈ 0.006 deg)
    go("ry", S.ryT, 8, 0.006);
    go("rp", S.rpT, 8, 0.006);
    go("cy", S.cyT, 6, 0.006);
    go("cp", S.cpT, 6, 0.006);
    go("sy", S.syT, 10, 0.006);
    // flick: out fast, swap at 16 degrees or 160 ms (once the capture is in), back
    if (flicking) {
      S.fT += dt;
      go("fy", S.fyT, 14, 0.006);
      if ((Math.abs(S.fy) > 16 || S.fT > 0.16) && has(k)) {
        showScreen(k);
        flicking = false;
        S.fyT = 0;
      }
      moving = true;
    } else go("fy", 0, 10, 0.006);
    // arrival
    // arrival: the carry, or the plain settle scaled by q
    if (arr.update(dt)) moving = true;
    const q = arr.q();
    S.am = 1 + 0.1 * q;
    S.ay = 5 * q;
    S.ap = 3 * q;
    // dots
    if (Math.abs(S.ds - S.dsT) > 0.002 && !(k === 0 && scan)) {
      S.ds = damp(S.ds, S.dsT, 14, dt);
      if (Math.abs(S.ds - S.dsT) <= 0.002) S.ds = S.dsT;
      dotScale.fill(S.ds);
      writeDots();
      moving = true;
    }
    apply();
    if (scan?.update(dt)) moving = true;
    return moving;
  }

  const tmp = new Vector3();
  const tmp2 = new Vector3();
  // the rim, and the rim lifted to the dots' highest point
  const plateOutline = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return new Vector3(Math.cos(a) * R, i % 2 ? 0.075 + DOT_H : 0.07, Math.sin(a) * R);
  });
  const toBox = (p: Vector3) => proj.at(p);
  /** The box's rect round a part of the phone's screen (u, v from its top left). */
  const onScreen = (u0: number, v0: number, u1: number, v1: number) =>
    rectOf([u0, u1].flatMap((u) => [v0, v1].map((v) => toBox(phone.group.localToWorld(phone.screenPoint(u, v, tmp2))))));

  function frame(): FrameInfo {
    const pins = {
      plate: toBox(plate.localToWorld(new Vector3(-R * 0.6, 0.07, R * 0.78))),
      dots: toBox(
        plate.localToWorld(
          new Vector3(((APPLE.x - PLATE_VB.cx) / PLATE_VB.r) * R, 0.075 + DOT_H, ((APPLE.y - PLATE_VB.cy) / PLATE_VB.r) * R),
        ),
      ),
      kcal: toBox(phone.group.localToWorld(phone.screenPoint(RING.u, RING.v))),
      fix: toBox(phone.group.localToWorld(phone.screenPoint(APPLE_ROW.u, APPLE_ROW.v))),
    };
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const p = toBox(phone.group.localToWorld(phone.screenPoint(u, v)));
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    const hit: Rect = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    // the plate and its dots, so no label lands on the food
    let px0 = Infinity;
    let py0 = Infinity;
    let px1 = -Infinity;
    let py1 = -Infinity;
    for (const q of plateOutline) {
      const p = toBox(plate.localToWorld(tmp2.copy(q)));
      px0 = Math.min(px0, p.x);
      py0 = Math.min(py0, p.y);
      px1 = Math.max(px1, p.x);
      py1 = Math.max(py1, p.y);
    }
    const plateR: Rect = { x: px0, y: py0, w: px1 - px0, h: py1 - py0 };
    return { id: "vizweight", pins, hit, avoid: [plateR], ...scan?.frame(pins, onScreen, plateR) };
  }

  // the carry's two ends: the phone's screen rect and its middle, now
  const arr = arrival(carry);
  const screenRect = () => {
    apply();
    return onScreen(0, 0, 1, 1);
  };
  const screenMid = () => phone.group.localToWorld(phone.screenPoint(0.5, 0.5, new Vector3()));

  // start at rest, on the start step, with its dots (the scan step's are
  // the scan's, once it is here)
  if (k !== 0) dotsOn(false);

  return {
    id: "vizweight",
    scene,
    camera,
    act: () => scan?.act() ?? Promise.resolve(false),
    leave() {
      scan?.leave();
      // the scan step is shown again from the start when the canvas comes back
      shownK = -1;
    },
    ready,
    layout,
    // the grab (hands.ts): n = 1 is 30 degrees of yaw and 10 of pitch for
    // the phone, and a little of the camera with it; on the scan step the
    // held phone only turns (yaw), so the HUD's baked 75 and 45 degrees
    // stay true. Set, not sprung: the hand is the spring.
    point(nx, ny) {
      if (ctx.reduced) return;
      const held = k === 0 && Boolean(scan);
      const x = nx ?? 0;
      const y = held ? 0 : (ny ?? 0);
      if (S.ryT === x * 30 && S.rpT === y * 10) return;
      S.ry = S.ryT = x * 30;
      S.rp = S.rpT = y * 10;
      S.cy = S.cyT = x * 6;
      S.cp = S.cpT = -y * 2;
      ctx.invalidate();
    },
    scroll(p) {
      if (ctx.reduced) return;
      S.syT = MathUtils.lerp(-12, 12, p);
      ctx.invalidate();
    },
    step,
    arrive(from) {
      if (ctx.reduced) return;
      arr.start(from && w > 1 ? { from, to: screenRect(), at: screenMid(), camera, toBox, tmp: [tmp, tmp2] } : undefined);
      ctx.invalidate();
    },
    update,
    frame,
    showing: () => [shownUrl, pendingUrl].filter(Boolean),
    dispose() {
      gone = true;
      scan?.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

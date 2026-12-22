import type { Vector3, WebGLRenderTarget } from "three";
import { HEALTHAR } from "../_data/facts";
import { arrival } from "./carry";
import type { Bounds } from "./fit";
import type * as Kit from "./kit";
import type { SceneBase } from "./later";
import { makeManikin } from "./manikin";
import type { Bleed, FrameInfo, GlScene, Rect, SceneCfg, SceneCtx } from "./types";

/* healthar: a faceless cpr manikin (manikin.ts, not anyone) on the stage's
 * grey, #3A3A3C, the flat stand-in camera of the app's debug build
 * (App/Views/Debug/StagedBackdrop.swift:8), and a phone held over it from
 * the feet side, aimed back at the chest. The phone's screen is the app's
 * own chrome (rebuilt from its swiftui, the step's poster) over a live view
 * of what its back camera sees, drawn into a render target: the band
 * between the rail and the deck, where the app shows its camera.
 *
 * Three steps, the app's: are they responding?, hands, push.
 * - hands: a line sweeps the band, blue dots pop onto the shoulders and
 *   hips (ARPainter's joints), a line runs shoulders to hips, and the chest
 *   ring grows in 22% of the way down it (TorsoMap's formula, computed from
 *   the projected points every frame, so it follows the phone). A tap on
 *   the chest, on the ring on the screen, or the step's button settles a
 *   ring onto the 3d chest and the page moves on to push.
 * - push: the beat dot (BeatPulse) beats 8 times at 110 a minute and stops.
 *   Each press (PushPad, the 3d chest, Space) sinks the chest 5 cm and the
 *   beat runs while presses keep coming.
 *
 * Units: the phone is 1 wide; the manikin is built in metres and drawn at
 * S units a metre, so the phone reads at about 4.5x against the body (the
 * same cheat as court.ts: the copy only claims what the app does). The
 * ground, the manikin and the screen are not tone mapped, so the grey is
 * the stage's exact field on the page and on the phone. Nothing moves at
 * rest. Three and the shared helpers come in as kit (later.ts). */

type Cfg = Extract<SceneCfg, { id: "healthar" }>;

const FIELD = "#3a3a3c";
const S = 3.2;
// the app's target cyan (DesignSystem.swift Hex.target) and the joints'
// blue (ARPainter.swift:37, SwiftUI .blue in dark mode); the view shader
// draws it as linear vec3(.003,.231,1.)
const CYAN = "#3cd3fe";
// The screens (healthar-{ask,hands,push}-2048.webp, 942 x 2048: 402 x 874
// pt at 2048 / 874), and their parts in px from the screen's top left, as
// round5/har/screens/shoot.mjs prints them: the band's top (the rail's
// bottom), the deck's top on each step (the band's bottom), the 911 agent
// pill (hands, push), the beat dot (push) and "Done, next" (hands).
const SW = 942;
const SH = 2048;
const BAND_T = 241.4;
const DECK_T = [1349.7, 1359.1, 1396.6];
const PILL: Rect = { x: 28.1, y: 269.5, w: 475.8, h: 84.4 };
const DOT: Rect = { x: 810.8, y: 269.5, w: 103.1, h: 103.1 };
const DONE: Rect = { x: 51.6, y: 1837.1, w: 838.9, h: 112.5 };
// the eye's target covers the tallest band
const BAND_B = Math.max(...DECK_T);
// The phone's camera: the back lens (as tap.ts), a 68 degree vertical field
// over the whole screen, aimed out of the back.
const EYE_FOV = 68;
// The held pose (spec-healthar 5.1): turned 30 degrees, leaned 55 back, its
// lens 4.6 units (about 1.4 m) back from the aim point along its back.
const YAW = 30;
const LEAN = 55;
const REACH = 4.6;
// the hands step's timeline, s (spec-healthar 2.1)
const WAIT_S = 0.35;
const SCAN_S = 1.2;
const DOTS_S = 0.3;
const FIND_S = 0.5;
const RING_S = 0.3;
const FADE_S = 0.15;
const FLASH_S = 0.25;
const HOLD_S = 0.9;
const HOLD_MAX_MS = 4000;
const HOLD_REDUCED_MS = 600;
// the beat: ClickGenerator's 110 a minute; 8 beats on entering push, and
// a run of presses keeps it for 4 beats past the last; a gap over 1.5 s
// starts a new run
const BEAT_S = 60 / HEALTHAR.beat;
const INTRO = 8;
const TAIL = 4;
const GAP_S = 1.5;

type Pose = {
  at: Vector3;
  yaw: number;
  pitch: number;
  fov: number;
  target: number; // the phone's height, as a fraction of the box's
  bounds: Bounds; // the phone and the manikin's upper body
  loose: Bounds; // the rest of the manikin (the feet may run off)
};

type Phase = "off" | "ask" | "wait" | "scan" | "dots" | "find" | "ring" | "ready" | "placed" | "push";

export function createCpr(kit: typeof Kit, ctx: SceneCtx, cfg: Cfg, { scene, camera }: SceneBase): GlScene {
  const {
    Color,
    Group,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    PerspectiveCamera,
    PlaneGeometry,
    ShaderMaterial,
    Vector2,
    Vector3,
    Vector4,
    LinearMipmapLinearFilter,
    SRGBColorSpace,
    makePhone,
    makeBlobs,
    shadowPlane,
    flat,
    circle,
    boxProjector,
    clearOf,
    fitDist,
    frameView,
    offsets,
    place,
    rectOf,
    shift,
    DEPTH,
  } = kit;
  const D = MathUtils.degToRad;
  const damp = MathUtils.damp;
  scene.environment = ctx.env;
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => (owned.push(x), x);
  const blobs = own(makeBlobs());

  // camera poses, tuned by eye at 1440x900 and 390x844: the phone's screen
  // faces the camera and the chest stays clear of the phone.
  const LANDSCAPE: Pose = { at: new Vector3(-0.6, 0.5, 0.6), yaw: 12, pitch: 45, fov: 30, target: 0.62, bounds: { x: 0.96, y: 0.94 }, loose: { x: 1.1, y: 1.1 } };
  const PORTRAIT: Pose = { at: new Vector3(-0.6, 0.5, 0.6), yaw: 35, pitch: 58, fov: 34, target: 0.58, bounds: { x: 0.96, y: 0.94 }, loose: { x: 1.3, y: 1.3 } };

  // ---- ground and the manikin
  const ground = new Mesh(
    own(new PlaneGeometry(400, 400)),
    own(new MeshBasicMaterial({ color: new Color(FIELD), toneMapped: false })),
  );
  ground.rotation.x = -Math.PI / 2;
  const man = makeManikin(kit, S, HEALTHAR.along, HEALTHAR.radius);
  const manMat = own(new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const DEPTH_PRESS = (HEALTHAR.depthCm / 100) * S;
  const pressU = man.press(manMat, DEPTH_PRESS);
  const body = new Mesh(own(man.geometry), manMat);
  const shadow = shadowPlane(blobs.round, 7.4, 2.6, -0.2, 0, 0.42);
  own(shadow.geometry);
  own(shadow.material);
  // the ring the tap settles onto the chest, the app's cyan
  const ringMat = own(new MeshBasicMaterial({ color: new Color(CYAN), toneMapped: false, transparent: true, depthWrite: false }));
  const ring = new Mesh(own(flat(circle(man.ringR, 48), [circle(man.ringR * 0.92, 48)])), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(man.chest).setY(man.chest.y + 0.012);
  ring.renderOrder = 2;
  ring.visible = false;
  scene.add(ground, shadow, body, ring);

  // ---- the phone, held: a rig turned YAW, leaned LEAN, the phone in it
  const phone = makePhone({ aspect: SW / SH });
  own(phone);
  const rig = new Group();
  const lean = new Group();
  lean.add(phone.group);
  rig.add(lean);
  // the carry (carry.ts) moves this, round the rig; identity at rest
  const carry = new Group();
  carry.add(rig);
  scene.add(carry);
  const LENS = new Vector3(0.27, phone.H / 2 - 0.16, -DEPTH / 2 - 0.02);
  const eye = new PerspectiveCamera(EYE_FOV, SW / SH, 0.05, 80);
  eye.position.copy(LENS);
  // only the band's rows are drawn (the chrome over the rest is the poster's)
  eye.setViewOffset(SW, SH, 0, BAND_T, SW, BAND_B - BAND_T);
  phone.group.add(eye);
  // the aim: just past the chest toward the hips and the viewer, so the
  // torso centres in the band
  const aim = man.chest.clone().add(new Vector3(0.24, 0, 0.2).multiplyScalar(S));
  rig.rotation.y = D(YAW);
  lean.rotation.x = -D(LEAN);
  scene.updateMatrixWorld(true);
  {
    const l0 = phone.group.localToWorld(LENS.clone());
    const back = new Vector3(0, 0, -1).transformDirection(phone.group.matrixWorld);
    rig.position.copy(aim).addScaledVector(back, -REACH).sub(l0);
  }
  scene.updateMatrixWorld(true);

  // ---- the screen: the step's poster, with the camera's view in its band
  // and the app's marks drawn over it (VIEW_FRAG). It replaces the phone's
  // own screen material, so the screen's rounded corners stay the phone's.
  const kp = [0, 1, 2, 3].map(() => new Vector3());
  const viewMat = own(
    new ShaderMaterial({
      toneMapped: false,
      uniforms: {
        poster: { value: null },
        cam: { value: null },
        asp: { value: SW / SH },
        band: { value: new Vector4(BAND_T / SH, DECK_T[1] / SH, BAND_T / SH, BAND_B / SH) },
        pill: { value: new Vector4() },
        bdot: { value: new Vector4() },
        done: { value: new Vector4() },
        doneK: { value: 0 },
        kp: { value: kp },
        scan: { value: -1 },
        find: { value: 0 },
        findA: { value: 0 },
        zone: { value: new Vector4() },
        ringK: { value: 0 },
        flash: { value: 0 },
        pressK: { value: 0 },
        beat: { value: -1 },
        reduced: { value: ctx.reduced ? 1 : 0 },
        pt: { value: 1 / 874 },
      },
      vertexShader: VIEW_VERT,
      fragmentShader: VIEW_FRAG,
    }),
  );
  const U = viewMat.uniforms;
  const rectU = (r: Rect | null, out: Kit.Vector4) =>
    r ? out.set(r.x / SW, r.y / SH, (r.x + r.w) / SW, (r.y + r.h) / SH) : out.set(0, 0, 0, 0);
  rectU(DOT, U.bdot.value);
  rectU(DONE, U.done.value);
  // the phone's screen is its frontmost part (device.ts)
  const screenMesh = phone.group.children.reduce((a, b) => (b.position.z > a.position.z ? b : a)) as Kit.Mesh;
  screenMesh.material = viewMat;

  // ---- state
  let k = cfg.start;
  let phase: Phase = "off";
  let t = 0; // since the step was shown (hands)
  let p = 0; // since the tap (hands)
  let shownUrl = "";
  let pendingUrl = "";
  let hold: { id: number; p: Promise<boolean>; end: (ok: boolean) => void } | null = null;
  let rt: WebGLRenderTarget | null = null;
  let filmed = false;
  let dirty = true;
  const lastEye = new Float32Array(16);
  const clear = new Color();
  const field = new Color(FIELD);
  // the push step: the press (0 up, 1 down), its target, and the beat
  let press = 0;
  let pressT = 0;
  let beatFrom = -1; // performance.now() ms the beat's phase counts from, or -1
  let beatTo = 0; // and stops at
  let lastPress = -1e9;
  let beatOn = false;
  // the hand's phone turn and camera yaw (set: the hand is the spring);
  // scroll (sprung); arrival
  const SP = { ry: 0, rp: 0, cy: 0, sy: 0, syT: 0, am: 1, ay: 0, ap: 0 };
  let pose = LANDSCAPE;
  let dist = 12;
  let w = 0;
  let h = 0;
  const proj = boxProjector(camera);
  const tmp = new Vector3();
  const tmp2 = new Vector3();

  const urlOf = (i: number) => (ctx.narrow || ctx.tier !== "high" ? cfg.screens[i].small : cfg.screens[i].big);

  function poster() {
    const tex = ctx.peek(urlOf(k));
    if (!tex) return false;
    U.poster.value = tex;
    shownUrl = urlOf(k);
    screenMesh.visible = Boolean(rt);
    return true;
  }

  function loadScreen(i: number): Promise<void> {
    const url = urlOf(i);
    pendingUrl = url;
    return ctx.screen(url).then(() => {
      if (i === k) poster();
      ctx.invalidate();
    });
  }

  /** The target's rows: the band's, at the screen's 2048 px scaled by the pixel ratio. */
  function target() {
    if (rt) return;
    const s = Math.min(1, 0.4 * ctx.renderer.getPixelRatio());
    rt = ctx.target(Math.round(SW * s), Math.round((BAND_B - BAND_T) * s), { samples: 4 });
    rt.texture.colorSpace = SRGBColorSpace;
    rt.texture.generateMipmaps = true;
    rt.texture.minFilter = LinearMipmapLinearFilter;
    U.cam.value = rt.texture;
    filmed = false;
  }

  /** What the phone's camera sees, if it moved or the chest did. */
  function film() {
    if (!rt) return;
    eye.updateMatrixWorld();
    const e = eye.matrixWorld.elements;
    let same = filmed && !dirty;
    for (let i = 0; i < 16 && same; i++) same = Math.abs(e[i] - lastEye[i]) < 1e-6;
    if (same) return;
    lastEye.set(e);
    filmed = true;
    dirty = false;
    const was = rig.visible;
    rig.visible = false;
    const r = ctx.renderer;
    const prev = r.getRenderTarget();
    const alpha = r.getClearAlpha();
    r.getClearColor(clear);
    r.setClearColor(field, 1);
    r.setRenderTarget(rt);
    r.clear();
    r.render(scene, eye);
    r.setRenderTarget(prev);
    r.setClearColor(clear, alpha);
    rig.visible = was;
  }

  // ---- the marks, from the projected keypoints (TorsoMap.target)
  const uv = (wp: Vector3, out: Vector3) => {
    // through the eye's full frame (its view offset draws only the band)
    out.copy(wp).project(eye);
    const v = (BAND_T + (0.5 - out.y * 0.5) * (BAND_B - BAND_T)) / SH;
    return out.set(out.x * 0.5 + 0.5, v, out.z);
  };
  const chestNow = new Vector3();
  const zoneC = new Vector2();
  let palm = 0;
  function marks() {
    eye.updateMatrixWorld();
    // keypoints: the chest's press moves none of them (shoulders and hips)
    const a = SW / SH;
    man.keypoints.forEach((q, i) => uv(q, kp[i]));
    // isotropic: x in screen heights
    const sx = (i: number) => kp[i].x * a;
    const shW = Math.hypot(sx(1) - sx(0), kp[1].y - kp[0].y);
    const smx = (sx(0) + sx(1)) / 2;
    const smy = (kp[0].y + kp[1].y) / 2;
    const hmx = (sx(2) + sx(3)) / 2;
    const hmy = (kp[2].y + kp[3].y) / 2;
    const len = Math.hypot(hmx - smx, hmy - smy);
    palm = HEALTHAR.radius * Math.max(shW, len);
    zoneC.set(smx + (hmx - smx) * HEALTHAR.along, smy + (hmy - smy) * HEALTHAR.along);
    // zone: centre (x in screen heights), the torso's direction
    U.zone.value.set(zoneC.x, zoneC.y, Math.atan2(hmy - smy, hmx - smx), palm);
  }

  // ---- phases
  function release(ok: boolean) {
    if (!hold) return;
    window.clearTimeout(hold.id);
    hold.end(ok);
    hold = null;
  }

  function showStep() {
    release(false);
    U.band.value.y = DECK_T[k] / SH;
    rectU(k === 0 ? null : PILL, U.pill.value);
    t = p = 0;
    U.flash.value = 0;
    beatFrom = -1;
    beatOn = false;
    pressT = press = 0;
    if (k === 0) phase = "ask";
    else if (k === 1) phase = ctx.reduced ? "ready" : "wait";
    else {
      phase = "push";
      // the beat's intro: 8 beats from now
      if (!ctx.reduced) {
        beatFrom = performance.now();
        beatTo = beatFrom + INTRO * BEAT_S * 1000;
      }
    }
    ring.visible = k === 2;
    ringMat.opacity = k === 2 ? 1 : 0;
    dirty = true;
    ctx.invalidate();
  }

  function off() {
    release(false);
    phase = "off";
    U.cam.value = null;
    rt?.dispose();
    rt = null;
    screenMesh.visible = false;
    ring.visible = false;
  }

  /** The hands step's uniforms, from t and p. */
  function handsMarks() {
    const st = t - WAIT_S;
    // the sweep: top to bottom of the band, in screen v
    const b0 = BAND_T / SH;
    const b1 = DECK_T[1] / SH;
    U.scan.value = phase === "scan" ? b0 + Math.min(1, st / SCAN_S) * (b1 - b0) : -1;
    const sweepY = U.scan.value;
    kp.forEach((q) => {
      const pop =
        phase === "wait"
          ? 0
          : phase === "scan"
            ? ctx.reduced
              ? 1
              : (sweepY - q.y) / 0.04
            : 1;
      q.z = Math.min(1, Math.max(0, pop));
    });
    const tf = st - SCAN_S - DOTS_S;
    U.find.value =
      phase === "find" ? Math.min(1, tf / FIND_S) : phase === "ring" ? 1 : 0;
    U.findA.value =
      phase === "find" || phase === "ring"
        ? 1
        : phase === "ready" && !ctx.reduced
          ? Math.max(0, 1 - (st - SCAN_S - DOTS_S - FIND_S - RING_S) / FADE_S)
          : 0;
    const tr = (st - SCAN_S - DOTS_S - FIND_S) / RING_S;
    U.ringK.value =
      phase === "ring" ? Math.min(1, Math.max(0, tr)) : phase === "ready" || phase === "placed" ? 1 : 0;
    // the tap: the screen ring flashes, then "Done, next" is pressed
    U.flash.value = phase === "placed" ? (ctx.reduced ? 0 : Math.max(0, Math.sin((Math.min(p, FLASH_S) / FLASH_S) * Math.PI))) : 0;
    U.doneK.value = phase === "placed" && (ctx.reduced || (p >= FLASH_S && p < FLASH_S + 0.12)) ? 1 : 0;
    if (phase === "placed") {
      ring.visible = true;
      const e = ctx.reduced ? 1 : 1 - (1 - Math.min(1, p / 0.35)) ** 3;
      if (ringMat.opacity !== e) dirty = true;
      ringMat.opacity = e;
      ring.scale.setScalar(1.25 - 0.25 * e);
    }
  }

  function stepHands(dt: number): boolean {
    if (phase === "wait" || phase === "scan" || phase === "dots" || phase === "find" || phase === "ring") {
      t += dt;
      const st = t - WAIT_S;
      phase =
        t < WAIT_S
          ? "wait"
          : st < SCAN_S
            ? "scan"
            : st < SCAN_S + DOTS_S
              ? "dots"
              : st < SCAN_S + DOTS_S + FIND_S
                ? "find"
                : st < SCAN_S + DOTS_S + FIND_S + RING_S
                  ? "ring"
                  : "ready";
      return true;
    }
    if (phase === "ready" && !ctx.reduced && t < WAIT_S + SCAN_S + DOTS_S + FIND_S + RING_S + FADE_S) {
      t += dt;
      return true;
    }
    if (phase === "placed" && hold) {
      p += dt;
      if (p >= HOLD_S && !ctx.reduced) release(true);
      return true;
    }
    return false;
  }

  // ---- layout
  function layout(nw: number, nh: number, bleed: Bleed) {
    if (nw < 2 || nh < 2) return;
    w = nw;
    h = nh;
    pose = w / h >= 0.9 ? LANDSCAPE : PORTRAIT;
    camera.fov = pose.fov;
    camera.near = 0.1;
    camera.far = 200;
    camera.aspect = w / h;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    proj.set(w, h, bleed);
    SP.ry = SP.cy = 0;
    applyRig();
    scene.updateMatrixWorld(true);
    const corners = phone.corners().map((c) => phone.group.localToWorld(c));
    const hull = man.upper;
    const keep = [
      { pts: corners, bounds: pose.bounds },
      { pts: hull, bounds: pose.bounds },
      { pts: man.hull, bounds: pose.loose },
    ];
    const orbit = { at: pose.at, yaw: pose.yaw, pitch: pose.pitch };
    shift(camera, w, h, 0, 0);
    const open = fitDist(camera, orbit, corners, pose.target, keep);
    let best = { d: open, dx: 0, dy: 0 };
    if (bleed.keep) {
      best = { d: Infinity, dx: 0, dy: 0 };
      for (const [dx, dy] of offsets(w, h)) {
        shift(camera, w, h, dx, dy);
        const d = fitDist(camera, orbit, corners, pose.target, keep, () =>
          clearOf(camera, w, h, [corners, hull], bleed.keep),
        );
        if (d < best.d - 1e-3) best = { d, dx, dy };
        if (d <= open * 1.001) break;
      }
    }
    shift(camera, w, h, best.dx, best.dy);
    dist = best.d;
    apply();
    // centre what's drawn top to bottom, if the step list stays clear
    let dy = best.dy;
    {
      let lo = Infinity;
      let hi = -Infinity;
      for (const q of [...corners, ...hull]) {
        const y = tmp.copy(q).project(camera).y;
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      const c = best.dy + ((hi + lo) / 2) * (h / 2);
      shift(camera, w, h, best.dx, c);
      if (clearOf(camera, w, h, [corners, hull], bleed.keep)) dy = c;
    }
    frameView(camera, w, h, bleed, dy, best.dx);
    dirty = true;
  }

  function applyRig() {
    rig.rotation.y = D(YAW + SP.ry + SP.sy);
    lean.rotation.x = -D(LEAN - SP.rp);
  }

  function apply() {
    applyRig();
    place(camera, { at: pose.at, yaw: pose.yaw + SP.cy + SP.ay, pitch: pose.pitch + SP.ap, dist: dist * SP.am });
    scene.updateMatrixWorld();
  }

  function step(next: number) {
    const prev = k;
    k = Math.max(0, Math.min(cfg.screens.length - 1, next));
    if (!ctx.peek(urlOf(k))) void loadScreen(k);
    else poster();
    if (phase !== "off" && prev !== k) showStep();
    ctx.invalidate();
  }

  let readyP: Promise<void> | null = null;
  function ready() {
    readyP ??= (ctx.peek(urlOf(k)) ? Promise.resolve() : loadScreen(k)).then(() => {
      poster();
      const idle = (fn: () => void) =>
        typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 3000 }) : window.setTimeout(fn, 400);
      idle(() => {
        for (let n = 0; n < cfg.screens.length; n++) if (n !== k && !ctx.peek(urlOf(n))) ctx.screen(urlOf(n)).catch(() => {});
      });
    });
    return readyP.then(() => {
      // the band is live on every step: shown afresh on each arrival
      target();
      poster();
      if (phase === "off") showStep();
    });
  }

  function update(dt: number): boolean {
    let moving = false;
    const go = (key: keyof typeof SP, tgt: number, lambda: number, eps = 0.006) => {
      const x = SP[key];
      if (Math.abs(x - tgt) < eps) {
        SP[key] = tgt;
        return;
      }
      SP[key] = damp(x, tgt, lambda, dt);
      moving = true;
    };
    go("sy", SP.syT, 10);
    // arrival: the carry, or the plain settle scaled by q
    if (arr.update(dt)) moving = true;
    const q = arr.q();
    SP.am = 1 + 0.1 * q;
    SP.ay = 5 * q;
    SP.ap = 3 * q;
    apply();
    if (phase === "off") return moving;
    if (k === 1 && stepHands(dt)) moving = true;
    if (k === 1) handsMarks();
    else {
      kp.forEach((q) => (q.z = k === 2 ? 1 : 0));
      U.scan.value = -1;
      U.findA.value = 0;
      U.ringK.value = k === 2 ? 1 : 0;
      U.flash.value = 0;
      U.doneK.value = 0;
    }
    if (k === 2) {
      // the press: down fast, back slower (snapped under reduced motion)
      const lam = pressT > press ? 30 : 18;
      const was = press;
      press = ctx.reduced || Math.abs(press - pressT) < 0.004 ? pressT : damp(press, pressT, lam, dt);
      if (press !== was) {
        dirty = true;
        moving = true;
      }
      pressU.value = press;
      U.pressK.value = press;
      ring.position.y = man.chest.y + 0.012 - press * DEPTH_PRESS * 0.92;
      // the beat
      const now = performance.now();
      beatOn = beatFrom >= 0 && now < beatTo;
      if (beatOn) {
        const ph = (((now - beatFrom) / 1000) % BEAT_S) / BEAT_S;
        U.beat.value = (1 - ph) ** 3;
        moving = true;
      } else {
        if (beatFrom >= 0) beatFrom = -1;
        U.beat.value = -1;
      }
    } else {
      pressU.value = 0;
      U.pressK.value = 0;
      U.beat.value = -1;
    }
    marks();
    film();
    return moving;
  }

  const toBox = (q: Vector3) => proj.at(q);
  const sp = new Vector3();
  const onScreen = (u0: number, v0: number, u1: number, v1: number) =>
    rectOf(
      [u0, u1].flatMap((u) => [v0, v1].map((v) => toBox(phone.group.localToWorld(phone.screenPoint(u, v, sp))))),
    );
  // the carry's two ends: the phone's screen rect and its middle, now
  const arr = arrival(carry);
  const screenRect = () => {
    apply();
    return onScreen(0, 0, 1, 1);
  };
  const screenMid = () => phone.group.localToWorld(phone.screenPoint(0.5, 0.5, new Vector3()));

  /** The world ring's bounding square in box px, at least 44 px. */
  function chestRect(): Rect {
    const c = chestNow.copy(man.chest);
    c.y -= press * DEPTH_PRESS;
    const r = man.ringR * 1.3;
    const pts = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => toBox(tmp2.set(c.x + sx * r, c.y, c.z + sz * r))));
    const b = rectOf(pts);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const s = Math.max(44, b.w, b.h);
    return { x: cx - s / 2, y: cy - s / 2, w: s, h: s };
  }

  function frame(): FrameInfo {
    const pins: Record<string, { x: number; y: number }> = {};
    const hit = onScreen(0, 0, 1, 1);
    const state =
      phase === "push"
        ? press > 0.02 || pressT > 0
          ? "pressing"
          : beatOn
            ? "beat"
            : "push"
        : phase;
    if (phase === "off") return { id: "healthar", pins, hit, state };
    const band0 = BAND_T / SH;
    const band1 = DECK_T[k] / SH;
    const live = onScreen(0.5, band0 + (band1 - band0) * 0.33, 0.5, band0 + (band1 - band0) * 0.33);
    pins.live = { x: live.x, y: live.y };
    pins.chest = toBox(chestNow.copy(man.chest).setY(man.chest.y - press * DEPTH_PRESS));
    const dc = onScreen((DOT.x + DOT.w / 2) / SW, (DOT.y + DOT.h / 2) / SH, (DOT.x + DOT.w / 2) / SW, (DOT.y + DOT.h / 2) / SH);
    pins.beat = { x: dc.x, y: dc.y };
    const taps: Rect[] = [];
    if (k === 1 && phase !== "placed") {
      taps.push(chestRect());
      // the ring on the screen: its centre and a palm and a quarter round it
      const a = SW / SH;
      const r = palm * 1.3;
      taps.push(onScreen((zoneC.x - r) / a, zoneC.y - r, (zoneC.x + r) / a, zoneC.y + r));
    } else if (k === 2) taps.push(chestRect());
    // the manikin: labels keep off it if they can
    const avoid = [rectOf(man.hull.map(toBox))];
    return { id: "healthar", pins, hit, taps, avoid, state };
  }

  return {
    id: "healthar",
    scene,
    camera,
    ready,
    layout,
    // the grab (hands.ts): n = 1 is 15 degrees of yaw and 5 of pitch for
    // the held phone, and a little of the camera with it; the AR dots and
    // ring follow, from the keypoints it films. Set, not sprung: the hand
    // is the spring.
    point(nx, ny) {
      if (ctx.reduced) return;
      const x = nx ?? 0;
      const y = ny ?? 0;
      if (SP.ry === x * 15 && SP.rp === y * 5) return;
      SP.ry = x * 15;
      SP.rp = y * 5;
      SP.cy = x * 4;
      ctx.invalidate();
    },
    scroll(v) {
      if (ctx.reduced) return;
      SP.syT = MathUtils.lerp(-12, 12, v);
      ctx.invalidate();
    },
    step: (i) => step(i),
    arrive(from) {
      if (ctx.reduced) return;
      arr.start(from && w > 1 ? { from, to: screenRect(), at: screenMid(), camera, toBox, tmp: [tmp, tmp2] } : undefined);
      ctx.invalidate();
    },
    update,
    frame,
    showing: () => [shownUrl, pendingUrl].filter(Boolean),
    act() {
      if (k !== 1 || phase === "off") return Promise.resolve(false);
      if (hold) return hold.p;
      // from any earlier phase: the ring at once, then the tap
      t = WAIT_S + SCAN_S + DOTS_S + FIND_S + RING_S + FADE_S;
      phase = "placed";
      p = 0;
      ring.visible = true;
      ring.position.y = man.chest.y + 0.012;
      ctx.invalidate();
      let end!: (ok: boolean) => void;
      const pr = new Promise<boolean>((r) => (end = r));
      const id = window.setTimeout(() => release(true), ctx.reduced ? HOLD_REDUCED_MS : HOLD_MAX_MS);
      hold = { id, p: pr, end };
      return pr;
    },
    press(down) {
      if (k !== 2 || phase === "off") return;
      pressT = down ? 1 : 0;
      if (down) {
        const now = performance.now();
        // a run: the beat locks to its first press and runs 4 beats past the last
        if (beatFrom < 0 || now - lastPress > GAP_S * 1000) beatFrom = now;
        lastPress = now;
        beatTo = Math.max(beatTo, now + TAIL * BEAT_S * 1000);
        if (ctx.reduced && beatFrom === now) beatTo = now + TAIL * BEAT_S * 1000;
      }
      ctx.invalidate();
    },
    leave() {
      off();
    },
    dispose() {
      off();
      for (const d of owned) d.dispose();
    },
  };
}

const VIEW_VERT = /* glsl */ `varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

// The phone's screen: the poster (the app's chrome, uv from the top left),
// and in the band, minus the pill and the beat dot, the camera's view with
// the app's marks (ARPainter): the sweep (a white line over a short cyan
// wash), the joints (8 pt blue on a 3 pt black keyline), the find line
// shoulders to hips with its tick at 22%, the chest zone's four layers (an
// ellipse along the torso, 1.25 by 0.95 palms: under-stroke 13 pt black .4,
// fill cyan .22, keyline 7 pt black .6, stroke 3.5 pt cyan) and its centre
// disc. Over the dot rect, BeatPulse; over "Done, next", the press. Lengths
// in screen heights (pt is one point); q from the top left, p with x in
// screen heights. Kept terse: it ships as written.
const VIEW_FRAG = /* glsl */ `uniform sampler2D poster,cam;
uniform vec4 band,pill,bdot,done,zone;
uniform vec3 kp[4];
uniform float asp,scan,find,findA,ringK,flash,pressK,beat,reduced,pt,doneK;
varying vec2 vUv;
vec2 p;float px;vec3 c;
bool inR(vec4 r){return vUv.x>=r.x&&vUv.x<=r.z&&vUv.y>=r.y&&vUv.y<=r.w;}
float seg(vec2 a,vec2 b){vec2 d=b-a,q=p-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
void ink(vec3 k,float a,float d,float w){c=mix(c,k,a*(1.-smoothstep(w-px*.7,w+px*.7,d)));}
vec2 at(int i){return vec2(kp[i].x*asp,kp[i].y);}
void main(){
p=vec2(vUv.x*asp,vUv.y);px=max(fwidth(p.y),1e-5);
c=texture2D(poster,vUv).rgb;
vec3 cy=vec3(.0452,.651,.991);
if(vUv.y>band.x&&vUv.y<band.y&&!inR(pill)&&!inR(bdot)){
c=texture2D(cam,vec2(vUv.x,1.-(vUv.y-band.z)/(band.w-band.z))).rgb;
if(scan>=0.){float d=scan-vUv.y;c=mix(c,cy,d>0.?(1.-smoothstep(0.,.05,d))*.35:0.);ink(vec3(1),1.,abs(d),pt*1.2);}
if(findA>0.){vec2 s=(at(0)+at(1))*.5,h=(at(2)+at(3))*.5,e=mix(s,s+(h-s)*find,1.);ink(vec3(1),findA,seg(s,e),pt*.75);
vec2 t=mix(s,h,.22),n=normalize(vec2(h.y-s.y,s.x-h.x));if(find>.22)ink(vec3(1),findA,seg(t-n*pt*6.,t+n*pt*6.),pt*.75);}
if(ringK>0.){float e=1.-pow(1.-ringK,4.),sc=(.6+.4*e)*(1.-.06*pressK),a=zone.z;vec2 d=p-zone.xy;
d=vec2(cos(a)*d.x+sin(a)*d.y,-sin(a)*d.x+cos(a)*d.y);vec2 r=vec2(1.25,.95)*zone.w*sc;
float l=length(d/r),g=(l-1.)*min(r.x,r.y),ad=abs(g);
ink(vec3(0),.4*e,ad,pt*(6.5+2.*flash));c=mix(c,cy,(.22+.18*flash)*e*(1.-smoothstep(-px,px,g)));
ink(vec3(0),.6*e,ad,pt*3.5);ink(cy,e,ad,pt*1.75);ink(cy,.5*e,length(d),zone.w*.45*sc);}
for(int i=0;i<4;i++){float z=kp[i].z;if(z>0.){float r=pt*4.*(1.+.35*sin(3.1416*z));ink(vec3(0),.7*min(1.,z*3.),length(p-at(i)),r+pt*1.5);ink(vec3(.003,.231,1.),min(1.,z*3.),length(p-at(i)),r);}}
}
if(beat>=0.&&inR(bdot)){vec2 m=vec2((bdot.x+bdot.z)*.5*asp,(bdot.y+bdot.w)*.5);float R=(bdot.w-bdot.y)*.5,l=length(p-m),r0=R*.86*.84;
if(reduced>.5)ink(vec3(0),beat,abs(l-R*.68),max(2.*pt,R*.03));
else c=mix(c,cy,smoothstep(r0-px,r0,l)*(1.-smoothstep(-px,px,l-R*.86*(.84+.16*beat))));}
if(doneK>0.){float hh=(done.w-done.y)*.5,y=done.y+hh;if(seg(vec2(done.x*asp+hh,y),vec2(done.z*asp-hh,y))<hh)c=mix(c,vec3(1),.25);}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;

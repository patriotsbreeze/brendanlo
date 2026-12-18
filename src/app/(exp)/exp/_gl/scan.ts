import type {
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  Texture,
  Vector3,
  WebGLRenderTarget,
} from "three";
import type { Phone } from "./device";
import type { Bounds, Orbit } from "./fit";
import type * as Kit from "./kit";
import type { Rect, SceneCtx } from "./types";

/* vizweight's first step, its scan screen (VizWeight Views/Scanning/
 * ScanView.swift, the Photo + Weight mode's two-tap capture). The phone
 * lifts off its stand and is held over the plate, its back camera looking
 * down; its screen is what that camera sees, drawn live into a render
 * target, under the app's scan chrome rebuilt from ScanView.swift (an atlas
 * of five states). The vizweight site's blue line sweeps the plate once and
 * the dots rise behind it (the site's idea drawing; the app itself draws no
 * dots). Then "① Capture Top View": a tap (on the plate, on the phone's
 * button, or the step's own button) tilts the phone back from 75 to 45
 * degrees, and the chrome follows the app's own bands (stepwisePoseBands:
 * top at 48.6 degrees or more, 45 between 26.7 and 61.6). A second tap
 * shows "Processing…", then the page moves on to confirm and the phone
 * goes back to its stand.
 *
 * The degree readouts are the 3d phone's pitch at rest (75, 45), baked into
 * the atlas; Depth 0% and 100% mean none and all of the drawn dots. viz.ts
 * loads this file as its own chunk; three and the helpers come in as k. */

// The timeline (spec-vizweight 2): the wait before the sweep, the sweep
// (as viz.ts had it), each dot's pop, the tilt and the processing hold.
const WAIT_S = 0.35;
const SWEEP_S = 0.9;
const DOT_S = 0.12;
const TILT_S = 0.8;
const PROC_S = 0.5;
const HOLD_MAX_MS = 6000;
const HOLD_REDUCED_MS = 1000;
// the pitch (degrees below horizontal) under which the app's 45 degree band
// starts: asin(0.88), ScanQuality.swift stepwisePoseBands secondaryMin -0.88
const OBLIQUE_MAX = 61.6;
// The held phone (spec-vizweight 5.2, the prototype's poses): pitch and how
// far the lens stands back from the plate's centre at the top view and at
// 45 degrees, its yaw, the scan orbit, and the 45 degree phone's height as
// a share of the box's.
const HELD = {
  L: { top: 2.6, obl: 2.7, yaw: 50, cy: 30, cp: 36, target: 0.62 },
  P: { top: 2.4, obl: 2.5, yaw: 30, cy: 18, cp: 42, target: 0.55 },
};
const TOP_DEG = 75;
const OBL_DEG = 45;
// The scan line and the faint flat band trailing it (as viz.ts drew them)
const SWEEP_W = 0.032;
const TRAIL = 0.25;
// The chrome atlas (vizweight-scan-hud-*.webp): five cells in a 3 x 2 grid,
// find, top, tilt, oblique, processing. Rects measured in its harness
// (402 x 874 pt), in screen u, v from the top left: each state's card (the
// controls' material) and its button's camera.viewfinder icon; the button
// is the same in every state.
const CARD = [0.6934, 0.6934, 0.7105, 0.7105, 0.746];
const CARD_X = [0.0398, 0.9602];
const CARD_B = 0.9153;
const ICON = [0.335, 0.27, 0.17, 0.186, 0.353];
const ICON_V = 0.865;
const BUTTON = [0.0995, 0.833, 0.9005, 0.897];
// the screen's corner (device.ts R_OUT - BEZEL), and the card's 20 pt (of 874)
const SCREEN_R = 0.137 - 0.0224;
const CARD_R = 20 / 874;
const ASPECT = 943 / 2048;

export type ScanHost = {
  ctx: SceneCtx;
  scene: Scene;
  /** the page's camera (the scan orbit is fitted with it) */
  camera: PerspectiveCamera;
  phone: Phone;
  rig: Group;
  lean: Group;
  plate: Group;
  R: number;
  dots: { mesh: InstancedMesh; pos: Vector3[]; scale: Float32Array; write(): void };
  /** the scan blue the dots are drawn in (the line shares it) */
  ink: MeshBasicMaterial;
  field: string;
  /** out of the phone's own view: the phone, its shadows */
  hide: Object3D[];
  foot: Mesh;
  base: Mesh;
  /** the chrome atlas for the tier */
  hud: string;
};

export type Scan = {
  /** Settles once the chrome is on the GPU (or failed: the still shows). */
  ready: Promise<void>;
  /** The scan step is shown (a fresh find and sweep; snap: already held) or not. */
  show(on: boolean, snap: boolean): void;
  /** Lift, sweep, tilt, processing; draws the phone's view if it changed. */
  update(dt: number): boolean;
  /** The rig from viz's rest pose (as placed) to the held one, by the lift;
   * yaw (degrees) is the pointer and scroll turn, about the phone's centre. */
  pose(yaw: number): void;
  /** The camera's orbit, from viz's rest one to the scan one, by the lift. */
  orbit(o: Orbit, rest: Orbit): Orbit;
  /** Fit the scan orbit for the box (the camera framed as at rest, without
   * its bleed), and note where the shadows rest. */
  layout(w: number, h: number, landscape: boolean, bounds: Bounds, keep: Rect | null | undefined, rim: Vector3[]): void;
  frame(
    pins: Record<string, { x: number; y: number }>,
    onScreen: (u0: number, v0: number, u1: number, v1: number) => Rect,
    plateRect: Rect,
  ): { taps?: Rect[]; state?: string };
  act(): Promise<boolean | "more">;
  leave(): void;
  dispose(): void;
};

type Phase = "off" | "find" | "top" | "tilt" | "oblique" | "processing";

export function createScan(k: typeof Kit, h: ScanHost): Scan {
  const { ctx, phone, rig, lean, plate, R, dots } = h;
  const D = k.MathUtils.degToRad;
  const lerp = k.MathUtils.lerp;
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => (owned.push(x), x);

  // ---- the sweep, on the plate
  const sweep = new k.Group();
  const line = new k.Mesh(own(new k.PlaneGeometry(R * 2.1, SWEEP_W)), h.ink);
  const trailGeo = own(new k.PlaneGeometry(R * 2.1, TRAIL));
  // behind the line: the line moves toward +z, so the band sits at -z
  trailGeo.translate(0, TRAIL / 2 + SWEEP_W / 2, 0);
  const trail = new k.Mesh(
    trailGeo,
    own(new k.MeshBasicMaterial({ color: h.ink.color, toneMapped: false, transparent: true, opacity: 0.12, depthWrite: false })),
  );
  trail.renderOrder = 2;
  sweep.add(line, trail);
  sweep.rotation.x = -Math.PI / 2;
  sweep.position.y = 0.08;
  sweep.visible = false;
  plate.add(sweep);
  // when the line passes each dot, from the far rim (0) to the near (1)
  const dotAt = dots.pos.map((p) => ((p.z / R + 1) / 2) * SWEEP_S);
  // the dots as the phone's camera draws them: 20 triangles, not 80, so the
  // two passes stay under the triangle budget
  const lowDot = own(new k.IcosahedronGeometry(0.0115, 0));

  // ---- the phone's camera, on its back near the top (tap.ts's lens), and
  // its view over the whole screen
  const eye = new k.PerspectiveCamera(96, ASPECT, 0.05, 80);
  const LENS = new k.Vector3(0.27, phone.H / 2 - 0.16, -k.DEPTH / 2 - 0.02);
  eye.position.copy(LENS);
  const viewMat = own(
    new k.ShaderMaterial({
      transparent: true,
      toneMapped: false,
      uniforms: {
        map: { value: null },
        atlas: { value: null },
        cell: { value: new k.Vector2() },
        card: { value: new k.Vector4() },
        aspect: { value: ASPECT },
        radius: { value: SCREEN_R / phone.sh },
        cr: { value: CARD_R },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
    }),
  );
  const u = viewMat.uniforms;
  const view = new k.Mesh(own(new k.PlaneGeometry(1, 1)), viewMat);
  view.scale.set(phone.sw, phone.sh, 1);
  phone.screenPoint(0.5, 0.5, view.position);
  view.position.z += 0.0004;
  view.visible = false;
  phone.group.add(eye, view);

  let atlas: Texture | null = null;
  let gone = false;
  const ready = ctx
    .texture(h.hud)
    .then((t) => {
      if (gone) return t.dispose();
      atlas = t;
      u.atlas.value = t;
      ctx.invalidate();
    })
    .catch(() => {});

  // ---- state
  let phase: Phase = "off";
  let t = 0; // since find started (the sweep's clock)
  let p = 0; // since the last tap
  let lift = 0;
  let liftT = 0;
  let tilt = 0; // 0 top view, 1 at 45 degrees
  let hold: { id: number; p: Promise<boolean | "more">; end: (v: boolean | "more") => void } | null = null;
  let rt: WebGLRenderTarget | null = null;
  let dirty = true;
  const lastEye = new Float32Array(16);
  const clear = new k.Color();
  const field = new k.Color(h.field);

  // the scan orbit and where the shadows rest, from layout()
  let land = true;
  let laid = false;
  const sAt = new k.Vector3();
  let sDist = 9;
  const footAt = new k.Vector3();
  const footO = (h.foot.material as MeshBasicMaterial).opacity;
  const baseO = (h.base.material as MeshBasicMaterial).opacity;

  const X = new k.Vector3(1, 0, 0);
  const Y = new k.Vector3(0, 1, 0);
  const aim = new k.Vector3();
  const v1 = new k.Vector3();
  const v2 = new k.Vector3();
  const centre = new k.Vector3(0, phone.H / 2, 0);
  const lensL = LENS.clone().add(centre);
  const held = { pos: new k.Vector3(), yaw: 0, lean: 0, centre: new k.Vector3() };

  /** The held rig for pitch th (degrees) and lens reach: its lens on the
   * line to the plate's centre; then turned by e degrees about its centre. */
  function heldAt(th: number, reach: number, e: number) {
    const a = -D(th);
    const b = D((land ? HELD.L : HELD.P).yaw);
    plate.getWorldPosition(aim);
    aim.y = 0.071;
    // the back's normal, and the lens out along it from the plate's centre
    v1.set(0, 0, -1).applyAxisAngle(X, a).applyAxisAngle(Y, b);
    held.pos.copy(aim).addScaledVector(v1, -reach);
    held.pos.sub(v2.copy(lensL).applyAxisAngle(X, a).applyAxisAngle(Y, b));
    held.centre.copy(held.pos).add(v2.copy(centre).applyAxisAngle(X, a).applyAxisAngle(Y, b));
    held.pos.copy(held.centre).sub(v2.copy(centre).applyAxisAngle(X, a).applyAxisAngle(Y, b + D(e)));
    held.yaw = b + D(e);
    held.lean = a;
    return held;
  }

  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const pitch = () => lerp(TOP_DEG, OBL_DEG, ease(tilt));
  const hp = () => (land ? HELD.L : HELD.P);

  /** The phone's outline in the world, held at pitch th. */
  function cornersAt(th: number, reach: number) {
    const hd = heldAt(th, reach, 0);
    rig.position.copy(hd.pos);
    rig.rotation.y = hd.yaw;
    lean.rotation.x = hd.lean;
    rig.updateMatrixWorld(true);
    return phone.corners().map((c) => phone.group.localToWorld(c));
  }

  function cell(): number {
    if (phase === "find") return 0;
    if (phase === "top") return 1;
    if (phase === "processing") return 4;
    return pitch() >= OBLIQUE_MAX ? 2 : 3;
  }

  /** Draw what the phone's camera sees, if it moved or the dots changed. */
  function film() {
    if (!rt) return;
    eye.updateMatrixWorld();
    const e = eye.matrixWorld.elements;
    let same = !dirty;
    for (let i = 0; i < 16 && same; i++) same = Math.abs(e[i] - lastEye[i]) < 1e-6;
    if (same) return;
    lastEye.set(e);
    dirty = false;
    const vis = h.hide.map((o) => o.visible);
    for (const o of h.hide) o.visible = false;
    const geo = dots.mesh.geometry;
    dots.mesh.geometry = lowDot;
    const r = ctx.renderer;
    const was = r.getRenderTarget();
    const alpha = r.getClearAlpha();
    r.getClearColor(clear);
    r.setClearColor(field, 1);
    r.setRenderTarget(rt);
    r.clear();
    r.render(h.scene, eye);
    r.setRenderTarget(was);
    r.setClearColor(clear, alpha);
    dots.mesh.geometry = geo;
    h.hide.forEach((o, i) => (o.visible = vis[i]));
  }

  function setDots(s: number) {
    dots.scale.fill(s);
    dots.write();
    dirty = true;
  }

  /** End the hold: v moves the page on (true), asks for the next tap
   * ("more"), or the step went first (false). */
  function release(v: boolean | "more") {
    if (!hold) return;
    window.clearTimeout(hold.id);
    hold.end(v);
    hold = null;
  }

  function holdFor(ms: number, onTime: () => void) {
    let end!: (v: boolean | "more") => void;
    const pr = new Promise<boolean | "more">((r) => (end = r));
    hold = { id: window.setTimeout(onTime, ms), p: pr, end };
    return pr;
  }

  // the tilt is done: the 45 degree view waits for its tap
  function tilted() {
    tilt = 1;
    phase = "oblique";
    release("more");
    ctx.invalidate();
  }

  function swept() {
    t = WAIT_S + SWEEP_S + DOT_S;
    sweep.visible = false;
    setDots(1);
    phase = "top";
  }

  function off() {
    release(false);
    phase = "off";
    liftT = 0;
    view.visible = sweep.visible = false;
    u.map.value = null;
    rt?.dispose();
    rt = null;
  }

  return {
    ready,
    show(on, snap) {
      if (!on) {
        off();
        if (snap || ctx.reduced) lift = 0;
        ctx.invalidate();
        return;
      }
      release(false);
      if (!rt) {
        const s = Math.min(0.65, 0.4 * ctx.renderer.getPixelRatio());
        rt = ctx.target(Math.round(943 * s), Math.round(2048 * s), { samples: 4 });
        rt.texture.colorSpace = k.SRGBColorSpace;
        rt.texture.generateMipmaps = true;
        rt.texture.minFilter = k.LinearMipmapLinearFilter;
        u.map.value = rt.texture;
      }
      liftT = 1;
      if (snap || ctx.reduced) lift = 1;
      tilt = 0;
      t = p = 0;
      phase = "find";
      setDots(0);
      if (ctx.reduced) swept();
      view.visible = Boolean(atlas);
      dirty = true;
      ctx.invalidate();
    },
    update(dt) {
      let moving = false;
      if (Math.abs(lift - liftT) > 1e-3) {
        lift = k.MathUtils.damp(lift, liftT, 6, dt);
        if (Math.abs(lift - liftT) <= 1e-3) lift = liftT;
        moving = true;
      }
      if (phase === "off") return moving;
      view.visible = Boolean(atlas);
      if (phase === "find" && lift > 0.9) {
        t += dt;
        const s = t - WAIT_S;
        for (let i = 0; i < dotAt.length; i++)
          dots.scale[i] = 1 - (1 - Math.min(1, Math.max(0, (s - dotAt[i]) / DOT_S))) ** 4;
        dots.write();
        // the line spans the plate's chord where it is, a little past the rim
        const z = -R + Math.min(1, Math.max(0, s) / SWEEP_S) * 2 * R;
        sweep.visible = s > 0 && s < SWEEP_S;
        sweep.position.z = z;
        sweep.scale.x = Math.max(0.02, (Math.sqrt(Math.max(0, R * R - z * z)) * 2 + 0.08) / (R * 2.1));
        // the band never runs back past the far rim
        trail.scale.y = Math.max(0.001, Math.min(1, (z + R) / TRAIL));
        if (s >= SWEEP_S + DOT_S) swept();
        dirty = true;
        moving = true;
      } else if (phase === "find") moving = true;
      else if (phase === "tilt") {
        p += dt;
        tilt = Math.min(1, p / TILT_S);
        if (tilt >= 1) tilted();
        moving = true;
      } else if (phase === "processing") {
        p += dt;
        if (p >= PROC_S) release(true);
        moving = hold !== null;
      }
      const c = cell();
      u.cell.value.set((c % 3) / 3, Math.floor(c / 3) / 2);
      u.card.value.set(CARD_X[0], CARD[c], CARD_X[1], CARD_B);
      film();
      return moving;
    },
    pose(e) {
      if (!laid) return;
      if (lift <= 0) {
        h.foot.position.copy(footAt);
        h.foot.scale.setScalar(1);
        (h.foot.material as MeshBasicMaterial).opacity = footO;
        (h.base.material as MeshBasicMaterial).opacity = baseO;
        return;
      }
      const H = hp();
      const hd = heldAt(pitch(), lerp(H.top, H.obl, ease(tilt)), e);
      const l = lift;
      rig.position.lerp(hd.pos, l);
      rig.rotation.y = lerp(rig.rotation.y, hd.yaw, l);
      lean.rotation.x = lerp(lean.rotation.x, hd.lean, l);
      // the foot's shadow under the held phone's centre, larger and fainter
      // as it rises; the stand's shadow goes
      h.foot.position.set(lerp(footAt.x, hd.centre.x, l), footAt.y, lerp(footAt.z, hd.centre.z, l));
      h.foot.scale.setScalar(1 + 0.5 * hd.centre.y * l);
      (h.foot.material as MeshBasicMaterial).opacity = footO * (1 - 0.6 * l);
      (h.base.material as MeshBasicMaterial).opacity = baseO * (1 - l);
    },
    orbit(o, rest) {
      if (lift <= 0) return o;
      const H = hp();
      const l = lift;
      return {
        at: o.at.clone().lerp(sAt, l),
        yaw: lerp(o.yaw, H.cy + o.yaw - rest.yaw, l),
        pitch: lerp(o.pitch, H.cp + o.pitch - rest.pitch, l),
        // the arrival's pull-back (o.dist over the rest distance) applies too
        dist: lerp(o.dist, (sDist * o.dist) / rest.dist, l),
      };
    },
    layout(w, hh, landscape, bounds, keep, rim) {
      land = landscape;
      laid = true;
      footAt.copy(h.foot.position);
      const H = hp();
      const cam = h.camera;
      // saved: the rig as viz placed it
      const pos = rig.position.clone();
      const ry = rig.rotation.y;
      const lx = lean.rotation.x;
      const top = cornersAt(TOP_DEG, H.top);
      const c1 = held.centre.clone();
      const obl = cornersAt(OBL_DEG, H.obl);
      const c2 = held.centre.clone();
      plate.getWorldPosition(v1);
      sAt.copy(v1).add(c1).add(c2).multiplyScalar(1 / 3);
      sDist = k.fitDist(
        cam,
        { at: sAt, yaw: H.cy, pitch: H.cp },
        obl,
        H.target,
        [{ pts: [...rim, ...top, ...obl], bounds }],
        () => k.clearOf(cam, w, hh, [rim, top, obl], keep),
      );
      rig.position.copy(pos);
      rig.rotation.y = ry;
      lean.rotation.x = lx;
      rig.updateMatrixWorld(true);
      dirty = true;
    },
    frame(pins, onScreen, plateRect) {
      if (phase === "off") return {};
      const c = cell();
      if (phase !== "find" && phase !== "processing") {
        const r = onScreen(ICON[c] - 0.001, ICON_V - 0.001, ICON[c] + 0.001, ICON_V + 0.001);
        pins.capture = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      }
      const state = phase === "tilt" ? (c === 2 ? "tilt" : "oblique") : phase;
      // where a tap captures: the plate, and the phone's button
      const taps = phase === "find" || phase === "top" || phase === "oblique" ? [plateRect, onScreen(...(BUTTON as [number, number, number, number]))] : undefined;
      return { taps, state };
    },
    act() {
      if (phase === "off") return Promise.resolve(false);
      if (hold) return hold.p;
      if (phase === "tilt" || phase === "processing") return Promise.resolve(false);
      if (phase === "find") swept();
      if (phase === "top") {
        phase = "tilt";
        p = 0;
        ctx.invalidate();
        if (ctx.reduced) {
          tilted();
          return Promise.resolve("more" as const);
        }
        return holdFor(HOLD_MAX_MS, tilted);
      }
      // oblique: the second capture
      phase = "processing";
      p = 0;
      ctx.invalidate();
      return holdFor(ctx.reduced ? HOLD_REDUCED_MS : HOLD_MAX_MS, () => release(true));
    },
    leave() {
      off();
      lift = 0;
    },
    dispose() {
      gone = true;
      off();
      plate.remove(sweep);
      phone.group.remove(eye, view);
      atlas?.dispose();
      for (const d of owned) d.dispose();
    },
  };
}

const VERT = /* glsl */ `varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

// The phone's view: its camera's frame over the whole screen; inside the
// state's controls card, the frame blurred (a mip bias) under a 38% white
// wash, an approximation of .ultraThinMaterial (not in the app's code);
// then the state's chrome from the atlas. s runs from the screen's top
// left; lengths in screen heights. Not tone mapped: what the camera sees
// is the stage's own unlit field and photo. Kept terse: it ships as written.
const FRAG = /* glsl */ `uniform sampler2D map,atlas;
uniform vec2 cell;
uniform vec4 card;
uniform float aspect,radius,cr;
varying vec2 vUv;
float rbox(vec2 p,vec2 m,vec2 h,float r){vec2 d=abs(p-m)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){
vec2 s=vec2(vUv.x,1.-vUv.y),q=vec2(s.x*aspect,s.y);float px=max(fwidth(q.y),1e-5);
vec3 c=texture2D(map,vUv).rgb;
vec2 a=card.xy*vec2(aspect,1.),b=card.zw*vec2(aspect,1.);
float k=1.-smoothstep(-px,px,rbox(q,(a+b)*.5,(b-a)*.5,cr));
c=mix(c,mix(texture2D(map,vUv,4.).rgb,vec3(1),.38),k);
vec4 h=texture2D(atlas,cell+s*vec2(1./3.,.5));
c=mix(c,h.rgb,h.a);
gl_FragColor=vec4(c,1.-smoothstep(-px*.5,px*.5,rbox(q,vec2(aspect,1)*.5,vec2(aspect,1)*.5,radius)));
#include <colorspace_fragment>
}`;

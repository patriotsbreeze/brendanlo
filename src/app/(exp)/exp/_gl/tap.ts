import type { CanvasTexture, Material, Object3D, Scene, Vector3, WebGLRenderTarget } from "three";
import type { Phone } from "./device";
import type * as Kit from "./kit";
import { BONES, makePlayer } from "./player";
import type { Rect, SceneCtx } from "./types";

/* pickle-ai's first step, the app's "tap yourself" screen
 * (game-scan/anchor.tsx): a stand-in player (player.ts, not anyone) stands
 * across the court, and the phone's screen shows what its own camera sees,
 * drawn live into a render target from the back of the phone. Each time
 * the step is shown, a line sweeps the player once and pose dots pop onto
 * its joints as it passes (the sweep is drawn to show the scan; the app
 * itself shows the pose once you tap). A tap on the player (on the court,
 * on the screen, or the step's button) draws a selection round it and a
 * ring under it, then the phone moves to the app's own next screen, "Is
 * this you?": the frame zoomed in on the player with the skeleton on it
 * (anchor.tsx's seed preview, focusRegion's square), Re-tap and "Yes, scan
 * the game". Then the page moves on to measuring.
 *
 * The phone's view is drawn only on this step, and only when the phone
 * has moved; its target goes when the step does. court.ts loads this file
 * with its first screen, as its own chunk: only this scene draws it. Its
 * three and shared helpers come in as k (kit.ts). */

// The stand-in faces the net, turned toward the near sideline.
const YAW = (-128 * Math.PI) / 180;
// The tap screen (pickle-tap-2048.webp, 942 x 2048: anchor.tsx laid out at
// 2.3435 px a point): the video frame, 9:16, contain-fit in the preview
// box, corners of 8 pt (Spacing.two). u, v from the screen's top left.
const SW = 942;
const SH = 2048;
const FRAME = { x: 161.9, y: 672.5, w: 618.2, h: 1099, r: 18.7 };
// "Is this you?" (pickle-confirm-2048.webp, laid out the same way): the
// seed preview, a square contain-fit across the screen
const TILE = { x: 56.2, y: 657.3, w: 829.5, h: 829.5, r: 18.7 };
// The phone's own camera: on its back near the top, a portrait 9:16 frame,
// aimed at the player's middle (EYE_UP over the court). Past the ground's
// far edge it sees more field (the target is cleared to it): no fence, no sky.
const EYE_FOV = 52;
const EYE_UP = 0.5;
// the sweep and the dots, as vizweight's (viz.ts SWEEP_S, DOT_S)
const WAIT_S = 0.35;
const SWEEP_S = 1.2;
const DOT_S = 0.3;
const PICK_S = 0.32;
// the selection holds this long, then "Is this you?" shows for SHOW_S, its
// dots popping in one by one over the first POP_S (the seed inference);
// then the page moves on. Scene time, so a slow device still shows it all;
// a timer backs it up in case frames stop (a hidden tab). Reduced motion:
// "Is this you?" at once, for HOLD_REDUCED_MS.
const GAP_S = 0.35;
const POP_S = 0.9;
const SHOW_S = 1.6;
const HOLD_MAX_MS = 6000;
const HOLD_REDUCED_MS = 1000;
// the app's overlay colors: white bones and court-green joints
// (lib/pose/skeleton.ts burnSkeleton, #FFFFFF and #57A57F)
const JOINT = "#57a57f";

export type TapHost = {
  ctx: SceneCtx;
  scene: Scene;
  phone: Phone;
  /** Out of the phone's own view: the phone, shadows, the ground. */
  hide: Object3D[];
  /** Drawn in one pass in the phone's view (the net). */
  single: Material;
  shadow: CanvasTexture;
  ft: number;
  top: number;
  field: string;
  body: string;
  paddle: string;
  /** "Is this you?", the screen after a tap (a url for ctx.screen). */
  confirm: string;
};

export type Tap = {
  /** Stand the player (its shadow, ring and the phone's aim) at p. */
  stand(p: Vector3): void;
  /** The tap step is shown (a fresh sweep) or not (the target goes). */
  show(on: boolean): void;
  /** Advance the sweep; draw the view if the phone moved. True while moving. */
  update(dt: number): boolean;
  /** The player's pin, where a click selects it (on the court and in the
   * phone's view, in box px), and the step's state. */
  frame(
    pins: Record<string, { x: number; y: number }>,
    toBox: (p: Vector3) => { x: number; y: number },
    onScreen: (u0: number, v0: number, u1: number, v1: number) => Rect,
  ): { taps?: Rect[]; state: string };
  /** Select the player; resolves true when the page should move on, false
   * if the step went first (another step, another stage). */
  act(): Promise<boolean>;
  /** Screen urls it shows now (kept out of the LRU's eviction). */
  showing(): string[];
  dispose(): void;
};

export function createTap(k: typeof Kit, h: TapHost): Tap {
  const { ctx, scene, phone, top } = h;
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => (owned.push(x), x);

  // ---- the player: the court lines' color (matte) and the net's for the
  // paddle, the key light from above the near sideline, baked in
  const player = makePlayer(
    k,
    h.ft,
    new k.Color(h.body),
    new k.Color(h.paddle),
    new k.Vector3(0.35, 0.85, 0.6).applyAxisAngle(new k.Vector3(0, 1, 0), -YAW),
  );
  const figure = new k.Mesh(own(player.geometry), own(new k.MeshBasicMaterial({ vertexColors: true })));
  figure.rotation.y = YAW;
  const shadow = k.shadowPlane(h.shadow, 1.25, 0.95, 0, 0, 0.5, YAW);
  own(shadow.geometry);
  own(shadow.material);
  // the ring under the selected player, in the app's joint green
  const ringMat = own(new k.MeshBasicMaterial({ color: new k.Color(JOINT), toneMapped: false, transparent: true, depthWrite: false }));
  const ring = new k.Mesh(own(k.flat(k.circle(0.475, 48), [k.circle(0.44, 48)])), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 2;
  ring.visible = false;
  scene.add(figure, shadow, ring);

  // ---- the phone's own camera, and its view on the tap screen
  const eye = new k.PerspectiveCamera(EYE_FOV, FRAME.w / FRAME.h, 0.05, 80);
  // the lens: the back's top corner (the front's top right)
  eye.position.set(0.27, phone.H / 2 - 0.16, -k.DEPTH / 2 - 0.02);
  const eyeAt = new k.Vector3();
  const jointU = player.joints.map(() => new k.Vector3());
  const viewMat = own(
    new k.ShaderMaterial({
      transparent: true,
      uniforms: {
        map: { value: null },
        back: { value: new k.Color(h.field) },
        joint: { value: new k.Color(JOINT) },
        aspect: { value: FRAME.w / FRAME.h },
        fa: { value: FRAME.w / FRAME.h },
        radius: { value: FRAME.r / FRAME.h },
        crop: { value: new k.Vector3() },
        j: { value: jointU },
        dotR: { value: 0 },
        bone: { value: 0 },
        scan: { value: -1 },
        box: { value: new k.Vector4() },
        boxA: { value: 0 },
      },
      vertexShader: VIEW_VERT,
      fragmentShader: VIEW_FRAG,
    }),
  );
  const u = viewMat.uniforms;
  const view = new k.Mesh(own(new k.PlaneGeometry(1, 1)), viewMat);
  /** The view on the tap screen's frame, or the confirm screen's tile. */
  const place = (f: typeof FRAME) => {
    view.scale.set((f.w / SW) * phone.sw, (f.h / SH) * phone.sh, 1);
    phone.screenPoint((f.x + f.w / 2) / SW, (f.y + f.h / 2) / SH, view.position);
    view.position.z += 0.0004;
    u.aspect.value = f.w / f.h;
    u.radius.value = f.r / f.h;
  };
  place(FRAME);
  view.visible = false;
  phone.group.add(eye, view);

  // off (another step), wait, scan, ready (dots on, waiting for a tap),
  // picked (the selection) or confirm ("Is this you?"); t runs from when
  // the step was shown, p from the tap
  let phase: "off" | "wait" | "scan" | "ready" | "picked" | "confirm" = "off";
  let t = 0;
  let p = 0;
  // the tap's hold: its timer and the promise act() hands out
  let hold: { id: number; p: Promise<boolean>; end: (ok: boolean) => void } | null = null;
  let rt: WebGLRenderTarget | null = null;
  let filmed = false;
  const lastEye = new Float32Array(16);
  const clear = new k.Color();
  const field = new k.Color(h.field);
  // the ring is outside the view too
  const hide = [...h.hide, ring];

  /** Draw what the phone's camera sees, if it has moved since. */
  function film() {
    eye.lookAt(eyeAt);
    eye.updateMatrixWorld();
    const e = eye.matrixWorld.elements;
    let same = filmed;
    for (let i = 0; i < 16 && same; i++) same = Math.abs(e[i] - lastEye[i]) < 1e-6;
    if (same || !rt) return;
    lastEye.set(e);
    filmed = true;
    const vis = hide.map((o) => o.visible);
    for (const o of hide) o.visible = false;
    h.single.forceSinglePass = true;
    const r = ctx.renderer;
    const was = r.getRenderTarget();
    const alpha = r.getClearAlpha();
    r.getClearColor(clear);
    r.setClearColor(field, 1);
    r.setRenderTarget(rt);
    r.clear();
    r.render(scene, eye);
    r.setRenderTarget(was);
    r.setClearColor(clear, alpha);
    h.single.forceSinglePass = false;
    hide.forEach((o, i) => (o.visible = vis[i]));
  }

  const pw = new k.Vector3();
  const hullW = player.hull.map(() => new k.Vector3());
  /** A world point to the frame's uv (from its top left), through the phone's camera. */
  const toFrame = (w: Vector3, out: Vector3) => {
    out.copy(w).project(eye);
    return out.set(out.x * 0.5 + 0.5, 0.5 - out.y * 0.5, out.z);
  };
  // the player's box in the frame: x0 y0 x1 y1
  const fbox = new k.Vector4();

  /** The overlay: the sweep's line, the dots it has passed, the selection. */
  function overlay() {
    figure.updateMatrixWorld();
    const m = figure.matrixWorld;
    fbox.set(1e9, 1e9, -1e9, -1e9);
    player.hull.forEach((c, i) => {
      toFrame(hullW[i].copy(c).applyMatrix4(m), pw);
      fbox.set(Math.min(fbox.x, pw.x), Math.min(fbox.y, pw.y), Math.max(fbox.z, pw.x), Math.max(fbox.w, pw.y));
    });
    const { x: x0, y: y0, z: x1, w: y1 } = fbox;
    const fh = y1 - y0; // the player's height, in frame heights
    // about the app's sizes on its zoomed tile (dots w / 100, bones w / 128)
    u.dotR.value = fh * 0.017;
    u.bone.value = fh * 0.0045;
    const s = (t - WAIT_S) / SWEEP_S;
    const sweepY = y0 - 0.04 + Math.min(1, s) * (fh + 0.08);
    u.scan.value = phase === "scan" && s < 1 ? sweepY : -1;
    // a dot pops in (0 to 1, the shader overshoots its size) once the line
    // has passed it; on "Is this you?" they pop in again, one by one
    const c = p - PICK_S - GAP_S;
    let jx0 = 1e9;
    let jy0 = 1e9;
    let jx1 = -1e9;
    let jy1 = -1e9;
    player.joints.forEach((jp, i) => {
      const o = toFrame(pw.copy(jp).applyMatrix4(m), jointU[i]);
      const pop =
        phase === "scan"
          ? (sweepY - o.y) / (fh * 0.22)
          : phase === "confirm"
            ? ctx.reduced ? 1 : (c - i * 0.045) / 0.28
            : phase === "wait" ? 0 : 1;
      o.z = Math.min(1, Math.max(0, pop));
      jx0 = Math.min(jx0, o.x);
      jy0 = Math.min(jy0, o.y);
      jx1 = Math.max(jx1, o.x);
      jy1 = Math.max(jy1, o.y);
    });
    // "Is this you?": focusRegion's square (2.5 times the pose's extent,
    // no bigger than the frame, kept inside it), in frame heights
    if (phase === "confirm") {
      const fa = FRAME.w / FRAME.h;
      const ext = Math.max((jx1 - jx0) * fa, jy1 - jy0);
      const S = Math.min(ext * 2.5, fa, 1);
      const cx = ((jx0 + jx1) / 2) * fa;
      const cy = (jy0 + jy1) / 2;
      u.crop.value.set(Math.min(Math.max(cx - S / 2, 0), fa - S), Math.min(Math.max(cy - S / 2, 0), 1 - S), S);
    } else u.crop.value.set(0, 0, 0);
    const e = phase === "picked" ? 1 - (1 - Math.min(1, p / PICK_S)) ** 3 : phase === "confirm" ? 1 : 0;
    // the box round the player, the app's button radius (Radius.button 14 pt),
    // closing in from a little wider; the ring under it settles as it does
    const pad = 0.035 + (1 - e) * 0.05;
    u.box.value.set(x0 - pad * 0.7, y0 - pad, x1 + pad * 0.7, y1 + pad);
    ringMat.opacity = e;
    u.boxA.value = phase === "picked" ? e : 0;
    ring.scale.setScalar(1.35 - 0.35 * e);
  }

  /** End the tap's hold: ok moves the page on, else the step went first. */
  function release(ok: boolean) {
    if (!hold) return;
    window.clearTimeout(hold.id);
    hold.end(ok);
    hold = null;
  }

  /** "Is this you?" on the phone, once its screen is loaded. */
  function confirm() {
    const tex = ctx.peek(h.confirm);
    if (!tex) return;
    phone.setScreen(tex);
    place(TILE);
    phase = "confirm";
  }

  function off() {
    release(false);
    view.visible = ring.visible = false;
    if (phase === "confirm") place(FRAME);
    phase = "off";
    u.map.value = null;
    rt?.dispose();
    rt = null;
  }

  return {
    stand(at) {
      figure.position.copy(at);
      shadow.position.set(at.x + 0.08, top + 0.004, at.z + 0.04);
      ring.position.set(at.x + 0.06, top + 0.006, at.z);
      eyeAt.set(at.x, top + EYE_UP, at.z);
      filmed = false;
    },
    show(on) {
      if (!on) return off();
      if (!rt) {
        // the frame's size on the 2048 screen, scaled by the pixel ratio (the
        // phone's screen is drawn about a third of that tall on a 1x desktop)
        const s = Math.min(1, 0.4 * ctx.renderer.getPixelRatio());
        rt = ctx.target(Math.round(FRAME.w * s), Math.round(FRAME.h * s), { samples: 4 });
        rt.texture.colorSpace = k.SRGBColorSpace;
        rt.texture.generateMipmaps = true;
        rt.texture.minFilter = k.LinearMipmapLinearFilter;
        u.map.value = rt.texture;
      }
      ctx.screen(h.confirm).catch(() => {});
      release(false);
      if (phase === "confirm") place(FRAME);
      filmed = false;
      phase = ctx.reduced ? "ready" : "wait";
      t = p = 0;
      ring.visible = false;
      view.visible = true;
      ctx.invalidate();
    },
    update(dt) {
      if (phase === "off") return false;
      let moving = false;
      if (phase === "wait" || phase === "scan") {
        t += dt;
        phase = t < WAIT_S ? "wait" : t < WAIT_S + SWEEP_S + DOT_S ? "scan" : "ready";
        moving = true;
      } else if (phase === "picked" || (phase === "confirm" && hold && !ctx.reduced)) {
        p += dt;
        if (phase === "picked" && p >= PICK_S + GAP_S) confirm();
        if (phase === "confirm" && p >= PICK_S + GAP_S + SHOW_S) release(true);
        moving = true;
      }
      film();
      overlay();
      return moving;
    },
    frame(pins, toBox, onScreen) {
      if (phase === "off") return { state: phase };
      // the player's head, for its pin; where a click selects it: its box on
      // the court, and its box in the phone's view
      pins.player = toBox(pw.copy(player.head).applyMatrix4(figure.matrixWorld));
      const fx = (x: number) => (FRAME.x + x * FRAME.w) / SW;
      const fy = (y: number) => (FRAME.y + y * FRAME.h) / SH;
      // once tapped, nothing more to select
      if (phase === "picked" || phase === "confirm") return { state: phase };
      return {
        taps: [k.rectOf(hullW.map(toBox)), onScreen(fx(fbox.x), fy(fbox.y), fx(fbox.z), fy(fbox.w))],
        state: phase,
      };
    },
    act() {
      if (phase === "off") return Promise.resolve(false);
      if (hold) return hold.p;
      phase = "picked";
      p = 0;
      ring.visible = true;
      if (ctx.reduced) {
        p = PICK_S + GAP_S + POP_S;
        confirm();
      }
      ctx.invalidate();
      let end!: (ok: boolean) => void;
      const pr = new Promise<boolean>((r) => (end = r));
      const id = window.setTimeout(() => release(true), ctx.reduced ? HOLD_REDUCED_MS : HOLD_MAX_MS);
      hold = { id, p: pr, end };
      return pr;
    },
    showing: () => (phase === "off" ? [] : [h.confirm]),
    dispose() {
      off();
      scene.remove(figure, shadow, ring);
      phone.group.remove(eye, view);
      for (const d of owned) d.dispose();
    },
  };
}

const VIEW_VERT = /* glsl */ `varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

// The phone's view, as the app draws its preview: the camera's frame with
// rounded corners (or, on "Is this you?", the crop's square of it, zoomed
// to the tile), then the sweep (a bright line over a green wash), the
// skeleton (white bones, joint dots that grow in) and the selection box
// (white, over a faint green fill). Lengths are in frame heights; q runs
// from the frame's top left, px is a pixel. three draws a target without
// tone mapping, so it is done here, to the camera's frame only (it darkens
// the far field a little, as a camera exposing for the player would); the
// overlay's colors are drawn as they are. Kept terse: it ships as written.
const VIEW_FRAG = /* glsl */ `uniform sampler2D map;
uniform vec3 back,joint,j[12],crop;
uniform float aspect,fa,radius,dotR,bone,scan,boxA;
uniform vec4 box;
varying vec2 vUv;
vec2 q;float px;vec3 c;
float seg(vec2 a,vec2 b){vec2 p=q-a,d=b-a;return length(p-d*clamp(dot(p,d)/dot(d,d),0.,1.));}
float rbox(vec2 p,vec2 m,vec2 h,float r){vec2 d=abs(p-m)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec2 at(int i){return vec2(j[i].x*fa,j[i].y);}
void ink(vec3 k,float a,float d,float w){c=mix(c,k,a*(1.-smoothstep(w-px*.6,w+px*.6,d)));}
void main(){
vec2 tq=vec2(vUv.x*aspect,1.-vUv.y);
q=crop.z>0.?crop.xy+tq*crop.z:tq;px=max(fwidth(q.y),1e-5);
vec4 t=texture2D(map,vec2(q.x/fa,1.-q.y));c=mix(back,t.rgb,t.a);
#ifdef TONE_MAPPING
c=toneMapping(c);
#endif
if(scan>=0.){float d=scan-q.y;c=mix(c,joint,d>0.?(1.-smoothstep(0.,.18,d))*.5:0.);c=mix(c,vec3(1),.5*exp(-abs(d)/(px*6.)));ink(vec3(1),1.,abs(d),px*1.6);}
float w=max(bone,px*.8);
${BONES.map(([a, b]) => `ink(vec3(1),min(j[${a}].z,j[${b}].z),seg(at(${a}),at(${b})),w);`).join("")}
for(int i=0;i<12;i++){float z=j[i].z;ink(joint,min(1.,z*3.),length(q-at(i)),max(dotR,px*2.)*(1.+.9*sin(3.1416*z)));}
if(boxA>0.){vec2 h=(box.zw-box.xy)*.5*vec2(fa,1);float d=rbox(q,(box.xy+box.zw)*.5*vec2(fa,1),h,min(.03,h.x));
c=mix(c,joint,boxA*.12*(1.-smoothstep(-px,px,d)));ink(vec3(1),boxA,abs(d),max(px*1.4,.0032));}
float e=fwidth(tq.y);
gl_FragColor=vec4(c,1.-smoothstep(-e*.5,e*.5,rbox(tq,vec2(aspect,1)*.5,vec2(aspect,1)*.5,radius)));
#include <colorspace_fragment>
}`;

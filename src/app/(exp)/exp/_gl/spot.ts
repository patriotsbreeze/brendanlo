import type { Color, Group, Mesh, PerspectiveCamera, ShaderMaterial, Vector2 as V2, Vector3 } from "three";
import type * as Kit from "./kit";
import type { Rect, SceneCtx, SpotShow } from "./types";

/* sidewalk's "check a spot", the scene's half (the page's half, which
 * decides the answer, is _components/SpotCheck.tsx with _lib/spot.ts).
 * city.ts loads this with its data, as its own chunk; three and the shared
 * helpers come in as k (kit.ts).
 *
 * - the app's sample carts as map pins (marketplace.css:942-955,
 *   .rules-vendor-pin: a 30 px rounded square, 50% on three corners and
 *   4 px on the fourth, turned so that corner points down), drawn over
 *   everything at a constant 26 px, as Leaflet draws its markers
 * - the check: a target and a weight the city's camera dives with, and one
 *   ring at the spot, swept out to the app's 120 m (query.js:21,
 *   NEARBY_METERS) in the same time as the other two scans (viz.ts and
 *   tap.ts: WAIT_S, SWEEP_S, DOT_S), a solid circle left at 25 m
 *   (ON_BLOCK_METERS, :20) and a dashed one at 120 m. Each matched row pops
 *   toward white as the front reaches it; the nearest stays a little lifted;
 *   the rest fade toward the land.
 *
 * Nothing moves at rest: update() says moving only while the timeline,
 * the ring's fade or a pop still runs. No render target. */

export type SpotHost = {
  ctx: SceneCtx;
  world: Group;
  camera: PerspectiveCamera;
  /** the carts' points and the tile's centre, map units */
  carts: number[][];
  cx: number;
  cy: number;
  /** the land's top, world y */
  top: number;
  /** map units per metre */
  u: number;
  /** world to box px, through the camera as framed (bleed taken off) */
  px(v: Vector3): { x: number; y: number };
  /** the canvas's full height, px (a pin's size) */
  H(): number;
};

export type Spot = {
  show(s: SpotShow | null): Promise<boolean>;
  update(dt: number): boolean;
  /** where the camera looks (tile-local x, z) and whether a check is out */
  aim: { x: number; z: number; on: boolean };
  /** restricted-now walls' height: 20, or 2.4 (about 56 m) during a check */
  tall(): number;
  /** a row's color during a check (lifted or faded) */
  tint(i: number, c: Color): void;
  /** whether the rows' colors change this frame */
  painting(): boolean;
  /** after the camera moved: the pins face it and keep their size */
  place(): void;
  /** the pins' tap rects (44 x 44), box px */
  taps(): Rect[];
  pinAt(x: number, y: number): number;
  state(): string;
  dispose(): void;
};

// the other two scans' timing (viz.ts, tap.ts)
const WAIT_S = 0.35;
const SWEEP_S = 1.2;
const DOT_S = 0.3;
const FADE_S = 0.25;
const HOLD_MAX_MS = 4000;
const PIN_PX = 26;
const TALL = 20;
const TALL_CHECK = 2.4;
// street rules' colors, marketplace.css: --mp-paper :9, --mp-forest :2,
// --mp-mint :4, --mp-ink :10 (the selected pin, :955); the land, city.ts
const PAPER = "#fffefa";
const FOREST = "#0f563d";
const MINT = "#d9f0e5";
const INK = "#17241e";
const LAND = "#e2ebe3";

// The ring: wash, the front (a 2 px paper line on a forest edge), the
// circles left at 25 m and 120 m (24 dashes), and the tapped spot's dot.
// Lengths in tile units, lines in px (fwidth). Drawn straight to the
// canvas, so the colors are written as their sRGB values.
const FRAG = `uniform float front,r25,r120,dot;uniform float alpha;varying vec2 q;
void main(){float r=length(q),e=max(fwidth(r),1e-5),p=r/e;vec3 F=vec3(.059,.337,.239),P=vec3(1.,.996,.98);
vec4 o=vec4(F,.14*step(r,min(front,r120)));
float l=step(r25,front)*(1.-smoothstep(1.,1.8,abs(r-r25)/e));
l=max(l,step(r120,front)*step(.5,fract(atan(q.y,q.x)*3.8197))*(1.-smoothstep(1.,1.8,abs(r-r120)/e)));
o=mix(o,vec4(F,1.),l);
if(front<r120){float f=abs(r-front)/e;o=mix(o,vec4(F,1.),1.-smoothstep(2.,3.,f));o=mix(o,vec4(P,1.),1.-smoothstep(.5,1.3,f));}
if(dot>0.){o=mix(o,vec4(P,1.),1.-smoothstep(dot,dot+1.,p));o=mix(o,vec4(F,1.),1.-smoothstep(dot-2.,dot-1.,p));}
gl_FragColor=vec4(o.rgb,o.a*alpha);}`;
const VERT = `varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export function createSpot(k: typeof Kit, h: SpotHost): Spot {
  const { Color, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Quaternion, ShaderMaterial, Vector2, Vector3 } = k;
  const { ctx, world, camera, carts } = h;
  const R25 = 25 * h.u;
  const R120 = 120 * h.u;
  const own: { dispose(): void }[] = [];

  // ---- the pins: a rim and a face, one instanced mesh each, 1 unit tall
  // from the tip, which stands on the cart's spot
  function outline(a: number, rr: number) {
    const pts: V2[] = [];
    const r = a / 2;
    for (let s = 0; s <= 18; s++) {
      const t = -Math.PI / 2 + (s / 18) * 1.5 * Math.PI;
      pts.push(new Vector2(Math.cos(t) * r, Math.sin(t) * r));
    }
    for (let s = 0; s <= 4; s++) {
      const t = Math.PI + (s / 4) * (Math.PI / 2);
      pts.push(new Vector2(-r + rr + Math.cos(t) * rr, -r + rr + Math.sin(t) * rr));
    }
    return pts.map((p) => p.rotateAround(new Vector2(), Math.PI / 4));
  }
  // the 30 px square, its 2 px border and its 4 px corner, at 26 px tall
  const A = 0.868;
  const rim = outline(A, (A * 4) / 30);
  const face = outline(A * (26 / 30), (A * 2) / 30);
  // the tip to the head's centre, in pin heights (the head's top is at 1)
  const lift = -Math.min(...rim.map((p) => p.y));
  const pin = (o: V2[], order: number) => {
    const g = k.flat(o);
    g.translate(0, lift, 0);
    const m = new InstancedMesh(g, new MeshBasicMaterial({ toneMapped: false, depthTest: false, transparent: true }), carts.length);
    m.renderOrder = order;
    m.frustumCulled = false;
    own.push(g, m.material as { dispose(): void });
    world.add(m);
    return m;
  };
  const rims = pin(rim, 3);
  const faces = pin(face, 4);

  // ---- the ring
  const ringGeo = new PlaneGeometry(R120 * 2.3, R120 * 2.3);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat: ShaderMaterial = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { front: { value: 0 }, r25: { value: R25 }, r120: { value: R120 }, dot: { value: 0 }, alpha: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
  const ring: Mesh = new Mesh(ringGeo, ringMat);
  ring.renderOrder = 2;
  ring.visible = false;
  world.add(ring);
  own.push(ringGeo, ringMat);

  // ---- the check
  let cur: SpotShow | null = null;
  let t = 0;
  let alpha = 0;
  let dim = 0; // the far rows' fade, 0..1
  let near = new Map<number, number>(); // row -> distance, units
  let resolve: ((ok: boolean) => void) | null = null;
  let timer = 0;
  const aim = { x: 0, z: 0, on: false };
  const end = WAIT_S + SWEEP_S;

  const settle = (ok: boolean) => {
    window.clearTimeout(timer);
    resolve?.(ok);
    resolve = null;
  };

  function colors() {
    const c = new Color();
    for (let i = 0; i < carts.length; i++) {
      const sel = cur?.vendor === i;
      rims.setColorAt(i, c.set(sel ? INK : FOREST));
      faces.setColorAt(i, c.set(sel ? MINT : PAPER));
    }
    rims.instanceColor!.needsUpdate = true;
    faces.instanceColor!.needsUpdate = true;
  }

  function show(s: SpotShow | null): Promise<boolean> {
    // the same spot again (the box came back, or a fresh scene's replay of a
    // check it already shows): nothing to redo
    if (s && cur && s.x === cur.x && s.y === cur.y && t >= end) return Promise.resolve(true);
    settle(false);
    cur = s;
    colors();
    ctx.invalidate();
    if (!s) {
      aim.on = false;
      return Promise.resolve(false);
    }
    near = new Map(s.matches.map((m) => [m.i, m.d]));
    aim.on = true;
    aim.x = s.x - h.cx;
    aim.z = s.y - h.cy;
    ring.position.set(aim.x, h.top + 0.05, aim.z);
    ringMat.uniforms.dot.value = s.vendor === null ? 5 : 0;
    t = ctx.reduced ? end + DOT_S : 0;
    return new Promise<boolean>((r) => {
      resolve = r;
      // frames stop in a hidden tab: the card still shows
      timer = window.setTimeout(() => settle(true), HOLD_MAX_MS);
    });
  }

  function update(dt: number): boolean {
    let moving = false;
    if (cur) {
      if (t < end + DOT_S) {
        t = Math.min(end + DOT_S, t + dt);
        moving = true;
      }
      if (t >= end && resolve) settle(true);
    }
    const goA = cur ? 1 : 0;
    const step = ctx.reduced ? 1 : dt / FADE_S;
    const was = alpha + dim;
    alpha = goA > alpha ? Math.min(goA, alpha + step) : Math.max(goA, alpha - step);
    dim = goA > dim ? Math.min(goA, dim + step * 0.5) : Math.max(goA, dim - step);
    if (alpha + dim !== was) moving = true;
    ring.visible = alpha > 0.001;
    ringMat.uniforms.alpha.value = alpha;
    ringMat.uniforms.front.value = cur ? Math.min(R120, Math.max(0, (t - WAIT_S) / SWEEP_S) * R120) : R120;
    return moving;
  }

  const WHITE = new Color(0xffffff);
  const land = new Color(LAND);
  function tint(i: number, c: Color) {
    if (!dim && !cur) return;
    const d = near.get(i);
    if (d === undefined || !cur) {
      c.lerp(land, 0.7 * dim);
      return;
    }
    // reached by the front at td: a pop of 35% that settles over DOT_S, to
    // 15% for the nearest (as the hover lift)
    const td = WAIT_S + SWEEP_S * Math.min(1, d / R120);
    if (t < td) return;
    const u = Math.min(1, (t - td) / DOT_S);
    const base = cur.nearest?.i === i ? 0.15 : 0;
    c.lerp(WHITE, base + (0.35 - base) * (1 - u));
  }

  // ---- the pins' pose: facing the camera, PIN_PX tall wherever they are
  const dummy = new Object3D();
  const q = new Quaternion();
  const v = new Vector3();
  let rects: Rect[] = [];
  function place() {
    world.getWorldQuaternion(q).invert().multiply(camera.quaternion);
    const per = (2 * Math.tan((camera.fov * Math.PI) / 360)) / h.H();
    rects = carts.map((p, i) => {
      v.set(p[0] - h.cx, h.top, p[1] - h.cy);
      dummy.position.copy(v);
      dummy.quaternion.copy(q);
      world.localToWorld(v);
      const s = PIN_PX * per * v.distanceTo(camera.position);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      rims.setMatrixAt(i, dummy.matrix);
      faces.setMatrixAt(i, dummy.matrix);
      const a = h.px(v);
      // 44 x 44 round the pin's round head
      return { x: a.x - 22, y: a.y - lift * PIN_PX - 22, w: 44, h: 44 };
    });
    rims.instanceMatrix.needsUpdate = true;
    faces.instanceMatrix.needsUpdate = true;
  }
  colors();

  return {
    show,
    update,
    aim,
    tall: () => (cur ? TALL_CHECK : TALL),
    tint,
    painting: () => Boolean(cur ? t < end + DOT_S || dim < 1 : dim),
    place,
    taps: () => rects,
    pinAt(x, y) {
      // the nearest pin whose rect holds the point
      let best = -1;
      let bd = Infinity;
      rects.forEach((r, i) => {
        const d = Math.hypot(x - r.x - 22, y - r.y - 22);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && d < bd) {
          best = i;
          bd = d;
        }
      });
      return best;
    },
    state: () => (!cur ? (alpha > 0 ? "back" : "off") : t < WAIT_S ? "dive" : t < end ? "scan" : "answer"),
    dispose() {
      settle(false);
      own.forEach((o) => o.dispose());
      rims.dispose();
      faces.dispose();
    },
  };
}

import type { Object3D, PerspectiveCamera, Vector3 } from "three";
import type { Rect } from "./types";

/* A scene's arrival (spec-final 3.4), shared by the phone scenes and the
 * city. Pure math on objects the scene hands in (types only from three, so
 * importing this from a scene chunk never pulls three in).
 *
 * - The carry: the phone's screen starts where the last stage's phone
 *   screen was (`from`, box px), holds there for the sweep's first 120 ms,
 *   then glides into its own pose on one critically damped spring for
 *   position and scale (ω 18: within 0.2% by 480 ms, so at rest by 600).
 *   It moves `g`, a group the scene puts round its phone rig, which is
 *   identity at rest.
 * - The plain settle (no `from`): q runs 1 to 0 on the same kind of spring
 *   (ω 12, within 1% by about 550 ms), and the scene scales its own small
 *   arrival offsets by it. */

const HOLD_S = 0.12;
const W_CARRY = 18;
const W_SETTLE = 12;
/** at rest then, snapped: what is left is under 0.6% of the start (ω 12
 * at 600 ms: (1 + 7.2)·e^-7.2 = 0.006; the carry's ω 18 after its hold:
 * 0.002) */
const DONE_S = 0.6;

/** One step of a critically damped spring toward 0, exact for any dt (the
 * numbers of _lib/hand.ts, copied). */
function crit(x: number, v: number, w: number, dt: number): [number, number] {
  const e = Math.exp(-w * dt);
  const j = v + w * x;
  return [(x + j * dt) * e, (v - w * j * dt) * e];
}

export type CarryFrom = {
  /** where the last phone's screen was, box px */
  from: Rect;
  /** where this phone's screen is at rest, box px */
  to: Rect;
  /** the middle of this phone's screen, world */
  at: Vector3;
  camera: PerspectiveCamera;
  toBox(p: Vector3): { x: number; y: number };
  /** two scratch vectors */
  tmp: [Vector3, Vector3];
};

export type Arrival = {
  /** the plain settle's amount: 1 when it starts, 0 at rest (0 in a carry) */
  q(): number;
  start(c?: CarryFrom): void;
  /** true while anything still moves */
  update(dt: number): boolean;
};

export function arrival(g: Object3D | null): Arrival {
  let q = 0;
  let v = 0;
  let el = 0;
  let carried = false;
  let s0 = 1;
  // the offset at q = 1 (world) and the point the scale is about (clones
  // of the scene's own vectors: no three import here)
  let off: Vector3 | null = null;
  let c: Vector3 | null = null;

  // (g stays identity until the first carry sets c and off)
  const put = () => {
    if (!g || !c || !off) return;
    const k = carried ? q : 0;
    const s = 1 + (s0 - 1) * k;
    g.scale.setScalar(s);
    g.position.copy(c).multiplyScalar(1 - s).addScaledVector(off, k);
  };

  return {
    q: () => (carried ? 0 : q),
    start(f) {
      q = 1;
      v = 0;
      el = 0;
      carried = false;
      if (g && f && f.from.h > 1 && f.to.h > 1) {
        const { at, camera, toBox } = f;
        const [r, u] = f.tmp;
        camera.updateMatrixWorld();
        // px per world unit at the screen's depth, along the camera's up (a
        // plane parallel to the image maps affinely, and pixels are square:
        // the same along its right, with y the other way)
        const D = 0.01;
        u.setFromMatrixColumn(camera.matrixWorld, 1);
        const k = (toBox(r.copy(u).multiplyScalar(D).add(at)).y - toBox(at).y) / D;
        if (Math.abs(k) > 1e-3) {
          r.setFromMatrixColumn(camera.matrixWorld, 0);
          off = r.multiplyScalar((f.from.x + f.from.w / 2 - f.to.x - f.to.w / 2) / -k).addScaledVector(u, (f.from.y + f.from.h / 2 - f.to.y - f.to.h / 2) / k).clone();
          c = at.clone();
          s0 = f.from.h / f.to.h;
          carried = true;
        }
      }
      put();
    },
    update(dt) {
      if (q === 0) return false;
      el += dt;
      if (carried && el < HOLD_S) return true;
      [q, v] = crit(q, v, carried ? W_CARRY : W_SETTLE, dt);
      if (el >= DONE_S) q = 0;
      put();
      return true;
    },
  };
}

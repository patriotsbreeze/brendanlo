import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { clamp, damp, easeInOut, lerp, smooth, span } from "../../../../_worlds/kit/motion";
import type { Stage } from "../../../../_worlds/kit/stage";
import { ARCH_Z, EYE, START, TALL, type Shape } from "../arch";

/* The walk. Each stop says what it wants in the picture and from which side;
 * how far back to stand is worked out from the space the page leaves free, so
 * the same stop fits a laptop and a phone. Scroll says how far along you are:
 * still while a stop's sign is up, walking down the middle of the road from
 * one to the next. */

export type Rect = { x: number; y: number; w: number; h: number };
export type Stop = {
  id: string;
  /** The middle of what has to be seen, and its size, in metres. */
  at: [number, number, number];
  w: number;
  h: number;
  /** Degrees left of straight ahead, and down. */
  yaw: number;
  pitch?: number;
  /** On a phone, if it wants something narrower. */
  slim?: { at?: [number, number, number]; w: number; h: number; yaw?: number; pitch?: number };
};
type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; fov: number; sx: number; sy: number };
export type Hold = { from: number; to: number };

const KEYS = ["x", "y", "z", "yaw", "pitch", "fov", "sx", "sy"] as const;
const RAD = Math.PI / 180;
/** As far from the middle of the road as you can step back before the far trees. */
const BACK = 3.7;

export function makeWalk(stage: Stage, o: { stops: Stop[]; shape: Shape; free(id: string, w: number, h: number): Rect; holds(): Hold[]; reduced: boolean; arrive(i: number): void; cut(): void }) {
  const cam: PerspectiveCamera = stage.camera;
  let poses: Pose[] = [];
  let holds: Hold[] = [];
  let p = -1;
  let to = 0;
  let near = -1;
  let jump: { from: Pose; i: number; t: number; time: number } | null = null;
  const pose: Pose = { x: 0, y: EYE, z: 16, yaw: 0, pitch: 0, fov: 40, sx: 0, sy: 0 };
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  let zoom: Pose | null = null;
  let zoomK = 0;
  let gone = 0;
  const ahead = new Vector3();

  const isTall = () => stage.size.w / stage.size.h < TALL;

  function solve(s: Stop): Pose {
    const { w: W, h: H } = stage.size;
    const tall = isTall();
    if (s.id === "start") {
      const k = START[o.shape];
      return { x: 0, y: EYE, z: ARCH_Z + k.back, yaw: 0, pitch: 0, fov: k.fov, sx: 0, sy: k.up - 0.5 };
    }
    const q = tall && s.slim ? { ...s, ...s.slim } : s;
    const r = o.free(s.id, W, H);
    let fov = tall ? 48 : 40;
    const f = H / 2 / Math.tan((fov / 2) * RAD);
    let d = Math.max((q.w * f) / r.w, (q.h * f) / r.h);
    const yaw = q.yaw * RAD;
    const pitch = (q.pitch ?? 0) * RAD;
    const cp = Math.cos(pitch);
    // where the street is too narrow to stand back far enough, a wider lens
    const side = Math.abs(Math.sin(yaw)) * cp;
    const room = side > 0.5 ? (Math.abs(q.at[0]) + BACK) / side : d;
    if (d > room) {
      fov = (2 * Math.atan(((H / 2) * d) / (f * room))) / RAD;
      d = room;
    }
    return {
      x: q.at[0] + Math.sin(yaw) * cp * d,
      y: Math.max(0.5, q.at[1] + Math.sin(pitch) * d),
      z: q.at[2] + Math.cos(yaw) * cp * d,
      yaw,
      pitch,
      fov,
      sx: (r.x + r.w / 2) / W - 0.5,
      sy: (r.y + r.h / 2) / H - 0.5,
    };
  }
  function measure() {
    poses = o.stops.map(solve);
    holds = o.holds();
    to = at(window.scrollY);
    if (p < 0) p = to;
    if (o.reduced) p = Math.round(to);
    stage.wake();
  }
  /** Scroll as a place on the street: 2 is standing at the third stop, 2.5 halfway to the fourth. */
  function at(y: number) {
    for (let i = 0; i < holds.length; i++) {
      if (y < holds[i].from) {
        const a = i ? holds[i - 1].to : 0;
        return i === 0 ? 0 : i - 1 + span(y, a, holds[i].from);
      }
      if (y <= holds[i].to) return i;
    }
    return holds.length - 1;
  }
  const between = (a: Pose, b: Pose, t: number, out: Pose) => {
    const leave = smooth(span(t, 0, 0.42));
    const come = smooth(span(t, 0.56, 1));
    const mid: Pose = { x: 0, y: EYE, z: 0, yaw: 0, pitch: 0, fov: lerp(a.fov, b.fov, t), sx: 0, sy: isTall() ? -0.02 : 0.08 };
    for (const k of KEYS) out[k] = k === "z" ? lerp(a.z, b.z, smooth(t)) : lerp(lerp(a[k], mid[k], leave), b[k], come);
  };

  const onScroll = () => {
    to = at(window.scrollY);
    zoom = null;
    if (o.reduced) {
      const i = Math.round(to);
      if (i !== Math.round(p)) {
        p = i;
        o.cut();
      }
    } else if (Math.abs(to - p) > 1.3 && !jump) jump = { from: { ...pose }, i: 0, t: 0, time: 1.1 + Math.min(0.9, Math.abs(to - p) * 0.12) };
    stage.wake();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  const off = stage.onResize(measure);
  const ro = new ResizeObserver(() => measure());
  ro.observe(document.body);

  function step(dt: number): boolean {
    let live = false;
    const before = { x: pose.x, z: pose.z };
    if (jump) {
      jump.t = Math.min(1, jump.t + dt / jump.time);
      const i = Math.floor(to);
      const goal = { ...pose };
      if (i >= poses.length - 1) Object.assign(goal, poses[poses.length - 1]);
      else between(poses[i], poses[i + 1], to - i, goal);
      between(jump.from, goal, easeInOut(jump.t), pose);
      p = to;
      if (jump.t >= 1) jump = null;
      live = true;
    } else {
      if (!o.reduced) p = Math.abs(to - p) < 4e-4 ? to : damp(p, to, 5.5, dt);
      live = p !== to && !o.reduced;
      const i = Math.min(poses.length - 1, Math.floor(p));
      if (i >= poses.length - 1 || p === i) Object.assign(pose, poses[i]);
      else between(poses[i], poses[i + 1], p - i, pose);
    }
    const i = Math.round(jump ? to : p);
    if (i !== near) {
      near = i;
      o.arrive(i);
    }
    const zk = zoom ? 1 : 0;
    if (zoomK !== zk) {
      zoomK = o.reduced ? zk : Math.abs(zoomK - zk) < 1e-3 ? zk : damp(zoomK, zk, 6, dt);
      live = true;
    }
    if (zoom) last = zoom;
    look.x = damp(look.x, look.tx, 4, dt);
    look.y = damp(look.y, look.ty, 4, dt);
    if (Math.abs(look.x - look.tx) + Math.abs(look.y - look.ty) > 1e-3) live = true;

    const q = { ...pose };
    if (zoomK > 0 && last) for (const k of KEYS) q[k] = lerp(pose[k], last[k], smooth(zoomK));
    gone += Math.hypot(pose.x - before.x, pose.z - before.z);
    const speed = Math.min(1, Math.hypot(pose.x - before.x, pose.z - before.z) / Math.max(1e-3, dt) / 2.5);
    sway = damp(sway, o.reduced ? 0 : speed, 5, dt);
    if (sway > 0.01) live = true;
    const bob = Math.sin(gone * 4.4) * 0.022 * sway;
    const roll = Math.sin(gone * 2.2) * 0.0035 * sway;
    const c = Math.cos(q.yaw);
    const s = Math.sin(q.yaw);
    cam.position.set(q.x + look.x * 0.16 * c, q.y + bob + look.y * 0.06, q.z - look.x * 0.16 * s);
    cam.rotation.set(-q.pitch + look.y * 0.02, q.yaw - look.x * 0.045, roll, "YXZ");
    cam.fov = q.fov;
    const { w, h } = stage.size;
    // the middle of the picture is moved off the page's middle, not the
    // camera turned, so upright walls stay upright
    cam.setViewOffset(w, h, -q.sx * w, -q.sy * h, w, h);
    cam.updateMatrixWorld();
    cam.getWorldDirection(ahead);
    return live;
  }
  let sway = 0;
  let last: Pose | null = null;

  return {
    measure,
    step,
    look(x: number, y: number) {
      if (o.reduced) return;
      look.tx = x;
      look.ty = y;
    },
    /** A closer look at something from where you stand; null steps back. */
    zoom(s: Stop | null) {
      zoom = s ? solve(s) : null;
      stage.wake();
    },
    get zoomed() {
      return Boolean(zoom);
    },
    get place() {
      return jump ? to : p;
    },
    get pose() {
      return pose;
    },
    ahead,
    go(i: number) {
      p = to = i;
      Object.assign(pose, poses[i]);
    },
    solve,
    dispose() {
      off();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
    },
  };
}
export { clamp, MathUtils };

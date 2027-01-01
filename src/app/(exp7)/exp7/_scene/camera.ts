import { Vector3, type PerspectiveCamera } from "three";
import { damp, lerp, Spring } from "../../../_worlds/kit/motion";

/* A long lens looking down at a model. A view names the points that must be
 * seen and the free part of the screen they go in, in pixels; where the
 * camera stands for that is worked out, so a green sits right in any window
 * with the words beside it. */

export type Rect = { x0: number; y0: number; x1: number; y1: number };
export type Shot = {
  pts: Vector3[];
  /** Radians: round the scene (0 looks along -z), and down at it. */
  yaw: number;
  pitch: number;
  rect: Rect;
  /** Never closer than this many pixels to a unit. */
  most?: number;
};
type Pose = { x: number; y: number; z: number; far: number; yaw: number; pitch: number; ox: number; oy: number };
const KEYS = ["x", "y", "z", "far", "yaw", "pitch", "ox", "oy"] as const;

export const FOV = 21;

export function solve(s: Shot, w: number, h: number): Pose {
  const f = h / 2 / Math.tan((FOV * Math.PI) / 360);
  const right = new Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw));
  const back = new Vector3(Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch));
  const up = new Vector3().crossVectors(back, right);
  const mid = s.pts.reduce((a, p) => a.add(p), new Vector3()).multiplyScalar(1 / s.pts.length);
  const rw = s.rect.x1 - s.rect.x0;
  const rh = s.rect.y1 - s.rect.y0;
  let far = 40;
  const v = new Vector3();
  const b = { x0: 0, x1: 0, y0: 0, y1: 0 };
  for (let i = 0; i < 12; i++) {
    b.x0 = b.y0 = 1e9;
    b.x1 = b.y1 = -1e9;
    for (const p of s.pts) {
      v.subVectors(p, mid);
      const d = far - v.dot(back);
      const x = (v.dot(right) / d) * f;
      const y = -(v.dot(up) / d) * f;
      b.x0 = Math.min(b.x0, x);
      b.x1 = Math.max(b.x1, x);
      b.y0 = Math.min(b.y0, y);
      b.y1 = Math.max(b.y1, y);
    }
    const k = Math.max((b.x1 - b.x0) / rw, (b.y1 - b.y0) / rh);
    far *= k;
    if (s.most) far = Math.max(far, f / s.most);
  }
  return {
    x: mid.x,
    y: mid.y,
    z: mid.z,
    far,
    yaw: s.yaw,
    pitch: s.pitch,
    ox: (b.x0 + b.x1) / 2 + w / 2 - (s.rect.x0 + s.rect.x1) / 2,
    oy: (b.y0 + b.y1) / 2 + h / 2 - (s.rect.y0 + s.rect.y1) / 2,
  };
}

export function rig(camera: PerspectiveCamera, reduced: boolean) {
  camera.fov = FOV;
  const at = Object.fromEntries(KEYS.map((k) => [k, new Spring(0, 0.62, 1)])) as Record<(typeof KEYS)[number], Spring>;
  let look = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  let near = 1;
  let nearTo = 1;
  let shake = 0;
  let size = { w: 1, h: 1 };

  function place() {
    const p = Object.fromEntries(KEYS.map((k) => [k, at[k].x])) as Pose;
    const yaw = p.yaw + tilt.x * 0.045;
    const pitch = p.pitch - tilt.y * 0.03;
    const far = p.far * near;
    camera.position.set(p.x + Math.sin(yaw) * Math.cos(pitch) * far, p.y + Math.sin(pitch) * far, p.z + Math.cos(yaw) * Math.cos(pitch) * far);
    camera.lookAt(p.x, p.y, p.z);
    camera.near = Math.max(1, Math.min(9, far - 40));
    camera.far = far + 130;
    camera.setViewOffset(size.w, size.h, p.ox + Math.sin(shake * 60) * shake * 14, p.oy + Math.cos(shake * 47) * shake * 14, size.w, size.h);
  }

  return {
    at,
    resize(w: number, h: number) {
      size = { w, h };
    },
    go(s: Shot, cut = false) {
      const p = solve(s, size.w, size.h);
      for (const k of KEYS) {
        // the short way round
        if (k === "yaw") p.yaw = at.yaw.x + (((((p.yaw - at.yaw.x) % 6.2832) + 9.4248) % 6.2832) - 3.1416);
        if (cut || reduced) at[k].set(p[k]);
        else at[k].to = p[k];
      }
      place();
    },
    look(x: number, y: number) {
      look = { x, y };
    },
    /** Lean in: 1 as framed, less is closer. */
    lean(k: number) {
      nearTo = k;
    },
    jolt(k: number) {
      if (!reduced) shake = Math.min(0.5, shake + k);
    },
    step(dt: number): boolean {
      let busy = false;
      for (const k of KEYS) if (at[k].step(dt)) busy = true;
      const lx = reduced ? 0 : look.x;
      const ly = reduced ? 0 : look.y;
      tilt.x = damp(tilt.x, lx, 4, dt);
      tilt.y = damp(tilt.y, ly, 4, dt);
      near = damp(near, reduced ? 1 : nearTo, 3, dt);
      shake = shake > 0.004 ? lerp(shake, 0, 1 - Math.exp(-9 * dt)) : 0;
      if (Math.abs(tilt.x - lx) + Math.abs(tilt.y - ly) > 0.002 || Math.abs(near - nearTo) > 0.0005 || shake) busy = true;
      place();
      return busy;
    },
  };
}

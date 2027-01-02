import { DataTexture, FloatType, NearestFilter, Quaternion, RGBAFormat, Vector3 } from "three";

/* The ribbon's path.
 *
 * A real ribbon doesn't stretch. It can bend about its own width, twist about
 * its own length and, a little, steer sideways. So a shape here is those three
 * as numbers along its length, and the path comes from adding them up from an
 * anchor in the middle of the view. Two shapes blend by blending the numbers,
 * which keeps the ribbon a ribbon at every moment between them.
 *
 * s is a place on the path, 0 at the anchor. The frame at s: x along the
 * ribbon, y across it, z out of its printed side. */

export const N = 1024;
export const DS = 0.08;
export const MID = 512;
export const S_MIN = -MID * DS;
export const S_MAX = (N - 1 - MID) * DS;

const RAD = Math.PI / 180;

export type Shape = {
  /** radians per step, N of each: bend, twist, steer */
  w: Float32Array;
  pos: Vector3;
  rot: Quaternion;
};

/** A stretch of the path that turns, in degrees over the whole stretch.
 * soft: how much of it eases in and out, 0..1. */
export type Run = { at: number; len: number; bend?: number; twist?: number; steer?: number; soft?: number };

export function shape(o: { pos: [number, number, number]; yaw?: number; pitch?: number; roll?: number; runs: Run[]; extra?: (s: number) => number }): Shape {
  const w = new Float32Array(N * 3);
  for (const r of o.runs) {
    const soft = Math.max(0.02, r.soft ?? 1);
    // a flat top with raised-cosine ends; its area is 1 - soft / 2
    const rate = DS / (r.len * (1 - soft / 2));
    const a = Math.max(0, Math.floor((r.at - S_MIN) / DS));
    const b = Math.min(N - 1, Math.ceil((r.at + r.len - S_MIN) / DS));
    for (let i = a; i <= b; i++) {
      const u = (S_MIN + (i + 0.5) * DS - r.at) / r.len;
      if (u <= 0 || u >= 1) continue;
      const e = Math.min(u, 1 - u) / (soft / 2);
      const k = rate * RAD * (e >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * e));
      w[i * 3] += (r.bend ?? 0) * k;
      w[i * 3 + 1] += (r.twist ?? 0) * k;
      w[i * 3 + 2] += (r.steer ?? 0) * k;
    }
  }
  if (o.extra) for (let i = 0; i < N; i++) w[i * 3] += o.extra(S_MIN + (i + 0.5) * DS) * DS;
  const rot = new Quaternion()
    .setFromAxisAngle(new Vector3(0, 1, 0), (o.yaw ?? 0) * RAD)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (o.pitch ?? 0) * RAD))
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (o.roll ?? 0) * RAD));
  return { w, pos: new Vector3(...o.pos), rot };
}

/** The path as it is now, and the texture the shaders read it from. */
export function makeFrames() {
  const data = new Float32Array(N * 2 * 4); // row 0: position. row 1: quaternion
  const texture = new DataTexture(data, N, 2, RGBAFormat, FloatType);
  texture.minFilter = texture.magFilter = NearestFilter;
  const w = new Float32Array(N * 3);
  const pos = new Vector3();
  const rot = new Quaternion();
  const q = new Quaternion();
  const dq = new Quaternion();
  const half = new Quaternion();
  const p = new Vector3();
  const t = new Vector3();
  const Q = N * 4;

  const put = (i: number) => {
    data[i * 4] = p.x;
    data[i * 4 + 1] = p.y;
    data[i * 4 + 2] = p.z;
    data[Q + i * 4] = q.x;
    data[Q + i * 4 + 1] = q.y;
    data[Q + i * 4 + 2] = q.z;
    data[Q + i * 4 + 3] = q.w;
  };
  /** one step along the ribbon (dir 1) or back (-1), using step k's turn */
  const step = (k: number, dir: 1 | -1) => {
    const b = w[k * 3] * dir;
    const tw = w[k * 3 + 1] * dir;
    const st = w[k * 3 + 2] * dir;
    half.set(tw * 0.25, b * 0.25, st * 0.25, 1).normalize(); // half the turn, small angles
    dq.set(tw * 0.5, b * 0.5, st * 0.5, 1).normalize();
    t.set(DS * dir, 0, 0).applyQuaternion(half).applyQuaternion(q);
    p.add(t);
    q.multiply(dq).normalize();
  };

  return {
    texture,
    data,
    /** Three shapes at once: a to b by t, then to c by u (the open sheet's). */
    blend(a: Shape, b: Shape, k: number, c?: Shape, u = 0) {
      for (let i = 0; i < w.length; i++) w[i] = a.w[i] + (b.w[i] - a.w[i]) * k;
      pos.lerpVectors(a.pos, b.pos, k);
      rot.slerpQuaternions(a.rot, b.rot, k);
      if (c && u > 0) {
        for (let i = 0; i < w.length; i++) w[i] += (c.w[i] - w[i]) * u;
        pos.lerp(c.pos, u);
        rot.slerp(c.rot, u);
      }
      p.copy(pos);
      q.copy(rot);
      put(MID);
      for (let i = MID; i < N - 1; i++) {
        step(i, 1);
        put(i + 1);
      }
      p.copy(pos);
      q.copy(rot);
      for (let i = MID; i > 0; i--) {
        step(i - 1, -1);
        put(i - 1);
      }
      texture.needsUpdate = true;
    },
    /** The point at (s, v), v -1..1 across, and the frame there. */
    at(s: number, v: number, width: number, out: { p: Vector3; q: Quaternion }) {
      const f = Math.min(N - 1.001, Math.max(0, (s - S_MIN) / DS));
      const i = Math.floor(f);
      const k = f - i;
      out.p.set(
        data[i * 4] + (data[i * 4 + 4] - data[i * 4]) * k,
        data[i * 4 + 1] + (data[i * 4 + 5] - data[i * 4 + 1]) * k,
        data[i * 4 + 2] + (data[i * 4 + 6] - data[i * 4 + 2]) * k,
      );
      out.q.set(data[Q + i * 4], data[Q + i * 4 + 1], data[Q + i * 4 + 2], data[Q + i * 4 + 3]);
      t.set(0, (v * width) / 2, 0).applyQuaternion(out.q);
      out.p.add(t);
      return out;
    },
    dispose: () => texture.dispose(),
  };
}
export type Frames = ReturnType<typeof makeFrames>;

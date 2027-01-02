import { Quaternion, Vector3, type Ray } from "three";
import { DS, S_MIN, type Frames } from "./frames";
import { W } from "./shapes";

/** Where a ray first meets the ribbon: s along it, v across it, and whether
 * that is its printed side. Walks the path two steps at a time as flat
 * panels; a thousand triangles or so is nothing. */
export function pickRibbon(ray: Ray, f: Frames, from: number, to: number): { s: number; v: number; front: boolean; point: Vector3; far: number } | null {
  let best: { s: number; v: number; front: boolean; point: Vector3; far: number } | null = null;
  const a = { p: new Vector3(), q: new Quaternion() };
  const n = new Vector3();
  const x = new Vector3();
  const y = new Vector3();
  const hit = new Vector3();
  const step = DS * 2;
  for (let s = Math.max(S_MIN, from); s < to; s += step) {
    f.at(s + step / 2, 0, W, a);
    n.set(0, 0, 1).applyQuaternion(a.q);
    const d = ray.direction.dot(n);
    if (Math.abs(d) < 1e-3) continue;
    const t = (n.dot(a.p) - n.dot(ray.origin)) / d;
    if (t < 0.5 || (best && t > best.far)) continue;
    hit.copy(ray.direction).multiplyScalar(t).add(ray.origin).sub(a.p);
    x.set(1, 0, 0).applyQuaternion(a.q);
    y.set(0, 1, 0).applyQuaternion(a.q);
    const ds = hit.dot(x);
    const v = (hit.dot(y) / W) * 2;
    if (Math.abs(ds) > step * 0.56 || Math.abs(v) > 1) continue;
    best = { s: s + step / 2 + ds, v, front: d < 0, point: hit.clone().add(a.p), far: t };
  }
  return best;
}

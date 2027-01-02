import { Matrix4, Vector3 as V3, type Mesh, type PerspectiveCamera, type Vector3 } from "three";
import type { Bench, Role } from "./bench";
import { RIGHT, type StopId } from "../_lib/look";
import { monotone } from "./curve";

/* The camera. A shot says which parts of a machine to hold and which way to
 * look; how near to stand is worked out, so that they just fill the part of
 * the window the words leave free, on any screen. */

/** t: on the machine's own clock. zoom over 1 goes nearer than a fit. up and
 * over move the picture by a share of the free space. */
export type Shot = { t: number; az: number; el: number; fit?: Role[]; zoom?: number; up?: number; over?: number };
export type Key = Shot & { bench: Bench; at?: Vector3[]; /** 1: the whole window, not just the machine's part */ wide?: number };

const DEG = Math.PI / 180;
const FOV = 24;
export type Pose = { x: number; y: number; z: number; az: number; el: number; /** pixels to a unit, at the point */ ppu: number; /** where on the screen the point sits */ sx: number; sy: number; fov: number };

export function region(W: number, H: number, narrow: boolean, wide: number, id?: StopId) {
  if (narrow) return { x: 12, y: 72, w: W - 24, h: H * 0.955 - 72 };
  const l = W < 1000 ? 0.45 : id === "takes" ? 0.36 : 0.415;
  // the buttons at the foot stay at the left, so a machine there ends above them
  if (id && RIGHT.has(id)) return { x: W * 0.035, y: 82, w: (W * (1 - l) - 34) * 0.97, h: H - 82 - 92 };
  return wide ? { x: W * 0.045, y: 86, w: W * 0.91, h: H - 86 - 34 } : { x: W * l, y: 82, w: W * (1 - l) - 34, h: H - 82 - 34 };
}

/** Points on what each part of a machine is made of, in the world. */
export function outline(b: Bench) {
  const out: Record<Role, V3[]> = { machine: [], screen: [], drum: [] };
  const m = new Matrix4();
  b.group.updateMatrixWorld(true);
  for (const p of b.parts)
    p.body.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh || "isInstancedMesh" in mesh) return;
      m.copy(mesh.matrixWorld);
      const a = mesh.geometry.attributes.position;
      const step = Math.max(1, Math.floor(a.count / 90));
      for (let i = 0; i < a.count; i += step) out[p.role].push(new V3().fromBufferAttribute(a, i).applyMatrix4(m));
    });
  return out;
}

export function fitted(k: Key, W: number, H: number, narrow: boolean): Pose {
  const pts = k.at ?? (k.fit ?? ["machine", "screen", "drum"]).flatMap((r) => k.bench.outline[r]);
  const r = region(W, H, narrow, k.wide ?? 0, k.bench.id);
  const el = k.el * DEG;
  const az = k.az * DEG;
  const dir = new V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const right = new V3(Math.cos(az), 0, -Math.sin(az));
  const up = new V3().crossVectors(dir, right);
  const lo = new V3(1e9, 1e9, 1e9);
  const hi = lo.clone().negate();
  for (const p of pts) {
    lo.min(p);
    hi.max(p);
  }
  const c = lo.clone().add(hi).multiplyScalar(0.5);
  let ppu = 50;
  let mx = 0;
  let my = 0;
  const d = new V3();
  for (let n = 0; n < 5; n++) {
    const far = H / ppu / (2 * Math.tan((FOV * DEG) / 2));
    let x0 = 1e9;
    let x1 = -1e9;
    let y0 = 1e9;
    let y1 = -1e9;
    for (const p of pts) {
      d.subVectors(p, c);
      const s = (ppu * far) / Math.max(1, far - d.dot(dir));
      const x = d.dot(right) * s;
      const y = d.dot(up) * s;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const f = Math.min(r.w / (x1 - x0), r.h / (y1 - y0)) * (n === 4 ? (k.zoom ?? 1) : 1);
    ppu *= f;
    mx = ((x0 + x1) / 2) * f;
    my = ((y0 + y1) / 2) * f;
  }
  return { x: c.x, y: c.y, z: c.z, az: k.az, el: k.el, ppu, sx: r.x + r.w * (0.5 + (k.over ?? 0)) - mx, sy: r.y + r.h * (0.5 - (k.up ?? 0)) + my, fov: FOV };
}

const NAMES = ["x", "y", "z", "az", "el", "sx", "sy"] as const;
/** The whole film, for a window of this size. */
export function filmed(keys: Key[], W: number, H: number, narrow: boolean) {
  const ts = keys.map((k) => k.t);
  const ps = keys.map((k) => fitted(k, W, H, narrow));
  const ch = NAMES.map((n) => [n, monotone(ts, ps.map((p) => p[n]))] as const);
  const ppu = monotone(ts, ps.map((p) => Math.log(p.ppu)));
  return (t: number): Pose => {
    const v = { ppu: Math.exp(ppu(t)), fov: FOV } as Pose;
    for (const [n, f] of ch) v[n] = f(t);
    return v;
  };
}

export const blend = (a: Pose, b: Pose, u: number): Pose => {
  const m = (p: number, q: number) => p + (q - p) * u;
  const v = { ppu: Math.exp(m(Math.log(a.ppu), Math.log(b.ppu))), fov: Math.exp(m(Math.log(a.fov), Math.log(b.fov))) } as Pose;
  for (const n of NAMES) v[n] = m(a[n], b[n]);
  return v;
};

const dir = new V3();
export function aim(cam: PerspectiveCamera, p: Pose, W: number, H: number, target: Vector3) {
  const el = p.el * DEG;
  const az = p.az * DEG;
  const dist = H / p.ppu / (2 * Math.tan((p.fov * DEG) / 2));
  target.set(p.x, p.y, p.z);
  dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  cam.position.copy(target).addScaledVector(dir, dist);
  cam.up.set(0, 1, 0);
  cam.lookAt(target);
  cam.fov = p.fov;
  cam.aspect = W / H;
  cam.near = Math.max(0.5, dist - 70);
  cam.far = dist + 260;
  cam.setViewOffset(W, H, W / 2 - p.sx, H / 2 - p.sy, W, H);
  cam.updateMatrixWorld();
}

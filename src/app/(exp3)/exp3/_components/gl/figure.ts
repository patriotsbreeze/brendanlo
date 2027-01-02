import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Vector3, type Material } from "three";
import { lerp } from "../../../../_worlds/kit/motion";
import { Build, lathe } from "./build";
import { mix } from "./palette";

/* A pickleball player: a small stylised person with a face, hair, kit and a
 * paddle, posed by where the hands, feet and hips are (knees and elbows
 * follow). One mesh each: the parts are moved on the way into its buffer. */

export type Pose = {
  /** Hips: forward, up. */
  hip: [number, number];
  lean: number;
  /** Shoulders turned back (minus) or through (plus). */
  twist: number;
  right: V3;
  left: V3;
  /** Which way the paddle points, and which way it faces is always near the net. */
  paddle: V3;
  footR: V3;
  footL: V3;
  look: number;
};
type V3 = [number, number, number];
export type Looks = { skin: string; hair: string; shirt: string; shorts: string; shoe: string; paddle: string; bun?: boolean; cap?: string };

export const READY: Pose = { hip: [-0.06, 0.84], lean: 0.34, twist: 0, right: [0.43, 1.0, 0.17], left: [0.42, 0.98, -0.06], paddle: [0.3, 0.92, -0.16], footR: [0.04, 0, 0.27], footL: [0.06, 0, -0.27], look: -0.1 };
export const BACK: Pose = { hip: [-0.12, 0.82], lean: 0.26, twist: -0.85, right: [-0.36, 0.9, 0.46], left: [0.32, 1.06, -0.2], paddle: [-0.8, 0.32, 0.42], footR: [-0.2, 0, 0.27], footL: [0.26, 0, -0.2], look: 0.02 };
export const HIGH: Pose = { hip: [0.02, 0.9], lean: 0.1, twist: 0.12, right: [0.42, 1.4, 0.4], left: [0.12, 1.08, -0.42], paddle: [0.12, 0.78, 0.5], footR: [-0.16, 0, 0.26], footL: [0.3, 0, -0.18], look: 0.05 };
export const LOW: Pose = { hip: [-0.02, 0.66], lean: 0.5, twist: 0.1, right: [0.55, 0.64, 0.38], left: [0.1, 0.98, -0.44], paddle: [0.28, -0.42, 0.6], footR: [-0.24, 0, 0.29], footL: [0.36, 0, -0.2], look: -0.3 };
export const THROUGH: Pose = { hip: [0.06, 0.86], lean: 0.24, twist: 0.72, right: [0.6, 1.28, -0.04], left: [0.02, 0.96, -0.4], paddle: [0.42, 0.86, -0.3], footR: [-0.1, 0, 0.24], footL: [0.32, 0, -0.2], look: 0.0 };

export const blend = (a: Pose, b: Pose, t: number): Pose => {
  const v = (p: V3, q: V3): V3 => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
  return {
    hip: [lerp(a.hip[0], b.hip[0], t), lerp(a.hip[1], b.hip[1], t)],
    lean: lerp(a.lean, b.lean, t),
    twist: lerp(a.twist, b.twist, t),
    right: v(a.right, b.right),
    left: v(a.left, b.left),
    paddle: v(a.paddle, b.paddle),
    footR: v(a.footR, b.footR),
    footL: v(a.footL, b.footL),
    look: lerp(a.look, b.look, t),
  };
};

const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

/** The bend of an arm or leg: a joint between two points, towards a side. */
function bend(a: Vector3, c: Vector3, l1: number, l2: number, side: Vector3, out: Vector3) {
  const d = Math.min(a.distanceTo(c), (l1 + l2) * 0.999);
  const dir = v().subVectors(c, a).normalize();
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  const n = side.clone().addScaledVector(dir, -side.dot(dir)).normalize();
  return out.copy(a).addScaledVector(dir, k).addScaledVector(n, h);
}

export function figure(material: Material, o: Looks) {
  // each part in its own space, y along the bone from 0 to its length
  type Part = { from: number; count: number; at: Matrix4 };
  const b = new Build();
  const parts: Record<string, Part> = {};
  const part = (name: string, f: () => void) => {
    const from = b.count;
    f();
    parts[name] = { from, count: b.count - from, at: new Matrix4() };
  };
  const limb = (r: [number, number][], c: string, gloss = 0.08) => b.add(lathe(r, 12), c, { gloss });
  const L = { upper: 0.29, fore: 0.27, thigh: 0.43, shin: 0.43 };
  const dark = mix(o.skin, "#5a2a3a", 0.25);
  for (const s of ["R", "L"]) {
    part(`upper${s}`, () => {
      limb([[0, -0.05], [0.04, -0.035], [0.055, 0.02], [0.05, 0.12], [0.041, L.upper], [0, L.upper + 0.03]], o.skin);
      limb([[0.03, -0.062], [0.062, -0.03], [0.07, 0.03], [0.072, 0.15], [0.067, 0.153], [0.05, 0.12]], o.shirt);
    });
    part(`fore${s}`, () => {
      limb([[0, -0.036], [0.038, -0.01], [0.044, 0.06], [0.034, 0.18], [0.027, L.fore], [0, L.fore + 0.02]], o.skin);
      if (s === "R") limb([[0.031, 0.205], [0.036, 0.21], [0.034, 0.25], [0.03, 0.253]], "#fbf0dc");
    });
    part(`hand${s}`, () => {
      b.ball([0.034, 0.05, 0.027], [0, 0.035, 0], o.skin, { seg: 10 });
      b.ball([0.013, 0.03, 0.013], [0.026, 0.03, 0.012], o.skin, { seg: 7, r: [0, 0, -0.5] });
    });
    part(`thigh${s}`, () => {
      limb([[0, -0.06], [0.07, -0.03], [0.086, 0.06], [0.074, 0.24], [0.056, L.thigh], [0, L.thigh + 0.04]], o.skin);
      limb([[0.05, -0.1], [0.095, -0.04], [0.106, 0.06], [0.112, 0.215], [0.104, 0.22], [0.09, 0.16]], o.shorts);
    });
    part(`shin${s}`, () => {
      limb([[0, -0.045], [0.054, -0.005], [0.06, 0.1], [0.044, 0.28], [0.034, L.shin - 0.03], [0, L.shin]], o.skin);
      limb([[0.043, 0.27], [0.05, 0.275], [0.047, 0.34], [0.043, L.shin - 0.01]], "#fbf0dc");
    });
    part(`foot${s}`, () => {
      b.ball([0.125, 0.05, 0.05], [0.055, 0.045, 0], o.shoe, { seg: 12 });
      b.ball([0.06, 0.06, 0.047], [-0.02, 0.066, 0], o.shoe, { seg: 10 });
      b.cut([[-0.075, -0.05], [0.1, -0.05], [0.17, -0.03], [0.18, 0], [0.17, 0.03], [0.1, 0.05], [-0.075, 0.05]], 0.026, [0, 0, 0], "#fff3dc", { r: [-Math.PI / 2, 0, 0], bevel: 0.008 });
      b.box(0.05, 0.012, 0.075, [0.05, 0.086, 0], "#fff3dc", { bevel: 0.004, r: [0, 0, -0.3] });
    });
  }
  part("hips", () => b.ball([0.12, 0.11, 0.158], [0, 0, 0], o.shorts, { seg: 14 }));
  part("neck", () => limb([[0.05, -0.03], [0.05, 0.05], [0.046, 0.11]], dark));
  part("head", () => {
    // facing +x, chin at 0
    b.ball([0.108, 0.128, 0.1], [0.0, 0.128, 0], o.skin, { seg: 18 });
    b.ball([0.074, 0.06, 0.072], [0.036, 0.055, 0], o.skin, { seg: 14 });
    b.ball([0.02, 0.022, 0.018], [0.112, 0.1, 0], mix(o.skin, "#e2604a", 0.18), { seg: 8 });
    for (const s of [-1, 1]) {
      b.ball([0.022, 0.03, 0.014], [-0.004, 0.11, s * 0.1], o.skin, { seg: 8 });
      b.ball([0.007, 0.016, 0.011], [0.1, 0.132, s * 0.038], "#241a2e", { seg: 8, gloss: 0.8 });
      b.ball([0.008, 0.005, 0.019], [0.102, 0.165, s * 0.04], o.hair, { seg: 6, r: [s * 0.18, 0, 0] });
      b.ball([0.006, 0.012, 0.016], [0.092, 0.092, s * 0.056], mix(o.skin, "#e2604a", 0.45), { seg: 6 });
    }
    b.tube([[0.098, 0.064, -0.022], [0.107, 0.056, 0], [0.098, 0.064, 0.022]], 0.0045, "#8a2f34", { smooth: 3, seg: 5 });
    if (o.cap) {
      b.turn([[0.113, 0], [0.115, 0.03], [0.1, 0.075], [0.055, 0.108], [0, 0.114]], [-0.004, 0.158, 0], o.cap, { seg: 18 });
      b.cut([[0.06, -0.09], [0.15, -0.075], [0.2, -0.035], [0.205, 0.035], [0.15, 0.075], [0.06, 0.09]], 0.014, [0, 0.16, 0], o.cap, { r: [-Math.PI / 2, 0.1, 0], bevel: 0.005 });
      b.ball([0.09, 0.06, 0.103], [-0.045, 0.13, 0], o.hair, { seg: 12 });
    } else {
      b.ball([0.115, 0.1, 0.112], [-0.018, 0.172, 0], o.hair, { seg: 16 });
      b.ball([0.08, 0.11, 0.106], [-0.05, 0.125, 0], o.hair, { seg: 14 });
      for (let i = 0; i < 5; i++) b.ball([0.045, 0.03, 0.036], [0.066 - Math.abs(i - 2) * 0.012, 0.222 - Math.abs(i - 2) * 0.012, (i - 2) * 0.036], o.hair, { seg: 8 });
      if (o.bun) {
        b.ball(0.055, [-0.12, 0.24, 0], o.hair, { seg: 12 });
        b.ball([0.024, 0.024, 0.05], [-0.09, 0.215, 0], "#ff7d5c", { seg: 8 });
      }
    }
  });
  part("paddle", () => {
    // the handle is at 0, the face above it, flat to x
    b.cyl(0.018, 0.017, 0.15, [0, -0.06, 0], "#2b2438", { seg: 10 });
    const face: [number, number][] = [];
    for (let i = 0; i <= 28; i++) {
      const a = -Math.PI / 2 + 0.32 + (i / 28) * (Math.PI * 2 - 0.64);
      const c = Math.cos(a);
      const q = Math.sin(a);
      face.push([Math.sign(c) * Math.abs(c) ** 0.62 * 0.1, 0.225 + Math.sign(q) * Math.abs(q) ** 0.62 * 0.135]);
    }
    b.cut(face, 0.022, [0.011, 0, 0], "#2b2438", { r: [0, -Math.PI / 2, 0], bevel: 0.006 });
    b.cut(face.map(([x, y]): [number, number] => [x * 0.88, 0.225 + (y - 0.225) * 0.9]), 0.026, [0.013, 0, 0], o.paddle, { r: [0, -Math.PI / 2, 0], bevel: 0.002, gloss: 0.35 });
  });
  // the trunk is one bending tube: rings from the hips to the collar
  const RINGS = 12;
  const SEG = 18;
  const trunkFrom = b.count;
  {
    const g = new BufferGeometry();
    const n = RINGS * (SEG + 1);
    g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(n * 3), 3));
    const idx: number[] = [];
    for (let r = 0; r < RINGS - 1; r++) for (let s = 0; s < SEG; s++) {
      const a = r * (SEG + 1) + s;
      idx.push(a, a + SEG + 2, a + 1, a, a + SEG + 1, a + SEG + 2);
    }
    g.setIndex(idx);
    b.add(g, o.shirt, { gloss: 0.05 });
  }
  const geo = b.geometry();
  const rest = (geo.getAttribute("position").array as Float32Array).slice();
  const restN = (geo.getAttribute("normal").array as Float32Array).slice();
  const mesh = new Mesh(geo, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  /** Shoulders, elbows, wrists, hips, knees, ankles, as the app draws them. */
  const joints = { shR: v(), shL: v(), elR: v(), elL: v(), wrR: v(), wrL: v(), hiR: v(), hiL: v(), knR: v(), knL: v(), anR: v(), anL: v() };
  const bone = (at: Matrix4, a: Vector3, c: Vector3, front: Vector3) => {
    const y = v().subVectors(c, a).normalize();
    const z = v().crossVectors(front, y).normalize();
    const x = v().crossVectors(y, z);
    at.makeBasis(x, y, z).setPosition(a);
  };
  const FX = v(1, 0, 0);
  const width = [0.128, 0.13, 0.126, 0.12, 0.118, 0.123, 0.134, 0.147, 0.158, 0.156, 0.12, 0.062];
  const depth = [0.108, 0.108, 0.102, 0.096, 0.094, 0.098, 0.106, 0.112, 0.11, 0.098, 0.074, 0.055];

  function pose(p: Pose) {
    const j = joints;
    const hip = v(p.hip[0], p.hip[1], 0);
    const up = v(Math.sin(p.lean), Math.cos(p.lean), 0);
    const chest = hip.clone().addScaledVector(up, 0.46);
    const hy = p.twist * 0.35;
    const across = (a: number) => v(Math.sin(a), 0, Math.cos(a));
    const sh = across(p.twist);
    const hi = across(hy);
    j.shR.copy(chest).addScaledVector(sh, 0.185).addScaledVector(up, -0.02);
    j.shL.copy(chest).addScaledVector(sh, -0.185).addScaledVector(up, -0.02);
    j.hiR.copy(hip).addScaledVector(hi, 0.095);
    j.hiL.copy(hip).addScaledVector(hi, -0.095);
    j.wrR.set(...p.right);
    j.wrL.set(...p.left);
    const reach = (s: Vector3, w: Vector3) => {
      const d = w.distanceTo(s);
      const max = (L.upper + L.fore) * 0.985;
      if (d > max) w.sub(s).multiplyScalar(max / d).add(s);
    };
    reach(j.shR, j.wrR);
    reach(j.shL, j.wrL);
    j.anR.set(p.footR[0], p.footR[1] + 0.08, p.footR[2]);
    j.anL.set(p.footL[0], p.footL[1] + 0.08, p.footL[2]);
    bend(j.shR, j.wrR, L.upper, L.fore, v(-0.5, -0.8, 0.35), j.elR);
    bend(j.shL, j.wrL, L.upper, L.fore, v(-0.4, -0.8, -0.5), j.elL);
    bend(j.hiR, j.anR, L.thigh, L.shin, v(1, 0.1, 0.25), j.knR);
    bend(j.hiL, j.anL, L.thigh, L.shin, v(1, 0.1, -0.25), j.knL);
    bone(parts.upperR.at, j.shR, j.elR, FX);
    bone(parts.upperL.at, j.shL, j.elL, FX);
    bone(parts.foreR.at, j.elR, j.wrR, v(0, 0, 1));
    bone(parts.foreL.at, j.elL, j.wrL, v(0, 0, 1));
    bone(parts.handR.at, j.wrR, v().subVectors(j.wrR, j.elR).add(j.wrR), v(0, 0, 1));
    bone(parts.handL.at, j.wrL, v().subVectors(j.wrL, j.elL).add(j.wrL), v(0, 0, 1));
    bone(parts.thighR.at, j.hiR, j.knR, FX);
    bone(parts.thighL.at, j.hiL, j.knL, FX);
    bone(parts.shinR.at, j.knR, j.anR, FX);
    bone(parts.shinL.at, j.knL, j.anL, FX);
    parts.footR.at.makeRotationY(-0.16).setPosition(p.footR[0], p.footR[1], p.footR[2]);
    parts.footL.at.makeRotationY(0.12).setPosition(p.footL[0], p.footL[1], p.footL[2]);
    parts.hips.at.makeRotationY(hy).setPosition(hip);
    const base = chest.clone().addScaledVector(up, 0.06);
    const top = base.clone().add(v(Math.sin(p.lean) * 0.05 + 0.012, 0.085, 0));
    bone(parts.neck.at, base, top, FX);
    parts.head.at.makeRotationZ(p.look).setPosition(top.x + 0.006, top.y - 0.012, top.z);
    const grip = v().subVectors(j.wrR, j.elR).normalize().multiplyScalar(0.05).add(j.wrR);
    bone(parts.paddle.at, grip, v(...p.paddle).normalize().add(grip), FX);

    const pos = geo.getAttribute("position") as BufferAttribute;
    const nor = geo.getAttribute("normal") as BufferAttribute;
    const P = pos.array as Float32Array;
    const N = nor.array as Float32Array;
    for (const q of Object.values(parts)) {
      const m = q.at.elements;
      for (let i = q.from * 3, e = (q.from + q.count) * 3; i < e; i += 3) {
        const [x, y, z] = [rest[i], rest[i + 1], rest[i + 2]];
        P[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
        P[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        P[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        const [a, c, d] = [restN[i], restN[i + 1], restN[i + 2]];
        N[i] = m[0] * a + m[4] * c + m[8] * d;
        N[i + 1] = m[1] * a + m[5] * c + m[9] * d;
        N[i + 2] = m[2] * a + m[6] * c + m[10] * d;
      }
    }
    for (let r = 0; r < RINGS; r++) {
      const t = r / (RINGS - 1);
      const tw = lerp(hy, p.twist, t);
      const c = v().lerpVectors(hip, base, t * 1.02).addScaledVector(FX, -Math.sin(t * Math.PI) * 0.02);
      c.addScaledVector(up, -0.03 + t * 0.03);
      const side = across(tw);
      const front = v().crossVectors(up, side).normalize();
      for (let s = 0; s <= SEG; s++) {
        const a = (s / SEG) * Math.PI * 2;
        const [ca, sa] = [Math.cos(a), Math.sin(a)];
        const i = (trunkFrom + r * (SEG + 1) + s) * 3;
        const wx = width[r] * sa;
        const dz = depth[r] * ca;
        P[i] = c.x + side.x * wx + front.x * dz;
        P[i + 1] = c.y + side.y * wx + front.y * dz;
        P[i + 2] = c.z + side.z * wx + front.z * dz;
        const nx = sa / width[r];
        const nz = ca / depth[r];
        const l = Math.hypot(nx, nz);
        const lift = r > 8 ? 0.9 : 0;
        let [ax, ay, az] = [(side.x * nx + front.x * nz) / l + up.x * lift, (side.y * nx + front.y * nz) / l + up.y * lift, (side.z * nx + front.z * nz) / l];
        const q = Math.hypot(ax, ay, az);
        [ax, ay, az] = [ax / q, ay / q, az / q];
        N[i] = ax;
        N[i + 1] = ay;
        N[i + 2] = az;
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
  pose(READY);
  return { mesh, joints, pose, paddle: () => v(...[0, 0.225, 0]).applyMatrix4(parts.paddle.at) };
}
export type Figure = ReturnType<typeof figure>;

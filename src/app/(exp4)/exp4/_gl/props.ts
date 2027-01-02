import { InstancedMesh, Matrix4, Mesh, Quaternion, Euler, Vector3, type Material } from "three";
import { seeded } from "../../../_worlds/kit/motion";
import { cap, skin, smin } from "./sdf";
import { Parts, type Stuff } from "./parts";

/* What is lying about: a bowl of popcorn, tapes, a mug, and the wires. */

const LABELS = ["#dc4a1e", "#e2a11f", "#1b7370", "#f4e8cc", "#7a3a17"];

/** A video cassette on its side: x wide, y thick. */
function tape(p: Parts, x: number, y: number, z: number, ry: number, i: number) {
  const s: Stuff = { color: "#1d1714", rough: 0.45 };
  p.slab(0.19, 0.026, 0.105, 0.003, s, { x, y, z: z + 0.05, ry }, 0.003);
  p.slab(0.15, 0.017, 0.001, 0.001, { color: LABELS[i % 5], rough: 0.8 }, { x: x + Math.sin(ry) * 0.001, y, z: z + 0.0515, ry }, 0.0004);
}

export function clutter(mat: Material, wide: boolean, sit: { x: number; z: number }) {
  const p = new Parts();
  const rnd = seeded(8);
  const stack = (x: number, y: number, z: number, n: number) => {
    for (let i = 0; i < n; i++) tape(p, x + (rnd() - 0.5) * 0.02, y + 0.014 + i * 0.0275, z, (rnd() - 0.5) * 0.25, i + Math.floor(rnd() * 5));
  };
  if (wide) {
    stack(-1.02, 0.03, 1.12, 5);
    stack(0.52, 0.03, 1.34, 3);
    tape(p, -0.72, 0.045, 1.32, 0.7, 1);
    stack(1.72, 0.802, 0.62, 4);
  } else {
    stack(0.66, 0.03, 1.12, 3);
  }
  // a mug
  const mx = sit.x + 0.62;
  const mz = sit.z - (wide ? 0.42 : 0.1);
  p.rod(0.042, 0.09, { color: "#dc4a1e", rough: 0.24 }, { x: mx, y: 0.04, z: mz });
  p.rod(0.036, 0.004, { color: "#2a140a", rough: 0.15 }, { x: mx, y: 0.127, z: mz });
  p.ring(0.026, 0.007, { color: "#dc4a1e", rough: 0.24 }, { x: mx + 0.047, y: 0.084, z: mz });
  // wires, out from under the heap and away along the wall
  const wire: Stuff = { color: "#17100d", rough: 0.5 };
  const run = wide
    ? [
        [[-1.9, 0.05, 0.5], [-2.35, 0.05, 0.62], [-2.7, 0.05, 0.4], [-3.2, 0.05, 0.25], [-3.8, 0.05, 0.2]],
        [[1.5, 0.05, 0.3], [2.4, 0.05, 1.1], [2.85, 0.05, 0.9], [2.7, 0.05, 0.3], [3.6, 0.05, 0.1]],
        [[0.3, 0.05, 0.9], [0.46, 0.05, 1.12], [0.62, 0.05, 1.0], [0.52, 0.05, 0.7], [0.4, 0.05, 0.4]],
      ]
    : [[[0.6, 0.05, 0.5], [1.1, 0.05, 0.9], [1.2, 0.05, 0.4], [1.3, 0.05, 0.1]]];
  for (const r of run) p.pipe(r as [number, number, number][], 0.0085, wire, {}, 60);
  // and down the front of the heap, from one set to another
  if (wide) {
    p.pipe([[-0.9, 1.68, 0.36], [-1.08, 1.5, 0.52], [-1.1, 1.1, 0.5], [-1.09, 0.6, 0.42], [-1.1, 0.2, 0.3]], 0.0075, wire, {}, 40);
    p.pipe([[0.74, 1.6, 0.4], [0.78, 1.3, 0.5], [0.76, 0.9, 0.46]], 0.007, wire, {}, 30);
  }
  // popcorn bowl
  const bx = sit.x - 0.62;
  const bz = sit.z - (wide ? 0.34 : 0.1);
  p.rod(0.085, 0.09, { color: "#f4e8cc", rough: 0.22 }, { x: bx, y: 0.035, z: bz }, 0.135);
  p.ring(0.134, 0.007, { color: "#dc4a1e", rough: 0.3 }, { x: bx, y: 0.124, z: bz, rx: Math.PI / 2 });
  const things = new Mesh(p.done(), mat);

  // the corn: one puffed shape many times over, that jumps when tapped
  const puff = (x: number, y: number, z: number) => {
    let d = 9;
    for (const [a, b, c, r] of [[0, 0, 0, 0.011], [0.011, 0.004, 0.003, 0.009], [-0.009, 0.007, 0.004, 0.0085], [0.001, 0.004, -0.011, 0.009], [-0.003, 0.012, -0.001, 0.0085]])
      d = smin(d, cap(x, y, z, [a, b, c], [a, b + 0.001, c], r), 0.004);
    return d;
  };
  const N = 70;
  const corn = new InstancedMesh(
    skin(puff, [-0.024, -0.016, -0.024], [0.024, 0.026, 0.024], 0.0078, (_x, y) => ({ color: y < -0.004 ? "#e2a11f" : "#fbeec8", rough: 0.8 })),
    mat,
    N,
  );
  const seat: { x: number; y: number; z: number; q: Quaternion; s: number; v: number; h: number; vx: number; vz: number; ox: number; oz: number }[] = [];
  for (let i = 0; i < N; i++) {
    const a = rnd() * 6.283;
    const out = i > N - 7;
    const r = out ? 0.2 + rnd() * 0.16 : Math.sqrt(rnd()) * 0.115;
    seat.push({
      x: bx + Math.cos(a) * r,
      y: out ? 0.055 : 0.112 + (1 - r / 0.115) * 0.042 + rnd() * 0.012,
      z: bz + Math.sin(a) * r,
      q: new Quaternion().setFromEuler(new Euler(rnd() * 6, rnd() * 6, rnd() * 6)),
      s: 0.85 + rnd() * 0.5,
      v: 0,
      h: 0,
      vx: 0,
      vz: 0,
      ox: 0,
      oz: 0,
    });
  }
  const M = new Matrix4();
  const P = new Vector3();
  const S = new Vector3();
  const lay = () => {
    seat.forEach((c, i) => {
      M.compose(P.set(c.x + c.ox, c.y + c.h, c.z + c.oz), c.q, S.setScalar(c.s));
      corn.setMatrixAt(i, M);
    });
    corn.instanceMatrix.needsUpdate = true;
  };
  lay();
  corn.frustumCulled = false;
  let busy = false;
  return {
    things,
    corn,
    bowl: { x: bx, z: bz },
    pop() {
      busy = true;
      seat.forEach((c, i) => {
        if (i % 2) return;
        c.v = 1 + Math.random() * 1.6;
        c.vx = (Math.random() - 0.5) * 0.3;
        c.vz = (Math.random() - 0.5) * 0.3;
      });
    },
    step(dt: number) {
      if (!busy) return;
      busy = false;
      for (const c of seat) {
        if (c.v === 0 && c.h === 0) continue;
        c.v -= 6.5 * dt;
        c.h += c.v * dt;
        c.ox += c.vx * dt;
        c.oz += c.vz * dt;
        if (c.h <= 0) {
          // back where it was: the bowl is never empty
          c.h = c.v = 0;
          c.ox = c.oz = 0;
        } else busy = true;
      }
      lay();
    },
  };
}

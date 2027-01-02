import { Group, Vector3 } from "three";
import { clamp, damp, Spring } from "../../../../_worlds/kit/motion";
import { Bag, bent, orb, pill, ring, turned } from "../build";
import { C, type Look } from "../look";
import { FLOOR } from "../physics";

/* Every roadside course has a dinosaur. This one watches the ball. */

export function makeDino(look: Look, x: number, z: number, turn: number, size = 1) {
  const group = new Group();
  group.position.set(x, FLOOR, z);
  group.rotation.y = turn;
  group.scale.setScalar(size);

  // faces +x, tail behind
  const skin = C.sky;
  const spot = "#2f8fc4";
  const b = new Bag();
  b.add(
    bent(
      [
        [-4.1, 0.55, 0.5],
        [-3.1, 0.75, 0.1],
        [-2, 1.35, -0.1],
        [-0.9, 1.85, 0],
        [0.2, 1.95, 0],
        [0.95, 2.0, 0],
        [1.3, 2.25, 0],
      ],
      (t) => 0.05 + 0.97 * Math.sin(Math.min(1, t * 1.02) ** 1.25 * Math.PI * 0.86) ** 1.25,
      56,
      24,
    ),
    skin,
  );
  for (const [lx, lz, lean] of [
    [0.55, 0.55, 0.05],
    [0.55, -0.55, -0.05],
    [-1.15, 0.56, 0.05],
    [-1.15, -0.56, -0.05],
  ]) {
    b.add(
      turned(
        [
          [0, 0],
          [0.36, 0],
          [0.4, 0.06],
          [0.38, 0.16],
          [0.3, 0.32],
          [0.3, 0.8],
          [0.42, 1.4],
          [0.3, 1.75],
          [0, 1.8],
        ],
        20,
      ),
      skin,
      { x: lx, z: lz, rx: lean },
    );
    for (const k of [-0.5, 0, 0.5]) b.add(orb(0.1, 10, 8), C.white, { x: lx + 0.34 * Math.cos(k), y: 0.09, z: lz + 0.34 * Math.sin(k), s: [0.8, 0.8, 0.9] });
  }
  // spots laid on the back
  for (const [u, side, r] of [
    [-1.9, 0.35, 0.3],
    [-1.25, -0.3, 0.38],
    [-0.85, 0.62, 0.3],
    [-0.3, 0.05, 0.42],
    [-0.35, -0.75, 0.28],
    [0.35, 0.55, 0.36],
    [0.45, -0.45, 0.3],
    [-2.7, 0.02, 0.2],
  ]) {
    const bodyR = u < -2 ? 0.72 + (u + 2) * 0.36 : 1;
    const y0 = u < -2 ? 1.35 + (u + 2) * 0.55 : 1.9;
    const a = side;
    b.add(orb(r, 18, 12), spot, { x: u, y: y0 + Math.cos(a) * (bodyR - 0.045), z: Math.sin(a) * (bodyR - 0.045), rx: a, s: [1, 0.2, 1] });
  }
  group.add(b.mesh(look.gloss));

  // the neck turns at a striped scarf
  const neck = new Group();
  neck.position.set(1.05, 2.15, 0);
  const n = new Bag();
  n.add(
    bent(
      [
        [-0.3, -0.35, 0],
        [0.25, 0.35, 0],
        [0.7, 1.3, 0],
        [0.85, 2.3, 0],
        [1.05, 3.0, 0],
      ],
      (t) => 0.62 - 0.36 * Math.min(1, t * 1.5) ** 0.8,
      36,
      20,
    ),
    skin,
  );
  for (let i = 0; i < 3; i++) n.add(ring(0.5 - i * 0.045, 0.1, 32, 10), i % 2 ? C.white : C.red, { x: 0.12 + i * 0.09, y: 0.12 + i * 0.16, rx: Math.PI / 2, ry: 0.0, rz: -0.52, s: [1, 1, 1] });
  group.add(neck);
  neck.add(n.mesh(look.gloss));

  const head = new Group();
  head.position.set(1.08, 3.05, 0);
  const h = new Bag();
  h.add(orb(0.46, 28, 20), skin, { x: 0.12, y: 0.08, s: [1.05, 0.9, 0.95] });
  h.add(pill(0.31, 0.3, 20), skin, { x: 0.58, y: -0.05, rz: Math.PI / 2, s: [0.92, 1, 1.12] });
  for (const s of [-1, 1]) {
    h.add(orb(0.17, 18, 14), C.white, { x: 0.3, y: 0.36, z: s * 0.25 });
    h.add(orb(0.1, 14, 10), C.plum, { x: 0.4, y: 0.385, z: s * 0.285 });
    h.add(orb(0.035, 8, 6), C.white, { x: 0.475, y: 0.44, z: s * 0.29 });
    h.add(orb(0.035, 8, 6), spot, { x: 0.98, y: 0.09, z: s * 0.12 });
    h.add(orb(0.1, 12, 8), "#f58ba0", { x: 0.42, y: 0.02, z: s * 0.375, s: [1, 0.8, 0.35] });
  }
  // a smile
  h.add(
    bent(
      [
        [0.48, -0.02, 0.36],
        [0.74, -0.14, 0.31],
        [0.93, -0.14, 0],
        [0.74, -0.14, -0.31],
        [0.48, -0.02, -0.36],
      ],
      0.022,
      24,
      6,
    ),
    C.plum,
  );
  head.add(h.mesh(look.gloss));
  neck.add(head);

  const nod = new Spring(0, 1.6, 0.35);
  let yaw = 0;
  let pitch = 0;
  const v = new Vector3();
  return {
    group,
    nod() {
      nod.v = 5;
    },
    /** Look at a point in the world. */
    step(dt: number, at: Vector3 | null): boolean {
      let ty = 0;
      let tp = 0;
      if (at) {
        v.copy(at);
        group.worldToLocal(v);
        v.sub(neck.position);
        ty = clamp(Math.atan2(-v.z, v.x), -1.25, 1.25);
        tp = clamp((v.y - 2.4) / 9, -0.5, 0.2);
      }
      const py = yaw;
      const pp = pitch;
      yaw = damp(yaw, ty, 3.2, dt);
      pitch = damp(pitch, tp, 3.2, dt);
      const busy = nod.step(dt);
      neck.rotation.set(0, yaw * 0.55, pitch * 0.5 + nod.x * 0.12, "YZX");
      head.rotation.set(0, yaw * 0.6, pitch * 0.9 - nod.x * 0.35, "YZX");
      return busy || Math.abs(yaw - py) + Math.abs(pitch - pp) > 0.0004;
    },
  };
}

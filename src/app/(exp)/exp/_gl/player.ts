import type { BufferGeometry, Color, Vector3 } from "three";
import type * as Kit from "./kit";

/* pickle-ai's stand-in player: a faceless, matte figure in a ready stance,
 * knees bent and the paddle up in front, dressed as a player (a shirt,
 * shorts, court shoes) with a real paddle's shape (a blue face in a dark
 * edge guard, a wrapped grip). It is not anyone: no face, no texture, no
 * footage.
 * The tap step's phone films it, and its joints are where the app's pose
 * overlay draws its dots (COCO's shoulders, elbows, wrists, hips, knees and
 * ankles, lib/pose/skeleton.ts in pickle-ai).
 *
 * One geometry, colored per vertex (body, kit and paddle), so the whole
 * figure is one draw call. Built in feet, facing +x, y up, its right hand
 * at +z; scaled to scene units by the caller's ft. Only geometries the
 * other scenes already use (cylinders, icosahedra, poly.ts's outlines),
 * so the figure adds no three code; three comes in as k (kit.ts). */

/** The app's skeleton bones (BONES, lib/pose/skeleton.ts), by joint index:
 * left and right shoulder, elbow, wrist, hip, knee, ankle (COCO's order). */
export const BONES: [number, number][] = [
  [0, 1],
  [0, 2],
  [2, 4],
  [1, 3],
  [3, 5],
  [0, 6],
  [1, 7],
  [6, 7],
  [6, 8],
  [8, 10],
  [7, 9],
  [9, 11],
];

// The ready stance, in feet (a 5 ft 9 in player, crouched to about 5 ft 3):
// feet wider than the shoulders, knees over the toes, hips back, the trunk
// 20 degrees forward, both hands in front at the waist. Joint order as above.
const JOINTS = [
  [0.44, 4.36, -0.66],
  [0.44, 4.36, 0.66],
  [0.6, 3.46, -0.88],
  [0.64, 3.42, 0.9],
  [1.24, 3.4, -0.2],
  [1.3, 3.36, 0.3],
  [-0.14, 2.72, -0.34],
  [-0.14, 2.72, 0.34],
  [0.42, 1.48, -0.74],
  [0.46, 1.5, 0.76],
  [-0.05, 0.3, -0.82],
  [0.02, 0.3, 0.84],
];
// limbs, joint to joint, and their radii: upper arms, forearms, thighs, shins
const LIMBS = [
  [0, 2, 0.15],
  [1, 3, 0.15],
  [2, 4, 0.125],
  [3, 5, 0.125],
  [6, 8, 0.25],
  [7, 9, 0.25],
  [8, 10, 0.18],
  [9, 11, 0.18],
];
// the trunk's radius against height, from the hips (0) to the neck (1)
const TRUNK = [0.47, 0.5, 0.46, 0.53, 0.63, 0.66, 0.59, 0.42, 0.24];

export type Player = {
  geometry: BufferGeometry;
  /** The joints, in the geometry's space (scene units), BONES' order. */
  joints: Vector3[];
  /** Corners of a box round the figure, paddle included (scene units). */
  hull: Vector3[];
  /** The top of the head, for a pin. */
  head: Vector3;
};

/**
 * body: the figure's color; paddle: the paddle's (both linear, as three's
 * Color holds them). light: where the key light comes from, in the
 * figure's own space. The light is baked into the vertex colors (a key, a
 * sky fill, and darker toward the ground), so the figure draws unlit, as
 * a matte model would look under one lamp.
 */
export function makePlayer(k: typeof Kit, ft: number, body: Color, paddle: Color, light: Vector3): Player {
  const v = (x: number, y: number, z: number) => new k.Vector3(x, y, z);
  const J = JOINTS.map(([x, y, z]) => v(x, y, z));
  const q = new k.Quaternion();
  /** A part built along y, stood between a and b. */
  const along = (g: BufferGeometry, a: Vector3, b: Vector3) => {
    q.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
    const m = a.clone().lerp(b, 0.5);
    return g.applyQuaternion(q).translate(m.x, m.y, m.z);
  };
  /** A ball (an ellipsoid with ry, rz) at c. */
  const ball = (c: Vector3, r: number, ry = r, rz = r, detail = 2) =>
    new k.IcosahedronGeometry(1, detail).scale(r, ry, rz).translate(c.x, c.y, c.z);
  // the kit: a shirt, shorts and shoes over the matte body, and the
  // paddle's face, its edge guard (the caller's paddle color) and grip
  const shirt = new k.Color(0xf0a640);
  const shorts = new k.Color(0x23262b);
  const shoe = new k.Color(0xf4f4f1);
  const face = new k.Color(0x2f6fd6);
  const grip = new k.Color(0xf4f4f1);
  const parts: BufferGeometry[] = [];
  const add = (g: BufferGeometry, c = body) => {
    // merge() needs the same attributes on every part, and no groups
    const n = g.getAttribute("position").count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute("color", new k.BufferAttribute(a, 3)).clearGroups();
    parts.push(g);
  };
  /** A capsule from a to b. */
  const limb = (a: Vector3, b: Vector3, r: number, c = body, cb = c) => {
    add(along(new k.CylinderGeometry(r, r, a.distanceTo(b), 14, 1, true), a, b), c);
    add(ball(a, r), c);
    add(ball(b, r), cb);
  };

  for (const [a, b, r] of LIMBS) limb(J[a], J[b], r);
  // sleeves to mid upper arm, shorts to mid thigh, a little wider than the limb
  for (const [a, b, r] of LIMBS.slice(0, 2)) limb(J[a], J[a].clone().lerp(J[b], 0.55), r * 1.22, shirt);
  for (const [a, b, r] of LIMBS.slice(4, 6)) limb(J[a], J[a].clone().lerp(J[b], 0.5), r * 1.16, shorts);
  // feet, pointing a little out
  for (const [i, out] of [
    [10, -0.12],
    [11, 0.12],
  ]) {
    limb(J[i].clone().add(v(-0.18, -0.16, 0)), J[i].clone().add(v(0.62, -0.18, out)), 0.14, shoe);
  }
  // shoulders, so the arms meet the trunk; hands
  add(ball(J[0], 0.19), shirt);
  add(ball(J[1], 0.19), shirt);
  add(ball(J[4].clone().add(v(0.08, 0, 0)), 0.14, 0.12, 0.11));
  add(ball(J[5].clone().add(v(0.08, 0, 0)), 0.14, 0.12, 0.11));

  // pelvis, and the trunk: a cylinder shaped to TRUNK, flattened front to
  // back, leaned forward along hip-centre to shoulder-centre
  const hipC = J[6].clone().lerp(J[7], 0.5);
  const shC = J[0].clone().lerp(J[1], 0.5);
  add(ball(hipC.clone().add(v(0, 0.06, 0)), 0.4, 0.38, 0.56), shorts);
  {
    const len = hipC.distanceTo(shC) + 0.06;
    const trunk = new k.CylinderGeometry(1, 1, len, 28, 16);
    const p = trunk.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) / len + 0.5) * (TRUNK.length - 1);
      const k = Math.min(TRUNK.length - 2, Math.floor(t));
      const r = TRUNK[k] + (TRUNK[k + 1] - TRUNK[k]) * (t - k);
      p.setXYZ(i, p.getX(i) * r * 0.6, p.getY(i), p.getZ(i) * r);
    }
    trunk.computeVertexNormals();
    // the shirt: the trunk, worn a touch loose
    trunk.scale(1.04, 1, 1.04);
    add(along(trunk, hipC, shC.clone().add(v(0, 0.06, 0))), shirt);
  }

  // neck and head: an egg, no features, tipped forward with the trunk
  const headC = shC.clone().add(v(0.24, 0.62, 0));
  limb(shC.clone().add(v(0.05, 0.1, 0)), headC.clone().add(v(-0.06, -0.2, 0)), 0.16);
  add(ball(v(0, 0, 0), 0.33, 0.4, 0.29, 3).rotateZ(-0.22).translate(headC.x, headC.y, headC.z));

  // the paddle, in the right hand, head up and a little forward, face to
  // the net: 16 in long, 7.75 in wide, a 5 in grip (USA Pickleball's limits
  // are 17 in and 24 in combined). A dark edge guard round a blue face,
  // the face a plate on each side, and a white wrapped grip with a butt cap.
  {
    const g0 = J[5].clone().add(v(0.1, -0.02, 0));
    const dir = v(0.5, 1, -0.12).normalize();
    const at = (s: number) => g0.clone().addScaledVector(dir, s);
    add(along(new k.CylinderGeometry(0.075, 0.08, 0.42, 14), at(-0.105), at(0.315)), grip);
    add(ball(at(-0.11), 0.09, 0.05, 0.09), paddle);
    const edge = k.extrude([k.squircle(0.65, 0.92, 0.24, 4, 8)], 0.04, { size: 0.012, thick: 0.012, segs: 2 });
    // stood along dir, its face toward +x (the net)
    add(along(edge.translate(0, 0, -0.02).rotateY(Math.PI / 2), at(0.315), at(1.235)), paddle);
    for (const side of [1, -1]) {
      const plate = k.flat(k.squircle(0.56, 0.83, 0.2, 4, 8));
      if (side < 0) plate.rotateY(Math.PI);
      add(along(plate.translate(0, 0, side * 0.034).rotateY(Math.PI / 2), at(0.315 + 0.045), at(1.235 - 0.045)), face);
    }
  }

  const geometry = k.merge(parts);
  parts.forEach((p) => p.dispose());
  const pos = geometry.getAttribute("position");
  const nor = geometry.getAttribute("normal");
  const col = geometry.getAttribute("color");
  const L = light.clone().normalize();
  const n = v(0, 0, 0);
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(nor, i);
    const y = Math.min(1, Math.max(0, pos.getY(i) / 2.2));
    const ao = 0.72 + 0.28 * y * y * (3 - 2 * y);
    const k = (0.34 + 0.56 * Math.max(0, n.dot(L)) + 0.08 * (1 + n.y)) * ao;
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
  geometry.scale(ft, ft, ft).computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const hull: Vector3[] = [];
  for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) hull.push(v(x, y, z));
  return {
    geometry,
    joints: J.map((j) => j.clone().multiplyScalar(ft)),
    hull,
    head: headC.add(v(0, 0.44, 0)).multiplyScalar(ft),
  };
}

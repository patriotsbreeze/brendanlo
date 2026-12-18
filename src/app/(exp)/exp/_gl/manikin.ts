import type { BufferGeometry, Material, Vector3 } from "three";
import type * as Kit from "./kit";

/* healthar's stand-in: a faceless cpr training manikin lying on its back,
 * one vertex-lit merged geometry (one draw call), built as player.ts builds the
 * pickle-ai stand-in: capsules and balls, a profiled trunk, the light baked
 * into the vertex colors. It is not anyone: no face, no hair, no fingers,
 * no texture.
 *
 * Built in metres in its own frame (lying along x, head at -x, its left at
 * -z, y up off the ground) and scaled by s scene units a metre. The joints
 * and sizes are the spec's prototype (round5 spec-healthar 5.2). Colors:
 * the app's patient near-white, DS.AR.Outline.color white 0.92 = #ebebeb
 * (HealthAR DesignSystem.swift:336), the legs a touch darker (#d7d7d7) to
 * read as a jumpsuit without a second color. Three comes in as k (kit.ts). */

// shoulders, elbows, wrists, hips, knees, ankles; left (-z) then right
const J: [number, number, number][] = [
  [-0.58, 0.13, -0.19],
  [-0.58, 0.13, 0.19],
  [-0.32, 0.07, -0.26],
  [-0.32, 0.07, 0.26],
  [-0.07, 0.06, -0.27],
  [-0.07, 0.06, 0.27],
  [0, 0.11, -0.1],
  [0, 0.11, 0.1],
  [0.45, 0.08, -0.11],
  [0.45, 0.08, 0.11],
  [0.88, 0.07, -0.12],
  [0.88, 0.07, 0.12],
];
// joint to joint, radius: upper arms, forearms, thighs, shins
const LIMBS: [number, number, number][] = [
  [0, 2, 0.045],
  [1, 3, 0.045],
  [2, 4, 0.038],
  [3, 5, 0.038],
  [6, 8, 0.07],
  [7, 9, 0.07],
  [8, 10, 0.05],
  [9, 11, 0.05],
];
// the trunk's half-width against length, hips (0) to shoulders (1)
const TRUNK = [0.15, 0.16, 0.15, 0.15, 0.16, 0.18, 0.18, 0.17, 0.13];
// half-depth (front to back) at the chest; the chest's surface is then at
// about y 0.225
const DEPTH_HALF = 0.11;
const TRUNK_Y = 0.115;
// TorsoMap.swift: the chest is 22% of the way from the shoulders' middle
// to the hips', and the ring 0.14 of the larger of the shoulder width and
// the torso length (facts.ts HEALTHAR)
export type Manikin = {
  geometry: BufferGeometry;
  /** left shoulder, right shoulder, left hip, right hip (scene units) */
  keypoints: Vector3[];
  /** TorsoMap's point, on the chest's surface */
  chest: Vector3;
  ringR: number;
  /** corners of a box round it */
  hull: Vector3[];
  /** the head's top and back, the shoulders' outsides and the hips: what
   * the picture must not cut */
  upper: Vector3[];
  /** Patch a material so the chest sinks by depth (scene units) times the
   * returned uniform's value, 0 to 1, with a smooth falloff round the chest. */
  press(m: Material, depth: number): { value: number };
};

export function makeManikin(k: typeof Kit, s: number, along: number, radius: number): Manikin {
  const v = (x: number, y: number, z: number) => new k.Vector3(x, y, z);
  const P = J.map(([x, y, z]) => v(x, y, z));
  const q = new k.Quaternion();
  const up = v(0, 1, 0);
  // the app's patient near-white, DS.AR.Outline.color white 0.92
  // (DesignSystem.swift:336); the legs a touch darker (spec-healthar 5.2)
  const top = new k.Color("#ebebeb");
  const legs = new k.Color("#d7d7d7");
  const parts: BufferGeometry[] = [];
  const add = (g: BufferGeometry, c = top) => {
    const n = g.getAttribute("position").count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute("color", new k.BufferAttribute(a, 3)).clearGroups();
    parts.push(g);
  };
  const ball = (c: Vector3, rx: number, ry = rx, rz = rx, d = 1) =>
    new k.IcosahedronGeometry(1, d).scale(rx, ry, rz).translate(c.x, c.y, c.z);
  const stick = (a: Vector3, b: Vector3, r: number, c = top) => {
    const g = new k.CylinderGeometry(r, r, a.distanceTo(b), 12, 1, true);
    q.setFromUnitVectors(up, b.clone().sub(a).normalize());
    const m = a.clone().lerp(b, 0.5);
    add(g.applyQuaternion(q).translate(m.x, m.y, m.z), c);
  };

  for (const [a, b, r] of LIMBS) stick(P[a], P[b], r, a >= 6 ? legs : top);
  // the joints' balls, the elbows and knees as wide as the limb
  P.forEach((p, i) => {
    if (i < 2 || i === 4 || i === 5 || i >= 10) return;
    const r = i < 4 ? 0.045 : i < 8 ? 0.075 : 0.055;
    add(ball(p, r), i >= 6 ? legs : top);
  });
  // mitten hands, palms down beside the hips, and feet with the toes up
  for (const i of [4, 5]) add(ball(P[i].clone().add(v(0.06, -0.01, 0)), 0.075, 0.035, 0.045));
  for (const i of [10, 11]) {
    add(ball(P[i], 0.05), legs);
    add(ball(P[i].clone().add(v(0.03, 0.07, 0)), 0.05, 0.1, 0.045), legs);
  }
  // shoulders: round caps the arms come out of
  add(ball(P[0].clone().add(v(0.02, 0, 0.02)), 0.07, 0.065, 0.065));
  add(ball(P[1].clone().add(v(0.02, 0, -0.02)), 0.07, 0.065, 0.065));
  // pelvis
  add(ball(v(0.0, 0.1, 0), 0.12, 0.1, 0.17), legs);

  // the trunk: a cylinder from the hips to the shoulders, shaped to TRUNK
  // and flattened front to back, its back on the ground
  {
    const x0 = 0.04;
    const x1 = -0.64;
    const len = x0 - x1;
    const g = new k.CylinderGeometry(1, 1, len, 24, 12);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      // y runs from the shoulders (-len/2) to the hips (len/2); laid along
      // x, its depth on y and its width on z (a cyclic swap of the axes, so
      // the winding holds)
      const y = p.getY(i);
      const t = (0.5 - y / len) * (TRUNK.length - 1);
      const j = Math.max(0, Math.min(TRUNK.length - 2, Math.floor(t)));
      const w = TRUNK[j] + (TRUNK[j + 1] - TRUNK[j]) * (t - j);
      // the chest rises a little toward the sternum
      const dz = DEPTH_HALF * (0.86 + 0.14 * Math.sin((t / (TRUNK.length - 1)) * Math.PI * 0.9));
      p.setXYZ(i, y + (x0 + x1) / 2, p.getZ(i) * dz + TRUNK_Y, p.getX(i) * w);
    }
    g.computeVertexNormals();
    add(g);
  }
  // neck and head: an egg, no features
  stick(v(-0.62, 0.11, 0), v(-0.72, 0.1, 0), 0.05);
  add(ball(v(-0.8, 0.1, 0), 0.11, 0.1, 0.09, 3));

  const geometry = k.merge(parts);
  parts.forEach((g) => g.dispose());
  // light baked in: a key from above the viewer's side, a sky fill, and
  // darker toward the ground
  const pos = geometry.getAttribute("position");
  const nor = geometry.getAttribute("normal");
  const col = geometry.getAttribute("color");
  const L = v(0.3, 0.9, 0.55).normalize();
  const n = v(0, 0, 0);
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(nor, i);
    const y = Math.min(1, Math.max(0, pos.getY(i) / 0.2));
    const ao = 0.6 + 0.4 * y * y * (3 - 2 * y);
    const f = (0.42 + 0.5 * Math.max(0, n.dot(L)) + 0.08 * (1 + n.y)) * ao;
    col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
  }
  geometry.scale(s, s, s).computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const hull: Vector3[] = [];
  for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) hull.push(v(x, y, z));

  const keypoints = [P[0], P[1], P[6], P[7]].map((p) => p.clone().multiplyScalar(s));
  const sh = P[0].clone().lerp(P[1], 0.5);
  const hp = P[6].clone().lerp(P[7], 0.5);
  const chest = sh.clone().lerp(hp, along);
  chest.y = 0.225;
  chest.multiplyScalar(s);
  const ringR = radius * Math.max(P[0].distanceTo(P[1]), sh.distanceTo(hp)) * s;
  const upper = [v(-0.92, 0.1, 0), v(-0.8, 0.2, 0), v(-0.58, 0.13, -0.27), v(-0.58, 0.13, 0.27), v(0, 0.2, -0.18), v(0, 0.2, 0.18)].map((p) =>
    p.multiplyScalar(s),
  );

  return {
    geometry,
    keypoints,
    chest,
    ringR,
    hull,
    upper,
    press(m, depth) {
      const u = { value: 0 };
      m.onBeforeCompile = (sh) => {
        sh.uniforms.press = u;
        sh.uniforms.chestP = { value: chest };
        sh.vertexShader = `uniform float press;uniform vec3 chestP;\n${sh.vertexShader}`.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
float pk=press*(1.-smoothstep(${(0.06 * s).toFixed(3)},${(0.2 * s).toFixed(3)},distance(transformed.xz,chestP.xz)))*step(chestP.y-${(0.12 * s).toFixed(3)},transformed.y);
transformed.y-=pk*${depth.toFixed(3)};
#ifdef USE_COLOR
vColor*=1.-.18*pk;
#endif`,
        );
      };
      // the vertex colors are set before begin_vertex in three's basic
      // shader, so the dent's shade is applied after both
      m.customProgramCacheKey = () => "manikin-press";
      return u;
    },
  };
}

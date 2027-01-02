import { Group, Mesh } from "three";
import { dress } from "./build";
import { both, carve, egg, join, mold, rod } from "./clay";
import { paint } from "./paint";

/* The training torso in the pharmacy window: a whole head, neck, shoulders
 * and trunk, in a warm brown with short dark hair and a teal shirt. Standing
 * up here, facing +z, its chest at 0. One clay field, worn three times. */

const mirror = (f: (x: number, y: number, z: number) => number) => (x: number, y: number, z: number) => f(Math.abs(x), y, z);

const trunk = mirror((x, y, z) => {
  let d = egg(x, y, z, 0, -0.01, -0.005, 0.176, 0.235, 0.112);
  d = join(d, egg(x, y, z, 0, -0.24, 0, 0.148, 0.2, 0.098), 0.06);
  d = join(d, egg(x, y, z, 0, -0.44, 0, 0.172, 0.14, 0.108), 0.09);
  d = join(d, egg(x, y, z, 0.078, 0.066, 0.052, 0.098, 0.074, 0.056), 0.05);
  d = join(d, rod(x, y, z, 0.17, 0.165, -0.022, 0.02, 0.262, -0.024, 0.044, 0.05), 0.05);
  d = join(d, egg(x, y, z, 0.203, 0.128, -0.006, 0.07, 0.078, 0.068), 0.045);
  d = join(d, rod(x, y, z, 0.214, 0.1, -0.004, 0.238, -0.06, -0.004, 0.056, 0.05), 0.03);
  // the hollow down the middle, and under the ribs
  d = carve(d, egg(x, y, z, 0, 0.05, 0.128, 0.012, 0.12, 0.018), 0.03);
  d = carve(d, egg(x, y, z, 0, -0.2, 0.118, 0.01, 0.13, 0.016), 0.03);
  return d;
});
const neck = mirror((x, y, z) => {
  let d = rod(x, y, z, 0, 0.21, -0.018, 0, 0.375, 0.002, 0.06, 0.053);
  d = join(d, rod(x, y, z, 0.022, 0.232, 0.05, 0.056, 0.38, 0.0, 0.012, 0.014), 0.025);
  return d;
});
const collar = mirror((x, y, z) => rod(x, y, z, 0.022, 0.196, 0.068, 0.15, 0.205, 0.02, 0.01, 0.012));
const skull = mirror((x, y, z) => {
  let d = egg(x, y, z, 0, 0.503, -0.012, 0.078, 0.094, 0.098);
  d = join(d, egg(x, y, z, 0, 0.44, 0.024, 0.058, 0.07, 0.062), 0.045);
  d = join(d, egg(x, y, z, 0.036, 0.455, 0.05, 0.024, 0.026, 0.024), 0.03);
  d = join(d, egg(x, y, z, 0, 0.392, 0.07, 0.022, 0.018, 0.018), 0.03);
  return d;
});
const face = mirror((x, y, z) => {
  let d = skull(x, y, z);
  // sockets, with a closed lid in each
  d = carve(d, egg(x, y, z, 0.032, 0.496, 0.1, 0.021, 0.015, 0.016), 0.018);
  d = join(d, egg(x, y, z, 0.032, 0.494, 0.071, 0.0185, 0.0125, 0.0145), 0.006);
  d = carve(d, rod(x, y, z, 0.017, 0.4885, 0.0865, 0.048, 0.4895, 0.0775, 0.0016), 0.004);
  // brow, nose, lips
  d = join(d, rod(x, y, z, 0.012, 0.517, 0.0835, 0.05, 0.516, 0.066, 0.008, 0.006), 0.014);
  d = join(d, rod(x, y, z, 0, 0.506, 0.084, 0, 0.464, 0.105, 0.0085, 0.0115), 0.014);
  d = join(d, egg(x, y, z, 0.011, 0.459, 0.096, 0.009, 0.0075, 0.01), 0.008);
  d = join(d, rod(x, y, z, 0, 0.4335, 0.0895, 0.02, 0.4305, 0.079, 0.0062, 0.003), 0.008);
  d = join(d, rod(x, y, z, 0, 0.4215, 0.0875, 0.016, 0.4235, 0.079, 0.0072, 0.004), 0.008);
  d = carve(d, rod(x, y, z, 0, 0.4278, 0.0965, 0.021, 0.4275, 0.0805, 0.0014), 0.003);
  // ears
  let e = egg(x, y, z, 0.081, 0.478, -0.008, 0.0125, 0.031, 0.019);
  e = carve(e, egg(x, y, z, 0.093, 0.48, 0.0, 0.0065, 0.02, 0.0105), 0.006);
  return join(d, e, 0.01);
});
const FOOT = -0.42;
const body = (x: number, y: number, z: number) => {
  // (the head and the chest are too far apart to shape each other: leaving out
  // the one that isn't near halves the work)
  let d = y > 0.38 ? neck(x, y, z) : join(trunk(x, y, z), neck(x, y, z), 0.05);
  if (y < 0.3) d = join(d, collar(x, y, z), 0.022);
  if (y > 0.28) d = join(d, face(x, y, z), 0.022);
  // cut flat at the waist and the arms, as training torsos are
  d = both(d, FOOT - y, 0.012);
  const ax = Math.abs(x);
  const arm = 0.0 - y + (0.19 - ax) * 0.25;
  return ax > 0.185 && y < 0.06 ? both(d, arm, 0.012) : d;
};
const hair = (x: number, y: number, z: number) => {
  // a short crop: the skull, a little bigger, down to a hairline
  const d = skull(x, y, z) - 0.0095 - 0.003 * Math.sin(x * 160) * Math.sin(y * 150 + z * 120);
  const line = 0.545 - y + Math.max(0, z + 0.03) * 0.35 - Math.max(0, -z - 0.01) * 1.25 - Math.max(0, Math.abs(x) - 0.05) * 0.25;
  return both(d, line, 0.008);
};
const shirt = (x: number, y: number, z: number) => {
  const d = join(trunk(x, y, z), neck(x, y, z), 0.05) - 0.009;
  const low = -0.405 - y;
  const ax = Math.abs(x);
  // round the neck, and short sleeves
  const hole = -egg(x, y, z, 0, 0.285, 0.03, 0.088, 0.075, 0.13);
  const sleeve = 0.02 - y + (0.19 - ax) * 0.25;
  let s = both(both(d, low, 0.006), hole, 0.008);
  if (ax > 0.185 && y < 0.09) s = both(s, sleeve, 0.006);
  return s;
};

/** The spot you push on, in the torso's own space. */
export const PUSH: [number, number] = [0, 0.005];

export function torso(coarse: boolean) {
  const g = new Group();
  const m = paint("DENT");
  const k = coarse ? 0.0125 : 0.0088;
  const part = (geo: ReturnType<typeof mold>, color: string, gloss: number) => {
    const x = new Mesh(dress(geo, color, { gloss }), m);
    x.castShadow = x.receiveShadow = true;
    g.add(x);
    return x;
  };
  const parts = [
    part(mold(body, [-0.31, -0.45, -0.17], [0.31, 0.36, 0.17], k * 1.7), "#b9744c", 0.16),
    part(mold(body, [-0.11, 0.345, -0.13], [0.11, 0.62, 0.14], k * 0.62), "#b9744c", 0.16),
    part(mold(hair, [-0.12, 0.39, -0.15], [0.12, 0.64, 0.12], k * 0.8), "#38242c", 0.2),
    part(mold(shirt, [-0.33, -0.45, -0.19], [0.33, 0.33, 0.19], k * 1.7), "#2f9a94", 0.06),
  ];
  return { group: g, material: m, parts };
}

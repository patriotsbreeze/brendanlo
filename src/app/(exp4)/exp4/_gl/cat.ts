import { Group, Mesh, type Material } from "three";
import { damp } from "../../../_worlds/kit/motion";
import { cap, ell, skin, smin, type Paint, type V } from "./sdf";

/* Tubes run warm, so there is a cat on the top one. It has opinions about
 * being tapped. Faces +z, paws in, about 45 cm long. */

function loaf(x: number, y: number, z: number) {
  const m = Math.abs(x);
  let d = ell(x, y, z, [0, 0.098, -0.05], [0.112, 0.1, 0.175]);
  d = smin(d, ell(m, y, z, [0.07, 0.07, -0.13], [0.062, 0.075, 0.09]), 0.05);
  d = smin(d, ell(x, y, z, [0, 0.088, 0.09], [0.088, 0.086, 0.08]), 0.06);
  d = smin(d, ell(m, y, z, [0.04, 0.022, 0.16], [0.028, 0.02, 0.05]), 0.03);
  return d + Math.sin(x * 120 + z * 70) * 0.0008;
}
function skull(x: number, y: number, z: number) {
  const m = Math.abs(x);
  let d = ell(x, y, z, [0, 0.03, 0.02], [0.068, 0.056, 0.058]);
  d = smin(d, ell(m, y, z, [0.02, 0.012, 0.066], [0.024, 0.018, 0.02]), 0.02);
  const ear = Math.max(cap(m, y, z, [0.04, 0.055, 0.004], [0.053, 0.112, -0.002], 0.028, 0.004), z - 0.012 - (y - 0.06) * 0.1);
  return smin(d, ear, 0.012);
}
const FUR = "#d9822b";
const BARS = "#a4511a";
const PALE = "#f0d2a4";
const tabby = (k: number) => (k > 0.35 ? BARS : FUR);
const paintLoaf: Paint = (x, y, z) => {
  if (y < 0.05 && z > 0.08) return { color: PALE, rough: 0.9, pat: "fabric" };
  const bars = Math.sin(z * 72 + Math.sin(x * 26) * 0.9 + y * 8);
  return { color: tabby(bars - (y < 0.07 ? 0.5 : 0)), rough: 0.9, pat: "fabric" };
};
const paintSkull: Paint = (x, y, z) => {
  const m = Math.abs(x);
  if (z > 0.05 && y < 0.024) {
    if (m < 0.007 && y > 0.013 && z > 0.08) return { color: "#c4573a", rough: 0.6 };
    return { color: PALE, rough: 0.9, pat: "fabric" };
  }
  // shut eyes
  if (Math.abs(y - 0.036 + Math.abs(m - 0.03) * -0.35) < 0.0036 && Math.abs(m - 0.03) < 0.015 && z > 0.04) return { color: "#3a1a0c", rough: 0.7 };
  if (y > 0.06 && z > 0.004 && m > 0.034 && m < 0.058 && y < 0.1) return { color: "#c98a6a", rough: 0.9 };
  const bars = y > 0.05 ? Math.sin(m * 190) : Math.sin(y * 170);
  return { color: tabby(bars), rough: 0.9, pat: "fabric" };
};
const T: V[] = [[0.0, 0, 0], [0.05, -0.02, 0.05], [0.075, -0.1, 0.066], [0.07, -0.18, 0.07], [0.045, -0.235, 0.076]];
const tailF = (x: number, y: number, z: number) => {
  let d = 9;
  for (let i = 0; i < T.length - 1; i++) d = smin(d, cap(x, y, z, T[i], T[i + 1], 0.02 - i * 0.0012), 0.012);
  return d;
};

export function cat(mat: Material, fine: boolean) {
  const k = fine ? 1 : 1.3;
  const group = new Group();
  const body = new Mesh(skin(loaf, [-0.17, -0.02, -0.27], [0.17, 0.23, 0.24], 0.0115 * k, paintLoaf), mat);
  const head = new Group();
  head.position.set(0.012, 0.128, 0.128);
  head.add(new Mesh(skin(skull, [-0.09, -0.05, -0.06], [0.09, 0.13, 0.11], 0.0056 * k, paintSkull), mat));
  const tail = new Group();
  tail.position.set(0.075, 0.032, -0.14);
  tail.rotation.y = -0.5;
  tail.add(new Mesh(skin(tailF, [-0.05, -0.28, -0.04], [0.12, 0.04, 0.12], 0.0085 * k, (_x, y) => ({ color: Math.sin(y * 110) > 0.2 || y < -0.21 ? BARS : FUR, rough: 0.9, pat: "fabric" })), mat));
  // the tail hangs off the front corner, where it gets in the way
  tail.position.set(0.12, 0.03, 0.17);
  group.add(body, head, tail);
  let up = 0;
  let upTo = 0;
  let flick = 0;
  return {
    group,
    poke() {
      upTo = 1;
      flick = 1;
    },
    step(dt: number, t: number, still: boolean) {
      if (still) return;
      upTo = Math.max(0, upTo - dt * 0.5);
      up = damp(up, upTo > 0 ? 1 : 0, 6, dt);
      flick = Math.max(0, flick - dt * 0.7);
      const idle = Math.max(0, Math.sin(t * 0.7)) ** 6;
      tail.rotation.z = Math.sin(t * 1.9) * 0.1 * (0.3 + idle) + Math.sin(t * 9) * 0.3 * flick;
      head.rotation.set(-0.02 - up * 0.2 + Math.sin(t * 1.1) * 0.012, up * 0.35 * Math.sin(t * 2.2), 0.05 + up * 0.1);
      head.position.y = 0.122 + up * 0.026;
      body.scale.y = 1 + Math.sin(t * 1.1) * 0.014;
    },
  };
}

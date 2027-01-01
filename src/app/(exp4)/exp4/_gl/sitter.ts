import { Group, Mesh, Vector3, type Material } from "three";
import { clamp, damp } from "../../../_worlds/kit/motion";
import { Parts, slab } from "./parts";
import { cap, ell, skin, smax, smin, type Paint, type V } from "./sdf";

/* Whoever is up this late: a hoodie, headphones, a beanbag and the remote.
 * They face the heap (toward -z) and look at whatever set is pointed at. */

const HOOD = "#d2461a";
const BAG = "#1f8893";

function bag(x: number, y: number, z: number) {
  const a = Math.atan2(z, x);
  // stitched from eight gores, slumped
  const puff = Math.abs(Math.cos(a * 4)) ** 0.5 * 0.016 + Math.sin(a * 11 + y * 22) * 0.004;
  const low = ell(x, y, z, [0, 0.21, 0.02], [0.52, 0.235, 0.5]);
  const back = ell(x, y, z, [0, 0.43, 0.24], [0.4, 0.27, 0.23]);
  const arms = Math.min(ell(x, y, z, [-0.36, 0.33, 0.02], [0.17, 0.17, 0.3]), ell(x, y, z, [0.36, 0.33, 0.02], [0.17, 0.17, 0.3]));
  return smin(smin(low, back, 0.16), arms, 0.14) - puff;
}
const SH: V = [0.185, 0.82, 0.045];
function torso(x: number, y: number, z: number) {
  const m = Math.abs(x);
  let d = cap(x, y, z, [0, 0.4, -0.06], [0, 0.74, 0.03], 0.165, 0.168);
  d = smin(d, cap(m, y, z, [0, 0.81, 0.05], SH, 0.085, 0.078), 0.09);
  // the hood, down
  const hood = smax(ell(x, y, z, [0, 0.868, 0.135], [0.152, 0.105, 0.098]), -ell(x, y, z, [0, 0.975, 0.07], [0.104, 0.1, 0.095]), 0.03);
  d = smin(d, hood, 0.014);
  // the arm on the bag
  d = smin(d, cap(x, y, z, [-SH[0], SH[1], SH[2]], [-0.36, 0.56, -0.02], 0.074, 0.062), 0.05);
  d = smin(d, cap(x, y, z, [-0.36, 0.56, -0.02], [-0.26, 0.5, -0.3], 0.062, 0.05), 0.03);
  // cloth
  return d + Math.sin(y * 62 + Math.sin(x * 21) * 1.6) * 0.0035 * clamp((0.7 - y) * 6) + Math.sin(x * 40 + y * 30 + z * 26) * 0.0016;
}
function legs(x: number, y: number, z: number) {
  const m = Math.abs(x);
  let d = cap(m, y, z, [0.09, 0.4, -0.08], [0.17, 0.5, -0.46], 0.1, 0.075);
  d = smin(d, cap(m, y, z, [0.17, 0.5, -0.46], [0.19, 0.13, -0.7], 0.075, 0.056), 0.03);
  return d + Math.sin(y * 70 + z * 30) * 0.0025;
}
function feet(x: number, y: number, z: number) {
  const m = Math.abs(x);
  return smin(ell(m, y, z, [0.2, 0.075, -0.8], [0.056, 0.05, 0.13]), ell(m, y, z, [0.19, 0.1, -0.71], [0.055, 0.07, 0.06]), 0.04);
}
function body(x: number, y: number, z: number) {
  const b = bag(x, y, z);
  const who = Math.min(torso(x, y, z), legs(x, y, z), feet(x, y, z));
  // sat into, not stood on
  return Math.min(smax(b, -(who - 0.012), 0.07), who);
}
const paintBody: Paint = (x, y, z) => {
  const t = torso(x, y, z);
  const l = legs(x, y, z);
  const f = feet(x, y, z);
  const b = bag(x, y, z);
  const w = Math.min(t, l, f);
  if (b < w - 0.004) {
    const a = Math.atan2(z, x);
    return { color: BAG, rough: 0.72, pat: "fabric", shade: 0.55 + 0.45 * Math.min(1, Math.abs(Math.cos(a * 4)) * 4.5) };
  }
  if (t <= l && t <= f) {
    const inHood = ell(x, y, z, [0, 0.975, 0.07], [0.112, 0.108, 0.103]) < 0;
    return { color: inHood ? "#6f1f0b" : HOOD, rough: 0.86, pat: "fabric" };
  }
  return l < f ? { color: "#2b4a58", rough: 0.82, pat: "fabric" } : { color: "#f4e8cc", rough: 0.85, pat: "fabric" };
};

function hair(x: number, y: number, z: number) {
  const tuft = Math.sin(x * 74 + y * 18) * 0.0055 + Math.sin(z * 66 - y * 34 + x * 20) * 0.0055 + Math.sin(y * 88 + x * 44) * 0.0025;
  let d = ell(x, y, z, [0, 0.135, 0.008], [0.1, 0.112, 0.112]) + tuft;
  d = smin(d, ell(x, y, z, [0.02, 0.235, -0.02], [0.062, 0.03, 0.062]) + tuft, 0.05);
  d = smin(d, ell(x, y, z, [0, 0.055, 0.062], [0.07, 0.055, 0.05]) + tuft, 0.03);
  // off the face
  return smax(d, -ell(x, y, z, [0, 0.085, -0.13], [0.078, 0.085, 0.085]), 0.018);
}
function face(x: number, y: number, z: number) {
  let d = ell(x, y, z, [0, 0.12, -0.006], [0.086, 0.108, 0.1]);
  d = smin(d, ell(x, y, z, [0, 0.05, -0.05], [0.05, 0.042, 0.045]), 0.04);
  d = smin(d, ell(x, y, z, [0, 0.105, -0.108], [0.013, 0.02, 0.018]), 0.018);
  d = smin(d, cap(x, y, z, [0, -0.05, 0.016], [0, 0.05, 0.004], 0.046, 0.044), 0.03);
  return Math.min(d, ell(Math.abs(x), y, z, [0.088, 0.108, 0.0], [0.014, 0.027, 0.018]));
}
function cans(x: number, y: number, z: number) {
  const m = Math.abs(x);
  const cup = Math.max(Math.hypot((y - 0.108) * 0.92, z - 0.004) - 0.046, Math.abs(m - 0.112) - 0.018);
  const r = Math.hypot(x, y - 0.118);
  const band = Math.max(Math.hypot(Math.max(0, Math.abs(r - 0.137) - 0.005), Math.max(0, Math.abs(z - 0.004) - 0.017)) - 0.0045, 0.11 - y);
  return Math.min(cup - 0.006, band);
}
const head = (x: number, y: number, z: number) => Math.min(hair(x, y, z), face(x, y, z), cans(x, y, z));
const paintHead: Paint = (x, y, z) => {
  const h = hair(x, y, z);
  const f = face(x, y, z);
  const k = cans(x, y, z);
  if (k <= h && k <= f) {
    const m = Math.abs(x);
    const cup = y < 0.17 && m > 0.09;
    if (cup && m < 0.106) return { color: "#2a1a12", rough: 0.6 };
    return { color: cup && Math.hypot(y - 0.108, z) < 0.026 ? "#e2a11f" : "#f4e8cc", rough: 0.34 };
  }
  if (h < f) return { color: "#3a1c0f", rough: 0.58, pat: "fabric" };
  const eye = Math.hypot(Math.abs(x) - 0.034, y - 0.122) < 0.0095 && z < -0.05;
  return { color: eye ? "#1c0d07" : "#c98a5c", rough: 0.6 };
};

// the arm that has the remote, from its shoulder
const EL: V = [0.17, -0.24, -0.1];
const WR: V = [0.13, -0.05, -0.36];
function sleeve(x: number, y: number, z: number) {
  const d = smin(cap(x, y, z, [0, 0, 0], EL, 0.076, 0.064), cap(x, y, z, EL, WR, 0.064, 0.05), 0.03);
  const cuff = cap(x, y, z, [WR[0] + 0.003, WR[1] - 0.012, WR[2] + 0.018], [WR[0], WR[1], WR[2] - 0.012], 0.052);
  return smin(d, cuff, 0.006) + Math.sin(y * 70 + z * 60) * 0.0028;
}
function fist(x: number, y: number, z: number) {
  let d = ell(x, y, z, [WR[0], WR[1] + 0.022, WR[2] - 0.062], [0.036, 0.03, 0.048]);
  d = smin(d, cap(x, y, z, [WR[0] - 0.03, WR[1] + 0.034, WR[2] - 0.05], [WR[0] - 0.008, WR[1] + 0.058, WR[2] - 0.088], 0.0115), 0.012);
  return d;
}
const armField = (x: number, y: number, z: number) => Math.min(sleeve(x, y, z), fist(x, y, z));
const paintArm: Paint = (x, y, z) => (sleeve(x, y, z) < fist(x, y, z) ? { color: HOOD, rough: 0.86, pat: "fabric" } : { color: "#c98a5c", rough: 0.6 });

export function sitter(mat: Material, fine: boolean) {
  const k = fine ? 1 : 1.35;
  const group = new Group();
  const trunk = new Mesh(skin(body, [-0.66, -0.03, -0.98], [0.66, 1.02, 0.56], 0.0245 * k, paintBody), mat);
  const neck = new Group();
  neck.position.set(0, 0.905, 0.045);
  const h = new Mesh(skin(head, [-0.16, -0.12, -0.15], [0.16, 0.3, 0.16], 0.009 * k, paintHead), mat);
  neck.add(h);
  neck.scale.setScalar(1.12);
  const arm = new Group();
  arm.position.set(...SH);
  arm.add(new Mesh(skin(armField, [-0.12, -0.36, -0.5], [0.28, 0.12, 0.12], 0.0115 * k, paintArm), mat));
  // the same remote as the page's
  const p = new Parts();
  p.add(slab(0.05, 0.16, 0.02, 0.012, 0.005), { color: "#1b7370", rough: 0.3 }, { rx: -Math.PI / 2 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) p.slab(0.009, 0.009, 0.004, 0.002, { color: "#f4e8cc", rough: 0.5 }, { x: -0.013 + c * 0.013, y: 0.003, z: -0.02 + r * 0.016, rx: -Math.PI / 2 }, 0.001);
  p.slab(0.012, 0.012, 0.005, 0.005, { color: "#dc4a1e", rough: 0.4 }, { x: -0.012, y: 0.003, z: -0.062, rx: -Math.PI / 2 }, 0.001);
  const remote = new Mesh(p.done(), mat);
  remote.position.set(WR[0] + 0.004, WR[1] + 0.05, WR[2] - 0.12);
  remote.rotation.x = 0.1;
  arm.add(remote);
  group.add(trunk, neck, arm);

  const want = { yaw: 0, pitch: 0.05 };
  const now = { yaw: 0, pitch: 0.05, arm: 0, lift: 0 };
  let click = 0;
  const v = new Vector3();
  return {
    group,
    /** Look at a place in the room, or back at the big set. */
    look(at: Vector3 | null) {
      if (!at) {
        want.yaw = 0.06;
        want.pitch = 0.06;
        return;
      }
      group.updateMatrixWorld();
      v.copy(at);
      group.worldToLocal(v);
      v.y -= 1;
      want.yaw = clamp(Math.atan2(-v.x, -v.z), -1.15, 1.15);
      want.pitch = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.3, 0.55);
    },
    click() {
      click = 1;
    },
    step(dt: number, t: number, still: boolean) {
      if (still) {
        now.yaw = want.yaw;
        now.pitch = want.pitch;
        now.arm = want.yaw;
      } else {
        now.yaw = damp(now.yaw, want.yaw, 7, dt);
        now.pitch = damp(now.pitch, want.pitch, 7, dt);
        now.arm = damp(now.arm, want.yaw * 0.7, 5, dt);
      }
      click = Math.max(0, click - dt * 5);
      // nodding along to whatever is in the headphones
      const nod = still ? 0 : Math.max(0, Math.sin(t * 5.4)) ** 3 * 0.03;
      neck.rotation.set(now.pitch * 0.8 - nod, now.yaw, 0, "YXZ");
      arm.rotation.set(now.pitch * 0.5 + click * 0.09, now.arm, 0, "YXZ");
      if (!still) trunk.scale.set(1, 1 + Math.sin(t * 1.3) * 0.004, 1);
    },
  };
}

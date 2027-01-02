import { Color, InstancedMesh, Matrix4, Quaternion, Vector3, BufferGeometry, BufferAttribute } from "three";
import { seeded } from "../../../../_worlds/kit/motion";
import { dress } from "./build";
import { CURB_Y, Lot, type Kit } from "./lot";
import { C, mix } from "./palette";
import { paint } from "./paint";

/* Plane trees in their pits at the kerb: peeling bark, forked limbs, and
 * leaves as small folded cards that stir. */

type V3 = [number, number, number];

/** One leaf, folded down its middle and pointed, 1 long. */
function leaf() {
  const g = new BufferGeometry();
  const p = [0, 0, 0, 0.32, 0.1, 0.42, 0.42, 0.04, -0.4, 1, -0.06, 0, 0.7, 0.05, 0.3, 0.7, 0.05, -0.3];
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex([0, 1, 4, 0, 4, 3, 0, 3, 5, 0, 5, 2]);
  g.computeVertexNormals();
  return g;
}

const SPOTS: { x: number; z: number; h: number; seed: number; gold?: number }[] = [
  { x: -4.7, z: -13.2, h: 6.2, seed: 1 },
  { x: 4.7, z: -30.2, h: 6.6, seed: 2, gold: 0.5 },
  { x: -4.7, z: -39.2, h: 6.4, seed: 3 },
  { x: 4.7, z: -46.4, h: 6.1, seed: 4, gold: 0.15 },
  { x: -4.7, z: -66.8, h: 6.6, seed: 5, gold: 0.4 },
  { x: 4.7, z: -76.2, h: 6.4, seed: 6 },
  { x: 4.7, z: 8.5, h: 6.6, seed: 8, gold: 0.4 },
  { x: -4.7, z: 9.5, h: 6.8, seed: 9 },
];

export function trees(kit: Kit, spots = SPOTS) {
  const lot = new Lot(kit, 0, 0, 0);
  const b = lot.b;
  const at: { p: V3; s: number; c: string }[] = [];
  const each = kit.low ? 320 : 560;
  for (const t of spots) {
    const rnd = seeded(t.seed);
    const y0 = CURB_Y;
    // the pit, and a low iron rail round it
    b.box(1.3, 0.05, 1.3, [t.x, y0 - 0.02, t.z], "#3d2a36", { bevel: 0.02 });
    for (const s of [-1, 1]) {
      b.box(1.34, 0.03, 0.03, [t.x, y0 + 0.24, t.z + s * 0.66], "#2b2f45", { bevel: 0, gloss: 0.3 });
      b.box(0.03, 0.03, 1.34, [t.x + s * 0.66, y0 + 0.24, t.z], "#2b2f45", { bevel: 0, gloss: 0.3 });
      for (let i = 0; i <= 4; i++) {
        b.box(0.025, 0.28, 0.025, [t.x + (i / 4 - 0.5) * 1.32, y0, t.z + s * 0.66], "#2b2f45", { bevel: 0 });
        b.box(0.025, 0.28, 0.025, [t.x + s * 0.66, y0, t.z + (i / 4 - 0.5) * 1.32], "#2b2f45", { bevel: 0 });
      }
    }
    const lean = (rnd() - 0.5) * 0.3;
    const fork = t.h * 0.42;
    const bark = "#8b7466";
    b.cyl(0.19, 0.13, fork, [t.x, y0, t.z], bark, { seg: 9, r: [lean * 0.12, 0, lean * 0.12], top: "#b39a80", bevel: 0 });
    for (let i = 0; i < 9; i++) {
      const a = rnd() * 6.3;
      const y = 0.4 + rnd() * (fork - 0.5);
      b.ball([0.035, 0.1 + rnd() * 0.12, 0.07], [t.x + Math.sin(a) * 0.145 - lean * 0.12 * y, y0 + y, t.z + Math.cos(a) * 0.145 + lean * 0.12 * y], rnd() < 0.5 ? "#d6c39a" : "#6f5a55", { r: [0, a + Math.PI / 2, 0], seg: 6 });
    }
    const n = 6;
    const tips: V3[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + rnd() * 0.6;
      const r = 0.95 + rnd() * 0.75;
      const y = t.h * (0.66 + rnd() * 0.3);
      const from: V3 = [t.x, y0 + fork * (0.86 + rnd() * 0.12), t.z];
      const mid: V3 = [t.x + Math.sin(a) * r * 0.4, y0 + (fork + y) * 0.52, t.z + Math.cos(a) * r * 0.4];
      const end: V3 = [t.x + Math.sin(a) * r, y0 + y, t.z + Math.cos(a) * r];
      b.tube([from, mid, end], 0.045, bark, { smooth: 3, seg: 5 });
      tips.push(end, mid);
    }
    // leaves sit in clumps round the limbs, so sky shows between them
    const clumps = [...tips, ...tips.filter((_, i) => i % 2 === 0).map((p): V3 => [p[0] * 0.5 + t.x * 0.5, p[1] + 0.35, p[2] * 0.5 + t.z * 0.5])];
    for (let i = 0; i < each; i++) {
      const c = clumps[Math.floor(rnd() * clumps.length)];
      const u = rnd() * 2 - 1;
      const a = rnd() * 6.283;
      const r = (0.45 + 0.55 * Math.cbrt(rnd())) * 0.78;
      const q = Math.sqrt(1 - u * u);
      const p: V3 = [c[0] + Math.sin(a) * q * r, c[1] + u * r * 0.72, c[2] + Math.cos(a) * q * r];
      const gold = rnd() < (t.gold ?? 0.25);
      const light = 0.25 + 0.6 * ((u + 1) / 2);
      at.push({ p, s: 0.18 + rnd() * 0.12, c: gold ? mix("#9a6a2c", "#e0a83e", light) : mix("#33502f", "#7f9a3c", light) });
    }
  }
  lot.done();
  const g = dress(leaf(), "#ffffff", { gloss: 0.12 });
  const leaves = new InstancedMesh(g, paint("LEAF"), at.length);
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  const rnd = seeded(5);
  at.forEach((l, i) => {
    q.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    leaves.setMatrixAt(i, m.compose(new Vector3(...l.p), q, s.setScalar(l.s)));
    leaves.setColorAt(i, new Color(l.c));
  });
  leaves.castShadow = true;
  leaves.receiveShadow = false;
  leaves.frustumCulled = false;
  kit.street.add(leaves);

  // some have come down already
  const down = new InstancedMesh(g, kit.skin, 260);
  for (let i = 0; i < 260; i++) {
    const t = spots[i % spots.length];
    const a = rnd() * 6.28;
    const r = 0.5 + rnd() * 3;
    const x = t.x + Math.sin(a) * r;
    q.setFromAxisAngle(s.set(0, 1, 0), rnd() * 6.28);
    down.setMatrixAt(i, m.compose(new Vector3(x, (Math.abs(x) > 3.8 ? CURB_Y : 0) + 0.012, t.z + Math.cos(a) * r), q, s.setScalar(0.15 + rnd() * 0.08)));
    down.setColorAt(i, new Color(mix(C.leaf2, rnd() < 0.5 ? "#a8483f" : "#7f9a3c", rnd() * 0.7)));
  }
  down.frustumCulled = false;
  kit.street.add(down);
  return leaves;
}

import { DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from "three";
import { clamp, damp, lerp, smooth, span } from "../../../../../_worlds/kit/motion";
import { box, ground, letter, phoneTop } from "../art";
import { Build, sphere } from "../build";
import { BACK, blend, figure, HIGH, LOW, READY, THROUGH, type Figure, type Pose } from "../figure";
import { Lot } from "../lot";

import { target, type Draw, type Shop, type Tools } from "../shop";

/* Pickle AI is the caged court between two buildings. Tap the near player
 * and the app's dots land on their joints; the next swing slows down and
 * stops where the paddle meets the ball, too high. Lower it, and the ball
 * just clears the net. */

type V3 = [number, number, number];
const LOOP = 2.5;
const HIT = 1.18; // when the near player meets the ball
const BACK_AT = 2.42; // when the far one does
const NET = 0.9;
const X = 2.75;
/** Taller than life beside the net, so a swing reads from across the road. */
const BIG = 1.26;

export async function pickle(o: Tools): Promise<Shop> {
  const { kit } = o;
  const lot = new Lot(kit, 1, -35, 5);
  const b = lot.b;
  const Z = -9;
  const F = 0.03;
  // ---- the court
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, c: string, gloss = 0.22) => b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c, { gloss });
  flat(-4.5, 4.5, 0.1, Z, F, "#b4584a");
  flat(-4.05, 4.05, -0.85, -7.1, F + 0.004, "#2f7f86");
  flat(-1.35, 1.35, -0.85, -7.1, F + 0.006, "#3f9a94");
  const line = (x0: number, x1: number, z0: number, z1: number) => flat(x0, x1, z0, z1, F + 0.009, "#f6ecd6", 0.1);
  const w = 0.055;
  line(-4.05, 4.05, -0.85, -0.85 - w);
  line(-4.05, 4.05, -7.1 + w, -7.1);
  for (const x of [-4.05, 4.05 - w, -1.35, 1.35 - w]) line(x, x + w, -0.85, -7.1);
  for (const s of [-1, 1]) line(s < 0 ? -4.05 : 1.35, s < 0 ? -1.35 : 4.05, -3.95, -3.95 - w);
  // the kerb of the lot
  b.box(9, 0.09, 0.22, [0, -0.03, 0.12], "#8a7a86", { bevel: 0.02 });

  // ---- the cage
  const iron = "#2c4a50";
  const H = 3.7;
  const post = (x: number, z: number, h = H) => b.cyl(0.05, 0.05, h, [x, 0, z], iron, { seg: 9, gloss: 0.35 });
  const rail = (a: V3, c: V3, r = 0.034) => b.tube([a, c], r, iron, { seg: 6, gloss: 0.35 });
  /** Chain link: two sets of slanted wires across a rectangle. */
  const link = (p: V3, u: V3, long: number, high: number, gap = 0.17) => {
    const q = 0.0075;
    const c = "#56777c";
    for (const s of [1, -1])
      for (let d = -high + gap / 2; d < long; d += gap) {
        const a0 = Math.max(0, d);
        const a1 = Math.min(long, d + high);
        const y = (t: number) => (s > 0 ? t - d : high - (t - d));
        const at = (t: number, k: number): V3 => [p[0] + u[0] * (t + k * q), p[1] + y(t) - k * q * s, p[2] + u[2] * (t + k * q)];
        b.quad(at(a0, 1), at(a1, 1), at(a1, -1), at(a0, -1), c, { gloss: 0.3 });
        b.quad(at(a0, -1), at(a1, -1), at(a1, 1), at(a0, 1), c, { gloss: 0.3 });
      }
  };
  for (const x of [-4.4, -1.5, 1.5, 4.4]) post(x, Z + 0.1, H + 1);
  for (const z of [0.05, -3, -6]) for (const s of [-1, 1]) post(s * 4.4, z);
  for (const y of [0.12, H / 2 + 0.4, H + 1]) rail([-4.4, y, Z + 0.1], [4.4, y, Z + 0.1]);
  for (const s of [-1, 1]) for (const y of [0.12, H]) rail([s * 4.4, y, 0.05], [s * 4.4, y, Z + 0.1]);
  rail([-4.4, H, 0.05], [4.4, H, 0.05], 0.045);
  link([-4.4, 0.12, Z + 0.1], [1, 0, 0], 8.8, H + 0.88, 0.2);
  for (const s of [-1, 1]) link([s * 4.4, 0.12, Z + 0.1], [0, 0, 1], -Z, H - 0.12, 0.2);
  // a gate folded back at each side of the opening
  for (const s of [-1, 1]) {
    const g = Math.PI * 0.42 * s;
    const u: V3 = [Math.cos(g) * -s, 0, Math.abs(Math.sin(g))];
    const e: V3 = [s * 4.4 + u[0] * 1.15, 0, 0.05 + u[2] * 1.15];
    b.cyl(0.035, 0.035, 2.2, [e[0], 0.08, e[2]], iron, { seg: 8, gloss: 0.35 });
    for (const y of [0.12, 2.26]) rail([s * 4.4, y, 0.05], [e[0], y, e[2]], 0.028);
    link([s * 4.4, 0.12, 0.05], u, 1.15, 2.14);
  }
  // cloth along the back, the way courts keep the wind off
  for (let i = 0; i < 3; i++) {
    const x = -2.95 + i * 2.95;
    b.quad([x - 1.4, 0.25, Z + 0.16], [x + 1.4, 0.25, Z + 0.16], [x + 1.4, 1.95, Z + 0.16], [x - 1.4, 1.95, Z + 0.16], "#1d5a52", { top: "#26695e" });
  }
  // ---- the name, on a board over the way in
  b.box(6.6, 0.86, 0.09, [0, H - 0.42, 0.06], "#1c5449", { bevel: 0.03, gloss: 0.2 });
  lot.art(6.46, 0.74, { p: [0, H + 0.01, 0.112] }, 150, (g, W, h) => {
    ground(g, W, h, "#1c5449");
    const f = { font: kit.fonts.sign, weight: 900, size: h * 1.02, fill: "#fdf2d8", wide: 1.12, track: 2 };
    letter(g, "Pickle AI", W / 2 - h * 0.1, h * 0.52, { ...f, shade: [5, 5, "#0d332e"] });
    // a ball bowling along behind the name
    for (const [x, r] of [[0.115, 0.3], [0.9, 0.3]] as const) {
      const cx = W * x;
      g.fillStyle = "#dfe64a";
      g.beginPath();
      g.arc(cx, h / 2, h * r, 0, 7);
      g.fill();
      g.fillStyle = "#1c5449";
      for (const [a, q] of [[0, 0], [0.4, 0.55], [1.45, 0.55], [2.5, 0.55], [3.55, 0.55], [4.6, 0.55], [5.65, 0.55]]) {
        g.beginPath();
        g.arc(cx + Math.cos(a) * h * r * q, h / 2 + Math.sin(a) * h * r * q, h * 0.032, 0, 7);
        g.fill();
      }
    }
  }, { lit: 0.68 });
  // ---- lights on tall poles, a bench, bags, a bucket of balls
  for (const s of [-1, 1]) {
    b.cyl(0.075, 0.055, 6.2, [s * 4.15, 0, -7.9], iron, { seg: 9, gloss: 0.3 });
    b.box(1.0, 0.08, 0.1, [s * 3.8, 6.15, -7.85], iron, { bevel: 0.01 });
    for (const q of [-0.3, 0.3]) {
      b.box(0.42, 0.3, 0.16, [s * 3.8 + q, 5.85, -7.72], iron, { bevel: 0.03, r: [0.5, 0, 0] });
      b.box(0.36, 0.24, 0.02, [s * 3.8 + q, 5.83, -7.63], "#fff0c4", { bevel: 0.005, glow: 1, r: [0.5, 0, 0] });
    }
    lot.bulb([s * 3.8, 5.9, -7.5], 0.01, "#ffe2a8", { halo: 4.4, bright: 0.4 });
  }
  lot.glow([-2.2, 4.4, -2.0], "#ffe2b0", 4.2, 4.2);
  lot.glow([2.2, 4.4, -2.0], "#ffe2b0", 4.2, 4.2);
  b.put({ p: [0, 0, -8.2] }, () => {
    b.box(2.2, 0.05, 0.36, [0, 0.42, 0], "#c98a50", { bevel: 0.012 });
    for (const x of [-0.9, 0.9]) b.box(0.07, 0.42, 0.3, [x, 0, 0], iron, { bevel: 0.01 });
    b.ball([0.3, 0.17, 0.15], [-0.5, 0.62, 0], "#d8574f", { seg: 12 });
    b.tube([[-0.68, 0.74, 0], [-0.5, 0.92, 0], [-0.32, 0.74, 0]], 0.014, "#2b2438", { smooth: 4 });
  });

  // ---- the net
  const NZ0 = -0.62;
  const NZ1 = -7.3;
  for (const z of [NZ0, NZ1]) b.cyl(0.045, 0.045, NET + 0.08, [0, 0, z], "#2b2438", { seg: 10, gloss: 0.4 });
  b.box(0.05, 0.07, NZ0 - NZ1, [0, NET - 0.05, (NZ0 + NZ1) / 2], "#fbf2dc", { bevel: 0.01 });
  for (let i = 0; i < 70; i++) {
    const z = NZ0 + ((NZ1 - NZ0) * i) / 69;
    b.box(0.006, NET - 0.1, 0.007, [0, 0.06, z], "#2b2f45", { bevel: 0 });
  }
  for (let i = 0; i < 9; i++) b.box(0.006, 0.007, NZ0 - NZ1, [0, 0.1 + i * 0.09, (NZ0 + NZ1) / 2], "#2b2f45", { bevel: 0 });
  lot.done();

  // ---- the players
  const you = figure(kit.skin, { skin: "#c98a5e", hair: "#2b1e2a", shirt: "#ffbe3d", shorts: "#23405e", shoe: "#d8432f", paddle: "#d8432f" });
  const them = figure(kit.skin, { skin: "#8a5238", hair: "#33202a", shirt: "#ee7f83", shorts: "#f3e3c6", shoe: "#2f8a8c", paddle: "#2f8a8c", bun: true });
  const PZ = -2.35;
  const me = new Group();
  me.position.set(-X, F, PZ);
  me.scale.setScalar(BIG);
  me.add(you.mesh);
  const her = new Group();
  her.position.set(X, F, PZ - 0.9);
  her.rotation.y = Math.PI;
  her.scale.setScalar(BIG * 0.96);
  her.add(them.mesh);
  lot.group.add(me, her);
  const ball = new Mesh(new Build().ball(0.055, [0, 0, 0], "#e6ec52", { seg: 12, glow: 0.35 }).geometry(), kit.skin);
  ball.castShadow = true;
  lot.group.add(ball);

  // ---- the app's dots and lines, drawn over the player
  const ink = new MeshBasicMaterial({ color: "#8ff0b4", depthTest: false, transparent: true, toneMapped: false });
  const dots = new InstancedMesh(sphere(10), ink, 12);
  const bones = new InstancedMesh(new Build().cyl(1, 1, 1, [0, 0, 0], "#fff", { seg: 6, bevel: 0 }).geometry(), new MeshBasicMaterial({ color: "#eafff0", depthTest: false, transparent: true, toneMapped: false }), 12);
  dots.instanceMatrix.setUsage(DynamicDrawUsage);
  bones.instanceMatrix.setUsage(DynamicDrawUsage);
  for (const m of [dots, bones]) {
    m.frustumCulled = false;
    m.visible = false;
    me.add(m);
  }
  dots.renderOrder = 8;
  bones.renderOrder = 7;
  const PAIRS: [keyof Figure["joints"], keyof Figure["joints"]][] = [["shR", "shL"], ["shR", "elR"], ["elR", "wrR"], ["shL", "elL"], ["elL", "wrL"], ["shR", "hiR"], ["shL", "hiL"], ["hiR", "hiL"], ["hiR", "knR"], ["knR", "anR"], ["hiL", "knL"], ["knL", "anL"]];

  // where the ball is met, marked across the court
  const mark = new Group();
  const tagMat = new MeshBasicMaterial({ color: "#ffbe3d", transparent: true, depthTest: false, toneMapped: false });
  for (let i = 0; i < 16; i++) {
    const d = new Mesh(new PlaneGeometry(0.07, 0.022), tagMat);
    d.position.set(-0.98 + i * 0.13, 0, 0);
    d.renderOrder = 7;
    mark.add(d);
  }
  const label = lot.art(1.55, 0.3, { p: [0.02, 0.24, 0] }, 300, () => {}, { into: mark });
  label.mesh.material.depthTest = false;
  label.mesh.material.transparent = true;
  label.mesh.renderOrder = 9;
  (label.mesh.material.uniforms.uArtLit as { value: number }).value = 1;
  const write = (text: string, good: boolean) =>
    label.redraw((g, W, h) => {
      box(g, 2, 2, W - 4, h - 4, 16, good ? "#8ff0b4" : "#ffbe3d");
      letter(g, text, W / 2, h * 0.53, { font: kit.fonts.sign, weight: 800, size: 47, fill: "#14233a", max: W - 30 });
    });
  write("Contact too high", false);
  mark.visible = false;
  mark.position.set(-X + 0.5, 1.5, PZ + 0.5);
  lot.group.add(mark);

  // ---- the rally
  let t = 0.5;
  let state: "rally" | "seen" | "caught" | "fixed" = "rally";
  let low = 0; // 0 meets the ball high, 1 low
  let speed = 1;
  let marked = 0;
  let toneTo = 0;

  // where the paddle's face is in each pose is where the ball has to be
  const face = (p: Pose): V3 => {
    you.pose(p);
    const q = you.paddle();
    return [-X + (q.x + 0.05) * BIG, F + q.y * BIG, PZ + q.z * BIG];
  };
  const [HI, LO] = [face(HIGH), face(LOW)];
  const contact = (k: number): V3 => [lerp(HI[0], LO[0], k), lerp(HI[1], LO[1], k), lerp(HI[2], LO[2], k)];
  const swing = (t0: number, k: number): Pose => {
    const hit = blend(HIGH, LOW, k);
    const s = t0 - HIT;
    if (s < -0.72) return READY;
    if (s < -0.24) return blend(READY, BACK, smooth(span(s, -0.72, -0.24)));
    if (s < 0) return blend(BACK, hit, span(s, -0.24, 0) ** 1.6);
    if (s < 0.22) return blend(hit, THROUGH, 1 - (1 - span(s, 0, 0.22)) ** 2);
    if (s < 0.5) return THROUGH;
    return blend(THROUGH, READY, smooth(span(s, 0.5, 0.95)));
  };
  const other = (t0: number): Pose => {
    let s = t0 - BACK_AT;
    if (s < -LOOP / 2) s += LOOP;
    if (s < -0.6) return READY;
    if (s < -0.2) return blend(READY, BACK, smooth(span(s, -0.6, -0.2)) * 0.7);
    if (s < 0) return blend(blend(READY, BACK, 0.7), HIGH, span(s, -0.2, 0));
    if (s < 0.2) return blend(HIGH, THROUGH, span(s, 0, 0.2));
    return blend(THROUGH, READY, smooth(span(s, 0.4, 0.9)));
  };
  const HER: V3 = [X - 0.5, 1.5, PZ - 1.3];
  function place(t0: number) {
    const c = contact(low);
    const p = ball.position;
    if (t0 >= HIT && t0 < BACK_AT) {
      const k = (t0 - HIT) / (BACK_AT - HIT);
      if (low > 0.5) {
        // a soft one: just over the net, and it dies in front of it
        const bounce = 0.7;
        const land = 1.05;
        if (k < bounce) {
          const q = k / bounce;
          p.set(lerp(c[0], land, q), 0, lerp(c[2], PZ - 0.7, q));
          p.y = lerp(c[1], F + 0.06, q) + 4 * 0.62 * q * (1 - q);
        } else {
          const q = (k - bounce) / (1 - bounce);
          p.set(lerp(land, HER[0], q), lerp(F + 0.06, HER[1] - 0.5, q) + 4 * 0.18 * q * (1 - q), lerp(PZ - 0.7, HER[2], q));
        }
      } else {
        p.set(lerp(c[0], HER[0], k), lerp(c[1], HER[1] + 0.25, k) + 4 * 1.05 * k * (1 - k), lerp(c[2], HER[2], k));
      }
    } else {
      // on its way back to you, with a bounce
      const s = t0 < HIT ? t0 + (LOOP - BACK_AT) : t0 - BACK_AT;
      const k = s / (HIT + LOOP - BACK_AT);
      const from: V3 = [HER[0], low > 0.5 ? HER[1] - 0.5 : HER[1] + 0.25, HER[2]];
      const at = 0.62;
      const land: V3 = [-X + 1.5, F + 0.06, PZ + 0.35];
      if (k < at) {
        const q = k / at;
        p.set(lerp(from[0], land[0], q), lerp(from[1], land[1], q) + 4 * 0.5 * q * (1 - q), lerp(from[2], land[2], q));
      } else {
        const q = (k - at) / (1 - at);
        p.set(lerp(land[0], c[0], q), lerp(land[1], c[1], q) + 4 * 0.2 * q * (1 - q), lerp(land[2], c[2], q));
      }
    }
    you.pose(swing(t0, low));
    them.pose(other(t0));
    if (dots.visible) overlay();
  }
  const m = new Matrix4();
  const d = new Vector3();
  const up = new Vector3(0, 1, 0);
  let grown = 0;
  function overlay() {
    Object.values(you.joints).forEach((j, i) => {
      const s = 0.034 * smooth(clamp(grown * 2.4 - i * 0.1));
      dots.setMatrixAt(i, m.makeScale(s, s, s).setPosition(j));
    });
    PAIRS.forEach(([a, c], i) => {
      const [p, q] = [you.joints[a], you.joints[c]];
      d.subVectors(q, p);
      const l = d.length();
      const k = smooth(clamp(grown * 2.4 - 0.5 - i * 0.07));
      const x = new Vector3(1, 0, 0).cross(d).lengthSq() > 1e-6 ? new Vector3(1, 0, 0).cross(d).normalize() : up.clone();
      const y = d.clone().normalize();
      const z = new Vector3().crossVectors(x, y);
      m.makeBasis(x.multiplyScalar(0.0085), y.multiplyScalar(l * k), z.multiplyScalar(0.0085)).setPosition(p);
      bones.setMatrixAt(i, m);
    });
    dots.instanceMatrix.needsUpdate = bones.instanceMatrix.needsUpdate = true;
  }

  // ---- the phone, filming from the side
  const sans = "-apple-system, system-ui, sans-serif";
  const project = (v: V3 | Vector3, W: number): [number, number] => {
    const [x, y] = Array.isArray(v) ? v : [v.x, v.y];
    return [W / 2 + (x + 0.02) * 205, 640 - y * 238];
  };
  const draw: Draw = (g, W, h) => {
    const green = "#2d6a4f";
    g.fillStyle = "#f7f7f2";
    g.fillRect(0, 0, W, h);
    phoneTop(g, W, "#14233a");
    g.textAlign = "center";
    g.fillStyle = "#17241e";
    g.font = `800 38px ${sans}`;
    const good = state === "fixed";
    g.fillText(state === "rally" ? "Tap yourself" : state === "seen" ? "Measuring" : good ? "Better" : "The one fix", W / 2, 122);
    g.save();
    g.beginPath();
    g.roundRect(30, 156, W - 60, 540, 26);
    g.clip();
    g.fillStyle = "#1f5b47";
    g.fillRect(0, 156, W, 560);
    g.fillStyle = "#2f7a62";
    g.beginPath();
    g.moveTo(0, 640);
    g.lineTo(W, 600);
    g.lineTo(W, 716);
    g.lineTo(0, 716);
    g.fill();
    g.strokeStyle = "#f6ecd6";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 662);
    g.lineTo(W, 622);
    g.stroke();
    // you, as the app sees you: joints and what joins them
    const J = you.joints;
    g.lineCap = "round";
    g.strokeStyle = "#eef3e8";
    const seg = (a: Vector3, c: Vector3, lw: number) => {
      const [x0, y0] = project(a, W);
      const [x1, y1] = project(c, W);
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    };
    seg(J.hiR, J.knR, 36);
    seg(J.knR, J.anR, 27);
    seg(J.hiL, J.knL, 36);
    seg(J.knL, J.anL, 27);
    const mid = new Vector3().addVectors(J.shR, J.shL).multiplyScalar(0.5);
    const hip = new Vector3().addVectors(J.hiR, J.hiL).multiplyScalar(0.5);
    seg(mid, hip, 66);
    seg(J.shL, J.elL, 22);
    seg(J.elL, J.wrL, 18);
    seg(J.shR, J.elR, 22);
    seg(J.elR, J.wrR, 18);
    const [hx, hy] = project([mid.x + 0.07, mid.y + 0.27, 0], W);
    g.fillStyle = "#eef3e8";
    g.beginPath();
    g.arc(hx, hy, 32, 0, 7);
    g.fill();
    const pd = you.paddle();
    g.strokeStyle = "#14233a";
    seg(J.wrR, pd, 14);
    const [px, py] = project(pd, W);
    g.fillStyle = "#14233a";
    g.beginPath();
    g.ellipse(px, py, 24, 32, 0.4, 0, 7);
    g.fill();
    if (state !== "rally") {
      g.fillStyle = "#6fe39c";
      for (const j of Object.values(J)) {
        const [x, y] = project(j, W);
        g.beginPath();
        g.arc(x, y, 8.5, 0, 7);
        g.fill();
      }
    }
    if (state === "caught" || good) {
      const y = project([0, contact(good ? 1 : 0)[1] / BIG, 0], W)[1];
      g.strokeStyle = good ? "#6fe39c" : "#ffbe3d";
      g.lineWidth = 6;
      g.setLineDash([16, 14]);
      g.beginPath();
      g.moveTo(30, y);
      g.lineTo(W - 30, y);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
    box(g, 30, 722, W - 60, 190, 24, "#ffffff");
    g.fillStyle = good ? "#6fe39c" : green;
    g.fillRect(30, 746, 7, 142);
    g.textAlign = "left";
    g.fillStyle = "#17241e";
    g.font = `800 31px ${sans}`;
    const [a, c, e] =
      state === "rally" ? ["Who are you?", "Tap the player to track.", ""] : state === "seen" ? ["Finding your swings", "Only the ones it can see", "clearly get measured."] : good ? ["Contact point, lower", "The ball drops softly over", "the net now."] : ["Lower your contact point", "You’re making contact too", "high, so the ball pops up."];
    g.fillText(a, 60, 782);
    g.font = `500 27px ${sans}`;
    g.fillStyle = "#45564d";
    g.fillText(c, 60, 828);
    g.fillText(e, 60, 866);
    box(g, 30, 934, W - 60, 60, 30, state === "caught" ? green : "#dfe7df");
    g.textAlign = "center";
    g.fillStyle = state === "caught" ? "#fff" : "#2d6a4f";
    g.font = `800 26px ${sans}`;
    g.fillText(state === "rally" ? "Pickle AI" : state === "caught" ? "Lower it" : state === "fixed" ? "Play on" : "One moment", W / 2, 973);
  };
  place(t);
  const screen = o.screen("pickle-ai", draw);

  const say = () =>
    o.say("pickle-ai", {
      step: state,
      text: state === "rally" ? "Tap yourself: the player in yellow." : state === "seen" ? "Found you. Watching the next swing." : state === "caught" ? "Contact is too high, so the ball pops up." : "Lower contact, and the ball drops softly over the net.",
    });

  function spot() {
    if (state !== "rally") return;
    state = "seen";
    grown = o.reduced ? 1 : 0;
    dots.visible = bones.visible = true;
    o.sound.knock(880, 0.4, 0.12);
    if (o.reduced) catchIt();
    screen.redraw();
    say();
  }
  function catchIt() {
    t = HIT;
    state = "caught";
    write("Contact too high", false);
    mark.visible = true;
    marked = 0;
    place(t);
    screen.redraw();
    o.glance("pickle-ai");
    say();
  }
  function lower() {
    if (state === "seen") catchIt();
    if (state !== "caught") return;
    state = "fixed";
    toneTo = 1;
    if (o.reduced) {
      low = 1;
      t = HIT;
      place(t);
      write("Lower. That’s it", true);
      mark.position.y = contact(1)[1];
    } else {
      // rewind to before the swing, so it is seen again from the start
      t = 0.25;
      marked = 0;
      mark.visible = false;
    }
    screen.redraw();
    say();
  }
  function play() {
    state = "rally";
    toneTo = 0;
    low = 0;
    mark.visible = dots.visible = bones.visible = false;
    if (o.reduced) t = 0.5;
    place(t);
    screen.redraw();
    say();
  }

  let slow = 0;
  let wave = 0;
  return {
    id: "pickle-ai",
    stop: { id: "pickle-ai", at: [7 + 1.4, 1.75, -35.1], w: 7.9, h: 4.15, yaw: -84, pitch: 3, slim: { at: [7 + 1.6, 1.05, -37.1], w: 4.4, h: 3.3, yaw: -86, pitch: 4 } },
    hits: [target(me, 1.3, 1.95, 1.1, [0.1, 0.95, 0.05], "you"), target(her, 1.2, 1.9, 1, [0.1, 0.95, 0], "them")],
    tap(key) {
      if (key === "you") {
        if (state === "rally") spot();
        else if (state === "caught") lower();
        else if (state === "fixed") play();
      } else wave = 1;
    },
    act(what) {
      if (what === "spot") spot();
      if (what === "lower") lower();
      if (what === "play") play();
    },
    arrive: say,
    step(dt, _, here) {
      let live = false;
      if (dots.visible && grown < 1) {
        grown = Math.min(1, grown + dt * 1.5);
        overlay();
        live = true;
      }
      if (mark.visible && marked < 1) {
        marked = o.reduced ? 1 : Math.min(1, marked + dt * 2.6);
        const s = 1 - (1 - marked) ** 3;
        mark.scale.set(s, 1, 1);
        live = true;
      }
      if (wave > 0) {
        wave = Math.max(0, wave - dt);
        her.position.y = F + Math.abs(Math.sin(wave * 9)) * 0.16 * wave;
        live = true;
      }
      if (o.reduced || !here) return live;
      if (state === "caught") {
        // held still at the moment of contact until something is pressed
        place(HIT);
        return live;
      }
      const near = Math.abs(t - HIT);
      const drag = state === "seen" || (state === "fixed" && slow < 1);
      speed = damp(speed, drag && near < 0.34 ? 0.13 : 1, 11, dt);
      low = state === "fixed" ? 1 : damp(low, toneTo, 6, dt);
      const was = t;
      t += dt * speed;
      if (state === "seen" && was < HIT && t >= HIT) {
        o.sound.knock(620, 0.7, 0.06);
        catchIt();
        return true;
      }
      if (was < HIT && t >= HIT) {
        o.sound.knock(low > 0.5 ? 480 : 620, 0.7, 0.06);
        if (state === "fixed" && slow < 1) {
          write("Lower. That’s it", true);
          mark.position.set(contact(1)[0], contact(1)[1], contact(1)[2]);
          mark.visible = true;
          marked = 0;
          o.glance("pickle-ai");
        }
      }
      if (state === "fixed" && was < HIT + 0.3 && t >= HIT + 0.3) slow = 1;
      if (was < BACK_AT && t >= BACK_AT) o.sound.knock(560, 0.5, 0.06);
      if (t >= LOOP) {
        t -= LOOP;
        if (state === "fixed" && slow >= 1) mark.visible = false;
      }
      if (state !== "fixed") slow = 0;
      if (state === "rally") mark.position.set(contact(0)[0], contact(0)[1], contact(0)[2]);
      place(t);
      return true;
    },
  };
}

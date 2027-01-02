import { Group, Vector3, type Object3D } from "three";
import { clamp, damp, seeded, smooth } from "../../../../_worlds/kit/motion";
import type { makeSound } from "../../../../_worlds/kit/sound";
import { Build } from "./build";
import { Lot, type Kit } from "./lot";
import { mix } from "./palette";
import { target } from "./shop";

/* Everyone else on the block: a cat on a stoop wall, pigeons that will not
 * be caught, a bike with a bell, a hydrant, and a receipt the wind has had. */

type V3 = [number, number, number];
type Poke = { hit: Object3D; press(): void };

export function critters(kit: Kit, o: { reduced: boolean; sound: ReturnType<typeof makeSound> }) {
  const pokes: Poke[] = [];
  const steps: ((dt: number, t: number, eye: Vector3) => boolean)[] = [];
  const rnd = seeded(12);

  // ---- a cat
  const cat = (side: -1 | 1, z: number, p: V3, coat: string, turn: number) => {
    const lot = new Lot(kit, side, z);
    const g = new Group();
    g.position.set(...p);
    g.rotation.y = turn;
    lot.group.add(g);
    const pale = mix(coat, "#fff4dc", 0.62);
    const q = new Build();
    q.ball([0.12, 0.17, 0.15], [0, 0.15, -0.03], coat, { seg: 16 });
    q.ball([0.09, 0.14, 0.1], [0, 0.21, 0.06], coat, { seg: 14 });
    q.ball([0.055, 0.1, 0.05], [0, 0.18, 0.13], pale, { seg: 12 });
    for (const s of [-1, 1]) {
      q.tube([[s * 0.045, 0.2, 0.1], [s * 0.045, 0.08, 0.135], [s * 0.045, 0.015, 0.15]], 0.026, coat, { smooth: 4, seg: 8 });
      q.ball([0.032, 0.02, 0.04], [s * 0.046, 0.018, 0.165], pale, { seg: 8 });
      q.ball([0.06, 0.07, 0.09], [s * 0.085, 0.07, 0.02], coat, { seg: 10 });
    }
    g.add(q.mesh(kit.skin));
    const head = new Group();
    head.position.set(0, 0.37, 0.08);
    const h = new Build();
    h.ball([0.092, 0.08, 0.082], [0, 0, 0], coat, { seg: 16 });
    h.ball([0.044, 0.032, 0.034], [0, -0.022, 0.066], pale, { seg: 10 });
    h.ball([0.012, 0.009, 0.01], [0, -0.006, 0.1], "#d8737a", { seg: 7 });
    for (const s of [-1, 1]) {
      h.add(new Build().cyl(0.038, 0.004, 0.075, [0, 0, 0], "#fff", { seg: 7, bevel: 0 }).geometry(), coat, {}, { p: [s * 0.052, 0.05, 0], r: [0, 0, -s * 0.24], s: [1, 1, 0.55] });
      h.add(new Build().cyl(0.024, 0.003, 0.055, [0, 0, 0], "#fff", { seg: 7, bevel: 0 }).geometry(), "#d98a8a", {}, { p: [s * 0.052, 0.053, 0.014], r: [0, 0, -s * 0.24], s: [1, 1, 0.45] });
      for (const y of [-0.02, -0.032]) h.tube([[s * 0.03, y, 0.084], [s * 0.12, y + 0.012, 0.075]], 0.0016, "#fff4dc", { seg: 3 });
    }
    head.add(h.mesh(kit.skin));
    const eyes = new Build();
    for (const s of [-1, 1]) {
      eyes.ball([0.017, 0.018, 0.009], [s * 0.038, 0.013, 0.07], "#d9e06a", { seg: 9, glow: 0.45, gloss: 0.8 });
      eyes.ball([0.006, 0.015, 0.006], [s * 0.039, 0.013, 0.077], "#1a1626", { seg: 7 });
    }
    const lids = eyes.mesh(kit.skin);
    head.add(lids);
    g.add(head);
    const tail = new Group();
    tail.position.set(0.08, 0.05, -0.12);
    tail.add(new Build().tube([[0, 0, 0], [0.12, -0.01, 0], [0.2, 0.03, 0.05], [0.24, 0.12, 0.08]], (t) => 0.026 - t * 0.008, coat, { smooth: 6, seg: 8 }).mesh(kit.skin));
    g.add(tail);
    let up = 0;
    const at = new Vector3();
    const v = new Vector3();
    pokes.push({
      hit: target(g, 0.5, 0.62, 0.5, [0.03, 0.26, 0], "poke"),
      press() {
        up = 1;
        o.sound.puff(900, 0.3, 0.18, 6);
      },
    });
    steps.push((dt, t, eye) => {
      if (g.getWorldPosition(at).distanceTo(eye) > 15) return false;
      // it watches you go by
      v.copy(eye);
      g.worldToLocal(v);
      const to = clamp(Math.atan2(v.x, v.z), -1.1, 1.1);
      const was = head.rotation.y;
      head.rotation.y = o.reduced ? to : damp(head.rotation.y, to, 3, dt);
      up = Math.max(0, up - dt * 0.9);
      if (!o.reduced) {
        tail.rotation.y = Math.sin(t * 1.3) * 0.25 + Math.sin(t * 9) * up * 0.5;
        lids.scale.y = Math.sin(t * 0.7) > 0.992 || up > 0.55 ? 0.12 : 1;
        head.rotation.x = -Math.sin(up * Math.PI) * 0.35;
        g.scale.y = 1 + Math.sin(up * Math.PI) * 0.1;
      }
      return up > 0 || Math.abs(was - head.rotation.y) > 1e-3;
    });
  };
  cat(-1, -35, [-0.62, 1.42, 1.0], "#d98a3f", 0.5);
  cat(1, -53, [-3.55, 0.74, -0.35], "#5a4a66", 0.3);

  // ---- pigeons
  const bird = new Build();
  bird.ball([0.05, 0.052, 0.09], [0, 0.085, 0], "#7d86a8", { seg: 10 });
  bird.ball([0.03, 0.045, 0.035], [0, 0.135, 0.06], "#4f8a86", { seg: 9, gloss: 0.5 });
  bird.ball(0.028, [0, 0.175, 0.075], "#6d7698", { seg: 9 });
  bird.ball([0.007, 0.006, 0.018], [0, 0.17, 0.108], "#e6b34d", { seg: 6 });
  bird.box(0.05, 0.012, 0.1, [0, 0.075, -0.11], "#5a6288", { bevel: 0.003 });
  for (const s of [-1, 1]) {
    bird.ball(0.005, [s * 0.022, 0.18, 0.088], "#e2592f", { seg: 5 });
    bird.box(0.006, 0.05, 0.006, [s * 0.018, 0, 0.01], "#e2705a", { bevel: 0 });
  }
  const body = bird.geometry();
  const wingShape = new Build().cut([[0, -0.05], [0.05, -0.055], [0.17, -0.09], [0.15, -0.02], [0.06, 0.045], [0, 0.05]], 0.008, [0, 0, 0], "#8d96b8", { bevel: 0.002, r: [-Math.PI / 2, 0, 0] }).geometry();
  const flock = (cx: number, cz: number, n: number) => {
    const birds = Array.from({ length: n }, (_, i) => {
      const g = new Group();
      const m = new Build().add(body, "#ffffff").mesh(kit.skin);
      m.geometry = body;
      g.add(m);
      const wings = [-1, 1].map((s) => {
        const w = new Group();
        w.position.set(s * 0.04, 0.11, 0);
        const k = new Build().mesh(kit.skin);
        k.geometry = wingShape;
        k.scale.x = s;
        w.add(k);
        g.add(w);
        return w;
      });
      const home = new Vector3(cx + (rnd() - 0.5) * 2, Math.abs(cx) > 3.8 ? 0.15 : 0, cz + (rnd() - 0.5) * 2.2);
      g.position.copy(home);
      g.rotation.y = rnd() * 6.28;
      kit.street.add(g);
      return { g, wings, home, fly: -1, dir: new Vector3((home.x < 0 ? 1 : -1) * (2 + rnd() * 3), 6 + rnd() * 3, -5 - rnd() * 6), wait: i * 0.05, peck: rnd() * 6 };
    });
    const mid = new Vector3(cx, 0.2, cz);
    const off = () => birds.forEach((q) => q.fly < 0 && (q.fly = -q.wait));
    let scared = false;
    const holder = new Group();
    holder.position.copy(mid);
    kit.street.add(holder);
    const go = () => {
      if (scared) return;
      scared = true;
      off();
      o.sound.puff(700, 0.6, 0.5);
    };
    pokes.push({ hit: target(holder, 2.6, 0.5, 2.6, [0, 0, 0], "poke"), press: go });
    steps.push((dt, t, eye) => {
      const d = Math.hypot(eye.x - cx, eye.z - cz);
      if (d < 3.6) go();
      // they come back once you have gone
      if (scared && d > 14) {
        scared = false;
        birds.forEach((q) => {
          q.fly = -1;
          q.g.position.copy(q.home);
          q.g.visible = true;
          q.g.rotation.x = 0;
        });
      }
      if (d > 22) return false;
      let live = false;
      for (const q of birds) {
        if (!scared) {
          const p = o.reduced ? 0 : Math.max(0, Math.sin(t * 1.4 + q.peck) - 0.6) * 2.4;
          q.g.rotation.x = p * (0.5 + 0.2 * Math.sin(t * 14));
          for (const [i, w] of q.wings.entries()) w.rotation.set(0, (i ? 1 : -1) * 1.35, 0);
          continue;
        }
        if (!q.g.visible) continue;
        q.fly += o.reduced ? 3 : dt;
        live = true;
        if (q.fly < 0) continue;
        const k = q.fly / 2.4;
        q.g.position.copy(q.home).addScaledVector(q.dir, smooth(clamp(k)) * 1.4);
        q.g.rotation.set(-0.35, Math.atan2(q.dir.x, q.dir.z), 0);
        const f = Math.sin(q.fly * 34) * 0.95;
        q.wings[0].rotation.set(0, 0, -f);
        q.wings[1].rotation.set(0, 0, f);
        if (k >= 1) q.g.visible = false;
      }
      return live;
    });
  };
  flock(1.6, -21.5, 6);
  flock(-1.4, -68, 5);

  // ---- a bike against a lamp post, with a bell
  {
    const lot = new Lot(kit, 1, -26);
    const g = new Group();
    g.position.set(-2.55, 0, 1.75);
    g.rotation.set(-0.13, 0.12, 0);
    lot.group.add(g);
    const q = new Build();
    const c = "#e2592f";
    const ring = (x: number) => {
      const pts = (r: number) => Array.from({ length: 33 }, (_, i): V3 => [x + Math.sin((i / 32) * 6.2832) * r, 0.34 + Math.cos((i / 32) * 6.2832) * r, 0]);
      q.tube(pts(0.325), 0.017, "#2b2438", { seg: 7 });
      q.tube(pts(0.303), 0.008, "#c9ced9", { seg: 5, gloss: 0.8 });
      for (let i = 0; i < 18; i++) q.box(0.003, 0.3, 0.003, [x + Math.sin(i * 0.349) * 0.15, 0.34 + Math.cos(i * 0.349) * 0.15, 0], "#c9ced9", { bevel: 0, mid: true, r: [0, 0, -i * 0.349], gloss: 0.8 });
      q.cyl(0.022, 0.022, 0.09, [x, 0.34, -0.045], "#c9ced9", { r: [Math.PI / 2, 0, 0], seg: 9, gloss: 0.8 });
    };
    ring(-0.52);
    ring(0.52);
    const t = (a: V3, d: V3, r = 0.016) => q.tube([a, d], r, c, { seg: 8, gloss: 0.6 });
    t([-0.06, 0.32, 0], [-0.2, 0.82, 0]);
    t([-0.06, 0.32, 0], [0.38, 0.8, 0], 0.018);
    t([-0.18, 0.76, 0], [0.37, 0.86, 0]);
    t([-0.52, 0.34, 0.03], [-0.06, 0.32, 0.02], 0.011);
    t([-0.52, 0.34, 0.03], [-0.18, 0.74, 0.01], 0.011);
    q.tube([[0.36, 0.94, 0], [0.4, 0.72, 0], [0.52, 0.34, 0.04]], 0.014, c, { smooth: 4, seg: 8, gloss: 0.6 });
    q.tube([[0.36, 0.94, 0], [0.35, 1.0, 0]], 0.012, "#c9ced9", { gloss: 0.8 });
    q.tube([[0.26, 1.0, -0.26], [0.38, 1.02, -0.18], [0.36, 1.0, 0], [0.38, 1.02, 0.18], [0.26, 1.0, 0.26]], 0.012, "#c9ced9", { smooth: 5, gloss: 0.8 });
    for (const z of [-0.24, 0.24]) q.tube([[0.3, 1.0, z * 0.86], [0.2, 0.99, z * 1.1]], 0.018, "#7b4a35", { seg: 8 });
    q.ball([0.13, 0.035, 0.07], [-0.24, 0.88, 0], "#7b4a35", { seg: 12, gloss: 0.4 });
    q.cyl(0.07, 0.07, 0.012, [-0.06, 0.32, 0.03], "#c9ced9", { r: [Math.PI / 2, 0, 0], seg: 18, gloss: 0.8 });
    q.box(0.02, 0.17, 0.014, [-0.06, 0.17, 0.05], "#c9ced9", { bevel: 0.003, gloss: 0.8 });
    q.box(0.09, 0.02, 0.07, [-0.06, 0.16, 0.09], "#2b2438", { bevel: 0.005 });
    // a basket with bread and flowers in it
    q.turn([[0.12, 0], [0.16, 0.18], [0.166, 0.19], [0.15, 0.19]], [0.58, 0.78, 0], "#c98f56", { seg: 12, pat: "ribs" });
    q.tube([[0.54, 0.86, 0.02], [0.6, 1.14, 0.06]], 0.034, "#d9a35a", { seg: 9 });
    for (let i = 0; i < 6; i++) q.ball(0.035, [0.62 + (rnd() - 0.5) * 0.12, 1.03 + rnd() * 0.08, -0.06 + (rnd() - 0.5) * 0.1], i % 2 ? "#ef7f86" : "#fff1d2", { seg: 7 });
    q.ball([0.026, 0.02, 0.026], [0.36, 1.035, 0.1], "#e6b34d", { seg: 10, gloss: 0.9 });
    g.add(q.mesh(kit.skin));
    let ringing = 0;
    pokes.push({
      hit: target(g, 1.8, 1.3, 0.6, [0, 0.62, 0], "poke"),
      press() {
        ringing = 1;
        o.sound.knock(1900, 0.5, 0.5);
      },
    });
    steps.push((dt, tt) => {
      if (ringing <= 0) return false;
      ringing = Math.max(0, ringing - dt * 1.3);
      g.rotation.z = o.reduced ? 0 : Math.sin(tt * 38) * 0.012 * ringing;
      return true;
    });
  }

  // ---- the hydrant, which leaks when you kick it
  {
    const lot = new Lot(kit, -1, -17);
    const g = new Group();
    g.position.set(2.4, 0, 2.55);
    lot.group.add(g);
    const q = new Build();
    const c = "#d8432f";
    q.turn([[0.17, 0], [0.17, 0.05], [0.12, 0.07], [0.11, 0.42], [0.15, 0.44], [0.15, 0.49], [0.12, 0.5], [0.1, 0.6], [0.05, 0.66], [0.04, 0.72], [0, 0.73]], [0, 0, 0], c, { seg: 16, gloss: 0.4 });
    for (const [r, l] of [[0, 0.07], [Math.PI / 2, 0.055], [-Math.PI / 2, 0.055]]) q.put({ r: [0, r, 0] }, () => {
      q.cyl(l, l, 0.09, [0, 0.33, 0.1], "#f2efe4", { r: [Math.PI / 2, 0, 0], seg: 12, gloss: 0.4 });
      q.cyl(0.022, 0.022, 0.03, [0, 0.33, 0.19], "#f2efe4", { r: [Math.PI / 2, 0, 0], seg: 6, gloss: 0.5 });
    });
    g.add(q.mesh(kit.skin));
    const drops = Array.from({ length: 22 }, () => {
      const m = new Build().ball(0.022, [0, 0, 0], "#a8d8ea", { seg: 6, gloss: 0.9, glow: 0.3 }).mesh(kit.skin, { cast: false });
      m.visible = false;
      g.add(m);
      return { m, k: rnd() };
    });
    let on = 0;
    pokes.push({
      hit: target(g, 0.6, 0.95, 0.6, [0, 0.42, 0], "poke"),
      press() {
        on = o.reduced ? 0 : 2.6;
        o.sound.puff(3000, 0.4, 1.2);
      },
    });
    steps.push((dt) => {
      if (on <= 0) return false;
      on -= dt;
      for (const d of drops) {
        d.k += dt * 1.5;
        if (d.k > 1) d.k -= 1;
        d.m.visible = on > 0 && on > d.k * 0.4;
        const v = 0.8 + ((d.k * 997) % 1) * 0.1;
        d.m.position.set(Math.sin(d.k * 40) * 0.05 * d.k, 0.33 + d.k * 0.9 - d.k * d.k * 1.25, 0.18 + d.k * 1.25 * v);
      }
      return true;
    });
  }

  // ---- a receipt that never lands
  if (!o.reduced) {
    const slip = new Build().quad([-0.045, -0.11, 0], [0.045, -0.11, 0], [0.045, 0.11, 0], [-0.045, 0.11, 0], "#fff4dc", { glow: 0.12 }).quad([0.045, -0.11, -0.001], [-0.045, -0.11, -0.001], [-0.045, 0.11, -0.001], [0.045, 0.11, -0.001], "#f0e0c0", { glow: 0.12 }).mesh(kit.skin);
    kit.street.add(slip);
    steps.push((_, t, eye) => {
      // it keeps ahead of you, up and down on the wind
      const z = eye.z - 5 - Math.sin(t * 0.23) * 1.6;
      slip.position.set(Math.sin(t * 0.31) * 2.1 + 0.4, 0.5 + Math.sin(t * 0.77) * 0.35 + Math.sin(t * 1.9) * 0.1, z);
      slip.rotation.set(Math.sin(t * 1.7) * 1.2, t * 1.1, Math.cos(t * 1.3) * 1.1);
      slip.visible = eye.z > -84;
      return false;
    });
  }

  return {
    hits: pokes.map((p, i) => {
      p.hit.userData.n = i;
      return p.hit;
    }),
    press: (i: number) => pokes[i].press(),
    step(dt: number, t: number, eye: Vector3) {
      let live = false;
      for (const f of steps) live = f(dt, t, eye) || live;
      return live;
    },
  };
}

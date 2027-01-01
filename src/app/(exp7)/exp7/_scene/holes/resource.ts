import { Group, Mesh, Shape, Vector3 } from "three";
import { Spring } from "../../../../_worlds/kit/motion";
import { Bag, bent, block, orb, post, ring, rod, sawn, Shades, turned } from "../build";
import { makeGreen } from "../green";
import type { Hole, Kit } from "../hole";
import { C } from "../look";
import { FLOOR, speed, type Field, type Post } from "../physics";
import { makeFlag } from "../props/flag";
import { palms } from "../props/palm";
import { billboard } from "../props/phone";
import { box, circle, join } from "../shape";

/* A pinball yard of leftover parts, all of them giant. Every part the ball
 * touches is claimed: a green pin drops onto it, as on the app's map. */

const STEEL = "#cfd4dc";
const BRASS = "#e3a94a";
const COPPER = "#d2774a";

function gear(r: number, teeth: number, paint: string, hub: string, holes: number) {
  const s = new Shape();
  const n = teeth * 4;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 6.2832;
    const k = i % 4 < 2 ? r * 1.0 : r * 0.84;
    const p: [number, number] = [Math.cos(a) * k, Math.sin(a) * k];
    if (i) s.lineTo(...p);
    else s.moveTo(...p);
  }
  s.closePath();
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * 6.2832;
    const h = new Shape();
    h.absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.16, 0, 6.2832, true);
    s.holes.push(h);
  }
  const b = new Bag();
  b.add(sawn(s, 0.36, 0.035, 12), paint, { y: 0.2, rx: -Math.PI / 2 });
  b.add(post(r * 0.24, 0.5, r * 0.22, 0.04, 22), hub, { y: 0.02 });
  b.add(rod(r * 0.1, 0.12, 6), C.plum, { y: 0.52 });
  return b;
}

export function resource(kit: Kit): Hole {
  const { look } = kit;
  const group = new Group();
  const wall = join(1.4, box(0, 0.6, 2.55, 4.3, 1.1), circle(0.2, -4.0, 1.75), box(0.9, 4.6, 0.95, 1.5, 0.7));
  const cup = { x: 0.2, z: -4.35 };

  const pins: { g: Group; s: Spring; y: number }[] = [];
  const claimed = [false, false, false, false, false];
  const claim = (i: number) => {
    if (claimed[i]) return void (pins[i].s.v = 3);
    claimed[i] = true;
    pins[i].s.to = 1;
    kit.sound.knock(660 + i * 110, 0.7, 0.3);
  };

  const A: Post = { x: -1.52, z: 1.55, r: 0.78, e: 0.75, turn: 1.7, hit: () => claim(0) };
  const B: Post = { x: -0.3, z: 0.62, r: 0.62, e: 0.75, turn: -2.05, hit: () => claim(1) };
  const spring: Post = { x: 1.78, z: -0.55, r: 0.4, e: 1.45, hit: () => ((boing.v = 16), claim(2)) };
  const spool: Post = { x: -1.6, z: -1.35, r: 0.62, e: 0.85, hit: (v) => ((unwind.v += v * 1.2), claim(3)) };
  const boing = new Spring(0, 4.2, 0.16);
  const unwind = new Spring(0, 0.5, 1);
  const DISC = { x: 0.55, z: -2.0, r: 0.86 };
  const arm = new Spring(0, 1.8, 0.4);
  let ga = 0;
  let gb = 0;
  let disc = 0;
  let on = true;
  const field: Field = {
    wall,
    posts: [A, B, spring, spool],
    bars: [],
    loose: [],
    cups: [cup],
  
    push(b, h) {
      // the platter carries what rolls on it round with it
      const dx = b.x - DISC.x;
      const dz = b.z - DISC.z;
      if (!b.ground || Math.hypot(dx, dz) > DISC.r) return;
      if (!claimed[4] && speed(b) > 0.1) claim(4);
      if (!on) return;
      const w = -2.1;
      b.vx += (dz * w - b.vx) * 0.8 * h;
      b.vz += (-dx * w - b.vz) * 0.8 * h;
    },
    move(h) {
      ga += 1.7 * h;
      gb -= 2.05 * h;
      disc += 2.1 * h;
    },
  };

  const bag = new Bag();
  const shades = new Shades();
  const { turf } = makeGreen(look, bag, shades, { wall, bounds: { x0: -3.3, x1: 3.3, z0: -6.4, z1: 6.8 }, cups: [cup], kerb: [C.sky, C.sky, 1] });
  const G = "#033d2a";
  shades.pool(A.x, A.z, 1.0, 1.0, G, 0.7, 0.006).pool(B.x, B.z, 0.84, 0.84, G, 0.7, 0.006).pool(spring.x, spring.z, 0.62, 0.62, G, 0.75, 0.006).pool(spool.x, spool.z, 0.85, 0.85, G, 0.75, 0.006);

  const gearA = new Group();
  gearA.position.set(A.x, 0, A.z);
  gearA.add(gear(A.r, 14, BRASS, C.red, 6).mesh(look.metal));
  const gearB = new Group();
  gearB.position.set(B.x, 0, B.z);
  gearB.add(gear(B.r, 11, COPPER, C.blue, 5).mesh(look.metal));

  // a coil spring with a red cap
  const coil = new Group();
  coil.position.set(spring.x, 0.03, spring.z);
  const turns = 5;
  const cb = new Bag();
  cb.add(bent(Array.from({ length: turns * 8 + 1 }, (_, i): [number, number, number] => [Math.cos((i / 8) * 6.2832) * 0.32, 0.06 + (i / (turns * 8)) * 0.94, Math.sin((i / 8) * 6.2832) * 0.32]), 0.055, turns * 26, 9), STEEL);
  coil.add(cb.mesh(look.metal));
  coil.add(new Bag().add(post(0.42, 0.14, 0.4, 0.05, 28), C.red, { y: 1.0 }).add(post(0.2, 0.03, 0.2, 0.01, 20), C.white, { y: 1.14 }).mesh(look.gloss));

  // half a spool of filament
  const reel = new Group();
  reel.position.set(spool.x, 0, spool.z);
  const rb = new Bag();
  for (const y of [0.02, 0.62]) {
    const s = new Shape();
    s.absarc(0, 0, 0.64, 0, 6.2832);
    for (let i = 0; i < 6; i++) {
      const h = new Shape();
      const a = (i / 6) * 6.2832;
      h.absarc(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.11, 0, 6.2832, true);
      s.holes.push(h);
    }
    rb.add(sawn(s, 0.07, 0.02, 20), C.plum, { y: y + 0.035, rx: -Math.PI / 2 });
  }
  for (let i = 0; i < 9; i++) rb.add(ring(0.42, 0.034, 40, 8), i % 2 ? "#ffcf4a" : C.yellow, { y: 0.115 + i * 0.058, rx: Math.PI / 2 });
  rb.add(rod(0.42, 0.52, 32), "#e0980f", { y: 0.35 });
  rb.add(post(0.17, 0.72, 0.17, 0.02, 22), C.white, { y: 0.0 });
  rb.add(rod(0.11, 0.02, 22), C.plum, { y: 0.721 });
  rb.add(bent([[0.42, 0.55, 0], [0.62, 0.62, 0.25], [0.74, 0.86, 0.5], [0.6, 1.0, 0.78]], 0.026, 18, 8), C.yellow);
  reel.add(rb.mesh(look.gloss));

  // a hard drive let into the grass: platter, spindle, and the arm over it
  const drive = new Group();
  drive.position.set(DISC.x, 0, DISC.z);
  const platter = new Group();
  const pb = new Bag();
  pb.add(turned([[0, 0.012], [DISC.r - 0.02, 0.012], [DISC.r, 0.004], [DISC.r, -0.02]], 56), "#e9edf3");
  platter.add(pb.mesh(look.metal, false));
  const hub = new Bag().add(turned([[0.2, 0.0], [0.2, 0.03], [0.17, 0.045], [0, 0.045]], 28), STEEL);
  for (let i = 0; i < 6; i++) hub.add(rod(0.022, 0.05, 8), C.plum, { x: Math.cos(i * 1.047) * 0.13, y: 0.03, z: Math.sin(i * 1.047) * 0.13 });
  platter.add(hub.mesh(look.metal, false));
  drive.add(platter);
  shades.pool(DISC.x, DISC.z, 1.12, 1.12, G, 0.75, 0.003);
  const reader = new Group();
  reader.position.set(2.42, 0.28, -2.35);
  const ra = new Bag();
  ra.add(post(0.2, 0.16, 0.18, 0.03, 20), STEEL, { y: -0.02 });
  ra.add(sawn([[0, -0.17], [1.35, -0.05], [1.5, 0], [1.35, 0.05], [0, 0.17]], 0.06, 0.015), STEEL, { y: 0.1, rx: -Math.PI / 2 });
  ra.add(block(0.13, 0.05, 0.13, 0.015), C.plum, { x: 1.46, y: 0.07 });
  reader.add(ra.mesh(look.metal));

  // more of it lying about outside the kerb: a chip, a washer, a bolt, wire
  bag.add(block(0.9, 0.16, 0.9, 0.03), C.plum, { x: -3.5, y: FLOOR + 0.14, z: -0.2, ry: 0.5 });
  for (let i = 0; i < 20; i++) {
    const side = Math.floor(i / 5);
    const k = (i % 5) / 4 - 0.5;
    const [lx, lz] = side === 0 ? [k * 0.72, 0.5] : side === 1 ? [k * 0.72, -0.5] : side === 2 ? [0.5, k * 0.72] : [-0.5, k * 0.72];
    const c = Math.cos(0.5);
    const n = Math.sin(0.5);
    bag.add(block(0.09, 0.1, 0.09, 0.02, 1), C.white, { x: -3.5 + lx * c + lz * n, y: FLOOR + 0.06, z: -0.2 - lx * n + lz * c, ry: 0.5 });
  }
  shades.pool(-3.5, -0.2, 0.85, 0.85, "#7d1440", 0.7);
  const bits = new Bag();
  bits.add(ring(0.3, 0.13, 30, 10), BRASS, { x: 3.4, y: FLOOR + 0.1, z: 2.3, rx: Math.PI / 2, s: [1, 1, 0.6] });
  bits.add(rod(0.32, 0.22, 6), STEEL, { x: 3.7, y: FLOOR + 0.12, z: 0.9 });
  bits.add(rod(0.15, 1.0, 16), STEEL, { x: 3.7, y: FLOOR + 0.6, z: 0.9 });
  for (let i = 0; i < 8; i++) bits.add(ring(0.15, 0.022, 18, 6), STEEL, { x: 3.7, y: FLOOR + 0.42 + i * 0.085, z: 0.9, rx: Math.PI / 2 + 0.12 });
  shades.pool(3.4, 2.3, 0.55, 0.55, "#7d1440", 0.7).pool(3.7, 0.9, 0.5, 0.5, "#7d1440", 0.7);

  // claimed: map pins that drop onto a part
  const spots: [number, number, number][] = [
    [A.x, 0.62, A.z],
    [B.x, 0.62, B.z],
    [spring.x, 1.22, spring.z],
    [spool.x, 0.8, spool.z],
    [DISC.x, 0.1, DISC.z],
  ];
  for (const [x, y, z] of spots) {
    const g = new Group();
    const b = new Bag();
    b.add(turned([[0, 0], [0.05, 0.1], [0.2, 0.36], [0.25, 0.52], [0.2, 0.7], [0.1, 0.77], [0, 0.78]], 22), "#5f9e3a");
    b.add(orb(0.115, 16, 12), C.white, { y: 0.54, z: 0.16, x: 0.09 });
    g.add(b.mesh(look.gloss));
    g.position.set(x, y, z);
    g.visible = false;
    group.add(g);
    pins.push({ g, s: new Spring(0, 2.2, 0.42), y });
  }

  const flag = makeFlag(look, cup.x, cup.z, C.blue, C.white, 2.1);
  const sign = billboard(kit, kit.shots.resource ?? [], -0.9, -7.6, 0.42, 4.4, 1800 / 1260, C.red);
  shades.pool(-0.9, -7.6, 1.8, 0.6, "#7d1440", 0.7);
  const trees = [
    { x: -4.4, z: -4.4, h: 4.2, turn: 0.9 },
    { x: 6.3, z: -0.8, h: 3.6, turn: 2.6 },
  ];
  for (const t of trees) shades.pool(t.x, t.z, 0.5, 0.5, "#7d1440", 0.65);
  const palm = palms(look, trees);
  group.add(turf, bag.mesh(look.paint), bits.mesh(look.metal), shades.mesh(look.shade), gearA, gearB, coil, reel, drive, reader, flag.group, sign.group, ...palm.meshes);
  group.traverse((o) => {
    if (o instanceof Mesh && o.material === look.metal) o.receiveShadow = true;
  });

  const kick = [new Spring(0, 2.6, 0.3), new Spring(0, 2.6, 0.3)];
  let extra = 0;
  return {
    id: "resource",
    group,
    field,
    tee: { x: 0.95, z: 5.2 },
    cup,
    frame: [new Vector3(-0.4, FLOOR, 6.4), new Vector3(2.3, FLOOR, 6.4), new Vector3(-3.2, 0, 2.5), new Vector3(3.4, 0, 1), new Vector3(-3, 3.8, -8.1), new Vector3(1.2, 3.8, -6.6), new Vector3(3, FLOOR, -4.4)],
    close: [new Vector3(-2.7, 0, 1.6), new Vector3(2.8, 0, -0.5), new Vector3(-3, 3.8, -8.1), new Vector3(1.2, 3.8, -6.6)],
    taps: [
      { at: new Vector3(A.x, 0.3, A.z), r: 0.8, go: () => ((extra = 1.2), (kick[0].v = 7), claim(0)) },
      { at: new Vector3(B.x, 0.3, B.z), r: 0.65, go: () => ((extra = 1.2), (kick[1].v = 7), claim(1)) },
      { at: new Vector3(spring.x, 0.6, spring.z), r: 0.6, go: () => ((boing.v = 22), kit.sound.knock(150, 0.8, 0.4), claim(2)) },
      { at: new Vector3(spool.x, 0.4, spool.z), r: 0.7, go: () => ((unwind.v += 14), claim(3)) },
      { at: new Vector3(DISC.x, 0.05, DISC.z), r: 0.8, go: () => ((arm.v += 5), claim(4)) },
      sign.tap,
      ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1, go: () => palm.shake(i) })),
    ],
    bits: () => [
      gear(0.16, 9, BRASS, C.red, 0).geometry(),
      new Bag().add(ring(0.09, 0.035, 16, 8), STEEL).geometry(),
      new Bag().add(turned([[0, -0.14], [0.09, 0.04], [0.08, 0.1], [0, 0.14]], 14), "#5f9e3a").geometry(),
      new Bag().add(block(0.16, 0.05, 0.16, 0.01, 1), C.plum).geometry(),
    ],
    reset() {
      claimed.fill(false);
      for (const p of pins) p.s.to = 0;
      sign.show(2);
    },
    sink: () => sign.show(3),
    draw(dt, _t, ball, run) {
      on = run;
      let busy = run;
      if (extra > 0) {
        extra -= dt;
        ga += extra * 6 * dt;
        gb -= extra * 7.2 * dt;
        busy = true;
      }
      for (const s of [boing, unwind, arm, ...kick]) if (s.step(dt)) busy = true;
      gearA.rotation.y = ga;
      gearB.rotation.y = gb + 0.2;
      gearA.position.y = Math.max(0, kick[0].x) * 0.4;
      gearB.position.y = Math.max(0, kick[1].x) * 0.4;
      platter.rotation.y = -disc;
      coil.scale.set(1 - boing.x * 0.08, 1 + boing.x * 0.36, 1 - boing.x * 0.08);
      reel.rotation.y = unwind.x;
      reader.rotation.y = Math.PI - 0.18 + (run ? Math.sin(disc * 1.3) * 0.13 : 0) + arm.x * 0.25;
      for (const p of pins) {
        if (p.s.step(dt)) busy = true;
        p.g.visible = p.s.x > 0.02;
        p.g.scale.setScalar(Math.max(0.01, Math.min(1.15, p.s.x)));
        p.g.position.y = p.y + (1 - Math.min(1, p.s.x)) * 1.6;
      }
      return [busy, flag.step(dt, ball), sign.step(dt), palm.step(dt)].some(Boolean);
    },
  };
}

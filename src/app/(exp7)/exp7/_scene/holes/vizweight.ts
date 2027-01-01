import { CanvasTexture, Group, Mesh, MeshStandardMaterial, Quaternion, SRGBColorSpace, Vector3 } from "three";
import { Spring } from "../../../../_worlds/kit/motion";
import { Bag, block, orb, post, ring, rod, sawn, Shades, turned } from "../build";
import { makeGreen } from "../green";
import type { Hole, Kit } from "../hole";
import { C } from "../look";
import { FLOOR, type Field, type Loose } from "../physics";
import { makeFlag } from "../props/flag";
import { apple, banana, pear } from "../props/fruit";
import { palms } from "../props/palm";
import { phoneSign } from "../props/phone";
import { box, circle, join } from "../shape";

/* The green is a dinner plate. Knock any of the fruit forward: it hops onto
 * the kitchen scale, the needle swings, and the gate to the cup goes up. */

const PLATE = { x: 0, z: 1.1, r: 2.02 };
/** Fruit past this line is weighed. */
const PAD = -0.55;
const GATE = -1.95;

export function vizweight(kit: Kit): Hole {
  const { look } = kit;
  const group = new Group();
  const wall = join(0.9, box(0, 4, 0.92, 1.75, 0.6), circle(PLATE.x, PLATE.z, 2.3), box(0, -2.6, 0.92, 2.2, 0.6), circle(0, -4, 1.3));
  const cup = { x: 0, z: -4.1 };
  const rim = (x: number, z: number) => {
    const d = Math.hypot(x - PLATE.x, z - PLATE.z);
    return d > PLATE.r ? 0 : 0.014 * Math.exp(-(((d - PLATE.r + 0.3) / 0.22) ** 2)) + 0.004;
  };

  const fruits: { l: Loose; g: Group; home: [number, number]; spin: Quaternion; fly: number; from: Vector3; slot: number; y: number; hop: Spring }[] = [];
  const put = (geo: ReturnType<typeof apple>, x: number, z: number, r: number, size: number, y: number) => {
    const g = new Group();
    const m = new Mesh(geo, look.gloss);
    m.castShadow = m.receiveShadow = true;
    m.scale.setScalar(size);
    g.add(m);
    group.add(g);
    fruits.push({ l: { x, z, vx: 0, vz: 0, r, mass: 0.16, drag: 1.4 }, g, home: [x, z], spin: new Quaternion(), fly: -1, from: new Vector3(), slot: -1, y, hop: new Spring(0, 2.4, 0.4) });
  };
  put(apple(), 0, 0.9, 0.4, 0.82, 0.4);
  put(banana(), -1.12, 1.75, 0.34, 0.92, 0.2);
  put(pear(), 1.12, 1.35, 0.35, 0.84, 0.39);

  const gate = { ax: -1, az: GATE, bx: 1, bz: GATE, r: 0.07, e: 0.35, off: false };
  const field: Field = {
    wall,
    height: rim,
    drag: (x, z) => (Math.hypot(x - PLATE.x, z - PLATE.z) < PLATE.r ? 0.55 : 1),
    posts: [],
    bars: [gate],
    loose: fruits.map((f) => f.l),
    cups: [cup],
    move() {
      for (const f of fruits)
        if (!f.l.off && f.l.z < PAD && f.fly < 0) {
          f.l.off = true;
          f.fly = 0;
          f.from.set(f.l.x, f.y, f.l.z);
          f.slot = fruits.filter((o) => o.slot >= 0).length;
          kit.sound.knock(480, 0.5, 0.1);
        }
    },
  };

  const bag = new Bag();
  const shades = new Shades();
  const { turf } = makeGreen(look, bag, shades, {
    wall,
    bounds: { x0: -3.2, x1: 3.2, z0: -6, z1: 6.6 },
    cups: [cup],
    kerb: [C.yellow, C.yellow, 1],
    skip: circle(PLATE.x, PLATE.z, PLATE.r - 0.03),
  });

  // porcelain, with the dotted blue rim of the plate in his app
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fdf6ec";
  g.fillRect(0, 0, 1024, 1024);
  for (const [r, n, s, c] of [
    [484, 72, 12, C.blue],
    [452, 72, 9, C.blue],
    [420, 72, 6.5, "#5a93e6"],
  ] as const)
    for (let i = 0; i < n; i++) {
      const a = ((i + (r === 452 ? 0.5 : 0)) / n) * 6.2832;
      g.fillStyle = c;
      g.beginPath();
      g.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, s, 0, 7);
      g.fill();
    }
  g.strokeStyle = C.blue;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(512, 512, 392, 0, 7);
  g.stroke();
  const plateTex = new CanvasTexture(cv);
  plateTex.colorSpace = SRGBColorSpace;
  plateTex.anisotropy = 8;
  const prof: [number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    const r = (i / 40) * PLATE.r;
    prof.push([r, rim(PLATE.x + r, PLATE.z)]);
  }
  const plateGeo = turned(prof.reverse(), 64);
  const pp = plateGeo.attributes.position;
  const uv = plateGeo.attributes.uv;
  for (let i = 0; i < pp.count; i++) uv.setXY(i, 0.5 + pp.getX(i) / PLATE.r / 2, 0.5 - pp.getZ(i) / PLATE.r / 2);
  const plate = new Mesh(plateGeo, new MeshStandardMaterial({ map: plateTex, roughness: 0.16 }));
  plate.position.set(PLATE.x, 0, PLATE.z);
  plate.receiveShadow = true;

  // the scale: an enamel body with a dial, a pan on top
  const SX = 2.75;
  const SZ = -2.35;
  const scale = new Group();
  scale.position.set(SX, FLOOR, SZ);
  scale.rotation.y = 0.5;
  const b = new Bag();
  b.add(
    sawn(
      [
        [-0.95, 0],
        [0.95, 0],
        [0.92, 0.5],
        [0.66, 1.55],
        [0.4, 1.78],
        [-0.4, 1.78],
        [-0.66, 1.55],
        [-0.92, 0.5],
      ],
      1.05,
      0.12,
    ),
    C.red,
    { y: 0.08 },
  );
  for (const [x, z] of [[-0.7, 0.35], [0.7, 0.35], [-0.7, -0.35], [0.7, -0.35]]) b.add(post(0.12, 0.12, 0.1, 0.03, 12), C.plum, { x, z });
  b.add(rod(0.66, 0.06, 40), C.white, { y: 0.92, z: 0.53, rx: Math.PI / 2 });
  b.add(ring(0.66, 0.05, 44, 10), C.yellow, { y: 0.92, z: 0.56 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832;
    const big = i % 6 === 0;
    b.add(block(big ? 0.05 : 0.025, big ? 0.14 : 0.09, 0.012, 0.004, 1), C.plum, { x: Math.sin(a) * 0.52, y: 0.92 + Math.cos(a) * 0.52, z: 0.566, rz: -a });
  }
  scale.add(b.mesh(look.gloss));
  const needle = new Group();
  needle.position.set(0, 0.92, 0.585);
  needle.add(new Bag().add(sawn([[-0.045, -0.12], [0.045, -0.12], [0.012, 0.46], [-0.012, 0.46]], 0.02, 0.004), C.red).add(orb(0.07, 14, 10), C.plum, { s: [1, 1, 0.5] }).mesh(look.paint, false));
  const pan = new Group();
  const pb = new Bag();
  pb.add(rod(0.07, 0.4, 12), C.white, { y: 1.95 });
  pb.add(
    turned(
      [
        [0, 0],
        [0.6, 0.02],
        [0.95, 0.2],
        [1.02, 0.34],
        [0.98, 0.35],
        [0.9, 0.24],
        [0.58, 0.08],
        [0, 0.06],
      ],
      36,
    ),
    C.white,
    { y: 2.08 },
  );
  pan.add(pb.mesh(look.gloss));
  scale.add(needle, pan);
  shades.pool(SX, SZ, 1.35, 1.0, "#7d1440", 0.75);

  // the gate: a striped arm on a post
  const arm = new Group();
  arm.position.set(1.32, 0.42, GATE);
  const ab = new Bag();
  for (let i = 0; i < 7; i++) ab.add(block(0.36, 0.17, 0.1, 0.02, 1), i % 2 ? C.white : C.red, { x: -0.36 - i * 0.355 });
  ab.add(block(0.5, 0.34, 0.2, 0.05), C.plum, { x: 0.25 });
  arm.add(ab.mesh(look.paint));
  bag.add(post(0.13, 0.82, 0.11, 0.04, 16), C.blue, { x: 1.32, y: FLOOR, z: GATE - 0.14 });
  bag.add(post(0.1, 0.62, 0.08, 0.03, 14), C.blue, { x: -1.3, y: FLOOR, z: GATE });
  bag.add(block(0.2, 0.06, 0.3, 0.02), C.blue, { x: -1.3, y: 0.33, z: GATE });

  const flag = makeFlag(look, cup.x, cup.z, C.red, C.white);
  const phone = phoneSign(kit, kit.shots.vizweight ?? [], -1.5, -6.1, 0.42, 3.9, C.yellow);
  shades.pool(-1.5, -6.1, 0.8, 0.6, "#7d1440", 0.7);
  const trees = [
    { x: -3.7, z: -3.2, h: 3.9, turn: 1 },
    { x: 5.2, z: -5.4, h: 4.2, turn: 3 },
  ];
  for (const t of trees) shades.pool(t.x, t.z, 0.5, 0.5, "#7d1440", 0.65);
  const palm = palms(look, trees);
  group.add(turf, plate, bag.mesh(look.paint), shades.mesh(look.shade), scale, arm, flag.group, phone.group, ...palm.meshes);

  const dial = new Spring(0, 1.7, 0.28);
  const sag = new Spring(0, 3, 0.35);
  const lift = new Spring(0, 1.7, 0.6);
  const v = new Vector3();
  const q = new Quaternion();
  const land = new Vector3();
  const rest = (slot: number, y: number) => {
    // where a weighed fruit sits, in the hole's space
    const [ox, oz] = [[-0.12, 0.05], [0.4, -0.15], [-0.45, -0.25]][slot] ?? [0, 0];
    land.set(ox, 2.16 + y + (slot ? 0.06 : 0) - sag.x * 0.1, oz);
    return land.applyAxisAngle(v.set(0, 1, 0), scale.rotation.y).add(scale.position);
  };

  const reset = () => {
    for (const f of fruits) {
      Object.assign(f.l, { x: f.home[0], z: f.home[1], vx: 0, vz: 0, off: false });
      f.fly = f.slot = -1;
    }
    gate.off = false;
    dial.to = sag.to = lift.to = 0;
    phone.show(0);
  };
  return {
    id: "vizweight",
    group,
    field,
    tee: { x: 0, z: 5 },
    cup,
    frame: [new Vector3(-1.4, FLOOR, 6), new Vector3(1.4, FLOOR, 6), new Vector3(-2.6, 0, 1), new Vector3(2.7, 0, 1), new Vector3(3.8, 0, -2.4), new Vector3(3, 2.4, -2.6), new Vector3(-1.5, 4.5, -6.1), new Vector3(0.4, 2.4, -6)],
    close: [new Vector3(-2.7, 0, 1), new Vector3(3.8, 0, -2), new Vector3(-1.5, 4.4, -6.1), new Vector3(0, FLOOR, 1.4)],
    taps: [
      ...fruits.map((f) => ({ at: f.g.position, r: 0.5, go: () => void (f.hop.v = 6) })),
      { at: new Vector3(SX, 1, SZ), r: 1.2, go: () => ((dial.v += 9), (sag.v += 6)) },
      phone.tap,
      ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1, go: () => palm.shake(i) })),
    ],
    bits: () => [
      new Bag().add(orb(0.13, 14, 10), C.red).add(orb(0.05, 8, 6), "#3f9f45", { y: 0.13, s: [1.4, 0.4, 0.8] }).geometry(),
      new Bag().add(ring(0.13, 0.045, 14, 8), C.yellow, { s: [1, 0.7, 1] }).geometry(),
      new Bag().add(orb(0.11, 12, 8), "#a9c93a", { s: [1, 1.2, 1] }).geometry(),
      new Bag().add(orb(0.05, 8, 6), C.blue).geometry(),
    ],
    reset,
    sink: () => phone.show(3),
    draw(dt, _t, ball) {
      let busy = false;
      let weighed = 0;
      for (const f of fruits) {
        const { l } = f;
        const sp = Math.hypot(l.vx, l.vz);
        if (f.hop.step(dt)) busy = true;
        if (f.fly >= 0) {
          const was = f.fly;
          f.fly = Math.min(1, f.fly + dt / 0.42);
          rest(f.slot, f.y * 0.7);
          f.g.position.lerpVectors(f.from, land, f.fly);
          f.g.position.y += Math.sin(f.fly * Math.PI) * 1.5;
          f.g.quaternion.setFromAxisAngle(v.set(0, 0, -1), (1 - f.fly) * 5).multiply(f.spin);
          if (f.fly >= 1) {
            weighed++;
            f.g.quaternion.identity();
            if (was < 1) {
              sag.v += 9;
              kit.sound.knock(1200, 0.6, 0.5);
              phone.show(2);
            }
          }
          if (f.fly < 1) busy = true;
        } else {
          if (sp > 0.02) {
            f.spin.premultiply(q.setFromAxisAngle(v.set(l.vz / sp, 0, -l.vx / sp), (sp * dt) / l.r));
            busy = true;
          }
          f.g.position.set(l.x, f.y + rim(l.x, l.z) + Math.max(0, f.hop.x) * 0.9, l.z);
          // a banana slides and turns; round fruit rolls
          if (f === fruits[1]) f.g.rotation.set(0, (l.x + l.z) * 1.6 - 1.2, 0);
          else f.g.quaternion.copy(f.spin);
        }
      }
      if (weighed) {
        gate.off = true;
        dial.to = [0, 1.55, 2.6, 3.7][weighed];
        sag.to = weighed * 0.35;
        lift.to = 1;
      }
      for (const s of [dial, sag, lift]) if (s.step(dt)) busy = true;
      needle.rotation.z = -dial.x;
      pan.position.y = -sag.x * 0.1;
      arm.rotation.z = -lift.x * 1.35;
      if (!weighed && fruits.every((f) => f.fly < 0) && fruits.every((f) => f.slot < 0)) f0(fruits);
      return [busy, flag.step(dt, ball), phone.step(dt), palm.step(dt)].some(Boolean);
    },
  };
}

/** Fruit put back on the plate stands up again. */
function f0(all: { spin: Quaternion; l: Loose; home: [number, number] }[]) {
  for (const f of all) if (f.l.x === f.home[0] && f.l.z === f.home[1]) f.spin.identity();
}

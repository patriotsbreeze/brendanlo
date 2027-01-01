import { Group, Shape, Vector3 } from "three";
import { Spring } from "../../../../_worlds/kit/motion";
import { letter, painted, type Pen } from "../art";
import { Bag, bent, block, orb, post, ring, rod, sawn, Shades, sheet, turned, valance } from "../build";
import { makeGreen } from "../green";
import type { Hole, Kit } from "../hole";
import { C } from "../look";
import { FLOOR, type Bar, type Field } from "../physics";
import { makeFlag } from "../props/flag";
import { box, join } from "../shape";

/* One block of a city. Two carts push back and forth across the avenue; the
 * cup is under the window of a third. Its menu board turns round and is an
 * online store once the ball is in. */

/** A round umbrella in wedges of two colors. */
function umbrella(b: Bag, x: number, y: number, z: number, r: number, one: string, two: string) {
  const N = 12;
  for (let i = 0; i < N; i++) {
    const g = turned(
      [
        [r, 0],
        [r * 0.98, 0.035],
        [r * 0.72, r * 0.26],
        [r * 0.38, r * 0.42],
        [0, r * 0.47],
      ],
      24,
    );
    // keep one wedge of the turned dome
    const keep: number[] = [];
    const idx = g.index!;
    const p = g.attributes.position;
    for (let k = 0; k < idx.count; k += 3) {
      const t = [0, 1, 2].map((q) => idx.getX(k + q));
      const cx = t.reduce((s, v) => s + p.getX(v), 0);
      const cz = t.reduce((s, v) => s + p.getZ(v), 0);
      const a = (Math.atan2(cx, cz) + 6.2832) % 6.2832;
      if (Math.floor((a / 6.2832) * N) === i) keep.push(...t);
    }
    g.setIndex(keep);
    b.add(g, i % 2 ? two : one, { x, y, z });
    const a = ((i + 0.5) / N) * 6.2832;
    b.add(orb(r * 0.262, 10, 6), i % 2 ? two : one, { x: x + Math.sin(a) * r * 0.965, y: y - 0.0, z: z + Math.cos(a) * r * 0.965, ry: a, s: [1, 0.55, 0.12] });
  }
  b.add(orb(0.06, 12, 8), C.white, { x, y: y + r * 0.49, z });
}

function wheel(b: Bag, x: number, y: number, z: number, r: number) {
  b.add(ring(r, 0.035, 26, 8), C.plum, { x, y, z });
  b.add(rod(0.05, 0.08, 12), C.yellow, { x, y, z, rx: Math.PI / 2 });
  for (let i = 0; i < 4; i++) b.add(rod(0.014, r * 2, 6), C.yellow, { x, y, z, rz: (i / 4) * Math.PI });
}

/** A push cart along x, about 1.15 long, its middle over the origin. */
function cart(kit: Kit, body: string, trim: string, one: string, two: string, food: (b: Bag) => void) {
  const g = new Group();
  const b = new Bag();
  b.add(block(1.12, 0.5, 0.56, 0.07, 3), body, { y: 0.52 });
  b.add(block(1.22, 0.07, 0.64, 0.03), trim, { y: 0.79 });
  b.add(block(0.9, 0.24, 0.02, 0.008), trim, { y: 0.54, z: 0.285 });
  wheel(b, -0.32, 0.2, 0.31, 0.19);
  wheel(b, 0.32, 0.2, 0.31, 0.19);
  wheel(b, -0.32, 0.2, -0.31, 0.19);
  wheel(b, 0.32, 0.2, -0.31, 0.19);
  b.add(rod(0.025, 1.1, 10), C.white, { x: -0.3, y: 1.3 });
  umbrella(b, -0.3, 1.72, 0, 0.72, one, two);
  food(b);
  g.add(b.mesh(kit.look.paint));
  return g;
}

export function sidewalk(kit: Kit): Hole {
  const { look } = kit;
  const group = new Group();
  const wall = join(1.1, box(-0.55, 2.9, 1.5, 3.1, 0.75), box(0.55, -2.2, 1.5, 3.1, 0.75));
  const cup = { x: 0.55, z: -4.15 };
  const cars = [
    { z: 1.55, mid: -0.55, reach: 0.78, w: 0.9, p: 1.2 },
    { z: -1.35, mid: 0.55, reach: 0.78, w: 0.9, p: 4.0 },
  ];
  const bars: Bar[] = cars.map((c) => ({ ax: 0, az: c.z, bx: 0, bz: c.z, r: 0.27, e: 0.45 }));
  let time = 0;
  const set = () =>
    cars.forEach((c, i) => {
      const s = time * c.w + c.p;
      const x = c.mid + Math.sin(s) * c.reach;
      bars[i].ax = x - 0.27;
      bars[i].bx = x + 0.27;
      bars[i].vx = Math.cos(s) * c.reach * c.w;
    });
  set();
  const field: Field = {
    wall,
    posts: [],
    bars,
    loose: [],
    cups: [cup],
    move(h) {
      time += h;
      set();
    },
  };

  const bag = new Bag();
  const shades = new Shades();
  const { turf } = makeGreen(look, bag, shades, { wall, bounds: { x0: -2.6, x1: 2.6, z0: -6, z1: 6.6 }, cups: [cup], kerb: [C.blue, C.white, 0.5] });

  // street markings, in white on the grass
  const marks = new Bag();
  const flatOn = (w: number, d: number, x: number, z: number, ry = 0) => {
    const s = new Shape();
    s.moveTo(-w / 2, -d / 2);
    s.lineTo(w / 2, -d / 2);
    s.lineTo(w / 2, d / 2);
    s.lineTo(-w / 2, d / 2);
    marks.add(sheet(s), "#f4f4dc", { x, y: 0.006, z, rx: -Math.PI / 2, rz: ry });
  };
  for (const z of [4.1, 3.1]) flatOn(0.09, 0.55, -0.55, z);
  for (const z of [-2.35, -3.2]) flatOn(0.09, 0.45, 0.55, z);
  for (let i = 0; i < 6; i++) flatOn(0.2, 0.62, -1.1 + i * 0.42, 0.1);

  // brownstones down the left
  const house = (z: number, w: number, h: number, paint: string, trim: string, floors: number, tank = false) => {
    const x = -3.75;
    const at = (y: number, dz: number, out = 0) => ({ x: x + 0.72 + out, y: FLOOR + y, z: z + dz, ry: Math.PI / 2 });
    bag.add(block(1.4, h, w, 0.06, 2), paint, { x, y: FLOOR + h / 2, z });
    bag.add(block(w + 0.12, 0.16, 0.2, 0.04), trim, at(h - 0.02, 0, 0));
    bag.add(block(1.5, 0.1, w + 0.1, 0.03), trim, { x, y: FLOOR + h + 0.03, z });
    for (let i = 0; i < Math.round(w / 0.24); i++) bag.add(block(0.09, 0.12, 0.12, 0.02, 1), trim, { x: x + 0.76, y: FLOOR + h - 0.17, z: z - w / 2 + 0.14 + i * 0.24 });
    const cols = w > 1.7 ? 3 : 2;
    for (let f = 0; f < floors; f++)
      for (let c = 0; c < cols; c++) {
        const y = 0.95 + f * ((h - 1.35) / Math.max(1, floors - 1 || 1));
        const dz = ((c + 0.5) / cols - 0.5) * w * 0.94;
        if (f === 0 && c === cols - 1) continue;
        bag.add(block(0.34, 0.52, 0.06, 0.02, 1), trim, at(y, dz));
        bag.add(block(0.24, 0.42, 0.07, 0.015, 1), (f * 3 + c * 5 + Math.round(z)) % 3 ? "#ffd86b" : C.plum, at(y, dz, 0.005));
        bag.add(block(0.4, 0.06, 0.14, 0.02, 1), trim, at(y - 0.29, dz, 0.03));
      }
    // the door and its stoop
    const dz = ((cols - 0.5) / cols - 0.5) * w * 0.94;
    bag.add(block(0.4, 0.8, 0.07, 0.03, 1), trim, at(0.72, dz));
    bag.add(block(0.29, 0.68, 0.09, 0.03, 1), C.plum, at(0.68, dz, 0.004));
    for (let i = 0; i < 3; i++) bag.add(block(0.5, 0.11, 0.17 * (3 - i), 0.02, 1), trim, at(0.055 + i * 0.11, dz, 0.085 * (3 - i)));
    if (tank) {
      for (const [a, c] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) bag.add(rod(0.03, 0.5, 6), C.plum, { x: x + a, y: FLOOR + h + 0.3, z: z + c });
      bag.add(post(0.42, 0.62, 0.4, 0.03, 18), (_x, y) => (y > 0.2 && y < 0.3 ? C.plum : C.wood), { x, y: FLOOR + h + 0.5, z });
      bag.add(turned([[0.5, 0], [0.48, 0.05], [0, 0.42]], 18), C.plum, { x, y: FLOOR + h + 1.12, z });
    }
    shades.pool(x + 0.85, z, 0.7, w * 0.62, "#7d1440", 0.6);
  };
  house(3.1, 1.95, 2.5, "#c93a2c", C.white, 2);
  house(1.05, 1.75, 3.1, C.yellow, C.white, 3, true);
  house(-1.0, 1.95, 2.35, C.sky, C.white, 2);
  house(-3.0, 1.75, 2.9, C.magenta, C.white, 3);

  // hydrant, lamp, tree
  bag.add(post(0.15, 0.5, 0.13, 0.04, 16), C.red, { x: 1.55, y: FLOOR, z: 1.35 });
  bag.add(orb(0.14, 14, 10), C.red, { x: 1.55, y: FLOOR + 0.52, z: 1.35 });
  bag.add(rod(0.07, 0.42, 12), C.yellow, { x: 1.55, y: FLOOR + 0.33, z: 1.35, rz: Math.PI / 2 });
  shades.pool(1.55, 1.35, 0.35, 0.35, "#7d1440", 0.7);
  bag.add(post(0.05, 3, 0.04, 0.02, 10), C.plum, { x: -2.25, y: FLOOR, z: -4.6 });
  bag.add(bent([[0, 0, 0], [0.05, 0.3, 0], [0.4, 0.42, 0], [0.66, 0.3, 0]], 0.035, 16, 8), C.plum, { x: -2.25, y: 2.65, z: -4.6 });
  bag.add(turned([[0.2, 0], [0.18, 0.05], [0.05, 0.16], [0, 0.17]], 18), C.plum, { x: -1.59, y: 2.85, z: -4.6 });

  // the stand over the cup
  const stand = new Group();
  stand.position.set(cup.x, FLOOR, -6.35);
  const s = new Bag();
  s.add(block(2.5, 1.0, 0.95, 0.08, 3), C.blue, { y: 0.72 });
  s.add(block(2.72, 0.09, 1.16, 0.035), C.white, { y: 1.26, z: 0.06 });
  s.add(block(2.5, 1.35, 0.1, 0.04), C.blue, { y: 1.95, z: -0.42 });
  for (const x of [-1.17, 1.17]) s.add(block(0.1, 1.4, 0.1, 0.03), C.white, { x, y: 1.95, z: 0.4 });
  wheel(s, -0.85, 0.27, 0.52, 0.27);
  wheel(s, 0.85, 0.27, 0.52, 0.27);
  // an awning that slopes to you, in stripes, each with its own scallop
  const N = 9;
  const W = 2.86;
  for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N - 0.5) * W;
    const col = i % 2 ? C.white : C.red;
    s.add(block(W / N + 0.002, 0.05, 1.28, 0.012, 1), col, { x, y: 2.72, z: 0.12, rx: 0.34 });
    s.add(sawn(valance(W / N, 0.2, 1), 0.03, 0.008, 10), col, { x, y: 2.3, z: 0.73 });
  }
  // tamales in a steamer, napkins, a jug of champurrado
  s.add(post(0.33, 0.3, 0.33, 0.04, 22), "#d9d2c8", { x: -0.72, y: 1.3 });
  for (let i = 0; i < 7; i++) s.add(block(0.13, 0.32, 0.1, 0.045, 2), i % 2 ? "#f2dd9b" : "#e6c877", { x: -0.72 + Math.cos(i * 0.9) * 0.16, y: 1.66, z: Math.sin(i * 0.9) * 0.16, rz: Math.cos(i * 0.9) * -0.25, rx: Math.sin(i * 0.9) * 0.25 });
  s.add(post(0.17, 0.46, 0.12, 0.05, 18), C.yellow, { x: 0.75, y: 1.3 });
  s.add(ring(0.12, 0.03, 18, 8), C.yellow, { x: 0.93, y: 1.54 });
  s.add(block(0.3, 0.16, 0.22, 0.03), C.white, { x: 0.15, y: 1.38, z: 0.1 });
  stand.add(s.mesh(look.paint));
  const name = painted(kit, 2.2, 0.5, 220, (g, w, h) => {
    g.fillStyle = C.yellow;
    g.fillRect(0, 0, w, h);
    letter(g, "Rosa’s Tamales", w / 2, h * 0.72, 78, kit.club, C.plum, w * 0.92);
  });
  name.mesh.position.set(0, 0.78, 0.485);
  stand.add(name.mesh);
  shades.pool(cup.x, -6.35, 1.7, 0.9, "#7d1440", 0.75);

  // the menu board that becomes a store
  const board = new Group();
  board.position.set(2.75, FLOOR, -4.5);
  const turnTo = new Group();
  turnTo.position.y = 1.35;
  const bb = new Bag();
  bb.add(block(1.62, 2.3, 0.12, 0.05), C.wood, {});
  turnTo.add(bb.mesh(look.paint));
  const posts = new Bag().add(post(0.07, 1.4, 0.06, 0.02, 12), C.white, { z: 0 }).add(post(0.45, 0.1, 0.38, 0.04, 24), C.red, {});
  board.add(posts.mesh(look.paint), turnTo);
  shades.pool(2.75, -4.5, 0.75, 0.5, "#7d1440", 0.7);
  const chalk = painted(kit, 1.42, 2.1, 230, (g, w, h) => menu(g, w, h, kit));
  chalk.mesh.position.z = 0.064;
  const store = painted(kit, 1.42, 2.1, 230, (g, w, h) => shop(g, w, h, kit), { rough: 0.3 });
  store.mesh.position.z = -0.064;
  store.mesh.rotation.y = Math.PI;
  turnTo.add(chalk.mesh, store.mesh);
  const flip = new Spring(0, 1.1, 0.5);

  const one = cart(kit, C.yellow, C.red, C.red, C.yellow, (b) => {
    for (let i = 0; i < 3; i++) {
      b.add(orb(0.1, 12, 8), "#e9a860", { x: 0.05 + i * 0.17, y: 0.88, z: 0.05, s: [0.75, 0.6, 2] });
      b.add(orb(0.06, 10, 8), C.red, { x: 0.05 + i * 0.17, y: 0.93, z: 0.05, s: [0.8, 0.8, 3.7] });
    }
  });
  const two = cart(kit, C.magenta, C.white, C.white, C.blue, (b) => {
    for (let i = 0; i < 3; i++) b.add(ring(0.1, 0.035, 18, 8), "#b9682e", { x: 0.02 + i * 0.2, y: 0.95, z: 0, ry: 0.5 });
  });
  const flag = makeFlag(look, cup.x, cup.z, C.white, C.blue, 1.7);
  group.add(turf, bag.mesh(look.paint), marks.mesh(look.matte, false), shades.mesh(look.shade), stand, board, one, two, flag.group);

  const hop = [new Spring(0, 2.4, 0.4), new Spring(0, 2.4, 0.4)];
  const v = new Vector3();
  return {
    id: "sidewalk",
    group,
    field,
    tee: { x: -0.55, z: 5 },
    cup,
    frame: [new Vector3(-2, FLOOR, 6.1), new Vector3(0.9, FLOOR, 6.1), new Vector3(-4.3, 2.2, 3.4), new Vector3(-4.3, 3, 0.8), new Vector3(3.6, FLOOR, -4.4), new Vector3(1.9, 2.6, -6.6), new Vector3(-1, 2.6, -6.6)],
    close: [new Vector3(-1.2, FLOOR, -3), new Vector3(3.6, FLOOR, -3.6), new Vector3(3.5, 2.4, -4.6), new Vector3(-0.8, 2.6, -6.5)],
    taps: [
      { at: one.position, r: 0.85, go: () => void ((hop[0].v = 6), kit.sound.knock(700, 0.5, 0.4)) },
      { at: two.position, r: 0.85, go: () => void ((hop[1].v = 6), kit.sound.knock(840, 0.5, 0.4)) },
      { at: v.clone().set(2.75, 1.1, -4.5), r: 1, go: () => void (flip.to += 1) },
      { at: v.clone().set(cup.x, 1.3, -6.3), r: 1.3, go: () => void (flip.to += 1) },
    ],
    bits: () => [
      new Bag().add(block(0.2, 0.1, 0.09, 0.04, 2), "#f2dd9b").geometry(),
      new Bag().add(rod(0.1, 0.025, 18), C.yellow).geometry(),
      new Bag().add(block(0.2, 0.14, 0.01, 0.004, 1), "#5fb878").geometry(),
      new Bag().add(orb(0.07, 10, 8), C.red).geometry(),
    ],
    reset: () => void (flip.to = Math.round(flip.to / 2) * 2),
    sink: () => void (flip.to = Math.round(flip.to / 2) * 2 + 1),
    draw(dt, _t, ball, run) {
      let busy = run;
      [one, two].forEach((c, i) => {
        if (hop[i].step(dt)) busy = true;
        c.position.set((bars[i].ax + bars[i].bx) / 2, Math.max(0, hop[i].x) * 0.8, cars[i].z);
        c.rotation.z = -(bars[i].vx ?? 0) * 0.06 + hop[i].x * 0.1;
      });
      if (flip.step(dt)) busy = true;
      turnTo.rotation.y = 0.42 + flip.x * Math.PI;
      return [busy, flag.step(dt, ball)].some(Boolean);
    },
  };
}

/** Rosa's chalkboard: what the vendor photographs. */
function menu(g: Pen, w: number, h: number, kit: Kit) {
  g.fillStyle = "#1c4a3c";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(255,255,255,.05)";
  for (let i = 0; i < 26; i++) g.fillRect(((i * 73) % w) - 40, ((i * 131) % h) - 6, 150, 9);
  letter(g, "Rosa’s", w / 2, h * 0.17, 74, kit.club, "#fff3c9");
  letter(g, "Tamales", w / 2, h * 0.31, 74, kit.club, "#fff3c9");
  const rows = [
    ["Pork tamal", "$4"],
    ["Rajas tamal", "$4"],
    ["Champurrado", "$3"],
  ];
  rows.forEach(([a, b], i) => {
    const y = h * (0.5 + i * 0.16);
    letter(g, a, w * 0.08, y, 38, kit.cabin, "#fffdf0", w * 0.62, "left", "600");
    letter(g, b, w * 0.92, y, 44, kit.club, "#ffcf55", 1e9, "right");
    g.strokeStyle = "rgba(255,255,255,.35)";
    g.lineWidth = 3;
    g.setLineDash([3, 10]);
    g.beginPath();
    g.moveTo(w * 0.08, y + 20);
    g.lineTo(w * 0.92, y + 20);
    g.stroke();
  });
}

/** The same menu as a store. */
function shop(g: Pen, w: number, h: number, kit: Kit) {
  g.fillStyle = "#fff6e8";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#17402f";
  g.fillRect(0, 0, w, h * 0.2);
  letter(g, "Rosa’s Tamales", w / 2, h * 0.125, 40, kit.club, "#fff3c9", w * 0.86);
  const rows: [string, string, string][] = [
    ["Pork tamal", "$4", "#e6b34d"],
    ["Rajas tamal", "$4", "#7dbb58"],
    ["Champurrado", "$3", "#8a4b2a"],
  ];
  rows.forEach(([a, b, c], i) => {
    const y = h * (0.25 + i * 0.19);
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(w * 0.06, y, w * 0.88, h * 0.165, 14);
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(w * 0.09, y + h * 0.02, h * 0.125, h * 0.125, 10);
    g.fill();
    letter(g, a, w * 0.35, y + h * 0.075, 27, kit.cabin, C.plum, w * 0.4, "left", "600");
    letter(g, b, w * 0.35, y + h * 0.13, 25, kit.cabin, "#7a5566", 1e9, "left", "600");
    g.fillStyle = "#17402f";
    g.beginPath();
    g.arc(w * 0.85, y + h * 0.083, 19, 0, 7);
    g.fill();
    letter(g, "+", w * 0.85, y + h * 0.083 + 11, 34, kit.cabin, "#fff", 1e9, "center", "600");
  });
  g.fillStyle = C.yellow;
  g.beginPath();
  g.roundRect(w * 0.06, h * 0.86, w * 0.88, h * 0.105, 16);
  g.fill();
  letter(g, "Order ahead", w / 2, h * 0.93, 32, kit.cabin, C.plum, 1e9, "center", "600");
}

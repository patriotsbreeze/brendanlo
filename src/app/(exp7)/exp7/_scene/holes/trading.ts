import { Group, Vector3 } from "three";
import { Spring } from "../../../../_worlds/kit/motion";
import { letter, painted, type Pen } from "../art";
import { Bag, block, orb, post, rod, sawn, Shades } from "../build";
import { makeGreen } from "../green";
import type { Hole, Kit } from "../hole";
import { C } from "../look";
import { FLOOR, type Bar, type Field } from "../physics";
import { makeFlag } from "../props/flag";
import { palms } from "../props/palm";
import { billboard } from "../props/phone";
import { box, cut, join } from "../shape";

/* Mental arithmetic with a putter: a sum on the board, an answer over each of
 * three gates. The beads part for the right one and hold for the others. */

const GATE = -2.55;
const LANES = [-1.45, 0, 1.45];

export function trading(kit: Kit): Hole {
  const { look } = kit;
  const group = new Group();
  let wall = join(1.1, box(0, 4.1, 1.05, 1.9, 0.7), box(0, -1.2, 2.2, 4.3, 0.8));
  for (const x of [-0.725, 0.725]) wall = cut(0.12, wall, box(x, -4.2, 0.11, 1.62, 0.1));
  const cups = LANES.map((x) => ({ x, z: -4.35 }));

  // two numbers and three answers, one of them right
  let sum = { a: 7, b: 8, right: 1, says: [54, 56, 64] };
  let count = 0;
  const deal = () => {
    count++;
    const a = 6 + Math.floor(Math.random() * 7);
    const b = 6 + Math.floor(Math.random() * 7);
    const right = Math.floor(Math.random() * 3);
    const off = [a, b, 10, 2].map((n) => (Math.random() < 0.5 ? -n : n)).filter((n) => a * b + n > 0);
    const says = [0, 0, 0].map((_, i) => (i === right ? a * b : a * b + off[i % off.length]));
    if (new Set(says).size < 3) says[(right + 1) % 3] = a * b + 1;
    sum = { a, b, right, says };
  };

  const shake = LANES.map(() => new Spring(0, 5, 0.12));
  const part = LANES.map(() => new Spring(0, 2.2, 0.35));
  const wrong = [false, false, false];
  const gates: Bar[] = LANES.map((x, i) => ({
    ax: x - 0.5,
    az: GATE,
    bx: x + 0.5,
    bz: GATE,
    r: 0.07,
    e: 0.45,
    hit(v) {
      shake[i].v = 5 + v * 2;
      if (!wrong[i]) {
        wrong[i] = true;
        paint(i);
      }
      kit.sound.knock(140, 0.7, 0.2);
    },
  }));
  // candlesticks to go round
  const sticks = [
    { x: -1.32, z: 1.3, up: true, h: 0.95 },
    { x: 0.43, z: 0.9, up: false, h: 0.7 },
    { x: 1.34, z: 0.3, up: true, h: 1.2 },
  ];
  const nudge = sticks.map(() => new Spring(0, 3.2, 0.2));
  const field: Field = {
    wall,
    posts: sticks.map((k, i) => ({ x: k.x, z: k.z, r: 0.2, e: 0.8, hit: (v) => void (nudge[i].v += v) })),
    bars: gates,
    loose: [],
    cups,
    push(b) {
      // the beads see it coming
      const i = sum.right;
      const near = Math.abs(b.x - LANES[i]) < 0.62 && b.z < GATE + 1.5 && b.z > GATE - 0.9;
      gates[i].off = near;
      part[i].to = near ? 1 : 0;
    },
  };

  const bag = new Bag();
  const shades = new Shades();
  const { turf } = makeGreen(look, bag, shades, { wall, bounds: { x0: -2.9, x1: 2.9, z0: -6.4, z1: 6.8 }, cups, kerb: [C.magenta, C.white, 0.55] });

  // the gates: one long abacus frame with a number over each opening
  const frame = new Bag();
  for (const x of [-2.32, -0.725, 0.725, 2.32]) {
    frame.add(post(0.1, 1.55, 0.09, 0.03, 16), C.blue, { x, y: x === -2.32 || x === 2.32 ? FLOOR : 0.05, z: GATE });
    frame.add(orb(0.13, 16, 12), C.yellow, { x, y: x === -2.32 || x === 2.32 ? 1.33 : 1.68, z: GATE });
  }
  frame.add(block(4.75, 0.1, 0.12, 0.03), C.blue, { y: 1.16, z: GATE });
  const signs = LANES.map((x, i) => {
    const g = new Group();
    g.position.set(x, 1.62, GATE + 0.02);
    g.add(new Bag().add(sawn([[-0.56, -0.36], [0.56, -0.36], [0.62, 0.24], [0.4, 0.42], [-0.4, 0.42], [-0.62, 0.24]], 0.12, 0.035), [C.yellow, C.sky, C.yellow][i]).mesh(look.paint));
    const face = painted(kit, 1.05, 0.7, 180, () => {}, { clear: true });
    face.mesh.position.z = 0.066;
    g.add(face.mesh);
    group.add(g);
    return { g, face };
  });
  const paint = (i: number) =>
    signs[i].face.redraw((g, w, h) => {
      letter(g, String(sum.says[i]), w / 2, h * 0.8, 108, kit.club, wrong[i] ? "rgba(74,13,48,.35)" : C.plum, w * 0.9);
      if (!wrong[i]) return;
      g.strokeStyle = C.red;
      g.lineWidth = 13;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(w * 0.12, h * 0.68);
      g.quadraticCurveTo(w * 0.5, h * 0.4, w * 0.88, h * 0.36);
      g.stroke();
    });

  // three strings of beads in each
  const strings: { g: Group; i: number; side: number }[] = [];
  LANES.forEach((x, i) => {
    for (const k of [-1, 0, 1]) {
      const g = new Group();
      g.position.set(x + k * 0.36, 1.12, GATE);
      const b = new Bag();
      b.add(rod(0.014, 1.0, 6), C.plum, { y: -0.5 });
      for (let n = 0; n < 5; n++) b.add(orb(0.112, 16, 10), [C.red, C.white, C.yellow, C.white, C.red][(n + (k + 1)) % 5], { y: -0.12 - n * 0.2, s: [1, 0.78, 1] });
      g.add(b.mesh(look.gloss));
      group.add(g);
      strings.push({ g, i, side: k || (i % 2 ? 0.6 : -0.6) });
    }
    shades.pool(x, GATE, 0.7, 0.3, "#033d2a", 0.55, 0.006);
  });

  // the sum, painted on a board behind
  const board = new Group();
  board.position.set(3.3, FLOOR, -6.4);
  board.rotation.y = 0.42;
  const bb = new Bag();
  bb.add(sawn([[-1.7, -0.75], [1.7, -0.85], [1.8, 0.75], [-1.75, 0.85]], 0.16, 0.05), C.plum, { y: 2.5 });
  for (const x of [-1.05, 1.05]) bb.add(post(0.08, 2.7, 0.07, 0.02, 12), C.white, { x, z: -0.16 });
  board.add(bb.mesh(look.paint));
  const chalk = painted(kit, 3.2, 1.35, 150, () => {}, { clear: true });
  chalk.mesh.position.set(0, 2.5, 0.09);
  board.add(chalk.mesh);
  const write = (done = false) =>
    chalk.redraw((g: Pen, w, h) => letter(g, `${sum.a} × ${sum.b}${done ? ` = ${sum.a * sum.b}` : ""}`, w / 2, h * 0.72, 142, kit.club, done ? C.yellow : C.white, w * 0.92));
  shades.pool(3.3, -6.4, 1.5, 0.5, "#7d1440", 0.7);

  const candles = sticks.map((k) => {
    const g = new Group();
    g.position.set(k.x, 0, k.z);
    const b = new Bag();
    b.add(rod(0.035, k.h + 0.5, 8), C.plum, { y: (k.h + 0.5) / 2 });
    b.add(block(0.38, k.h, 0.38, 0.06, 3), k.up ? C.white : C.red, { y: k.h / 2 + 0.06 });
    g.add(b.mesh(look.paint));
    group.add(g);
    shades.pool(k.x, k.z, 0.42, 0.42, "#033d2a", 0.7, 0.006);
    return g;
  });

  const flags = cups.map((c, i) => makeFlag(look, c.x, c.z, [C.yellow, C.sky, C.yellow][i], C.white, 1.55));
  const site = billboard(kit, kit.shots.trading ?? [], -2.6, -8.1, 0.42, 3.9, 960 / 600, C.yellow, 0.7);
  shades.pool(-2.6, -8.1, 1.6, 0.6, "#7d1440", 0.7);
  const trees = [
    { x: -3.9, z: -1.2, h: 4.2, turn: 0.9 },
    { x: 6.4, z: 2.6, h: 3.2, turn: 2.7 },
  ];
  for (const t of trees) shades.pool(t.x, t.z, 0.5, 0.5, "#7d1440", 0.65);
  const palm = palms(look, trees);
  group.add(turf, bag.mesh(look.paint), frame.mesh(look.paint), shades.mesh(look.shade), board, site.group, ...flags.map((f) => f.group), ...palm.meshes);

  const fresh = () => {
    deal();
    wrong.fill(false);
    LANES.forEach((_, i) => paint(i));
    write();
    gates.forEach((g) => (g.off = false));
    part.forEach((p) => (p.to = 0));
  };
  paint(0);
  paint(1);
  paint(2);
  write();
  let t0 = 0;
  return {
    id: "trading",
    group,
    field,
    tee: { x: 0, z: 5.2 },
    get cup() {
      return cups[sum.right];
    },
    frame: [new Vector3(-1.3, FLOOR, 6.3), new Vector3(1.3, FLOOR, 6.3), new Vector3(-2.6, 0, 2), new Vector3(2.6, 0, 1), new Vector3(-4, 3.6, -8.4), new Vector3(4.8, 3.3, -6.4)],
    close: [new Vector3(-2.6, 0, 1.6), new Vector3(2.6, 0, 1), new Vector3(-4, 3.6, -8.4), new Vector3(4.8, 3.3, -6.4)],
    taps: [
      ...LANES.map((x, i) => ({ at: new Vector3(x, 0.9, GATE), r: 0.7, go: () => void ((part[i].v = 7), kit.sound.knock(900 + i * 120, 0.5, 0.15)) })),
      { at: new Vector3(3.3, 2.2, -6.4), r: 1.4, go: () => fresh() },
      ...sticks.map((k, i) => ({ at: new Vector3(k.x, 0.5, k.z), r: 0.5, go: () => void (nudge[i].v += 6) })),
      ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1, go: () => palm.shake(i) })),
    ],
    bits: () => [
      new Bag().add(orb(0.11, 14, 10), C.red, { s: [1, 0.78, 1] }).geometry(),
      new Bag().add(orb(0.11, 14, 10), C.yellow, { s: [1, 0.78, 1] }).geometry(),
      new Bag().add(block(0.2, 0.05, 0.05, 0.015), C.white).add(block(0.05, 0.2, 0.05, 0.015), C.white).geometry(),
      new Bag().add(block(0.09, 0.2, 0.09, 0.02), C.magenta).geometry(),
    ],
    reset() {
      if (count || wrong.some(Boolean)) fresh();
      count ||= 1;
    },
    sink: () => write(true),
    draw(dt, _t, ball, run) {
      let busy = run;
      t0 += run ? dt : 0;
      for (const s of [...shake, ...part, ...nudge]) if (s.step(dt)) busy = true;
      strings.forEach(({ g, i, side }, n) => {
        g.rotation.z = side * part[i].x * 0.95 + (run ? Math.sin(t0 * 1.7 + n) * 0.03 : 0);
        g.rotation.x = shake[i].x * 0.35 + part[i].x * 0.15;
      });
      signs.forEach((s, i) => (s.g.rotation.z = shake[i].x * 0.12));
      candles.forEach((c, i) => (c.rotation.x = nudge[i].x * 0.09));
      const f = flags.map((x) => x.step(dt, ball));
      return [busy, ...f, site.step(dt), palm.step(dt)].some(Boolean);
    },
  };
}

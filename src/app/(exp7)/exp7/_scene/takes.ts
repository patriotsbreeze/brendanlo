import { Group, Shape, Vector3 } from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { Spring } from "../../../_worlds/kit/motion";
import { lines, painted, type Pen } from "./art";
import { Bag, bent, block, orb, post, ring, rod, rounded, sawn, Shades, sheet } from "./build";
import type { Kit, Stop } from "./hole";
import { C } from "./look";
import { FLOOR, R } from "./physics";
import { flamingo } from "./props/bits";
import { palms } from "./props/palm";

/* His takes, word for word, on boards beside the road out of the course. A
 * small convertible drives you from one to the next, the ball at the wheel. */

const STEP = 22;
const W = 5.6;
const H = 3.5;
const LOOKS: { board: string; edge: string; ink: string }[] = [
  { board: C.white, edge: C.red, ink: C.red },
  { board: C.yellow, edge: C.plum, ink: C.plum },
  { board: C.blue, edge: C.white, ink: C.white },
  { board: C.red, edge: C.yellow, ink: C.white },
  { board: C.sky, edge: C.plum, ink: C.plum },
];

export function takes(kit: Kit, said: string[]): Stop {
  const { look } = kit;
  const group = new Group();
  const bag = new Bag();
  const shades = new Shades();
  const LONG = STEP * said.length + 24;

  // the road, with a yellow line
  const road = new Bag();
  const strip = (w: number, d: number, x: number, z: number, y: number, c: string) => road.add(sheet(rounded(w, d, Math.min(w, d) * 0.2)), c, { x, y: FLOOR + y, z, rx: -Math.PI / 2 });
  strip(LONG, 3.1, (STEP * (said.length - 1)) / 2, 3.2, 0.02, "#8f2f56");
  for (let x = -14; x < STEP * said.length + 4; x += 1.5) strip(0.85, 0.12, x, 3.2, 0.03, C.yellow);

  const spin = said.map(() => new Spring(0, 1.6, 0.25));
  const boards = said.map((text, i) => {
    const k = LOOKS[i % LOOKS.length];
    const g = new Group();
    g.position.set(i * STEP, FLOOR, -0.6);
    g.rotation.y = 0.16;
    const b = new Bag();
    b.add(sawn(rounded(W + 0.3, H + 0.3, i % 2 ? 0.7 : 0.3), 0.2, 0.05), k.edge);
    b.add(sawn(rounded(W, H, i % 2 ? 0.55 : 0.16), 0.24, 0.04), k.board);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(orb(0.055, 12, 8), k.edge, { x: s * (W / 2 - 0.3), y: t * (H / 2 - 0.3), z: 0.12, s: [1, 1, 0.5] });
    const face = new Group();
    face.position.y = 1.05 + H / 2;
    face.add(b.mesh(look.paint));
    const words = painted(
      kit,
      W - 0.7,
      H - 0.6,
      176,
      (p: Pen, w, h) => {
        // the largest size at which every line fits
        let size = 150;
        let set: string[] = [];
        for (; size > 30; size -= 3) {
          p.font = `400 ${size}px ${kit.club}`;
          set = lines(p, text, w);
          if (set.length * size * 1.06 < h && set.every((l) => p.measureText(l).width <= w)) break;
        }
        p.fillStyle = k.ink;
        p.textAlign = "center";
        p.textBaseline = "alphabetic";
        set.forEach((l, n) => p.fillText(l, w / 2, h / 2 + (n - set.length / 2) * size * 1.06 + size * 0.82));
      },
      { clear: true },
    );
    words.mesh.position.z = 0.125;
    face.add(words.mesh);
    const legs = new Bag();
    for (const s of [-1, 1]) legs.add(post(0.11, 1.05 + H * 0.8, 0.095, 0.03, 14), i % 2 ? C.white : C.wood, { x: s * W * 0.3, z: -0.22 });
    g.add(legs.mesh(look.paint), face);
    group.add(g);
    shades.pool(i * STEP, -0.7, 2.6, 0.5, "#7d1440", 0.65);
    return { g, face };
  });

  // things you pass; the palms keep behind the signs, clear of the words at left
  const trees = said.flatMap((_, i) => [
    { x: i * STEP + 4.4, z: -3 - (i % 2) * 1.4, h: 4.6 + (i % 3) * 0.5, turn: i * 1.9 },
    { x: i * STEP - 2, z: -4.2, h: 4.2, turn: i * 2.3 + 1 },
  ]);
  for (const t of trees) shades.pool(t.x, t.z, 0.55, 0.55, "#7d1440", 0.6);
  const palm = palms(look, trees);
  for (let i = 0; i < said.length; i++) {
    flamingo(bag, i * STEP + 4.1, 0.5, 2.4 + i, 0.9);
    shades.pool(i * STEP + 4.1, 0.5, 0.35, 0.3, "#7d1440", 0.5);
    for (let n = 0; n < 5; n++) {
      const x = i * STEP - 3.6 + n * 0.55 - 1.4;
      bag.add(block(0.32, 0.72, 0.07, 0.03), C.white, { x, y: FLOOR + 0.4, z: 0.9 });
    }
    bag.add(block(3.0, 0.09, 0.05, 0.02), C.white, { x: i * STEP - 3.9, y: FLOOR + 0.52, z: 0.85 });
  }

  // the car: sky blue, white walls, two fins
  const car = new Group();
  const cb = new Bag();
  const side = new Shape();
  side.moveTo(-1.5, 0.3);
  side.lineTo(-1.56, 0.86);
  side.quadraticCurveTo(-1.5, 0.96, -1.3, 0.86);
  side.lineTo(-0.7, 0.72);
  side.lineTo(0.5, 0.72);
  side.quadraticCurveTo(1.3, 0.7, 1.5, 0.52);
  side.quadraticCurveTo(1.58, 0.34, 1.46, 0.26);
  side.lineTo(-1.42, 0.22);
  side.closePath();
  cb.add(toCreasedNormals(sawn(side, 1.3, 0.09, 20), 0.5), C.sky);
  cb.add(block(1.25, 0.2, 1.02, 0.08), C.red, { x: -0.18, y: 0.68 });
  cb.add(block(0.2, 0.42, 1.0, 0.09, 3), C.red, { x: -0.74, y: 0.84, rz: 0.16 });
  cb.add(block(2.9, 0.07, 1.33, 0.03), C.white, { x: 0, y: 0.48 });
  cb.add(block(0.05, 0.36, 1.12, 0.02), "#c4ecf5", { x: 0.47, y: 0.88, rz: 0.5 });
  cb.add(block(0.12, 0.13, 1.36, 0.05), C.white, { x: 1.5, y: 0.3 });
  cb.add(block(0.12, 0.13, 1.36, 0.05), C.white, { x: -1.52, y: 0.34 });
  for (const s of [-1, 1]) {
    cb.add(orb(0.1, 16, 12), C.yellow, { x: 1.5, y: 0.5, z: s * 0.48, s: [0.6, 1, 1] });
    cb.add(orb(0.07, 12, 8), C.red, { x: -1.57, y: 0.72, z: s * 0.56, s: [1.3, 1, 1] });
  }
  cb.add(ring(0.15, 0.022, 22, 8), C.plum, { x: 0.2, y: 0.9, z: -0.27, ry: Math.PI / 2, rx: 0 });
  // the driver
  cb.add(orb(R * 1.75, 24, 18), C.white, { x: -0.3, y: 0.98, z: -0.27 });
  cb.add(bent([[-0.3, 1.16, -0.27], [-0.32, 1.23, -0.27]], 0.12, 4, 14), C.red);
  cb.add(orb(0.14, 14, 6), C.red, { x: -0.18, y: 1.16, z: -0.27, s: [1.3, 0.16, 1] });
  car.add(cb.mesh(look.gloss));
  const wheels: Group[] = [];
  for (const x of [-0.95, 0.95])
    for (const z of [-0.6, 0.6]) {
      const w = new Group();
      w.position.set(x, 0.27, z);
      const wb = new Bag();
      wb.add(rod(0.27, 0.2, 26), C.plum, { rx: Math.PI / 2 });
      wb.add(rod(0.19, 0.22, 24), C.white, { rx: Math.PI / 2 });
      wb.add(rod(0.11, 0.24, 6), C.red, { rx: Math.PI / 2 });
      w.add(wb.mesh(look.gloss));
      wheels.push(w);
      car.add(w);
    }
  car.add(new Shades(0.035).pool(0, 0, 1.9, 0.95, "#5a0f32", 0.75).mesh(look.shade));
  car.position.set(-9, FLOOR, 3.2);
  group.add(road.mesh(look.matte, false), bag.mesh(look.paint), shades.mesh(look.shade), car, ...palm.meshes);

  const drive = new Spring(-9, 0.42, 0.95);
  const jump = new Spring(0, 2.4, 0.35);
  return {
    group,
    yaw: [0.18, 0.12],
    pitch: [0.4, 0.42],
    frame: (n, wide) => {
      const x = n * STEP;
      return wide
        ? [new Vector3(x - 3.1, 5, -0.6), new Vector3(x + 3.1, 5, -0.6), new Vector3(x - 3.2, FLOOR, 4.4), new Vector3(x + 4.2, FLOOR, 4.4)]
        : [new Vector3(x - 2.95, 4.85, 0.2), new Vector3(x + 2.9, 4.85, -1.2), new Vector3(x - 1.6, FLOOR, 4.6), new Vector3(x + 2, FLOOR, 4.6)];
    },
    taps: [
      ...boards.map((_, i) => ({ at: new Vector3(i * STEP, 2.4, -0.6), r: 2, go: () => void ((spin[i].v = 4), kit.sound.knock(210, 0.7, 0.2)) })),
      { at: car.position, r: 1.3, go: () => void ((jump.v = 7), kit.sound.knock(392, 0.8, 0.35), setTimeout(() => kit.sound.knock(330, 0.8, 0.4), 60)) },
      ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1, go: () => palm.shake(i) })),
    ],
    turn(n, _wide, now) {
      const x = n * STEP + 0.9;
      if (now) drive.set(x);
      else {
        if (Math.abs(drive.x - x) > STEP * 1.2) drive.set(x - STEP * Math.sign(x - drive.x));
        drive.to = x;
      }
    },
    draw(dt, _t, run) {
      const was = drive.x;
      let busy = drive.step(dt);
      if (jump.step(dt)) busy = true;
      const d = drive.x - was;
      car.position.x = drive.x;
      car.position.y = FLOOR + Math.max(0, jump.x) * 0.5 + (Math.abs(d) > 0.01 ? Math.abs(Math.sin(drive.x * 3)) * 0.03 : 0);
      car.rotation.z = Math.max(-0.05, Math.min(0.05, d * 0.12)) + jump.x * 0.05;
      wheels.forEach((w) => (w.rotation.z -= d / 0.27));
      boards.forEach((b, i) => {
        if (spin[i].step(dt)) busy = true;
        b.face.rotation.x = spin[i].x * 0.12;
        b.face.rotation.z = spin[i].x * 0.05;
      });
      return [busy, palm.step(dt), run].some(Boolean);
    },
  };
}

import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, SRGBColorSpace, Vector3 } from "three";
import { Spring } from "../../../../_worlds/kit/motion";
import { Bag, bent, orb, pill, post, Shades, turned, block } from "../build";
import { makeGreen } from "../green";
import type { Hole, Kit } from "../hole";
import { C } from "../look";
import { FLOOR, type Field } from "../physics";
import { makeFlag } from "../props/flag";
import { palms } from "../props/palm";
import { phoneSign } from "../props/phone";
import { box, circle, join } from "../shape";

/* A roadside giant lies across the lane and the way goes over his chest,
 * which is pushed 110 times a minute. Coming up, it throws the ball on. Tap
 * it to push it yourself. */

const RATE = 110 / 60;
const MID = 0.35;
const HALF = 1.42;
/** Height of the chest at rest, and how far a push sends it down. */
const TOP = 0.56;
const DEEP = 0.2;
const SKIN = "#c68458";

const bump = (z: number) => {
  const u = (z - MID) / HALF;
  return Math.abs(u) >= 1 ? 0 : (1 - u * u) ** 2;
};

export function healthar(kit: Kit): Hole {
  const { look } = kit;
  const group = new Group();
  const wall = join(0.8, box(0, 0.2, 1.08, 5.4, 0.8), circle(0, -4.1, 1.45));
  const cup = { x: 0, z: -4.25 };

  // the push: down fast, up a little slower, 110 a minute
  let beat = 0;
  let on = true;
  const own = new Spring(0, 4.4, 0.45);
  let tall = TOP;
  let rate = 0;
  const wave = () => {
    const p = beat % 1;
    return p < 0.38 ? Math.sin((p / 0.38) * Math.PI * 0.5) ** 2 : Math.cos(((p - 0.38) / 0.62) * Math.PI * 0.5) ** 2;
  };
  const across = (x: number) => 1 - 0.1 * (1 - Math.min(1, (x / 1.08) ** 2));
  const field: Field = {
    wall,
    posts: [],
    bars: [],
    loose: [],
    cups: [cup],
    height: (x, z) => tall * bump(z) * across(x),
    rise: (x, z) => rate * bump(z) * across(x),
    push(b, h) {
      // on the way up it passes the ball along
      if (b.ground && rate > 0.4 && bump(b.z) > 0.25 && b.vz < 0) b.vz -= 5.5 * h;
    },
    move(h) {
      if (on) beat += RATE * h;
      own.step(h);
      const was = tall;
      tall = TOP - DEEP * wave() - own.x * 0.22;
      rate = (tall - was) / h;
    },
  };

  const bag = new Bag();
  const shades = new Shades();
  const { turf } = makeGreen(look, bag, shades, { wall, bounds: { x0: -2.2, x1: 2.2, z0: -6.4, z1: 6.4 }, cups: [cup], kerb: [C.red, C.white, 0.7] });

  // ------------------------------------------------------------- the giant
  // his head is to the left, his feet to the right; the jacket is one skin
  // of cells whose height is the very height the ball rolls on
  const NX = 44;
  const NZ = 30;
  const X0 = -1.95;
  const X1 = 2.35;
  const ends = (x: number) => {
    const a = Math.min(1, (x - X0) / 0.75);
    const c = Math.min(1, (X1 - x) / 1.1);
    return Math.sqrt(Math.max(0, 1 - (1 - a) ** 2)) * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - (1 - c) ** 2)));
  };
  const deep = (x: number) => 1 + 0.16 * Math.exp(-(((x + 1.25) / 0.6) ** 2)) - 0.1 * Math.exp(-(((x - 1.5) / 0.7) ** 2));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++) {
      const x = X0 + (i / NX) * (X1 - X0);
      const u = (j / NZ) * 2 - 1;
      // more cells at the steep sides
      const s = Math.sin((u * Math.PI) / 2);
      const z = MID + s * HALF * 0.985 * deep(x);
      const inLane = Math.abs(x) < 1.2;
      const y = inLane ? bump(MID + s * HALF * 0.985) * across(x) * Math.min(1, ends(x)) : bump(MID + s * HALF * 0.985) * ends(x);
      pos.push(x, y, z);
      uv.push(i / NX, 1 - j / NZ);
      if (i < NX && j < NZ) {
        const a = j * (NX + 1) + i;
        idx.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2);
      }
    }
  const chestGeo = new BufferGeometry();
  chestGeo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  chestGeo.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  chestGeo.setIndex(idx);
  // true normals for how tall it stands at rest
  chestGeo.scale(1, TOP, 1);
  chestGeo.computeVertexNormals();
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 700;
  const g = cv.getContext("2d")!;
  g.fillStyle = C.blue;
  g.fillRect(0, 0, 1024, 700);
  // white piping over the shoulders, a zip down the middle, a yellow waist
  g.fillStyle = C.white;
  g.fillRect(150, 0, 26, 700);
  g.fillRect(200, 0, 26, 700);
  g.fillStyle = C.yellow;
  g.fillRect(912, 0, 112, 700);
  g.fillStyle = "#1749a5";
  for (let i = 0; i < 7; i++) g.fillRect(920 + i * 15, 0, 5, 700);
  g.fillStyle = C.white;
  g.fillRect(70, 341, 842, 18);
  g.fillStyle = "#1749a5";
  for (let i = 0; i < 56; i++) g.fillRect(74 + i * 15, i % 2 ? 341 : 350, 9, 9);
  // where the hands go
  g.lineWidth = 16;
  for (const [r, c] of [
    [98, "#8ef0ff"],
    [62, "#8ef0ff"],
  ] as const) {
    g.strokeStyle = c;
    g.beginPath();
    g.ellipse(464, 350, r, r * 1.02, 0, 0, 7);
    g.stroke();
  }
  g.fillStyle = "rgba(142,240,255,.45)";
  g.beginPath();
  g.ellipse(464, 350, 98, 100, 0, 0, 7);
  g.fill();
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  const chest = new Mesh(chestGeo, new MeshStandardMaterial({ map: tex, roughness: 0.42, side: DoubleSide }));
  chest.castShadow = chest.receiveShadow = true;

  const man = new Bag();
  const gy = FLOOR;
  // arms out along the kerb, sleeves to the wrist
  for (const s of [-1, 1]) {
    man.add(
      bent(
        [
          [-1.35, 0.18, MID + s * 0.95],
          [-1.5, 0.22, MID + s * 1.7],
          [-1.62, 0.1, MID + s * 2.35],
          [-1.72, -0.06, MID + s * 2.95],
        ],
        (t) => 0.34 - t * 0.12,
        26,
        16,
      ),
      C.blue,
    );
    man.add(turned([[0.19, 0], [0.25, 0.02], [0.25, 0.1], [0.19, 0.12]], 20), C.white, { x: -1.72, y: -0.06, z: MID + s * 2.98, rx: (s * Math.PI) / 2 + 0.2 * s });
    man.add(orb(0.22, 18, 12), SKIN, { x: -1.76, y: -0.1, z: MID + s * 3.22, s: [0.95, 0.62, 1.15] });
    for (let f = 0; f < 4; f++) man.add(pill(0.055, 0.2, 10), SKIN, { x: -1.92 + f * 0.105, y: -0.13, z: MID + s * (3.45 + (f === 1 || f === 2 ? 0.05 : 0)), rx: Math.PI / 2 });
    man.add(pill(0.06, 0.16, 10), SKIN, { x: -1.55, y: -0.1, z: MID + s * 3.22, rx: Math.PI / 2, ry: -s * 0.7 });
    // legs, a little apart, and trainers with their toes up
    man.add(
      bent(
        [
          [1.95, 0.05, MID + s * 0.42],
          [3.0, 0.06, MID + s * 0.6],
          [3.9, 0.04, MID + s * 0.78],
          [4.75, 0.0, MID + s * 0.95],
        ],
        (t) => 0.42 - t * 0.15,
        26,
        16,
      ),
      C.yellow,
    );
    man.add(turned([[0.24, 0], [0.29, 0.03], [0.28, 0.14], [0.22, 0.16]], 20), C.white, { x: 4.72, y: 0, z: MID + s * 0.945, rz: -Math.PI / 2 });
    man.add(orb(0.3, 20, 14), C.red, { x: 5.05, y: 0.12, z: MID + s * 1.0, s: [0.85, 1.15, 0.78] });
    man.add(orb(0.27, 18, 12), C.red, { x: 5.08, y: 0.38, z: MID + s * 1.02, s: [0.7, 1.1, 0.82] });
    man.add(orb(0.29, 18, 12), C.white, { x: 5.2, y: 0.2, z: MID + s * 1.0, s: [0.32, 1.55, 0.9] });
  }
  man.add(orb(0.72, 24, 14), C.yellow, { x: 2.1, y: -0.02, z: MID, s: [0.85, 0.62, 1.35] });
  // neck, head, ears, hair on the ground
  man.add(turned([[0.36, 0], [0.4, 0.06], [0.38, 0.24], [0.3, 0.26]], 22), C.white, { x: -1.82, y: 0.06, z: MID, rz: Math.PI / 2 });
  man.add(pill(0.27, 0.5, 18), SKIN, { x: -2.1, y: 0.04, z: MID, rz: Math.PI / 2 });
  man.add(orb(0.78, 32, 24), C.plum, { x: -2.95, y: 0.14, z: MID, s: [1.06, 0.78, 1.04] });
  man.add(orb(0.72, 32, 24), SKIN, { x: -2.83, y: 0.26, z: MID, s: [1.02, 0.84, 0.98] });
  for (let i = 0; i < 6; i++) man.add(orb(0.24, 16, 10), C.plum, { x: -3.42, y: 0.5 - Math.abs(i - 2.5) * 0.07, z: MID - 0.5 + i * 0.2, s: [1.05, 0.72, 0.8] });
  for (const s of [-1, 1]) man.add(orb(0.16, 14, 10), SKIN, { x: -2.78, y: 0.18, z: MID + s * 0.7, s: [1, 1, 0.55] });
  man.add(orb(0.13, 16, 12), "#b8744a", { x: -2.62, y: 0.9, z: MID, s: [1.25, 0.8, 0.85] });
  for (const s of [-1, 1]) {
    man.add(orb(0.15, 14, 8), "#e08268", { x: -2.52, y: 0.72, z: MID + s * 0.39, s: [1, 0.35, 1], rx: s * 0.55 });
    man.add(bent([[-3.12, 0.78, MID + s * 0.14], [-3.16, 0.79, MID + s * 0.27], [-3.12, 0.72, MID + s * 0.42]], 0.035, 10, 8), C.plum);
  }
  man.add(bent([[-2.36, 0.73, MID - 0.2], [-2.3, 0.72, MID], [-2.36, 0.73, MID + 0.2]], 0.03, 12, 8), "#8a3a2c");
  // eyes: shut, then open
  const shut = new Bag();
  const open = new Bag();
  for (const s of [-1, 1]) {
    shut.add(bent([[-2.9, 0.86, MID + s * 0.13], [-2.84, 0.87, MID + s * 0.25], [-2.9, 0.8, MID + s * 0.38]], 0.028, 12, 8), C.plum);
    open.add(orb(0.13, 18, 12), C.white, { x: -2.88, y: 0.8, z: MID + s * 0.26, s: [1.1, 0.6, 0.95] });
    open.add(orb(0.07, 14, 10), C.plum, { x: -2.85, y: 0.86, z: MID + s * 0.25, s: [1, 0.5, 1] });
    open.add(orb(0.024, 8, 6), C.white, { x: -2.87, y: 0.9, z: MID + s * 0.23 });
  }
  const shutM = shut.mesh(look.paint, false);
  const openM = open.mesh(look.paint, false);
  openM.visible = false;
  // a striped mat under him
  for (let i = 0; i < 9; i++) bag.add(block(0.98, 0.05, 3.1, 0.02, 1), i % 2 ? C.white : C.sky, { x: -3.6 + i * 0.98 - 0.2, y: gy + 0.025, z: MID });
  shades.pool(-2.8, MID, 1.1, 1.1, "#7d1440", 0.6, gy + 0.056).pool(3.3, MID, 2.1, 1.3, "#7d1440", 0.55, gy + 0.056).pool(-1.7, MID, 0.7, 3.6, "#7d1440", 0.4, gy + 0.056);
  shades.band(
    Array.from({ length: 2 }, (_, i) => ({ x: i ? 1.06 : -1.06, z: MID + HALF, nx: 0, nz: 1 })),
    0.5,
    "#033d2a",
    0.55,
    0.005,
  );

  // a heart on a pole that keeps the time
  const heart = new Group();
  const hb = new Bag();
  hb.add(orb(0.33, 20, 16), C.red, { x: -0.2, y: 0.12, s: [1, 1, 0.62] });
  hb.add(orb(0.33, 20, 16), C.red, { x: 0.2, y: 0.12, s: [1, 1, 0.62] });
  hb.add(turned([[0, -0.52], [0.08, -0.46], [0.42, -0.02], [0.4, 0.08], [0, 0.12]], 24), C.red, { s: [1.18, 1, 0.52] });
  heart.add(hb.mesh(look.gloss));
  heart.position.set(2.7, 1.75, -2.5);
  heart.rotation.y = 0.45;
  bag.add(post(0.06, 1.6, 0.05, 0.02, 12), C.white, { x: 2.7, y: gy, z: -2.55 });
  bag.add(post(0.3, 0.1, 0.24, 0.03, 20), C.yellow, { x: 2.7, y: gy, z: -2.55 });
  shades.pool(2.7, -2.55, 0.5, 0.4, "#7d1440", 0.6);

  const pulse = new Mesh(new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#a8f3ff", transparent: true, depthWrite: false }));
  pulse.renderOrder = 4;
  pulse.position.set(0, 0, MID);

  const flag = makeFlag(look, cup.x, cup.z, C.red, C.white);
  const phone = phoneSign(kit, kit.shots.healthar ?? [], -1.7, -6.3, 0.42, 3.9, C.red);
  shades.pool(-1.7, -6.3, 0.8, 0.6, "#7d1440", 0.7);
  const trees = [
    { x: -4.4, z: -2.6, h: 4.1, turn: 0.4 },
    { x: 5.3, z: -5.4, h: 4.3, turn: 2.6 },
  ];
  for (const t of trees) shades.pool(t.x, t.z, 0.5, 0.5, "#7d1440", 0.65);
  const palm = palms(look, trees);
  group.add(turf, bag.mesh(look.paint), man.mesh(look.gloss), shutM, openM, chest, pulse, heart, shades.mesh(look.shade), flag.group, phone.group, ...palm.meshes);

  const press = () => {
    own.v = 13;
    kit.sound.knock(82, 1, 0.22);
    kit.fx.ring(new Vector3(group.position.x, 0.62, group.position.z + MID), 1.5, "#a8f3ff", 0.6);
  };
  return {
    id: "healthar",
    group,
    field,
    tee: { x: 0, z: 4.7 },
    cup,
    frame: [new Vector3(-1.3, FLOOR, 5.8), new Vector3(1.3, FLOOR, 5.8), new Vector3(-4.4, 0.4, 0.4), new Vector3(5.5, 0.4, 0.4), new Vector3(-1.7, 4.5, -6.3), new Vector3(1, 0, -5.8)],
    close: [new Vector3(-3.8, 0.3, 1.8), new Vector3(1.6, 0.3, 2), new Vector3(-1.7, 4.4, -6.3), new Vector3(2.8, 0.3, -1.6)],
    taps: [
      { at: new Vector3(0, 0.4, MID), r: 1.15, go: press },
      { at: new Vector3(-2.8, 0.4, MID), r: 0.85, go: () => ((openM.visible = !openM.visible), (shutM.visible = !openM.visible)) },
      { at: heart.position, r: 0.6, go: press },
      phone.tap,
      ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1, go: () => palm.shake(i) })),
    ],
    bits: () => [
      new Bag().add(orb(0.09, 12, 10), C.red, { x: -0.055, y: 0.03 }).add(orb(0.09, 12, 10), C.red, { x: 0.055, y: 0.03 }).add(turned([[0, -0.15], [0.12, -0.01], [0, 0.03]], 12), C.red).geometry(),
      new Bag().add(orb(0.06, 10, 8), C.sky).geometry(),
      new Bag().add(block(0.22, 0.07, 0.07, 0.02), C.white).add(block(0.07, 0.22, 0.07, 0.02), C.white).geometry(),
    ],
    reset() {
      openM.visible = false;
      shutM.visible = true;
      phone.show(0);
    },
    sink() {
      openM.visible = true;
      shutM.visible = false;
      phone.show(2);
    },
    draw(dt, _t, ball, run) {
      on = run;
      if (!run) field.move?.(dt); // a push by hand still counts
      const k = tall / TOP;
      chest.scale.y = Math.max(0.3, k);
      const p = beat % 1;
      heart.scale.setScalar(1 + 0.16 * wave() + own.x * 0.2);
      pulse.position.y = tall + 0.02;
      pulse.scale.setScalar(0.42 + p * 0.75);
      (pulse.material as MeshBasicMaterial).opacity = run ? 0.95 * (1 - p) : 0;
      // pushed by hand when the hole itself is still
      const hand = Math.abs(own.x) + Math.abs(own.v) > 0.01;
      return [run, hand, flag.step(dt, ball), phone.step(dt), palm.step(dt)].some(Boolean);
    },
  };
}

import { CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Shape, SRGBColorSpace, Vector3 } from "three";
import { clamp, damp, smooth } from "../../../../_worlds/kit/motion";
import { Bag, block, orb, post, rod, Shades, sheet } from "../build";
import { makeGreen } from "../green";
import type { Hole, Kit } from "../hole";
import { C } from "../look";
import { FLOOR, speed, type Ball, type Field } from "../physics";
import { makeFlag } from "../props/flag";
import { palms } from "../props/palm";
import { phoneSign } from "../props/phone";
import { makePlayer } from "../props/player";
import { box } from "../shape";

/* A pickleball court. Get the ball to the player at the net and he sends it
 * over: softly met it lands by the pin, hit too hard it flies long. */

const NET = -0.35;
const G = 15;

export function pickle(kit: Kit): Hole {
  const { look } = kit;
  const group = new Group();
  const wall = box(0, 0.1, 1.95, 5.5, 0.55);
  const cup = { x: 0.15, z: -4.1 };

  let px = 0.4; // where he stands
  let pz = 1.15;
  let swing = -1; // seconds into a swing
  let rest = 0;
  let good = false;
  const reach = (b: Ball) => Math.hypot(b.x - (px + 0.42), b.z - (pz - 0.55));
  const field: Field = {
    wall,
    posts: [],
    bars: [{ ax: -2, az: NET, bx: 2, bz: NET, r: 0.05, e: 0.12, top: 0.85 }],
    loose: [],
    cups: [cup],
    push(b, h) {
      if (b.z < NET || b.y > 0.5) return;
      // he shuffles across to meet it
      const coming = b.vz < -0.4 || b.z < 2.4;
      if (coming && b.z < 4.2) {
        px += clamp(b.x - 0.42 - px, -3.4 * h, 3.4 * h);
        const wantZ = clamp(b.z < 1.2 ? b.z + 0.55 : 1.15, 0.5, 1.9);
        pz += clamp(wantZ - pz, -2 * h, 2 * h);
      }
      rest = Math.max(0, rest - h);
      if (rest > 0 || b.z > 1.35) return;
      if (reach(b) > 0.34 || b.y > 0.4) return;
      // the shot: a lob that comes down short of the pin and runs on to it
      const v = speed(b);
      const long = clamp((v - 5.2) * 0.62, 0, 2.6);
      const wide = clamp((v - 5.2) * 0.3, 0, 1) * (b.x > 0 ? 1 : -1);
      good = long === 0;
      const vy = 7.4;
      const t = (2 * vy) / G;
      b.vx = (cup.x + wide - b.x) / (t * 1.72);
      b.vz = (cup.z + 1.62 - long - b.z) / t;
      b.vy = vy;
      b.y += 0.03;
      b.ground = false;
      swing = 0;
      rest = 0.8;
      kit.sound.knock(760, 1, 0.06);
      kit.fx.ring(new Vector3(b.x + group.position.x, b.y, b.z + group.position.z), good ? 0.9 : 0.6, good ? C.yellow : C.white, 0.5);
    },
  };

  const bag = new Bag();
  const shades = new Shades();
  const { turf } = makeGreen(look, bag, shades, { wall, bounds: { x0: -2.7, x1: 2.7, z0: -6.2, z1: 6.4 }, cups: [cup], kerb: [C.white, C.white, 1] });
  // the kitchen in pink, then white lines, both painted on the grass
  const marks = new Bag();
  const area = (w: number, d: number, x: number, z: number, y: number, c: string) => {
    const s = new Shape();
    s.moveTo(-w / 2, -d / 2);
    s.lineTo(w / 2, -d / 2);
    s.lineTo(w / 2, d / 2);
    s.lineTo(-w / 2, d / 2);
    marks.add(sheet(s), c, { x, y, z, rx: -Math.PI / 2 });
  };
  area(3.5, 1.72, 0, NET + 0.86, 0.005, "#e8628a");
  area(3.5, 1.72, 0, NET - 0.86, 0.005, "#e8628a");
  const L = 0.07;
  for (const x of [-1.75, 1.75]) area(L, 9.9, x, 0, 0.008, C.white);
  for (const z of [4.95, -4.95, NET + 1.74, NET - 1.74]) area(3.5 + L, L, 0, z, 0.008, C.white);
  area(L, 3.55, 0, 3.17, 0.008, C.white);
  area(L, 1.35, 0.15, -2.8, 0.008, C.white);

  // the net: a woven sheet with a white tape
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const g = cv.getContext("2d")!;
  g.strokeStyle = "#fff";
  g.lineWidth = 9;
  g.strokeRect(0, 0, 64, 64);
  const mesh = new CanvasTexture(cv);
  mesh.colorSpace = SRGBColorSpace;
  mesh.wrapS = mesh.wrapT = RepeatWrapping;
  mesh.repeat.set(36, 6);
  mesh.anisotropy = 8;
  const net = new Mesh(new PlaneGeometry(4.5, 0.72, 1, 1), new MeshStandardMaterial({ alphaMap: mesh, color: "#5b1a3c", transparent: true, side: DoubleSide, roughness: 0.8 }));
  net.position.set(0, 0.4, NET);
  net.castShadow = false;
  bag.add(block(4.55, 0.1, 0.06, 0.02), C.white, { y: 0.79, z: NET });
  bag.add(block(0.06, 0.76, 0.05, 0.015), C.white, { y: 0.4, z: NET });
  for (const x of [-2.3, 2.3]) {
    bag.add(post(0.08, 1.24, 0.07, 0.02, 14), C.blue, { x, y: FLOOR, z: NET });
    bag.add(orb(0.1, 14, 10), C.yellow, { x, y: 0.98, z: NET });
    shades.pool(x, NET, 0.3, 0.3, "#7d1440", 0.6);
  }
  shades.pool(0, NET, 2.0, 0.3, "#033d2a", 0.4, 0.01);

  // a bench, a bucket of balls and a water bottle beside the court
  bag.add(block(0.42, 0.08, 1.7, 0.03), C.yellow, { x: -3.1, y: 0.16, z: 2.4 });
  for (const z of [1.8, 3.0]) bag.add(block(0.36, 0.42, 0.08, 0.02), C.white, { x: -3.1, y: -0.08, z });
  bag.add(post(0.09, 0.32, 0.08, 0.03, 14), C.sky, { x: -3.1, y: 0.2, z: 2.95 });
  bag.add(post(0.24, 0.36, 0.3, 0.02, 20), C.red, { x: -3.0, y: FLOOR, z: 0.95 });
  for (let i = 0; i < 9; i++) bag.add(orb(0.1, 12, 8), "#d9e34a", { x: -3.0 + Math.cos(i * 2.4) * 0.16 * (i ? 1 : 0), y: 0.1 + (i > 5 ? 0.09 : 0), z: 0.95 + Math.sin(i * 2.4) * 0.16 * (i ? 1 : 0) });
  shades.pool(-3.1, 2.4, 0.5, 1.2, "#7d1440", 0.6).pool(-3, 0.95, 0.4, 0.4, "#7d1440", 0.6);

  const dots = new MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const him = makePlayer(look, { shirt: C.red, shorts: C.white, skin: "#e3a578", hair: "#5a2a1a", cap: C.white, dots });
  const her = makePlayer(look, { shirt: C.blue, shorts: C.white, skin: "#a9683f", hair: C.plum, cap: C.yellow, dots });
  her.root.position.set(-1.2, 0, -2.6);
  her.root.rotation.y = Math.PI;
  const under = new Shades(0.012).pool(0, 0, 0.55, 0.42, "#033d2a", 0.55).mesh(look.shade);
  const under2 = new Shades(0.012).pool(0, 0, 0.55, 0.42, "#033d2a", 0.55).mesh(look.shade);
  under2.position.set(-1.2, 0, -2.6);

  const flag = makeFlag(look, cup.x, cup.z, C.magenta, C.white);
  const phone = phoneSign(kit, kit.shots["pickle-ai"] ?? [], -1.3, -6.7, 0.42, 3.9, C.turf);
  shades.pool(-1.3, -6.7, 0.8, 0.6, "#7d1440", 0.7);
  const trees = [
    { x: -4, z: -2.4, h: 4.2, turn: 1.4 },
    { x: 4.9, z: -4.4, h: 4.3, turn: 3 },
  ];
  for (const t of trees) shades.pool(t.x, t.z, 0.5, 0.5, "#7d1440", 0.65);
  const palm = palms(look, trees);
  group.add(turf, bag.mesh(look.paint), marks.mesh(look.matte, false), net, shades.mesh(look.shade), under, under2, him.root, her.root, flag.group, phone.group, ...palm.meshes);

  let seen = px;
  let cheer = 0;
  let t0 = 0;
  const pose = (p: typeof him, k: number, a: { u: [number, number]; l: number }) => {
    p.arms[1].upper.rotation.set(a.u[0], 0, a.u[1]);
    p.arms[1].lower.rotation.x = a.l;
    p.arms[0].upper.rotation.set(0.5 + k * 0.3, 0, -0.5);
    p.arms[0].lower.rotation.x = 1.1;
  };
  let chat = 0;
  return {
    id: "pickle-ai",
    group,
    field,
    tee: { x: -0.4, z: 4.75 },
    cup,
    frame: [new Vector3(-2.3, FLOOR, 5.9), new Vector3(2.3, FLOOR, 5.9), new Vector3(-3.4, 0.2, 2.6), new Vector3(2.5, 0.8, -0.4), new Vector3(-1.3, 4.5, -6.7), new Vector3(2.4, FLOOR, -5.6)],
    close: [new Vector3(-2.3, 0, 1.8), new Vector3(2.2, 0, 1.6), new Vector3(-1.3, 4.4, -6.7), new Vector3(2.2, 0, -5)],
    taps: [
      { at: him.root.position, r: 1.05, go: () => void ((swing = 0), kit.sound.puff(1400, 0.5, 0.16)) },
      { at: her.root.position, r: 1.05, go: () => void (chat = 1.1) },
      phone.tap,
      ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1, go: () => palm.shake(i) })),
    ],
    bits: () => [
      new Bag().add(orb(0.12, 14, 10), "#d9e34a").geometry(),
      new Bag().add(block(0.17, 0.2, 0.03, 0.05, 2), C.red, { y: 0.06 }).add(rod(0.02, 0.12, 8), C.plum, { y: -0.09 }).geometry(),
      new Bag().add(orb(0.05, 8, 6), C.white).geometry(),
    ],
    reset() {
      px = 0.4;
      pz = 1.15;
      swing = -1;
      rest = cheer = 0;
      phone.show(0);
    },
    sink() {
      cheer = 2.4;
      phone.show(2);
    },
    draw(dt, _t, ball, run) {
      let busy = run;
      t0 += run ? dt : 0;
      const step = (px - seen) / Math.max(dt, 0.001);
      seen = px;
      const bob = run ? Math.sin(t0 * 5) * 0.05 : 0;
      him.root.position.set(px, 0, pz);
      under.position.set(px, 0, pz);
      const near = ball && ball.z > NET ? clamp(1.4 - (ball.z - pz) / 2.4) : 0;
      if (swing >= 0) {
        swing += dt;
        busy = true;
        if (swing > 0.62) swing = -1;
      }
      // racket low and behind, then up through the ball to the far shoulder
      const s = swing < 0 ? 0 : smooth(clamp(swing / 0.16));
      const f = swing < 0 ? 0 : smooth(clamp((swing - 0.3) / 0.32));
      him.crouch(0.42 + near * 0.3 - s * (1 - f) * 0.3 + bob, clamp(Math.abs(step) * 0.12) * Math.sin(t0 * 16));
      pose(him, near, { u: [-0.15 + near * -0.45 + s * (1 - f) * 2.5, 0.16 - s * (1 - f) * 0.5], l: 0.35 + s * (1 - f) * 0.7 });
      him.root.rotation.y = -s * (1 - f) * -0.5 - 0.15;
      cheer = Math.max(0, cheer - dt);
      chat = Math.max(0, chat - dt);
      const up = cheer > 0 || chat > 0 ? Math.abs(Math.sin((cheer + chat) * 9)) : 0;
      if (cheer > 0 || chat > 0) busy = true;
      her.root.position.y = up * 0.34;
      her.crouch(0.35 - up * 0.3 - bob);
      const lift = damp(her.arms[1].upper.rotation.x, cheer > 0 || chat > 0 ? 2.8 : 0.5, 10, dt);
      pose(her, 0, { u: [lift, 0.2], l: 0.5 });
      if (cheer > 0) him.root.position.y = up * 0.3;
      if (cheer > 0) him.arms[1].upper.rotation.x = 2.8;
      return [busy, flag.step(dt, ball), phone.step(dt), palm.step(dt)].some(Boolean);
    },
  };
}

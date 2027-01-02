import { Group, Vector3 } from "three";
import { Bag, orb, Shades } from "../build";
import { makeGreen } from "../green";
import type { Hole, Kit } from "../hole";
import { C } from "../look";
import { FLOOR, type Field } from "../physics";
import { bollard, flamingo } from "../props/bits";
import { makeDino } from "../props/dino";
import { makeFlag } from "../props/flag";
import { palms } from "../props/palm";
import { makeSign } from "../props/sign";
import { makeWindmill } from "../props/windmill";
import { circle, join } from "../shape";

/* The practice green on the first screen, with the course's landmarks behind. */

export function home(kit: Kit): Hole {
  const { look } = kit;
  const group = new Group();
  const wall = join(1.6, circle(-0.1, 2.2, 1.55), circle(0.55, -0.2, 1.35), circle(-0.15, -2.6, 1.6));
  const cup = { x: -0.1, z: -2.7 };
  const field: Field = { wall, posts: [], bars: [], loose: [], cups: [cup] };

  const bag = new Bag();
  const shades = new Shades();
  const farShades = new Shades();
  const { turf } = makeGreen(look, bag, shades, { wall, bounds: { x0: -2.6, x1: 2.6, z0: -5, z1: 4.6 }, cups: [cup], kerb: [C.red, C.white, 0.62] });
  flamingo(bag, 2.7, 0.9, 2.5, 0.95);
  flamingo(bag, 3.5, 0.2, 3.5, 0.8);
  shades.pool(2.7, 0.9, 0.35, 0.35, "#7d1440", 0.5).pool(3.5, 0.2, 0.3, 0.3, "#7d1440", 0.5);
  for (const [x, z] of [[-2.5, 0.2], [-2.75, -1.2]]) {
    bollard(bag, x, z, C.blue, C.white);
    shades.pool(x, z, 0.3, 0.3, "#7d1440", 0.6);
  }
  // spare balls in a tray by the tee
  for (const [i, c] of [C.yellow, C.sky, C.white, C.magenta, C.yellow, C.blue].entries()) bag.add(orb(0.14, 18, 12), c, { x: 2.15 + (i % 3) * 0.29, y: FLOOR + 0.14, z: 3.2 + Math.floor(i / 3) * 0.29 });
  shades.pool(2.45, 3.35, 0.6, 0.45, "#7d1440", 0.6);

  const flag = makeFlag(look, cup.x, cup.z, C.yellow, C.red);
  const mill = makeWindmill(look, 0.6, -9.2, 0.62, 1.25);
  const dino = makeDino(look, 5.9, -8, 2.3, 1.05);
  const sign = makeSign(kit, -3.3, -6.2, 0.62, 1, "Mini Golf", "Play it");
  farShades.pool(0.6, -9.2, 2.3, 2.3, "#7d1440", 0.7).pool(6.1, -8.2, 3, 1.9, "#7d1440", 0.6);
  const trees = [
    { x: -3.6, z: -11.2, h: 2.7, turn: 0.6 },
    { x: 9.4, z: 0.9, h: 4.3, turn: 3.6 },
    { x: 7.2, z: -11.4, h: 5, turn: 0.4 },
  ];
  for (const t of trees) farShades.pool(t.x, t.z, 0.55, 0.55, "#7d1440", 0.65);
  const palm = palms(look, trees);
  const far = [farShades.mesh(look.shade), mill.group, dino.group, sign.group, ...palm.meshes];
  group.add(turf, bag.mesh(look.paint), shades.mesh(look.shade), flag.group, ...far);

  mill.onLand = () => {
    kit.fx.puff(group.position.x + 0.6, FLOOR + 0.1, group.position.z - 9.2, 26, 3.4);
    kit.sound.knock(90, 0.8, 0.25);
  };
  const eye = new Vector3();
  return {
    id: "home",
    group,
    field,
    tee: { x: -0.1, z: 2.5 },
    cup,
    frame: [new Vector3(-2, FLOOR, 4), new Vector3(2.7, FLOOR, 4), new Vector3(7.6, 4.8, -7.6), new Vector3(0.6, 5.6, -9.2), new Vector3(-2.2, 0, -1)],
    tall: [new Vector3(-2, FLOOR, 4), new Vector3(2.4, FLOOR, 4), new Vector3(1.6, 5.2, -9.2), new Vector3(-3.6, 3.4, -6.2)],
    low: [new Vector3(-2.4, FLOOR, 4.4), new Vector3(2.4, FLOOR, 4.4), new Vector3(2.4, 2, -4), new Vector3(-2, 0, -4)],
    strip: (on) => far.forEach((o) => (o.visible = !on)),
    close: [new Vector3(-2, 0, -4), new Vector3(2, 0, -4), new Vector3(0, 2, -2.6)],
    taps: [
      { at: new Vector3(0.6, 2, -9.2), r: 2, go: () => void (mill.fly() && kit.sound.puff(300, 0.5, 2.5)) },
      { at: new Vector3(5.7, 2.4, -7.8), r: 2.2, go: () => dino.nod() },
      ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1.1, go: () => palm.shake(i) })),
    ],
    bits: () => [C.red, C.yellow, C.blue, C.white].map((c) => new Bag().add(orb(0.09, 12, 8), c).geometry()),
    draw(dt, t, ball, run) {
      const busy = [flag.step(dt, ball), mill.step(dt, t, run), sign.step(t, run), palm.step(dt)];
      if (ball) eye.set(ball.x + group.position.x, ball.y, ball.z + group.position.z);
      busy.push(dino.step(dt, kit.reduced ? null : (group.userData.eye as Vector3 | null) ?? (ball ? eye : null)));
      return busy.some(Boolean);
    },
  };
}

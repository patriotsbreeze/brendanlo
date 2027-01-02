import { Group } from "three";
import { Bag, bent, orb, post, rod, type At } from "../build";
import { C } from "../look";
import { FLOOR } from "../physics";

/* Small things that stand about. Each is added to a hole's own bag. */

/** A lawn flamingo on two wire legs, facing +x. */
export function flamingo(bag: Bag, x: number, z: number, turn: number, s = 1) {
  const g = new Group();
  g.position.set(x, FLOOR, z);
  g.rotation.y = turn;
  g.scale.setScalar(s);
  g.updateMatrix();
  const under = g.matrix;
  const p = (a: At): At => ({ ...a, under });
  bag.add(orb(0.3, 20, 14), C.magenta, p({ x: -0.02, y: 1.12, s: [1.35, 0.86, 0.72], rz: 0.18 }));
  bag.add(orb(0.2, 14, 10), "#e8447d", p({ x: -0.16, y: 1.16, z: 0.14, s: [1.4, 0.7, 0.55], rz: 0.1 }));
  bag.add(orb(0.2, 14, 10), "#e8447d", p({ x: -0.16, y: 1.16, z: -0.14, s: [1.4, 0.7, 0.55], rz: 0.1 }));
  bag.add(
    bent(
      [
        [0.24, 1.18, 0],
        [0.5, 1.32, 0],
        [0.42, 1.6, 0],
        [0.3, 1.82, 0],
        [0.44, 2.0, 0],
        [0.6, 1.92, 0],
      ],
      (t) => 0.085 - t * 0.03,
      26,
      10,
    ),
    C.magenta,
    p({}),
  );
  bag.add(orb(0.1, 14, 10), C.magenta, p({ x: 0.58, y: 1.92, s: [1.15, 0.9, 0.85] }));
  bag.add(
    bent(
      [
        [0.64, 1.91, 0],
        [0.76, 1.87, 0],
        [0.8, 1.76, 0],
      ],
      (t) => 0.05 - t * 0.03,
      8,
      8,
    ),
    (_x, y) => (y < 1.84 ? C.plum : C.white),
    p({}),
  );
  for (const k of [-0.07, 0.07]) bag.add(rod(0.016, 1, 6), C.plum, p({ x: k * 0.6, y: 0.5, z: k }));
}

/** A striped bollard with a ball on it. */
export function bollard(bag: Bag, x: number, z: number, a: string, b: string, h = 0.9) {
  const n = 5;
  for (let i = 0; i < n; i++) bag.add(post(0.09, h / n + 0.004, 0.09, 0.008, 16), i % 2 ? b : a, { x, y: FLOOR + (i * h) / n, z });
  bag.add(orb(0.13, 18, 12), C.yellow, { x, y: FLOOR + h + 0.09, z });
}

import { BufferAttribute, BufferGeometry, Color, Group, Mesh } from "three";
import { Spring } from "../../../../_worlds/kit/motion";
import { Bag, orb, post } from "../build";
import { C, type Look } from "../look";
import { FLOOR } from "../physics";

/* A striped pennant on a pole in the cup. It rises out of the way as the
 * ball comes near. */

export function makeFlag(look: Look, x: number, z: number, a: string, b: string, h = 2.5) {
  const group = new Group();
  group.position.set(x, 0, z);
  const bag = new Bag();
  bag.add(post(0.034, h + 0.3, 0.028, 0.01, 10), (_x, y) => (y < 0.3 + h * 0.2 ? C.red : C.white), { y: FLOOR });
  bag.add(orb(0.075, 14, 10), C.yellow, { y: h + 0.04 });
  group.add(bag.mesh(look.paint));

  // the cloth: a strip of cells narrowing to the tip, each stripe its own points
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const L = 1.25;
  const W = 0.66;
  const N = 5;
  const c = new Color();
  for (let s = 0; s < N; s++)
    for (let i = 0; i < 3; i++) {
      const u0 = (s + i / 3) / N;
      const u1 = (s + (i + 1) / 3) / N;
      const e = (u: number) => (W / 2) * (1 - u * 0.86);
      c.set(s % 2 ? b : a);
      for (const [u, k] of [
        [u0, 1],
        [u0, -1],
        [u1, 1],
        [u1, 1],
        [u0, -1],
        [u1, -1],
      ]) {
        pos.push(u * L, h - 0.06 - W / 2 + e(u) * k, 0);
        nor.push(0, 0, 1);
        col.push(c.r, c.g, c.b);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  const cloth = new Mesh(g, look.cloth);
  cloth.castShadow = true;
  cloth.rotation.y = 0.5;
  group.add(cloth);

  const lift = new Spring(0, 2.6, 0.5);
  return {
    group,
    step(dt: number, ball: { x: number; y: number; z: number; in?: boolean } | null): boolean {
      const d = ball ? Math.hypot(ball.x - x, ball.z - z) : 9;
      lift.to = d < 1.5 ? 1.15 : 0;
      const busy = lift.step(dt);
      group.position.y = lift.x;
      return busy;
    },
  };
}

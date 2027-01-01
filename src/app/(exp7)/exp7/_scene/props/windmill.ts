import { Group } from "three";
import { damp, Spring } from "../../../../_worlds/kit/motion";
import { Bag, block, orb, post, rod, sawn, turned } from "../build";
import { C, type Look } from "../look";
import { FLOOR } from "../physics";

/* A windmill. Tapped, its sails wind up until the whole mill takes off,
 * hangs in the air and comes back down. */

export function makeWindmill(look: Look, x: number, z: number, turn: number, size = 1) {
  const outer = new Group();
  outer.position.set(x, FLOOR, z);
  outer.rotation.y = turn;
  outer.scale.setScalar(size);
  const body = new Group();
  outer.add(body);

  const bag = new Bag();
  const H = 3.1;
  const R0 = 1.15;
  const R1 = 0.68;
  // eight boards, blue and white by turns
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832;
    const w0 = R0 * 0.4142 * 1.02;
    const w1 = R1 * 0.4142 * 1.02;
    const lean = Math.atan2(R0 - R1, H);
    const l = Math.hypot(R0 - R1, H);
    const board = sawn(
      [
        [-w0, 0],
        [w0, 0],
        [w1, l],
        [-w1, l],
      ],
      0.08,
      0.02,
    );
    board.translate(0, 0, -0.04);
    board.rotateX(-lean);
    board.translate(0, 0.14, R0);
    bag.add(board, i % 2 ? C.white : C.blue, { ry: a });
  }
  bag.add(post(1.32, 0.16, 1.26, 0.05, 8), C.yellow, { ry: Math.PI / 8 });
  // the walkway and its pickets
  bag.add(post(1.16, 0.09, 1.16, 0.03, 24), C.red, { y: 1.35 });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.2832;
    bag.add(block(0.09, 0.3, 0.04, 0.015, 1), C.white, { x: Math.sin(a) * 1.09, y: 1.58, z: Math.cos(a) * 1.09, ry: a });
  }
  // the cap: a turned dome with a scalloped skirt
  bag.add(
    turned(
      [
        [0, 1.02],
        [0.13, 0.98],
        [0.4, 0.8],
        [0.66, 0.5],
        [0.82, 0.16],
        [0.86, 0.02],
        [0.8, -0.03],
        [0, -0.03],
      ].reverse() as [number, number][],
      28,
    ),
    C.red,
    { y: H + 0.12 },
  );
  bag.add(orb(0.13, 16, 12), C.yellow, { y: H + 1.22 });
  // door and round windows in the front boards
  const arch: [number, number][] = [[-0.26, 0], [0.26, 0], [0.26, 0.55]];
  for (let i = 1; i < 8; i++) arch.push([0.26 * Math.cos((i / 8) * Math.PI), 0.55 + 0.26 * Math.sin((i / 8) * Math.PI)]);
  arch.push([-0.26, 0.55]);
  bag.add(sawn(arch.map(([a, b]) => [a * 1.28, b * 1.12]), 0.08), C.yellow, { y: 0.14, z: 1.14, rx: -0.15 });
  bag.add(sawn(arch, 0.1), C.plum, { y: 0.14, z: 1.155, rx: -0.15 });
  for (const [y, r] of [
    [2.12, 0.89],
    [2.75, 0.79],
  ]) {
    bag.add(rod(0.17, 0.09, 20), C.yellow, { y, z: r, rx: Math.PI / 2 - 0.15 });
    bag.add(rod(0.115, 0.1, 20), C.plum, { y, z: r + 0.008, rx: Math.PI / 2 - 0.15 });
  }
  bag.add(rod(0.09, 0.6), C.plum, { y: H + 0.35, z: 0.75, rx: Math.PI / 2 });
  body.add(bag.mesh(look.paint));

  // four lattice sails with cloth on one side of each spar
  const sails = new Group();
  sails.position.set(0, H + 0.35, 1.02);
  const s = new Bag();
  s.add(orb(0.17, 16, 12), C.yellow);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.2832;
    const c = Math.cos(a);
    const n = Math.sin(a);
    const at = (u: number, v: number) => ({ x: -n * u + c * v, y: c * u + n * v, rz: a });
    s.add(block(0.08, 1.9, 0.07, 0.02, 1), C.white, at(1.0, 0));
    s.add(block(0.05, 1.42, 0.05, 0.015, 1), C.white, at(1.2, 0.52));
    for (let k = 0; k < 5; k++) s.add(block(0.52, 0.04, 0.04, 0.012, 1), C.white, at(0.52 + k * 0.34, 0.26));
    for (let k = 0; k < 4; k++) s.add(block(0.44, 0.3, 0.018, 0.006, 1), k % 2 ? C.yellow : C.red, at(0.69 + k * 0.34, 0.27));
  }
  sails.add(s.mesh(look.paint));
  body.add(sails);

  let v = 0.5;
  let boost = 0;
  let air = 0;
  const up = new Spring(0, 0.75, 0.75);
  return {
    group: outer,
    /** Off it goes. True if it was standing. */
    fly(): boolean {
      if (air > 0) return false;
      air = 4.4;
      boost = 1;
      return true;
    },
    onLand: null as null | (() => void),
    step(dt: number, t: number, run: boolean): boolean {
      if (air > 0) air -= dt;
      const flying = air > 0;
      v = damp(v, flying ? 22 : run ? 0.7 : 0, flying ? 2.4 : 1.1, dt);
      boost = damp(boost, flying ? 1 : 0, 3, dt);
      sails.rotation.z -= v * dt;
      // the sails tip over to become the rotor
      body.rotation.x = -boost * 0.16 + (flying ? Math.sin(t * 3) * 0.03 : 0);
      const was = up.x;
      up.to = flying && v > 11 ? 1.9 : 0;
      const busy = up.step(dt);
      body.position.y = Math.max(0, up.x + (up.x > 0.2 ? Math.sin(t * 2.6) * 0.08 : 0));
      body.rotation.z = up.x > 0.05 ? Math.sin(t * 2.1) * 0.05 : damp(body.rotation.z, 0, 6, dt);
      if (was > 0.02 && up.x <= 0.02 && up.v < 0) this.onLand?.();
      return busy || flying || v > 0.02 || run;
    },
  };
}

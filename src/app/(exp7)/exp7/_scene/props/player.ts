import { Group, Mesh, type MeshBasicMaterial } from "three";
import { Bag, block, orb, pill, post, rod, turned } from "../build";
import { C, type Look } from "../look";

/* A pickleball player, two units tall, with dots on the joints as the app
 * draws them. Each limb is its own piece so it can swing. */

export type Player = ReturnType<typeof makePlayer>;

export function makePlayer(look: Look, o: { shirt: string; shorts: string; skin: string; hair: string; cap: string; dots: MeshBasicMaterial }) {
  /** The dots of one limb, as one mesh. */
  const dots = (g: Group, ...at: [x: number, y: number, z: number, r?: number][]) => {
    const d = new Bag();
    for (const [x, y, z, r = 0.062] of at) d.add(orb(r, 14, 10), "#fff", { x, y, z });
    const m = new Mesh(d.geometry(), o.dots);
    m.renderOrder = 5;
    g.add(m);
  };
  const root = new Group();
  const body = new Group();
  body.position.y = 0.92;
  root.add(body);
  const b = new Bag();
  b.add(
    turned(
      [
        [0, -0.12],
        [0.27, -0.1],
        [0.3, 0.02],
        [0.27, 0.2],
        [0.31, 0.48],
        [0.27, 0.66],
        [0.12, 0.74],
        [0, 0.75],
      ],
      24,
    ),
    (_x, y) => (y < 0.0 ? o.shorts : o.shirt),
    { s: [1, 1, 0.74] },
  );
  b.add(post(0.1, 0.2, 0.09, 0.02, 12), o.skin, { y: 0.68 });
  // head: hair behind, a visor in front (he faces -z)
  b.add(orb(0.27, 24, 18), o.skin, { y: 1.06 });
  b.add(orb(0.285, 24, 18), o.hair, { y: 1.1, z: 0.045, s: [1.02, 0.98, 0.98] });
  b.add(turned([[0.288, 0], [0.3, 0.03], [0.292, 0.11], [0.27, 0.12]], 26), o.cap, { y: 1.1 });
  b.add(orb(0.26, 20, 8), o.cap, { y: 1.12, z: -0.22, s: [0.92, 0.13, 0.95] });
  for (const s of [-1, 1]) {
    b.add(orb(0.032, 10, 8), C.plum, { x: s * 0.1, y: 1.05, z: -0.256 });
    b.add(orb(0.06, 10, 8), o.skin, { x: s * 0.27, y: 1.04 });
  }
  body.add(b.mesh(look.paint));
  dots(body, [-0.3, 0.56, 0.16], [0.3, 0.56, 0.16], [-0.17, -0.04, 0.22], [0.17, -0.04, 0.22]);

  const limb = (len: number, r0: number, paint: string, end?: (b: Bag) => void) => {
    const g = new Group();
    const q = new Bag();
    q.add(pill(r0, len, 14), paint, { y: -len / 2 });
    end?.(q);
    g.add(q.mesh(look.paint));
    return g;
  };
  const legs = [-1, 1].map((s) => {
    const thigh = limb(0.4, 0.125, o.skin, (q) => q.add(post(0.165, 0.32, 0.17, 0.03, 16), o.shorts, { y: -0.22 }));
    thigh.position.set(s * 0.16, -0.06, 0);
    const shin = limb(0.38, 0.09, o.skin, (q) => {
      q.add(post(0.1, 0.14, 0.105, 0.02, 14), C.white, { y: -0.4 });
      q.add(orb(0.14, 16, 10), C.white, { y: -0.44, z: -0.06, s: [0.82, 0.62, 1.5] });
    });
    shin.position.y = -0.42;
    thigh.add(shin);
    body.add(thigh);
    dots(shin, [0, 0, 0.11], [0, -0.36, 0.11, 0.052]);
    return { thigh, shin };
  });
  const arms = [-1, 1].map((s) => {
    const upper = limb(0.3, 0.085, o.skin, (q) => q.add(post(0.115, 0.22, 0.12, 0.03, 14), o.shirt, { y: -0.12 }));
    upper.position.set(s * 0.34, 0.56, 0);
    const lower = limb(0.3, 0.07, o.skin, (q) => q.add(orb(0.085, 12, 10), o.skin, { y: -0.34 }));
    lower.position.y = -0.33;
    upper.add(lower);
    body.add(upper);
    dots(lower, [0, 0, 0.095, 0.055], [0, -0.32, 0.1, 0.05]);
    return { upper, lower };
  });
  // the paddle, in the right hand
  const pad = new Bag();
  pad.add(rod(0.035, 0.2, 10), C.plum, { y: -0.1 });
  pad.add(block(0.4, 0.5, 0.05, 0.12, 3), C.plum, { y: -0.42 });
  pad.add(block(0.35, 0.45, 0.06, 0.1, 3), C.yellow, { y: -0.42 });
  const paddle = new Group();
  paddle.add(pad.mesh(look.paint));
  paddle.position.y = -0.34;
  arms[1].lower.add(paddle);

  return {
    root,
    body,
    legs,
    arms,
    paddle,
    /** Knees bent, k 0..1, feet staying down; a step out of it with s. */
    crouch(k: number, s = 0) {
      const a = k * 0.75;
      const drop = (0.42 + 0.42) * (1 - Math.cos(a));
      body.position.y = 0.92 - drop;
      body.rotation.x = -k * 0.3;
      legs.forEach((l, i) => {
        const w = (i ? 1 : -1) * s;
        l.thigh.rotation.x = a + k * 0.3 + w;
        l.shin.rotation.x = -a * 2 - Math.abs(w) * 0.6;
        l.thigh.rotation.z = (i ? 1 : -1) * 0.1 * (1 + k);
      });
    },
  };
}

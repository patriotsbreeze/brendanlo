import { Vector3 } from "three";
import { clamp, easeInOut, Spring } from "../../../../_worlds/kit/motion";
import { squash, type Bench, type Machine } from "../bench";
import { R } from "../marble";
import { all, arcPts, at, ball, box, post, rod, sawn, turned, wire } from "../shapes";

/* The end: the marble drops in a cup. The red button sends the cup up to the
 * top of the page, and it all starts again. */

export type Lift = Machine & { up(): void; readonly risen: boolean };

export function lift(b: Bench): Lift {
  const X = 0.4;
  const { path } = b;
  const tower = b.part(
    [
      at(box(4.2, 0.5, 3.2, { paint: "tomato", bare: "x" }, 0.16), 0, 0.25, 0),
      ...[-1, 1].map((s) => at(box(0.36, 9.4, 0.5, { bare: "all", grain: "y" }, 0.12), s * 1.3, 5, -0.5)),
      at(box(3.5, 0.44, 0.9, { paint: "marigold", bare: "x" }, 0.14), 0, 9.6, -0.5),
      ...Array.from({ length: 17 }, (_, i) => at(rod(0.05, 2.4), -1.2, 1 + i * 0.5, -0.62, 0, 0, -Math.PI / 2)),
    ],
    { x: X, h: 11, axis: "x" },
  );
  const wheelAt = [2.45, 2.1, 0.1] as const;
  const wheel = b.piece(
    [
      sawn(arcPts(0, 0, 0.95, 0, Math.PI * 2, 48).slice(0, -1), 0.26, { paint: "pink", bare: (n) => Math.abs(n.z) < 0.3 }, { holes: Array.from({ length: 5 }, (_, i) => arcPts(Math.cos(i * 1.2566) * 0.54, Math.sin(i * 1.2566) * 0.54, 0.22, 0, Math.PI * 2, 20).slice(0, -1)), bevel: 0.05 }),
      at(ball(0.18, "brass", 16), 0, 0, 0.12),
      ...all(turnedKnob(), 0.72, 0, 0.12),
    ],
    tower.body,
    ...wheelAt,
  );
  b.fit([at(rod(0.09, 1.4), 1.2, 2.1, 0.1, 0, 0, -Math.PI / 2), ...post(2.1, "cobalt", 0.14).map((g) => at(g, 2.45, 0, -0.35))], tower.body);
  function turnedKnob() {
    return [at(turned([[0, 0], [0.1, 0], [0.1, 0.3], [0.17, 0.36], [0.17, 0.6], [0, 0.66]], { bare: "all", grain: "y" }), 0, 0, 0, Math.PI / 2)];
  }
  const cup = b.piece(
    [
      turned([[0, 0], [0.62, 0], [0.8, 0.9], [0.84, 1.0], [0.76, 1.02], [0.66, 0.92], [0.5, 0.2], [0, 0.18]], { paint: "cream", bare: "none" }, { seg: 44 }),
      at(turned([[0.7, 0], [0.76, 0], [0.8, 0.16], [0.75, 0.16]], { paint: "cobalt" }, { seg: 44, ease: 0.02 }), 0, 0.42, 0),
      at(box(2.4, 0.2, 0.3, { bare: "all" }, 0.07), 0, 0.3, -0.72),
      wire([new Vector3(0, 0.3, -0.72), new Vector3(0, 0.3, -0.4)], 0.09, 4),
    ],
    tower.body,
    0,
    1.0,
    0.35,
  );
  // the button
  const base = b.part([at(turned([[0, 0], [1.15, 0], [1.2, 0.1], [1.2, 0.4], [1.05, 0.52], [0, 0.52]], { bare: "all", grain: "x" }, { seg: 48 }), 0, 0, 0)], { x: 3.9, z: 3.4, h: 1.4, late: 0.1, tap: () => ask() });
  const button = b.piece([turned([[0, 0], [0.82, 0], [0.82, 0.3], [0.6, 0.48], [0, 0.55]], { paint: "tomato" }, { seg: 48, ease: 0.12 })], base.body, 0, 0.42, 0);

  path.hop(X, 1.24 + R, 0.35, 3);
  const inn = b.now;
  path.knock("cup");
  path.rest(2);

  const rise = new Spring(0, 5, 1);
  const press = new Spring(0, 5, 0.5);
  let going = -1;
  const ask = () => {
    press.v = 18;
    window.dispatchEvent(new CustomEvent("exp5:again"));
  };
  return {
    bench: b,
    best: inn + 1,
    play: [inn - 0.6, inn + 1.9],
    feed: [X, 8, 0.35],
    views: [
      { t: inn - 0.6, az: -22, el: 18, fit: ["machine"] },
      { t: inn + 1.9, az: -14, el: 17, fit: ["machine"] },
    ],
    up() {
      going = 0;
      squash(tower);
      b.s.sound.knock(440, 0.8);
    },
    get risen() {
      return going > 0.95;
    },
    knock: (n) => {
      if (n === "cup") b.s.sound.knock(520, 0.9, 0.16);
    },
    update(t, dt) {
      let more = press.step(dt);
      if (going >= 0) {
        going += dt;
        rise.x = easeInOut(clamp(going / 0.95));
        more = true;
      }
      const y = rise.x * 10.5;
      cup.position.y = 1 + y + (t > inn ? -0.12 * Math.exp(-(t - inn) * 6) * Math.sin((t - inn) * 22) : 0);
      wheel.rotation.z = -y * 2.2;
      button.position.y = 0.42 - 0.22 * clamp(press.x, 0, 1);
      return more;
    },
    nudgeMarble(t, p) {
      if (t > inn - 0.01) p.y += rise.x * 10.5;
    },
    reset() {
      going = -1;
      rise.set(0);
    },
  };
}

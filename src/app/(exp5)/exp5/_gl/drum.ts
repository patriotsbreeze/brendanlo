import type { Vector3 } from "three";
import { PAINT, type Paint } from "../_lib/look";
import { dip, type Bench } from "./bench";
import { at, ball, turned, type Geo } from "./shapes";

/* The drum at the end of every machine. Hitting it changes the color of the
 * world, so its skin carries a spot in the color that comes next. */

export function drum(b: Bench, x: number, z: number, shell: Paint, spot: Paint) {
  const R = 1.25;
  const H = 0.95;
  const geos: Geo[] = [
    turned([[0, 0], [R * 0.93, 0], [R, 0.1], [R, H - 0.22], [R * 0.95, H - 0.16]], { paint: shell, bare: (n) => n.y < -0.5 }, { seg: 48 }),
    turned([[R * 0.9, H - 0.3], [R * 1.06, H - 0.3], [R * 1.06, H - 0.02], [R * 0.96, H + 0.05], [R * 0.96, H - 0.2]], { bare: "all", grain: "y" }, { seg: 48 }),
    at(turned([[R * 1.0, 0.04], [R * 1.06, 0.04], [R * 1.06, 0.2], [R * 1.0, 0.2]], { bare: "all", grain: "y" }, { seg: 48 }), 0, 0, 0),
  ];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    geos.push(at(ball(0.055, "brass", 8), Math.cos(a) * R * 1.07, H - 0.16, Math.sin(a) * R * 1.07));
  }
  const part = b.part(geos, { x, z, h: H + 0.3, late: 0.1, role: "drum", tap: () => poke() });
  const skin = b.piece(
    [
      turned([[R * 1.0, -0.12], [R * 1.0, 0], [0, 0]], { paint: "cream" }, { seg: 48, ease: 0.03 }),
      turned([[0.62, -0.02], [0.62, 0.014], [0, 0.014]], { paint: spot }, { seg: 40, ease: 0 }),
    ],
    part.body,
    0,
    H + 0.03,
    0,
  );
  b.stick(x, H - 0.75, z, x, H - 0.75, z, 0.98, part);
  let hit = 9;
  const poke = () => {
    hit = 0;
    b.s.sound.knock(110, 1, 0.3);
    b.s.stage.wake();
  };
  return {
    part,
    paint: PAINT[spot],
    poke,
    top: H + 0.03,
    /** t: seconds since the marble hit it. */
    update(t: number, dt: number) {
      const by = hit < 1.2;
      if (by) hit += dt;
      skin.position.y = H + 0.03 + 0.16 * (dip(t + 0.02, 7, 26) + (by ? dip(hit, 7, 26) : 0));
      return by;
    },
    at: (): Vector3 => part.sway.position,
  };
}
export type Drum = ReturnType<typeof drum>;

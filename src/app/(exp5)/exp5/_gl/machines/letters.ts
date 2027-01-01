import { clamp, Spring } from "../../../../_worlds/kit/motion";
import { poster, ROW } from "../../_lib/letters";
import { nudge, squash, type Bench, type Machine, type Part } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { sawn } from "../shapes";

/* His name. On the poster the rows hang one above the other; when the poster
 * tips over they drop to the floor, one row behind the next. */

export type Letters = Machine & { /** 0 the poster, 1 standing on the floor */ settle(sec: number): boolean; done: number };

const DEPTH = 1.15;

export function letters(b: Bench): Letters {
  const narrow = b.s.narrow;
  const p = poster(narrow);
  const z = narrow ? [-4.7, -0.1, 4.5] : [-2.6, 2.2];
  const parts: { part: Part; spin: Spring; up: number; wait: number }[] = [];
  p.letters.forEach((l, i) => {
    const x = l.x + l.w / 2 - p.w / 2;
    const geos = l.blocks.map((k) => {
      const g = sawn(
        k.outline.map(([a, c]) => [a - l.w / 2, c]),
        DEPTH,
        { paint: k.paint, bare: (n) => Math.abs(n.z) < 0.2, grain: i % 2 ? "y" : "x" },
        { holes: k.holes?.map((h) => h.map(([a, c]) => [a - l.w / 2, c])), bevel: 0.055 },
      );
      return g;
    });
    const spin = new Spring(0, 1.3, 0.62);
    const part = b.part(geos, {
      x,
      z: z[l.row],
      h: 3.2,
      late: i * 0.02,
      axis: i % 2 ? "x" : "z",
      tap: () => {
        spin.to += Math.PI * 2;
        part.hop.v += 26;
        nudge(part, 9);
        b.s.sound.knock(262 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14][i] / 12), 0.9, 0.22);
      },
    });
    const g = b.group.position;
    b.stick(x - l.w / 2 + 0.4 - g.x, 2.55, z[l.row], x + l.w / 2 - 0.4 - g.x, 2.55, z[l.row], 0.5, part);
    b.stick(x - l.w / 2 + 0.5 - g.x, 0.6, z[l.row], x + l.w / 2 - 0.5 - g.x, 0.6, z[l.row], 0.56, part);
    parts.push({ part, spin, up: (p.rows - 1 - l.row) * ROW, wait: 0.42 + (l.row ? 0.1 : 0) + ((i * 7) % 9) * 0.045 });
  });
  const o = parts[parts.length - 1];
  const ox = o.part.sway.position.x;
  const oz = o.part.sway.position.z;

  const d = drum(b, narrow ? 2.6 : ox - 3.4, narrow ? 7.7 : 5.4, "tomato", "marigold");
  const path = b.path;
  path.start(ox, 3 + R, oz);
  path.rest(1.1);
  const tip = b.now;
  path.carry(
    0.5,
    (u, out) => {
      const a = u * u * 0.5;
      out.set(ox - Math.sin(a) * 0.5, 3 + R - 0.02 * u, oz + Math.sin(a) * 1.35);
    },
    1,
  );
  path.hop(d.part.sway.position.x, d.top + R, d.part.sway.position.z, 0.5);
  path.knock("drum");

  return {
    bench: b,
    best: 0,
    play: [0, tip],
    views: narrow
      ? [
          { t: 0, az: -8, el: 41, fit: ["machine"] },
          { t: tip + 0.2, az: -6, el: 41, fit: ["machine"] },
        ]
      : [
          { t: 0, az: -7, el: 24, up: 0.075 },
          { t: tip + 0.1, az: -5, el: 25, up: 0.05 },
        ],
    feed: [narrow ? -4 : -7.4, 8, z[0]],
    done: 0,
    /** sec: since the poster began to tip. */
    settle(sec) {
      let more = false;
      // the drum is not on the poster: it comes up once the letters are down
      const up = clamp((sec - 0.95) / 0.5);
      const c = up - 1;
      d.part.body.scale.setScalar(Math.max(0.001, 1 + 2.7 * c ** 3 + 1.7 * c ** 2));
      for (const l of parts) {
        const t = sec - l.wait;
        const g = 34;
        let y = l.up;
        if (t > 0) {
          // a fall, then two smaller bounces
          const fall = Math.sqrt((2 * l.up) / g);
          let v = g * fall * 0.24;
          let at = t - fall;
          if (at < 0) y = l.up - (g * t * t) / 2;
          else {
            y = 0;
            for (let k = 0; k < 3; k++) {
              const air = (2 * v) / g;
              if (at < air) {
                y = v * at - (g * at * at) / 2;
                break;
              }
              at -= air;
              v *= 0.35;
            }
          }
        }
        if (l.up && t < 1.2) more = true;
        l.part.body.position.y = Math.max(0, y);
      }
      return more;
    },
    update(t, dt) {
      // the O leans to let it off
      const a = Math.max(0, t - tip + 0.05);
      const lean = a < 1.6 ? Math.sin(Math.min(1, a / 0.55) * Math.PI) * 0.2 * (a < 0.55 ? 1 : 0) : 0;
      o.part.body.rotation.x = lean;
      let more = d.update(t - (path.knocks[0]?.t ?? 99), dt);
      for (const l of parts) {
        if (l.spin.step(dt)) more = true;
        l.part.body.rotation.y = l.spin.x;
      }
      return more;
    },
    knock: (n) => n === "tip" && squash(o.part),
    reset: () => parts.forEach((l) => l.spin.set(0)),
  };
}

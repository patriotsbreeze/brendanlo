import { clamp, Spring } from "../../../../_worlds/kit/motion";
import { poster, rail, ROW } from "../../_lib/letters";
import { dip, nudge, squash, type Bench, type Machine, type Part } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { line } from "../path";
import { all, at, box, rails, rod, sawn } from "../shapes";

/* His name. On the poster the rows hang one above the other; when the poster
 * tips over they drop to the floor, one row behind the next. The marble runs
 * along the top of the first row, then hops down the others to the drum. */

export type Letters = Machine & {
  /** sec: since the poster began to tip. */
  settle(sec: number): boolean;
  /** How far the rail still has to fall. */
  hang: number;
};

const DEPTH = 1.15;
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14];

/** Down with the camera as it tips over, so nothing crosses the words or the
 * names on the way, then a knock and a small bounce. */
function fallen(sec: number, late: number, up: number, long: number) {
  const u = (sec - (up > 4 ? 0.1 : 0.17) - late) / long;
  if (u <= 0) return up;
  if (u < 1) return up * (1 - u * u * (1.6 - 0.6 * u));
  const t = (u - 1) * long;
  return (up ? 0.3 : 0) * Math.abs(Math.sin(t * 11)) * Math.exp(-t * 7);
}

export function letters(b: Bench): Letters {
  const narrow = b.s.narrow;
  const p = poster(narrow);
  const z = narrow ? [-4.7, -0.1, 4.5] : [-2.6, 6.1];
  const long = narrow ? 0.85 : 1.15;
  const gx = b.group.position.x;
  const note = (i: number) => b.s.sound.knock(262 * 2 ** (SCALE[i] / 12), 0.9, 0.22);
  const parts: { part: Part; spin: Spring; up: number; wait: number; y: number; hit: number }[] = [];
  p.letters.forEach((l, i) => {
    const x = l.x + l.w / 2 - p.w / 2;
    const geos = l.blocks.map((k) =>
      sawn(
        k.outline.map(([a, c]) => [a - l.w / 2, c]),
        DEPTH,
        { paint: k.paint, bare: (n) => Math.abs(n.z) < 0.2, grain: i % 2 ? "y" : "x" },
        { holes: k.holes?.map((h) => h.map(([a, c]) => [a - l.w / 2, c])), bevel: 0.075 },
      ),
    );
    const spin = new Spring(0, 1.3, 0.62);
    const part = b.part(geos, {
      x,
      z: z[l.row],
      h: 3.2,
      late: i * 0.02,
      axis: i % 2 ? "x" : "z",
      tap: () => {
        // under the rail a letter can only hop; the others spin round too
        if (l.row) spin.to += Math.PI * 2;
        else spin.v += i % 2 ? 9 : -9;
        part.hop.v += 26;
        nudge(part, 9);
        note(i);
      },
    });
    b.stick(x - l.w / 2 + 0.4 - gx, 2.55, z[l.row], x + l.w / 2 - 0.4 - gx, 2.55, z[l.row], 0.5, part);
    b.stick(x - l.w / 2 + 0.5 - gx, 0.6, z[l.row], x + l.w / 2 - 0.5 - gx, 0.6, z[l.row], 0.56, part);
    parts.push({ part, spin, up: (p.rows - 1 - l.row) * ROW, wait: ((i * 7) % 9) * 0.02, y: 0, hit: 99 });
  });

  /* ---- the rail on top ---- */
  const r = rail(p);
  const X = (x: number) => x - p.w / 2;
  const z0 = z[0];
  const on = (x: number): [number, number, number] => [X(x), r.at(x), z0];
  const way = line(on(r.a[0] - 0.5), on((r.a[0] + r.b[0]) / 2), on(r.b[0] + 0.36));
  const track = b.part(
    [
      ...rails(way, { n: 40, ties: 0 }),
      ...r.pegs.flatMap((x) => [
        at(rod(0.11, r.at(x) - 0.5 - 2.9, { grain: "y" }), X(x), 2.9, z0),
        at(box(0.24, 0.14, 0.86, {}, 0.05), X(x), r.at(x) - 0.47, z0),
      ]),
      // the stop at the top end, and the post the arm turns on
      at(box(0.16, 0.5, 0.86, { paint: "tomato" }, 0.06), X(r.a[0] - 0.6), r.at(r.a[0]) - 0.16, z0),
      at(rod(0.08, 0.9, { grain: "y" }), X(r.gate), r.at(r.gate) - 0.6, z0 - 0.62),
    ],
    { h: 6, tap: () => (nudge(track, 5), b.s.sound.knock(700, 0.5, 0.1)) },
  );
  const arm = b.piece(all([box(0.15, 0.26, 1.15, { paint: "tomato" }, 0.06)], 0, 0, 0.5), track.body, X(r.gate), r.at(r.gate) + 0.06, z0 - 0.62);
  // a little wider and higher than the wires, so a dropped marble stays on
  b.railing(line(on(r.a[0] - 0.4), on(r.b[0] + 0.2)), 0.57, -0.12, 12);

  /* ---- what the marble does ---- */
  const path = b.path;
  const held = r.gate - R - 0.08;
  path.start(...on(r.a[0]));
  path.roll(line(on(r.a[0]), on((r.a[0] + held) / 2), on(held)), { v: 1.7, drag: 0.25 });
  path.knock("arm");
  // it knocks on the arm and rocks there
  path.carry(0.9, (u, o) => {
    const x = held - 0.34 * Math.abs(Math.sin(u * Math.PI * 2.5)) * (1 - u) ** 1.6;
    o.set(...on(x));
  }, 1);
  const held1 = b.now;
  path.rest(0.2);
  path.roll(line(on(held), on((held + r.b[0]) / 2), on(r.b[0] + 0.3)), { v: 1.3, drag: 0.22 });
  // over the first row: each letter feels it pass
  parts.forEach((l, i) => {
    if (p.letters[i].row) return;
    l.hit = path.passes(l.part.sway.position.x, 0);
    path.knock(`l${i}`, 0.7, l.hit);
  });
  // then down the other rows, a hop a letter
  const last = parts.length - 1;
  const stones = narrow ? [6, last] : [last, last - 1];
  for (const i of stones) {
    const a = parts[i].part.sway.position;
    const x = i === last - 1 ? a.x - p.letters[i].w / 2 + 0.42 : narrow && i === 6 ? a.x + 0.85 : a.x;
    path.hop(x, 3 + R, a.z, i === last ? 1.1 : 0.8);
    parts[i].hit = path.knock(`l${i}`);
  }
  const tip = b.now;
  const o = parts[last].part.sway.position;
  const d = drum(b, narrow ? 2.6 : o.x - 5.75, narrow ? 7.7 : 7.2, "tomato", "marigold");
  path.hop(d.part.sway.position.x, d.top + R, d.part.sway.position.z, 0.5);
  path.knock("drum");
  const hits = parts.map((l) => l.hit - b.t0);
  const struck = b.now;

  return {
    bench: b,
    best: held1,
    play: [held1, tip],
    views: narrow
      ? [
          { t: 0, az: -8, el: 41, fit: ["machine"] },
          { t: tip + 0.2, az: -6, el: 41, fit: ["machine"] },
        ]
      : [
          { t: 0, az: -6, el: 23.5, up: 0.035 },
          { t: tip + 0.1, az: -4, el: 24.5, up: 0.03 },
        ],
    feed: [X(r.a[0] + 0.9), 4.9, z0],
    hang: 0,
    settle(sec) {
      // the drum is not on the poster: it comes up once the letters are down
      const c = clamp((sec - 0.95) / 0.5) - 1;
      d.part.body.scale.setScalar(Math.max(0.001, 1 + 2.7 * c ** 3 + 1.7 * c ** 2));
      for (const l of parts) l.y = fallen(sec, l.wait, l.up, long);
      this.hang = fallen(sec, 0.1, (p.rows - 1) * ROW, long);
      return sec < 2.2;
    },
    update(t, dt) {
      let more = d.update(t - struck, dt);
      parts.forEach((l, i) => {
        if (l.spin.step(dt)) more = true;
        l.part.body.rotation.y = l.spin.x;
        l.part.body.position.y = l.y + (p.letters[i].row ? 0.3 : 0.12) * dip(t - hits[i], 7, 20);
      });
      track.body.position.y = this.hang;
      // it swings back out of the way as soon as the clock moves on
      const u = clamp((t - held1) / 0.16);
      arm.rotation.y = 1.5 * u * (2 - u);
      return more;
    },
    knock(n) {
      if (n[0] === "l") {
        const i = Number(n.slice(1));
        note(i);
        if (p.letters[i].row) squash(parts[i].part, -5);
      } else if (n === "arm") b.s.sound.knock(520, 0.5, 0.08);
    },
    reset: () => parts.forEach((l) => l.spin.set(0)),
  };
}

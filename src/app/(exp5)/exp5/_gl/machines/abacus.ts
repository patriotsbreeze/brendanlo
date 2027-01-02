import { Mesh, MeshStandardMaterial, PlaneGeometry, type Group } from "three";
import { clamp, seeded, Spring } from "../../../../_worlds/kit/motion";
import { drawn } from "../../../../_worlds/kit/textures";
import { PAINT, type Paint } from "../../_lib/look";
import { settle, type Bench, type Machine } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { line } from "../path";
import { screen } from "../screen";
import { at, box, gutter, rod, sawn, turned, type Geo } from "../shapes";

/* Zetamath and Trader: an abacus that works out the sum on his own screen,
 * 376 ÷ 4, as the marble rolls over it, and a row of shutters that turn from
 * up to down. By hand: slide the beads to answer the next one. */

const W = 6;
const ROWS = [4.05, 2.85, 1.65];
const PLACE = [100, 10, 1];
const COLOR: Paint[] = ["marigold", "cobalt", "tomato"];
const THICK = 0.42;
const FAR = W / 2 - 0.42;

export function abacus(b: Bench): Machine {
  const { path } = b;
  const X = -2.2;

  const frame: Geo[] = [
    ...[-1, 1].map((s) => at(box(0.4, 5.1, 0.7, { bare: "all", grain: "y" }, 0.12), (s * (W + 0.4)) / 2, 2.6, 0)),
    at(box(W + 1.5, 0.45, 1.5, { paint: "cobalt", bare: "x" }, 0.14), 0, 0.24, 0),
    at(box(W + 0.8, 0.36, 0.62, { paint: "cobalt", bare: "x" }, 0.1), 0, 0.98, 0),
    at(box(W + 0.8, 0.36, 0.62, { paint: "cobalt", bare: "x" }, 0.1), 0, 4.86, 0),
    ...ROWS.map((y) => at(rod(0.075, W), -W / 2, y, 0, 0, 0, -Math.PI / 2)),
  ];
  const body = b.part(frame, { x: X, h: 7, axis: "x" });
  b.stick(X - 3, 4.9, 0, X + 3, 4.9, 0, 0.35, body);
  b.stick(X - 3, 2.6, 0, X + 3, 2.6, 0, 0.6, body);

  // nine beads to a rod
  const beads: { g: Group; x: Spring; row: number; i: number }[] = [];
  ROWS.forEach((y, row) => {
    for (let i = 0; i < 9; i++) {
      const g = b.piece(
        [at(turned([[0.1, -THICK / 2], [0.24, -THICK / 2], [0.47, -0.05], [0.47, 0.05], [0.24, THICK / 2], [0.1, THICK / 2]], { paint: i === 4 ? "cream" : COLOR[row], grain: "y" }, { seg: 30, ease: 0.08 }), 0, 0, 0, 0, 0, Math.PI / 2)],
        body.body,
        0,
        y,
        0,
      );
      beads.push({ g, x: new Spring(0, 4.5, 0.7), row, i });
    }
  });
  const home = (i: number, n: number) => (i >= 9 - n ? FAR - (8 - i) * (THICK + 0.012) : -FAR + i * (THICK + 0.012));

  // the sum, on a card along the top
  const card = drawn(b.s.stage, 1024, 220, () => {});
  const plate = new Mesh(new PlaneGeometry(5.6, 1.2), new MeshStandardMaterial({ map: card.texture, roughness: 0.6 }));
  b.fit([at(box(5.95, 1.52, 0.24, { bare: "all" }, 0.08), 0, 5.95, -0.42, -0.06)], body.body);
  plate.position.set(0, 5.955, -0.285);
  plate.rotation.x = -0.06;
  plate.receiveShadow = true;
  body.body.add(plate);

  // the screen, and the shutters below it
  const wide = screen(b, { shots: b.s.shots.trading, aspect: 960 / 600, w: 4.2, x: 4.5, z: -0.4, ry: -0.2, paint: "tomato", foot: "cobalt", lift: 2.55 });
  const N = 5;
  const sx = (i: number) => 2.75 + i * 0.92;
  const SZ = 2.1;
  const rack = b.part(
    [
      ...[-1, 1].map((s) => at(box(0.24, 2.5, 0.5, { bare: "all", grain: "y" }, 0.08), 4.59 + s * 2.52, 1.25, SZ)),
      at(box(5.5, 0.26, 0.9, { paint: "cobalt", bare: "x" }, 0.09), 4.59, 0.14, SZ),
      at(rod(0.05, 5), 2.09, 1.25, SZ, 0, 0, -Math.PI / 2),
    ],
    { h: 3.2, late: 0.06, axis: "x" },
  );
  const shutters = Array.from({ length: N }, (_, i) => {
    const up = sawn([[-0.26, -0.22], [0.26, -0.22], [0, 0.24]], 0.05, { paint: "cream" }, { bevel: 0.015 });
    // on the back it stands the same way up: turned over, it points down
    const dn = sawn([[-0.26, -0.22], [0.26, -0.22], [0, 0.24]], 0.05, { paint: "cream" }, { bevel: 0.015 });
    const g = b.piece(
      [
        at(box(0.8, 1.5, 0.12, { paint: "jade", bare: "none" }, 0.05), 0, 0, 0.055),
        at(box(0.8, 1.5, 0.12, { paint: "tomato", bare: "none" }, 0.05), 0, 0, -0.055),
        at(up, 0, 0, 0.13),
        at(dn, 0, 0, -0.13, 0, Math.PI),
      ],
      rack.body,
      sx(i),
      1.25,
      SZ,
    );
    const s = { g, turn: new Spring(0, 1.8, 0.45), by: 0 };
    b.press(g, rack, () => {
      s.by++;
      b.s.sound.knock(500 + i * 60, 0.7, 0.06);
    });
    return s;
  });

  /* the marble: over the abacus, across to the shutters, along them */
  const top = line([X - 3.1, 5.72, 0.72], [X - 1, 5.6, 0.72], [X + 1.5, 5.45, 0.72], [X + 3.5, 5.28, 0.74]);
  b.fit([at(gutter(top, "marigold", { n: 30 }), -X, 0, 0), ...[-2.4, 2.6].map((x) => at(rod(0.07, 0.75), x, 4.86, 0, Math.PI / 2))], body.body);
  b.railing(top);
  const low = line([1.75, 3.35, SZ], [2.6, 3.22, SZ], [4.6, 3.02, SZ], [7.1, 2.82, SZ + 0.05]);
  b.fit([gutter(low, "marigold", { n: 26 })], rack.body);
  b.railing(low);
  const d = drum(b, 4.3, 5.9, "tomato", "marigold");

  path.hop(X - 3, 5.71, 0.72, 2.6);
  const on = b.now;
  path.knock("wood");
  path.roll(top, { v: 1.4, max: 2, drag: 0.8 });
  const roll = b.now - on;
  path.hop(1.8, 3.34, SZ, 0.15);
  path.knock("wood");
  const lo = b.now;
  path.roll(low, { v: 1.6, max: 3 });
  const along = b.now - lo;
  path.hop(4.3, d.top + R, 5.9, 1.4);
  const end = b.now;
  path.knock("drum");

  let sum: [number, number] = [376, 4];
  let hands = false;
  let drawnAs = "";
  const rnd = seeded(29);
  const mine = [0, 0, 0];
  const cheer = new Spring(0, 2.6, 0.3);
  const total = (n: number[]) => n.reduce((s, x, i) => s + x * PLACE[i], 0);
  const say = () => b.say({ sum: `${sum[0]} ÷ ${sum[1]}`, got: hands ? total(mine) : 94, right: total(mine) === sum[0] / sum[1], tens: mine[1], ones: mine[2], hundreds: mine[0], hands });
  const set = (row: number, n: number) => {
    if (!hands) {
      hands = true;
      mine[0] = 0;
      mine[1] = 9;
      mine[2] = 4;
    }
    const v = clamp(n, 0, 9);
    if (v === mine[row]) return;
    mine[row] = v;
    b.s.sound.knock(700 + row * 120, 0.6, 0.05);
    if (total(mine) === sum[0] / sum[1]) {
      cheer.v = 26;
      b.s.sound.knock(1320, 1, 0.6);
    }
    say();
    b.s.stage.wake();
  };
  const another = () => {
    const c = 2 + Math.floor(rnd() * 8);
    const a = 12 + Math.floor(rnd() * 87);
    sum = [a * c, c];
    hands = true;
    mine.fill(0);
    b.s.sound.knock(420, 0.6);
    say();
    b.s.stage.wake();
  };
  beads.forEach((bead) =>
    b.press(bead.g, body, () => {
      const n = hands ? mine[bead.row] : [0, 9, 4][bead.row];
      const over = bead.i >= 9 - n;
      set(bead.row, over ? 8 - bead.i : 9 - bead.i);
    }),
  );
  b.press(plate, body, another);

  const paint = (n: number, ask: boolean, right: boolean) => {
    const label = `${sum[0]} ÷ ${sum[1]} = `;
    const key = `${label}${ask && !n ? "?" : n}${right}`;
    if (key === drawnAs) return;
    drawnAs = key;
    card.redraw((g, w, h) => {
      g.fillStyle = right ? PAINT.marigold : PAINT.cream;
      g.fillRect(0, 0, w, h);
      g.font = `700 158px ${b.s.font}`;
      g.textBaseline = "middle";
      g.textAlign = "left";
      const a = `${ask && !n ? "?" : n}`;
      const wide = g.measureText(label).width;
      const x = (w - wide - g.measureText(a).width) / 2;
      g.fillStyle = PAINT.navy;
      g.fillText(label, x, h / 2 + 10);
      g.fillStyle = right ? PAINT.navy : PAINT.tomato;
      g.fillText(a, x + wide, h / 2 + 10);
    });
  };

  return {
    bench: b,
    best: on + roll * 0.95,
    play: [on - 0.1, lo + along * 0.9],
    feed: [X - 2.8, 6.8, 0.72],
    views: b.s.narrow
      ? [
          { t: on, az: -16, el: 17, fit: ["machine"], zoom: 1.35, over: 0.18 },
          { t: on + roll * 0.9, az: -9, el: 14, fit: ["machine"], zoom: 1.4, over: 0.2 },
          { t: lo + along * 0.5, az: -12, el: 13, fit: ["screen"] },
        ]
      : [
          { t: on, az: -16, el: 20 },
          { t: lo + along, az: -9, el: 19 },
        ],
    load: wide.load,
    act(name, v) {
      if (name === "next") another();
      if (name === "hundreds") set(0, v ?? 0);
      if (name === "tens") set(1, v ?? 0);
      if (name === "ones") set(2, v ?? 0);
      if (name === "shutters")
        shutters.forEach((s, i) => {
          if (i % 2 === Math.floor(rnd() * 2)) s.by++;
        });
    },
    knock(n) {
      if (n === "wood") b.s.sound.knock(330, 0.7);
      if (n === "drum") d.poke();
    },
    update(t, dt) {
      let more = wide.step(dt);
      if (d.update(t - end, dt)) more = true;
      if (cheer.step(dt)) more = true;
      let n = 0;
      for (const bead of beads) {
        const want = hands ? mine[bead.row] : [0, 9, 4][bead.row];
        const a = home(bead.i, 0);
        const z = home(bead.i, want);
        if (hands) {
          bead.x.to = z;
          if (bead.x.step(dt)) more = true;
        } else {
          // each goes as the marble passes over it
          const go = on + roll * (0.16 + (bead.row === 1 ? 0.045 * (8 - bead.i) : 0.45 + 0.07 * (8 - bead.i)));
          const u = z === a ? 0 : settle(t - go, 9, 12);
          bead.x.set(a + (z - a) * u);
          if (z !== a && t > go + 0.1) n += PLACE[bead.row];
        }
        const hop = cheer.x * 0.05 * Math.sin(bead.i * 1.3 + bead.row);
        bead.g.position.x = bead.x.x;
        bead.g.position.y = ROWS[bead.row] + hop;
        bead.g.rotation.x = bead.x.x * 1.1;
      }
      if (hands) n = total(mine);
      paint(n, true, n === sum[0] / sum[1]);
      shutters.forEach((s, i) => {
        s.turn.to = s.by;
        if (s.turn.step(dt)) more = true;
        const by = settle(t - lo - along * ((sx(i) - 1.8) / 5.3), 5, 10);
        s.g.rotation.x = Math.PI * ((i % 2 ? 1 : 0) + by + s.turn.x);
      });
      return more;
    },
    reset() {
      hands = false;
      sum = [376, 4];
      mine.fill(0);
      shutters.forEach((s) => {
        s.by = 0;
        s.turn.set(0);
      });
      say();
    },
    dispose: () => {
      wide.dispose();
      card.texture.dispose();
    },
  };
}

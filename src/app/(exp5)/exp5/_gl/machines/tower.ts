import { Vector3, type Group } from "three";
import { clamp, seeded } from "../../../../_worlds/kit/motion";
import type { Paint } from "../../_lib/look";
import { squash, type Bench, type Machine, type Part } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { line } from "../path";
import { screen } from "../screen";
import { arcPts, at, ball, box, gutter, post, rod, sawn, turned, type Geo } from "../shapes";

/* ReSource: leftover parts fall through a wall of pins and each comes down in
 * somebody's basket. The falls are really worked out, once, when it is built:
 * so many throws are tried, and one that ends in the right place is kept. */

const STEP = 1.2;
const HALF = 3;
const TOP = 7.1;
const LOW = 2.75;
const SIZE = 0.46;
const PIN = 0.075;
const HZ = 60;

type Fall = { p: Float32Array; n: number; bin: number; hits: number[] };

const pins: [number, number][] = [];
for (let r = 0; r < 4; r++)
  for (let i = 0; i < (r % 2 ? 4 : 5); i++) pins.push([(i - (r % 2 ? 1.5 : 2)) * STEP, 6.35 - r * 0.88]);

function fall(x0: number, r: number): Fall {
  const p: number[] = [];
  const hits: number[] = [];
  let x = x0;
  let y = TOP;
  let vx = 0;
  let vy = 0;
  let a = 0;
  const N = 6;
  const h = 1 / HZ / N;
  let quiet = 0;
  for (let i = 0; i < HZ * 6; i++) {
    p.push(x, y, a);
    if (y < LOW - 0.25) break;
    quiet++;
    for (let k = 0; k < N; k++) {
      vy -= 20 * h;
      vy = Math.max(vy, -8);
      x += vx * h;
      y += vy * h;
      a -= (vx * h) / r;
      const push = (cx: number, cy: number, rr: number) => {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (d >= rr + r || d < 1e-6) return;
        const nx = dx / d;
        const ny = dy / d;
        x = cx + nx * (rr + r);
        y = cy + ny * (rr + r);
        const into = vx * nx + vy * ny;
        if (into < 0) {
          vx -= into * 1.42 * nx;
          vy -= into * 1.42 * ny;
          if (into < -1.5 && quiet > 5) {
            hits.push(i / HZ);
            quiet = 0;
          }
          if (Math.abs(nx) < 0.02) vx += x0 > cx ? 0.4 : -0.4;
        }
      };
      for (const [px, py] of pins) push(px, py, PIN);
      // the walls between the bins
      for (let w = -2; w < 3; w++) push((w + 0.5) * STEP, Math.max(LOW - 0.6, Math.min(3.15, y)), 0.05);
      if (Math.abs(x) > HALF - 0.08 - r) {
        x = Math.sign(x) * (HALF - 0.08 - r);
        vx *= -0.4;
      }
    }
  }
  return { p: new Float32Array(p), n: p.length / 3, bin: Math.round(x / STEP), hits };
}

export function tower(b: Bench): Machine {
  const { path } = b;
  const cx = -1.7;
  const cz = -0.4;
  const face = cz + 0.62;

  /* the wall */
  const wall = b.part(
    [
      at(box(HALF * 2 + 0.5, TOP - LOW + 0.9, 0.24, { paint: "cream", bare: "none" }, 0.08), 0, (TOP + LOW) / 2 + 0.05, 0),
      ...[-1, 1].map((s) => at(box(0.26, TOP + 1.2, 1.3, { bare: "all", grain: "y" }, 0.09), s * (HALF + 0.13), (TOP + 1.2) / 2, 0.35)),
      at(box(HALF * 2 + 0.9, 0.24, 1.35, { paint: "tomato", bare: "x" }, 0.09), 0, TOP + 1.05, 0.35),
      ...pins.map(([x, y]) => at(rod(PIN, 1.0), x, y, 0.1, Math.PI / 2)),
      ...pins.map(([x, y]) => at(ball(PIN * 1.7, "brass", 12), x, y, 1.1)),
      ...[-1.5, -0.5, 0.5, 1.5].map((k) => at(box(0.12, 1.05, 0.95, { bare: "all", grain: "y" }, 0.05), k * STEP, LOW - 0.02, 0.58)),
      ...[-1.6, 1.6].map((x) => at(turned([[0, 0], [0.8, 0], [0.8, 0.06], [0, 0.06]], { paint: x < 0 ? "cobalt" : "marigold" }, { seg: 40, ease: 0.02 }), x, x < 0 ? 5.6 : 4.4, 0.12, Math.PI / 2)),
    ],
    { x: cx, z: cz, h: 9, axis: "x" },
  );
  b.stick(cx - 3, TOP + 1.05, cz + 0.35, cx + 3, TOP + 1.05, cz + 0.35, 0.2, wall);
  for (const [x, y] of pins) b.stick(cx + x, y, cz + 0.1, cx + x, y, cz + 1.1, 0.1);
  b.stick(cx - 3, 5, cz - 0.9, cx + 3, 5, cz - 0.9, 1);

  /* the funnel the marble waits in */
  b.piece([turned([[0.5, 0], [0.56, 0], [0.6, 0.3], [1.22, 0.92], [1.3, 1.0], [1.18, 1.0], [0.52, 0.36]], { paint: "cobalt" }, { seg: 48 })], wall.body, 0, TOP + 1.05, 0.62);

  /* somebody, with a basket on their head */
  const folk: { part: Part; x: number }[] = [];
  const SHIRT: Paint[] = ["cobalt", "marigold", "jade", "pink"];
  [-2, -1, 1, 2].forEach((k, i) => {
    const x = cx + k * STEP;
    const part = b.part(
      [
        turned([[0, 0], [0.44, 0], [0.47, 0.1], [0.38, 0.62], [0.2, 0.86], [0, 0.9]], { paint: SHIRT[i], grain: "y" }, { seg: 32 }),
        at(ball(0.35, { bare: "all", grain: "y" }, 28), 0, 1.12, 0),
        ...[-0.12, 0.12].map((e) => at(ball(0.036, { paint: "navy" }, 8), e, 1.17, 0.335)),
        turned([[0.24, 1.42], [0.5, 1.46], [0.58, 1.95], [0.62, 2.0], [0.54, 2.02], [0.44, 1.56], [0, 1.52]], { bare: "all", grain: "x" }, { seg: 36 }),
        at(turned([[0.555, 0], [0.6, 0.02], [0.605, 0.12], [0.57, 0.12]], { paint: SHIRT[i] }, { seg: 36, ease: 0.01 }), 0, 1.78, 0),
      ],
      { x, z: face, h: 2.6, late: 0.06 + i * 0.03, tap: () => squash(part, 18) },
    );
    b.stick(x, 0.5, face, x, 1.5, face, 0.42, part);
    folk.push({ part, x });
  });

  /* the parts */
  const teeth = 10;
  const gear: [number, number][] = [];
  for (let i = 0; i < teeth; i++)
    for (const [k, r] of [[0, 0.36], [0.22, 0.36], [0.32, 0.47], [0.68, 0.47], [0.78, 0.36]]) {
      const a = ((i + k) / teeth) * Math.PI * 2;
      gear.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  const circ = (r: number, n = 24) => arcPts(0, 0, r, 0, Math.PI * 2, n).slice(0, -1);
  const face3 = (g: Geo) => at(g, 0, 0, 0, Math.PI / 2);
  const things: { name: string; geos: Geo[]; bin: number; slot: number }[] = [
    { name: "gear", bin: -2, slot: -2.25, geos: [sawn(gear, 0.34, { paint: "tomato", bare: (n) => Math.abs(n.z) < 0.4 }, { holes: [circ(0.13)], bevel: 0.03 })] },
    {
      name: "motor",
      bin: 2,
      slot: -1.3,
      geos: [
        face3(turned([[0, -0.32], [0.42, -0.32], [0.45, -0.24], [0.45, 0.22], [0.38, 0.3], [0, 0.3]], { paint: "navy" })),
        face3(turned([[0.44, -0.08], [0.465, -0.08], [0.465, 0.08], [0.44, 0.08]], { paint: "sky" })),
        face3(turned([[0, 0.2], [0.16, 0.2], [0.16, 0.36], [0.06, 0.38], [0.06, 0.6], [0, 0.6]], "brass", { seg: 20 })),
        ...[0, 1, 2].map((i) => at(ball(0.045, "brass", 8), Math.cos(i * 2.1) * 0.28, Math.sin(i * 2.1) * 0.28, 0.31)),
      ],
    },
    {
      name: "spool",
      bin: -1,
      slot: 1.3,
      geos: [
        face3(turned([[0.14, -0.3], [0.46, -0.3], [0.46, -0.2], [0.14, -0.2]], { paint: "pink" })),
        face3(turned([[0.14, 0.2], [0.46, 0.2], [0.46, 0.3], [0.14, 0.3]], { paint: "pink" })),
        face3(turned(Array.from({ length: 23 }, (_, i) => [i % 2 ? 0.4 : 0.36, -0.2 + i * 0.018] as [number, number]), { paint: "jade" }, { ease: 0 })),
        face3(turned([[0.14, -0.3], [0.18, -0.3], [0.18, 0.32], [0.14, 0.32]], { paint: "tomato" })),
      ],
    },
    {
      name: "drive platter",
      bin: 1,
      slot: 2.25,
      geos: [
        face3(turned([[0.13, -0.03], [0.46, -0.03], [0.46, 0.03], [0.13, 0.03]], "brass", { seg: 48, ease: 0.01 })),
        face3(turned([[0, -0.06], [0.17, -0.06], [0.17, 0.1], [0, 0.1]], { paint: "navy" })),
        at(sawn([[-0.05, 0], [0.05, 0], [0.025, 0.42], [-0.025, 0.42]], 0.05, { paint: "tomato" }, { bevel: 0.01 }), 0.3, -0.38, 0.09, 0, 0, 0.6),
        at(ball(0.07, "brass", 10), 0.3, -0.36, 0.1),
      ],
    },
  ];
  const rnd = seeded(11);
  /** grow: how much further to look with each try; 0 keeps it under the slot. */
  const find = (slot: number, r: number, bin?: number, grow = 0.03): Fall => {
    let f = fall(slot, r);
    for (let i = 0; i < 160 && (bin === undefined ? f.bin === 0 || Math.abs(f.bin) > 2 : f.bin !== bin); i++) f = fall(clamp(slot + (rnd() - 0.5) * (0.5 + i * grow), -2.4, 2.4), r);
    return f;
  };
  const SHELF = TOP + 1.05 + 0.12 + SIZE;
  const parts = things.map((t, i) => {
    const g = b.piece(t.geos, wall.body, t.slot, SHELF, 0.62);
    return { ...t, g, run: find(t.slot, SIZE, t.bin), go: 0, x: t.slot, hand: null as null | { f: Fall; t: number }, i };
  });
  const BASKET = 1.52 + SIZE * 0.92;

  const wide = screen(b, { shots: b.s.shots.resource, aspect: 1800 / 1260, w: 4.7, x: 4.75, z: 1, ry: -0.27, paint: "tomato", foot: "cobalt", lift: 1.7 });
  const d = drum(b, 0.7, 5.6, "tomato", "marigold");

  /* the marble */
  const fx = cx;
  const fy = TOP + 1.05 + 0.86 + R;
  const swirl = (a: number, r: number, o: Vector3) => o.set(fx + Math.cos(a) * r, fy - (0.72 - r) * 0.95, face + Math.sin(a) * r);
  const s0 = swirl(-0.8, 0.72, new Vector3());
  path.hop(s0.x, s0.y, s0.z, 2.4);
  const inn = b.now;
  path.knock("funnel");
  path.carry(3.3, (u, o) => void swirl(-0.8 + (u * 9 + u * u * 6) * 2.2, 0.72 * (1 - u ** 2.6) + 0.02, o), 1);
  const drop = b.now;
  const mine = find(0, R, 0, 0);
  const from = path.end.clone().sub(path.origin);
  path.carry(0.2, (u, o) => void o.set(from.x + (cx + mine.p[0] - from.x) * u, from.y + (TOP - from.y) * u * u, face), 0.3);
  const t1 = b.now;
  path.carry(mine.n / HZ, (u, o) => {
    const f = u * (mine.n - 1);
    const i = Math.min(Math.floor(f), mine.n - 2);
    const k = f - i;
    o.set(cx + mine.p[i * 3] + (mine.p[i * 3 + 3] - mine.p[i * 3]) * k, mine.p[i * 3 + 1] + (mine.p[i * 3 + 4] - mine.p[i * 3 + 1]) * k, face);
  }, 0.6);
  mine.hits.forEach((h) => path.knocks.push({ t: b.t0 + t1 + h, name: "pin", vel: 0.6, at: new Vector3() }));
  const e = path.end.clone().sub(path.origin);
  const way = line([e.x, 1.95, face], [cx + 0.1, 1.84, face + 0.8], [cx + 0.7, 1.62, face + 2.2], [cx + 1.5, 1.34 + R * 0.5, face + 3.6]);
  b.part([gutter(way, "cobalt", { n: 30 }), ...post(0.95, undefined, 0.15).map((g) => at(g, cx + 1.15, 0, face + 3)), ...post(1.15, undefined, 0.15).map((g) => at(g, cx + 0.05, 0, face + 0.3))], { h: 2.6, late: 0.08 });
  b.railing(way, 0.5, 0.12, 6);
  path.hop(e.x, 1.95, face, 0.01);
  path.knock("wood");
  path.roll(way, { v: 0.8, max: 4 });
  path.hop(0.7, d.top + R, 5.6, 0.7);
  const end = b.now;
  path.knock("drum");
  parts.forEach((p, i) => (p.go = inn + 0.25 + i * 0.75));

  let own = -1;
  let hands = false;
  let next = 0;
  const send = (i: number) => {
    const p = parts[i];
    if (p.hand && p.hand.t < 0.3) return;
    hands = true;
    p.hand = { f: find(p.slot, SIZE), t: -0.3 };
    b.say({ part: p.name });
    b.s.sound.knock(420, 0.6);
    b.s.stage.wake();
  };
  parts.forEach((p, i) => b.press(p.g, wall, () => send(i)));

  const place = (g: Group, f: Fall, t: number, slot: number) => {
    // off the shelf, down through the pins, into the basket
    if (t < 0) {
      g.position.set(slot, SHELF, 0.62);
      return -1;
    }
    if (t < 0.25) {
      const u = t / 0.25;
      g.position.set(slot + (f.p[0] - slot) * u, SHELF + (TOP - SHELF) * u * u, 0.62);
      return -1;
    }
    const x = (t - 0.25) * HZ;
    if (x < f.n - 1) {
      const i = Math.floor(x);
      const k = x - i;
      const q = (n: number) => f.p[i * 3 + n] + (f.p[i * 3 + 3 + n] - f.p[i * 3 + n]) * k;
      g.position.set(q(0), q(1), 0.62);
      g.rotation.z = q(2);
      return -1;
    }
    const s = (x - f.n + 1) / HZ;
    const y0 = f.p[f.n * 3 - 2];
    const x0 = f.p[f.n * 3 - 3];
    const bx = clamp(f.bin, -2, 2) * STEP;
    const down = Math.sqrt((y0 - BASKET) / 14);
    const u = clamp(s / down);
    g.position.set(x0 + (bx - x0) * u, s < down ? y0 + (BASKET - y0) * u * u : BASKET + Math.abs(Math.sin((s - down) * 13)) * 0.2 * Math.exp(-(s - down) * 7), 0.62);
    return s - down;
  };

  return {
    bench: b,
    best: drop + 0.1,
    play: [inn, t1 + mine.n / HZ],
    feed: [cx, 9.4, face],
    views: b.s.narrow
      ? [
          { t: inn, az: -17, el: 15, fit: ["machine"] },
          { t: inn + 2.4, az: -13, el: 14, fit: ["machine"] },
          { t: inn + 3.3, az: -16, el: 10, fit: ["screen"] },
          { t: t1 + mine.n / HZ, az: -14, el: 11, fit: ["screen"] },
        ]
      : [
          { t: inn, az: -17, el: 18 },
          { t: t1 + mine.n / HZ, az: -10, el: 18 },
        ],
    load: wide.load,
    act(name, v) {
      if (name === "part") {
        send(next % 4);
        next++;
      }
      if (name === "screen") wide.show(v ?? 0);
    },
    knock(n, v) {
      if (n === "pin") b.s.sound.knock(1300, v, 0.1);
      if (n === "funnel") b.s.sound.knock(280, 0.8);
      if (n === "wood") b.s.sound.knock(330, 0.7);
      if (n === "drum") d.poke();
    },
    update(t, dt) {
      let more = wide.step(dt);
      if (d.update(t - end, dt)) more = true;
      let got = 0;
      for (const p of parts) {
        if (p.hand) {
          const was = p.hand.t;
          p.hand.t += dt;
          const s = p.hand.t;
          if (s < 3.4) more = true;
          if (s < 0) {
            p.g.position.set(p.slot, SHELF, 0.62);
            p.g.scale.setScalar(clamp(1 - Math.abs(s + 0.15) * -2, 0.4, 1));
            p.g.rotation.z = 0;
          } else {
            p.g.scale.setScalar(1);
            const f = p.hand.f;
            const land = 0.25 + f.n / HZ + 0.2;
            place(p.g, f, s, p.slot);
            for (const h of f.hits) if (was < h + 0.25 && s >= h + 0.25) b.s.sound.knock(1300, 0.6, 0.1);
            if (was < land && s >= land) {
              const k = [-2, -1, 1, 2].indexOf(f.bin);
              if (k >= 0) squash(folk[k].part, -18);
              b.s.sound.knock(220, 0.9);
              wide.show(3);
            }
          }
        } else {
          p.g.rotation.z = 0;
          p.g.scale.setScalar(1);
          const s = place(p.g, p.run, t - p.go, p.slot);
          if (s >= 0) got++;
          const k = [-2, -1, 1, 2].indexOf(p.bin);
          const dipd = s > 0 && s < 0.6 ? -Math.sin(s * 16) * Math.exp(-s * 7) * 0.09 : 0;
          if (k >= 0) folk[k].part.body.scale.set(1 - dipd * 0.5, 1 + dipd, 1 - dipd * 0.5);
        }
      }
      const want = t < parts[1].go ? 0 : got < 1 ? 1 : got < 3 ? 2 : 3;
      if (!hands && want !== own) {
        own = want;
        wide.show(want);
      }
      return more;
    },
    reset() {
      hands = false;
      own = -1;
      parts.forEach((p) => (p.hand = null));
      b.say({ part: "" });
    },
    dispose: () => wide.dispose(),
  };
}

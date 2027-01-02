import { BufferAttribute, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import { clamp, easeInOut, Spring } from "../../../../_worlds/kit/motion";
import { drawn } from "../../../../_worlds/kit/textures";
import { bus } from "../../_lib/bus";
import { LOOKS, PAINT, type Paint } from "../../_lib/look";
import type { Bench, Machine } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { at, box, gutter, sawn } from "../shapes";
import { line } from "../path";

/* His takes, on a sign made of three-sided slats, as roadside signs once
 * were. The marble rolls along the top and each slat turns as it goes by, so
 * one take changes into the next. Word for word. */

const SLATS = 9;
const SIDE = 0.98;
const W = SLATS * SIDE;
const H = 5.5;
const IN = SIDE / (2 * Math.sqrt(3));
const Y = 4.05;
const SKINS: [Paint, string][] = [
  ["cream", PAINT.navy],
  ["marigold", PAINT.navy],
  ["sky", PAINT.navy],
  ["pink", LOOKS.sidewalk.ink],
  ["cream", "#B71D2B"],
];

export function sign(b: Bench): Machine {
  const { path } = b;
  const takes = bus.takes;
  const n = takes.length;

  const frame = b.part(
    [
      ...[-1, 1].map((s) => at(box(0.42, H + 1.6, 1.5, { bare: "all", grain: "y" }, 0.14), s * (W / 2 + 0.3), Y - 0.3, 0)),
      at(box(W + 1.2, 0.42, 1.5, { paint: "cobalt", bare: "x" }, 0.14), 0, Y - H / 2 - 0.3, 0),
      at(box(W + 1.2, 0.36, 1.5, { paint: "cobalt", bare: "x" }, 0.12), 0, Y + H / 2 + 0.26, 0),
      at(box(W + 0.4, H + 0.3, 0.08, { bare: "all" }, 0.02), 0, Y, -0.69),
      ...[-1, 1].flatMap((s) => [at(box(0.9, 0.3, 2.9, { paint: "marigold", bare: "z" }, 0.12), s * (W / 2 + 0.3), 0.15, 0)]),
    ],
    { z: 0, h: 9, axis: "x" },
  );
  b.stick(-W / 2, Y + H / 2 + 0.2, 0, W / 2, Y + H / 2 + 0.2, 0, 0.4, frame);
  b.stick(-W / 2, Y, 0, W / 2, Y, 0, 0.7, frame);

  // the words, as large as will fit
  const pics = takes.map((text, i) =>
    drawn(b.s.stage, 1024, Math.round((1024 * H) / W), (g, w, h) => {
      const [paint, ink] = SKINS[i % SKINS.length];
      g.fillStyle = PAINT[paint];
      g.fillRect(0, 0, w, h);
      g.fillStyle = ink;
      g.textBaseline = "alphabetic";
      const M = 46;
      let size = 190;
      let rows: string[] = [];
      for (; size > 40; size -= 2) {
        g.font = `700 ${size}px ${b.s.font}`;
        g.letterSpacing = `${-size * 0.02}px`;
        rows = [];
        let row = "";
        for (const word of text.split(" ")) {
          const next = row ? `${row} ${word}` : word;
          if (g.measureText(next).width > w - M * 2 && row) {
            rows.push(row);
            row = word;
          } else row = next;
        }
        rows.push(row);
        if (rows.length * size * 1.0 < h - M * 1.7 && rows.every((r) => g.measureText(r).width <= w - M * 2)) break;
      }
      // spread to the board's height, and in the middle of it
      const lead = Math.min(size * 1.2, rows.length > 1 ? (h - M * 2 - size * 0.8) / (rows.length - 1) : size);
      const first = (h - lead * (rows.length - 1) - size * 0.72) / 2 + size * 0.72;
      rows.forEach((r, k) => g.fillText(r, M, first + k * lead));
    }),
  );
  const mats = [0, 1, 2].map((i) => new MeshStandardMaterial({ map: pics[Math.min(i, n - 1)].texture, roughness: 0.42, envMapIntensity: 0.55 }));
  const on = [0, Math.min(1, n - 1), Math.min(2, n - 1)];

  const slats = Array.from({ length: SLATS }, (_, i) => {
    const g = new Group();
    g.position.set((i - (SLATS - 1) / 2) * SIDE, Y, 0);
    const r = IN * 2 - 0.05;
    const tri = [0, 1, 2].map((k) => {
      const a = Math.PI / 2 + (k * Math.PI * 2) / 3;
      return [Math.cos(a) * r, Math.sin(a) * r] as [number, number];
    });
    b.fit([at(sawn(tri, H - 0.06, { bare: "all", grain: "z" }, { bevel: 0.02 }), 0, 0, 0, -Math.PI / 2)], g);
    for (let k = 0; k < 3; k++) {
      const p = new PlaneGeometry(SIDE - 0.012, H - 0.12);
      const uv = p.attributes.uv as BufferAttribute;
      for (let q = 0; q < uv.count; q++) uv.setX(q, (i + 0.006 + uv.getX(q) * 0.988) / SLATS);
      p.translate(0, 0, IN + 0.004);
      p.rotateY((k * Math.PI * 2) / 3);
      const m = new Mesh(p, mats[k]);
      m.receiveShadow = true;
      g.add(m);
    }
    frame.body.add(g);
    return g;
  });
  b.press(frame.body, frame, () => turn(1));

  // a rail along the top that tips the other way for the next one
  const RY = Y + H / 2 + 1.35;
  const seesaw = b.piece([gutter(line([-W / 2 - 0.3, 0, 0], [0, -0.001, 0], [W / 2 + 0.3, 0, 0]), "marigold", { n: 8 }), at(sawn([[-0.6, -1.0], [0.6, -1.0], [0.14, -0.62], [-0.14, -0.62]], 0.9, { paint: "tomato" }, { bevel: 0.05 }), 0, 0, 0)], frame.body, 0, RY, 0);
  const TIP = 0.055;
  const EDGE = W / 2 - 0.05;

  const d = drum(b, 0.4, 5.9, "marigold", "cobalt");
  path.hop(-EDGE, RY - TIP * EDGE + 0.02, 0, 2);
  path.knock("wood");
  const first = b.now;
  path.rest(1.3);
  const goes: number[] = [];
  const beats = [first + 0.5];
  const CROSS = 1.7;
  const lean = (t: number) => {
    let a = TIP;
    goes.forEach((g, i) => {
      a -= (i % 2 ? -2 : 2) * TIP * easeInOut(clamp((t - g + 0.2) / 0.5));
    });
    return a;
  };
  for (let i = 1; i < n; i++) {
    const g = b.now;
    goes.push(g);
    const s = i % 2 ? 1 : -1;
    path.carry(CROSS, (u, o) => {
      const e = u * u * (1.6 - 0.6 * u);
      const x = s * (-EDGE + 2 * EDGE * e);
      o.set(x, RY + lean(g + u * CROSS) * x + 0.02, 0);
    }, 1);
    path.rest(1.6);
    beats.push(g + CROSS + 0.7);
  }
  path.hop(0.4, d.top + R, 5.9, 1.2);
  const end = b.now;
  path.knock("drum");

  const which = (k: number) => ((k % n) + n) % n;
  let hand: number | null = null;
  const mine = Array.from({ length: SLATS }, () => new Spring(0, 1.5, 0.62));
  let now = 0;
  const current = () => (hand === null ? goes.filter((g) => now > g + CROSS / 2).length : hand);
  let wait = 0;
  const turn = (by: number) => {
    const c = current();
    if (hand === null) mine.forEach((m) => m.set(c));
    hand = c + by; // counts on past the last one, so it always turns the same way
    wait = 0;
    b.say({ take: which(hand) });
    b.s.sound.puff(900, 0.4, 0.12);
    b.s.stage.wake();
  };
  const face = (r: number) => {
    // which take each of the three sides shows near r
    const base = Math.floor(r + 1e-4);
    for (const k of [base - 1, base, base + 1]) {
      const t = which(k);
      const side = ((k % 3) + 3) % 3;
      if (on[side] !== t) {
        on[side] = t;
        mats[side].map = pics[t].texture;
      }
    }
  };

  return {
    bench: b,
    best: first + 0.6,
    play: [first, end - 1.4],
    beats,
    feed: [-3.6, 9, 0],
    views: b.s.narrow
      ? [
          { t: first, az: -9, el: 11, fit: ["machine"] },
          { t: end - 1.2, az: 7, el: 12, fit: ["machine"] },
        ]
      : [
          { t: first, az: -18, el: 15 },
          { t: end - 1.2, az: 6, el: 15 },
        ],
    act(name, v) {
      if (name === "turn") turn(v ?? 1);
    },
    knock(name) {
      if (name === "wood") b.s.sound.knock(330, 0.8);
      if (name === "drum") d.poke();
    },
    update(t, dt) {
      now = t;
      let more = d.update(t - end, dt);
      seesaw.rotation.z = lean(t);
      slats.forEach((g, i) => {
        let r = 0;
        if (hand === null) {
          goes.forEach((go, k) => {
            const x = (k % 2 ? SLATS - 1 - i : i) / (SLATS - 1);
            // when the marble is over this slat: its own easing, undone
            const over = go + CROSS * Math.sqrt(clamp(x * 0.8 + 0.02)) * 0.95;
            r += easeInOut(clamp((t - over) / 0.55));
          });
        } else {
          mine[i].to = hand;
          if (wait > i * 0.045) {
            if (mine[i].step(dt)) more = true;
          } else more = true;
          r = mine[i].x;
        }
        g.rotation.y = -(r * Math.PI * 2) / 3;
      });
      wait += dt;
      face(hand === null ? goes.filter((g) => t > g - 0.05).length - (goes.some((g) => t > g - 0.05 && t < g + CROSS + 0.7) ? 1 : 0) : Math.min(hand, Math.round(mine[4].x)));
      b.say({ take: which(current()) });
      return more;
    },
    reset() {
      hand = null;
    },
    dispose: () => pics.forEach((p) => p.texture.dispose()),
  };
}

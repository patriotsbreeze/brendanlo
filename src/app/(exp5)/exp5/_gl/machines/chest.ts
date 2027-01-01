import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from "three";
import { clamp, Spring } from "../../../../_worlds/kit/motion";
import { nudge, settle, type Bench, type Machine } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { screen } from "../screen";
import { arcPts, at, ball, box, post, roundRect, sawn, turned } from "../shapes";

/* HealthAR: a wooden person lying down, with a felt button on a spring where
 * the hands go. The marble lands on it 110 times a minute and the ring of
 * lamps keeps the count. Press it yourself and it says how fast you are. */

const BPM = 110;
const BEAT = 60 / BPM;
const BEATS = 13;
const LAMPS = 12;

export function chest(b: Bench): Machine {
  const { path } = b;
  const cx = -1.1;
  const top = 2.32;

  // the face, painted round the ball of the head: eyes shut, a nose, two cheeks
  const face = () => {
    const spot = (up: number, side: number, r: number) => {
      const p = new Vector3(Math.sin(up), Math.cos(up), 0).applyAxisAngle(new Vector3(1, 0, 0), side);
      return p.multiplyScalar(r).add(new Vector3(-2.75, 1.2, 0));
    };
    const dab = (up: number, side: number, r: number, paint: "navy" | "pink" | "tomato", flat = 0.25) => {
      const g = ball(r, { paint }, 16);
      const p = spot(up, side, 0.92);
      const out = p.clone().sub(new Vector3(-2.75, 1.2, 0)).normalize();
      g.g.scale(1, flat, 1);
      g.g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), out));
      return at(g, p.x, p.y, p.z);
    };
    // turned a little to the front, so that you can see it
    const T = 0.5;
    return [
      ...[-0.36, 0.36].flatMap((e) => Array.from({ length: 9 }, (_, i) => dab(0.3 + 0.075 * Math.sin((i / 8) * Math.PI), T + e + (i / 8 - 0.5) * 0.3, 0.036, "navy", 0.6))),
      dab(0.52, T, 0.13, "tomato", 0.8),
      ...[-0.52, 0.52].map((e) => dab(0.66, T + e, 0.17, "pink", 0.15)),
      ...Array.from({ length: 9 }, (_, i) => dab(0.82 + 0.06 * Math.sin((i / 8) * Math.PI), T + (i / 8 - 0.5) * 0.4, 0.032, "navy", 0.6)),
    ];
  };

  // a mat, and somebody on it
  const doll = b.part(
    [
      at(sawn(roundRect(8.6, 4.1, 0.5), 0.3, { paint: "cream", bare: "none" }, { bevel: 0.1 }), 0, 0.16, 0, -Math.PI / 2),
      at(box(0.5, 0.05, 4.02, { paint: "cobalt" }, 0.02), 3.4, 0.31, 0),
      at(box(0.5, 0.05, 4.02, { paint: "cobalt" }, 0.02), -3.9, 0.31, 0),
      // head, hair, and eyes shut
      at(ball(0.92, { bare: "all", grain: "x" }, 36), -2.75, 1.2, 0),
      at(turned([[0, 0.97], [0.5, 0.84], [0.8, 0.54], [0.96, 0.06], [0.9, 0.0], [0.7, 0.02]].reverse() as [number, number][], { paint: "navy" }, { seg: 36 }), -2.78, 1.2, 0, 0, 0, Math.PI / 2 + 0.12),
      ...face(),
      // body, arms, legs
      at(box(3.2, 1.5, 2.3, { paint: "cobalt" }, 0.58, 7), 0.05, 1.08, 0),
      ...[-1.5, 1.5].flatMap((z) => [
        at(turned([[0, 0], [0.34, 0.06], [0.42, 0.34], [0.36, 1.5], [0, 1.5]], { paint: "cobalt", grain: "y" }), -1.2, 0.74, z, 0, 0, -Math.PI / 2),
        at(turned([[0, 0], [0.27, 0], [0.27, 0.9], [0.32, 1.1], [0.2, 1.36], [0, 1.4]], { bare: "all", grain: "y" }), 0.3, 0.7, z, 0, 0, -Math.PI / 2),
      ]),
      ...[-0.56, 0.56].flatMap((z) => [
        at(turned([[0, 0], [0.48, 0], [0.42, 1.7], [0, 1.7]], { paint: "marigold", grain: "y" }), 1.55, 0.82, z, 0, 0, -Math.PI / 2),
        at(box(0.5, 0.92, 0.62, { bare: "all" }, 0.2, 5), 3.35, 0.9, z),
      ]),
      // the brass seat the button works in
      at(turned([[0.88, -0.1], [1.06, -0.1], [1.06, 0.06], [0.98, 0.12], [0.88, 0.06]], "brass", { seg: 48 }), 0.05, 1.84, 0),
    ],
    { x: cx, z: 0.7, h: 3, tap: () => press() },
  );
  b.stick(cx - 1, 1.1, 0.7, cx + 1, 1.1, 0.7, 0.85, doll);
  b.stick(cx - 2.75, 1.2, 0.7, cx - 2.75, 1.2, 0.7, 0.92, doll);
  const button = b.piece(
    [
      turned([[0, -0.5], [0.8, -0.5], [0.8, 0.1], [0.7, 0.2], [0, 0.24]], { paint: "cream", felt: true }, { seg: 44, ease: 0.1 }),
      // a heart cut from red felt
      at(
        sawn(
          [...arcPts(-0.17, 0.12, 0.2, Math.PI * 1.1, 0.15, 12), ...arcPts(0.17, 0.12, 0.2, Math.PI - 0.15, -0.1 * Math.PI, 12), [0, -0.34]],
          0.06,
          { paint: "tomato", felt: true },
          { bevel: 0.015 },
        ),
        0,
        0.25,
        0,
        -Math.PI / 2,
      ),
    ],
    doll.body,
    0.05,
    2.06,
    0,
  );
  b.press(button, doll, () => press());

  // the ring, stood up behind
  const RY = 4.35;
  const RZ = -1.25;
  const hoop = b.part(
    [
      at(sawn(arcPts(0, 0, 2.75, 0, Math.PI * 2, 72).slice(0, -1), 0.5, { paint: "cream", bare: (n) => Math.abs(n.z) < 0.3 }, { holes: [arcPts(0, 0, 2.02, 0, Math.PI * 2, 60).slice(0, -1)], bevel: 0.09 }), 0, RY, 0),
      ...[-1.5, 1.5].flatMap((x) => post(2.2, "marigold", 0.2).map((g) => at(g, x, 0, 0))),
    ],
    { x: cx, z: RZ, h: 7.6, late: 0.04, axis: "x" },
  );
  for (let i = 0; i < 16; i++) {
    const p = (k: number) => [cx + Math.cos((k / 16) * Math.PI * 2) * 2.4, RY + Math.sin((k / 16) * Math.PI * 2) * 2.4] as const;
    const [ax, ay] = p(i);
    const [ex, ey] = p(i + 1);
    b.stick(ax, ay, RZ, ex, ey, RZ, 0.36, hoop);
  }
  const lamps = new InstancedMesh(new SphereGeometry(0.2, 20, 14), new MeshStandardMaterial({ roughness: 0.25 }), LAMPS);
  const m = new Matrix4();
  for (let i = 0; i < LAMPS; i++) {
    const a = Math.PI / 2 - (i / LAMPS) * Math.PI * 2;
    lamps.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 2.385, RY + Math.sin(a) * 2.385, 0.27));
    lamps.setColorAt(i, new Color("#fff"));
  }
  hoop.body.add(lamps);
  const off = new Color("#8E2114");
  const lit = new Color(2.6, 1.7, 0.35);
  const c = new Color();

  const phone = screen(b, { shots: b.s.shots.healthar, aspect: 471 / 1024, w: 2.95, x: 4.7, z: 0.5, ry: -0.3, paint: "marigold", foot: "cobalt" });
  const d = drum(b, 0.9, 5.7, "cobalt", "jade");

  // through the ring, onto the chest, and there it stays for a while
  const bx = cx + 0.05;
  const bz = 0.7;
  const rest = top + R;
  path.hop(bx, rest, bz, 4.4);
  const first = b.now;
  path.knock("press");
  const SIT = 0.09;
  const air = BEAT - SIT;
  const high = (22 * air * air) / 8;
  for (let i = 0; i < BEATS; i++) {
    path.carry(SIT, (u, o) => void o.set(bx, rest - 0.3 * Math.sin(u * Math.PI), bz));
    if (i === BEATS - 1) break;
    path.carry(air, (u, o) => void o.set(bx, rest + 4 * high * u * (1 - u), bz), 0.3);
    path.knock("press");
  }
  path.hop(0.9, d.top + R, 5.7, 1.4);
  const end = b.now;
  path.knock("drum");
  const over = first + (BEATS - 1) * BEAT;

  const pushed = new Spring(0, 5.5, 0.55);
  const taps: number[] = [];
  let hands = false;
  let count = 0;
  let since = 9;
  let own = -1;
  const press = () => {
    hands = true;
    count++;
    since = 0;
    pushed.v = 24;
    nudge(doll, 2);
    b.s.sound.knock(82, 1, 0.2);
    const t = performance.now();
    if (taps.length && t - taps[taps.length - 1] > 1800) taps.length = 0;
    taps.push(t);
    if (taps.length > 7) taps.shift();
    const rate = taps.length > 2 ? Math.round((60000 * (taps.length - 1)) / (t - taps[0])) : 0;
    phone.show(2);
    b.say({ rate });
    b.s.stage.wake();
  };

  return {
    bench: b,
    best: first + BEAT * 5.04,
    play: [first - 0.25, over - 0.2],
    feed: [cx, 8, 0.7],
    views: b.s.narrow
      ? [
          { t: first, az: -15, el: 26, fit: ["machine"] },
          { t: first + 2.8, az: -10, el: 24, fit: ["machine"] },
          { t: first + 4.2, az: -17, el: 11, fit: ["screen"] },
          { t: over, az: -16, el: 12, fit: ["screen"] },
        ]
      : [
          { t: first, az: -17, el: 26 },
          { t: over, az: -10, el: 24 },
        ],
    load: phone.load,
    act(name, v) {
      if (name === "press") press();
      if (name === "screen") phone.show(v ?? 0);
    },
    knock(n) {
      if (n === "press") b.s.sound.knock(82, 0.8, 0.2);
      if (n === "drum") d.poke();
    },
    beat(t) {
      const s = since < BEAT * 1.5 ? since / (BEAT * 1.5) : t > first && t < over + 0.5 ? ((t - first) % BEAT) / BEAT : -1;
      return s < 0 ? null : { x: cx, z: 0.7, r: 3.2 + s * 5.5, fade: clamp(0.35 + s * 0.65) };
    },
    update(t, dt) {
      let more = phone.step(dt);
      if (d.update(t - end, dt)) more = true;
      if (pushed.step(dt)) more = true;
      if (since < 2) {
        since += dt;
        more = true;
      }
      const s = t - first;
      const n = Math.floor(s / BEAT);
      const u = s - n * BEAT;
      const script = s >= 0 && n < BEATS ? (u < SIT ? Math.sin((u / SIT) * Math.PI) : -0.25 * Math.sin((u - SIT) * 26) * Math.exp(-(u - SIT) * 9)) : 0;
      const deep = 0.3 * script + clamp(pushed.x, -0.2, 1) * 0.36;
      button.position.y = 2.06 - deep;
      button.scale.set(1 + deep * 0.12, 1 - deep * 0.25, 1 + deep * 0.12);
      const lamp = hands ? count : Math.min(BEATS, n + 1);
      const glow = hands ? Math.exp(-since * 4) : s >= 0 && n < BEATS ? Math.exp(-u * 4.5) : 0;
      for (let i = 0; i < LAMPS; i++) {
        const mine = lamp > 0 && (lamp - 1) % LAMPS === i;
        const past = lamp > 0 && i <= (lamp - 1) % LAMPS;
        lamps.setColorAt(i, c.copy(off).lerp(lit, mine ? 0.35 + 0.65 * glow : past ? 0.28 + 0.2 * glow : glow * 0.12));
      }
      lamps.instanceColor!.needsUpdate = true;
      hoop.body.scale.setScalar(1 + glow * 0.012 * settle(1));
      const want = t < first ? 0 : n < 3 ? 1 : 2;
      if (!hands && want !== own) {
        own = want;
        phone.show(want);
      }
      return more;
    },
    nudgeMarble(t, p) {
      if (t > first && t < over + 0.1 && pushed.x > 0.02) p.y -= pushed.x * 0.3 * clamp(1 - (p.y - rest) * 2);
    },
    reset() {
      hands = false;
      count = 0;
      own = -1;
      taps.length = 0;
      b.say({ rate: 0 });
    },
    dispose: () => {
      phone.dispose();
      lamps.dispose();
    },
  };
}

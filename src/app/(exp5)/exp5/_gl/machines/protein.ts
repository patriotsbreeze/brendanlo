import { CatmullRomCurve3, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from "three";
import { clamp, easeInOut, Spring } from "../../../../_worlds/kit/motion";
import { drawn } from "../../../../_worlds/kit/textures";
import { PAINT, type Paint } from "../../_lib/look";
import { nudge, settle, type Bench, type Machine } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { line } from "../path";
import { all, arcPts, at, ball, box, post, rails, rod, sawn, turned, wire, type Geo } from "../shapes";

/* PROTEUS: a protein as a string of wooden beads, wound into helices the way
 * they are drawn. The marble is the drug, held in the pocket at the top. A
 * phosphate tag swings in beside it and the grip lets go; the dial on the
 * plinth says how tight it is. */

export function protein(b: Bench): Machine {
  const { path } = b;
  const X = -0.9;
  const Z = -0.2;
  const BEAD = 0.345;

  const coil = (from: Vector3, to: Vector3, turns: number, r: number, phase: number) => {
    const ax = to.clone().sub(from);
    const u = new Vector3(0.31, 0.2, 1).cross(ax).normalize();
    const v = new Vector3().crossVectors(ax, u).normalize();
    return Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      const a = phase + t * turns * Math.PI * 2;
      return from.clone().addScaledVector(ax, t).addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r);
    });
  };
  /** Beads threaded on a line, with the brass they are threaded on. */
  const thread = (pts: Vector3[], paint: (i: number) => Paint, gap = 0.71): Geo[] => {
    const c = new CatmullRomCurve3(pts, false, "centripetal");
    c.arcLengthDivisions = 400;
    const n = Math.max(2, Math.round(c.getLength() / gap));
    const out: Geo[] = [wire(c, 0.07, Math.min(160, n * 6))];
    const p = new Vector3();
    for (let i = 0; i <= n; i++) {
      c.getPointAt(i / n, p);
      // one in six was never painted
      out.push(at(ball(BEAD, i % 6 === 4 ? { bare: "all" } : { paint: paint(i) }, 22), p.x, p.y, p.z));
    }
    return out;
  };

  const base = b.part(
    [
      at(turned([[0, 0], [3.1, 0], [3.2, 0.12], [3.2, 0.42], [3.05, 0.56], [0, 0.56]], { paint: "cobalt", bare: (n) => n.y < -0.9 }, { seg: 64, ease: 0.1 }), 0, 0, 0),
      ...[[-1.4, 0.2], [1.4, 0.2], [0, -1.2]].map(([x, z]) => at(rod(0.11, 1.5), x, 0.5, z)),
      ...thread(coil(new Vector3(-2, 2.0, -0.9), new Vector3(2, 2.0, -0.9), 4, 0.68, 0), () => "cream"),
      ...thread([new Vector3(-2, 2.6, -0.9), new Vector3(-2.5, 1.9, 0.1), new Vector3(-1.6, 1.55, 0.7), new Vector3(-0.8, 1.9, 0.35), new Vector3(0, 1.75, 0.0), new Vector3(0.9, 1.9, 0.3), new Vector3(1.7, 1.55, 0.7), new Vector3(2.5, 1.9, 0.1)], (i) => (i % 3 ? "pink" : "navy")),
    ],
    { x: X, z: Z, h: 7, tap: () => nudge(base, 10) },
  );
  b.stick(X - 2, 2, Z - 0.9, X + 2, 2, Z - 0.9, 0.85, base);
  b.stick(X - 2, 0.1, Z, X + 2, 0.1, Z, 0.5);

  // two arms of the fold, each hinged low down, with the pocket between them
  const PY = 5.05;
  const HINGE = 2.2;
  const jaw = (s: 1 | -1, paint: Paint) => {
    const g = b.piece(
      [
        ...thread(coil(new Vector3(s * 1.72, 0.1, 0), new Vector3(s * 1.66, 3.9, 0.1), 4, 0.72, s > 0 ? 0.4 : 2.2), () => paint),
        ...thread(
          [new Vector3(s * 1.5, 4.0, 0.6), new Vector3(s * 1.2, 4.7, 0.3), new Vector3(s * 0.75, 4.55, -0.45), new Vector3(s * 0.7, 3.75, -0.9), new Vector3(s * 0.95, 3.0, -0.95), new Vector3(s * 1.5, 2.6, -1.0)],
          (i) => (i % 2 ? "cream" : "navy"),
        ),
        // three felt fingers that hold the marble
        ...[[0.3, 0.3], [-0.34, 0.26], [0.02, -0.42]].flatMap(([y, z]) => {
          const tip = new Vector3(s * 0.46, y, z).setLength(R + 0.13).add(new Vector3(0, PY - HINGE, 0.3));
          return [at(ball(0.17, { paint: "pink", felt: true }, 16), tip.x, tip.y, tip.z), wire([tip, new Vector3(s * 0.82, tip.y + y * 0.3, tip.z), new Vector3(s * 1.3, PY - HINGE + y * 1.6, 0.25)], 0.055, 10)];
        }),
      ],
      base.body,
      0,
      HINGE,
      0,
    );
    b.press(g, base, () => tag());
    return g;
  };
  const left = jaw(-1, "tomato");
  const right = jaw(1, "sky");
  b.stick(X - 1.5, 2.4, Z, X - 1.45, 6.4, Z, 0.95, base);
  b.stick(X + 1.5, 2.4, Z, X + 1.45, 6.4, Z, 0.95, base);

  // the tag: one phosphorus, four oxygens, on a swinging arm
  const px = 4.35;
  const pz = 0.9;
  const pole = b.part([...post(6.6, "cobalt", 0.2)], { x: px, z: pz, h: 7.4, late: 0.08, axis: "x", tap: () => tag() });
  const ARM = 2.75;
  const o4: [number, number, number][] = [[0, 0.62, 0], [0.56, -0.24, 0.16], [-0.42, -0.24, 0.42], [-0.12, -0.24, -0.58]];
  const arm = b.piece(
    [
      at(turned([[0.2, -0.22], [0.34, -0.22], [0.34, 0.22], [0.2, 0.22]], "brass", { seg: 28 }), 0, 0, 0),
      at(rod(0.075, ARM), 0, 0, 0, 0, 0, Math.PI / 2),
      ...all([at(ball(0.44, { paint: "marigold" }, 28), 0, 0, 0), ...o4.map(([x, y, z]) => at(ball(0.29, { paint: "tomato" }, 20), x, y, z)), ...o4.map(([x, y, z]) => wire([new Vector3(0, 0, 0), new Vector3(x, y, z)], 0.09, 4))], -ARM, 0, 0),
    ],
    pole.body,
    0,
    PY + 0.35,
    0,
  );
  b.press(arm, pole, () => tag());

  // how tight it holds
  // cut to a half circle by its own clear corners
  const dialPic = drawn(b.s.stage, 512, 288, (g, w, h) => {
    g.beginPath();
    g.arc(w / 2, h - 34, 252, Math.PI, Math.PI * 2);
    g.rect(w / 2 - 252, h - 34, 504, 34);
    g.clip();
    g.fillStyle = PAINT.cream;
    g.fillRect(0, 0, w, h);
    g.lineWidth = 34;
    for (const [c, a, e] of [[PAINT.cobalt, 1, 1.46], [PAINT.tomato, 1.54, 2]] as const) {
      g.strokeStyle = c;
      g.beginPath();
      g.arc(w / 2, h - 34, 205, Math.PI * a, Math.PI * e);
      g.stroke();
    }
    g.font = `700 46px ${b.s.font}`;
    g.fillStyle = PAINT.navy;
    g.textAlign = "center";
    g.fillText("tight", w * 0.3, h - 40);
    g.fillText("loose", w * 0.7, h - 40);
  });
  const RW = 1.55;
  const gauge = b.part(
    [
      at(sawn([...arcPts(0, 0, RW, 0, Math.PI, 32), [-RW, -0.3], [RW, -0.3]], 0.3, { paint: "marigold", bare: (n) => Math.abs(n.z) < 0.3 }, { bevel: 0.06 }), 0, 0.7, 0),
      at(box(2.4, 0.4, 0.9, { bare: "all" }, 0.1), 0, 0.2, 0),
    ],
    { x: -4.3, z: 2.9, ry: 0.24, h: 2.8, late: 0.1, axis: "x" },
  );
  const paper = new Mesh(new PlaneGeometry(2.7, 1.52), new MeshStandardMaterial({ map: dialPic.texture, roughness: 0.6, alphaTest: 0.5 }));
  paper.position.set(0, 1.28, 0.16);
  gauge.body.add(paper);
  const hand = b.piece([sawn([[-0.06, 0], [0.06, 0], [0.02, 1.02], [-0.02, 1.02]], 0.05, { paint: "navy" }, { bevel: 0.01 }), at(ball(0.13, "brass", 14), 0, 0, 0.02)], gauge.body, 0, 0.72, 0.22);

  // the way out, once it is let go
  const out = line([X, 2.98, Z + 0.55], [X + 0.1, 2.72, Z + 1.7], [X + 0.6, 2.3, Z + 2.9], [X + 1.5, 1.95, Z + 3.8], [X + 2.3, 1.72, Z + 4.2]);
  b.part([...rails(out, { ties: 4, paint: "cream" }), ...post(1.35, "cobalt", 0.14).map((g) => at(g, X + 2.0, 0, Z + 4.05)), ...post(1.85, "cobalt", 0.14).map((g) => at(g, X + 0.45, 0, Z + 2.65))], { h: 3.4, late: 0.1 });
  b.railing(out, 0.3, 0.36, 8);
  const d = drum(b, 3.2, 5.6, "cobalt", "jade");

  path.hop(X, PY, Z + 0.3, 3.2);
  const held = b.now;
  path.knock("pocket");
  path.rest(3.4);
  const IN = held + 1.7;
  const loose = held + 2.75;
  path.hop(X, 2.98, Z + 0.55, 0.02);
  path.knock("rail");
  path.roll(out, { v: 1.2, max: 4.5 });
  path.hop(3.2, d.top + R, 5.6, 0.8);
  const end = b.now;
  path.knock("drum");

  let own: boolean | null = null;
  let now = 0;
  const swing = new Spring(1, 1.15, 0.72);
  const open = new Spring(0, 1.9, 0.42);
  let fell = 0;
  const lying = new Vector3(X, 2.98, Z + 0.55).add(path.origin);
  const tagged = () => (own === null ? now > IN + 0.5 : own);
  const tag = () => {
    if (own === null) {
      swing.x = 1 - easeInOut(clamp((now - IN) / 0.9));
      open.x = settle(now - loose + 0.35, 5, 9);
    }
    own = !tagged();
    b.s.sound.knock(own ? 560 : 420, 0.8);
    b.s.stage.wake();
  };

  return {
    bench: b,
    best: held + 1,
    play: [held - 0.1, loose + 0.1],
    feed: [X, 8, Z + 0.3],
    views: b.s.narrow
      ? [
          { t: held, az: -15, el: 20, fit: ["machine"] },
          { t: loose + 0.2, az: -8, el: 19, fit: ["machine"] },
        ]
      : [
          { t: held, az: -18, el: 21 },
          { t: loose, az: -8, el: 20 },
        ],
    act: (n) => n === "tag" && tag(),
    knock(n) {
      if (n === "pocket") b.s.sound.knock(360, 0.9);
      if (n === "rail") b.s.sound.knock(1400, 0.6, 0.2);
      if (n === "drum") d.poke();
    },
    update(t, dt) {
      now = t;
      let more = d.update(t - end, dt);
      let s: number;
      let o: number;
      if (own === null) {
        s = 1 - easeInOut(clamp((t - IN) / 0.9));
        const dock = t - IN - 0.9;
        s += dock > 0 ? 0.05 * Math.sin(dock * 14) * Math.exp(-dock * 5) : 0;
        // pushed apart as it lands, then a firm hold, then let go
        const land = t - held;
        o = (land > 0 ? 0.45 * Math.sin(land * 15) * Math.exp(-land * 5) : 0) + settle(t - loose + 0.35, 5, 9);
      } else {
        swing.to = own ? 0 : 1;
        if (swing.step(dt)) more = true;
        open.to = own && swing.x < 0.12 ? 1 : own ? open.to : 0;
        if (open.step(dt)) more = true;
        const was = fell;
        fell = clamp(fell + (own ? (open.x > 0.5 ? dt / 0.43 : 0) : -dt / 0.6));
        if (fell === 1 && was < 1) b.s.sound.knock(1400, 0.6, 0.2);
        if (fell !== was) more = true;
        s = swing.x;
        o = open.x;
      }
      arm.rotation.y = -s * 1.9;
      left.rotation.z = 0.2 * o - 0.02;
      right.rotation.z = -0.2 * o + 0.02;
      b.say({ tag: tagged() });
      hand.rotation.z = 0.82 - 1.64 * clamp(o, -0.08, 1.08);
      return more;
    },
    nudgeMarble(t, p) {
      // let go by hand it falls to the rails, and is picked up again after
      if (t > held && t < loose && fell > 0) p.lerp(lying, own ? fell * fell : easeInOut(fell));
    },
    reset() {
      own = null;
      fell = 0;
      b.say({ tag: false });
    },
    dispose: () => dialPic.texture.dispose(),
  };
}

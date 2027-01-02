import { CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector3 } from "three";
import { clamp, easeOut, Spring } from "../../../../_worlds/kit/motion";
import { PAINT, type Paint } from "../../_lib/look";
import { drawn } from "../../../../_worlds/kit/textures";
import { nudge, type Bench, type Machine } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { thrown } from "../path";
import { screen } from "../screen";
import { arcPts, at, box, post, rod, sawn, turned } from "../shapes";

/* Pickle AI: a small court. The near paddle meets the marble too high and it
 * pops up; then lower, and it clears the net clean. The dots stay where the
 * marble flew, so the difference can be seen. */

const HIGH = 3.45;
const LOW = 1.2;
const FLOOR = 0.36;
const X = -1.1;
const HALF = 4.1;
const LEFT = X - HALF + 0.45;
const RIGHT = X + HALF - 0.45;

/** Where a ball met at height y goes: high pops up, low just clears. */
const shot = (y: number) => {
  const u = clamp((y - LOW) / (HIGH - LOW));
  const a = new Vector3(LEFT, y, 0.1);
  const b = new Vector3(X + 1.7 + u * 1.5, FLOOR + R, 0.35 - u * 0.5);
  return thrown(a, b, 1.05 + u * u * 3);
};

export function court(b: Bench): Machine {
  const { path } = b;

  // the slab: lines are let into the paint
  const lines = drawn(b.s.stage, 1024, 560, (g, w, h) => {
    g.fillStyle = "#1D55C9";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#1746AE";
    g.fillRect(w * 0.34, 0, w * 0.32, h);
    g.strokeStyle = PAINT.cream;
    g.lineWidth = 11;
    g.strokeRect(30, 30, w - 60, h - 60);
    g.beginPath();
    for (const x of [0.34, 0.66]) {
      g.moveTo(w * x, 30);
      g.lineTo(w * x, h - 30);
    }
    g.moveTo(30, h / 2);
    g.lineTo(w * 0.34, h / 2);
    g.moveTo(w * 0.66, h / 2);
    g.lineTo(w - 30, h / 2);
    g.stroke();
  });
  const slab = b.part([at(box(HALF * 2 + 0.3, 0.34, 4.9, { bare: "all" }, 0.1), 0, 0.17, 0)], { x: X, h: 1 });
  const top = new Mesh(new PlaneGeometry(HALF * 2, 4.6), new MeshStandardMaterial({ map: lines.texture, roughness: 0.42, envMapIntensity: 0.6 }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.345;
  top.receiveShadow = true;
  slab.body.add(top);
  for (const z of [-1.8, -0.6, 0.6, 1.8]) b.stick(X - HALF, -0.55, z, X + HALF, -0.55, z, 0.9);

  // the net
  const mesh = drawn(b.s.stage, 512, 128, (g, w, h) => {
    g.strokeStyle = "#17235C";
    g.lineWidth = 3.4;
    g.beginPath();
    for (let x = 0; x <= w; x += 12.8) {
      g.moveTo(x, 0);
      g.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += 12.8) {
      g.moveTo(0, y);
      g.lineTo(w, y);
    }
    g.stroke();
    g.fillStyle = PAINT.cream;
    g.fillRect(0, 0, w, 17);
  });
  const net = b.part(
    [...[-2.6, 2.6].flatMap((z) => post(1.75, "tomato", 0.13).map((g) => at(g, 0, 0, z))), at(rod(0.05, 5.2), 0, 1.56, -2.6, Math.PI / 2)],
    { x: X, h: 2.2, late: 0.05, axis: "z" },
  );
  const web = new Mesh(new PlaneGeometry(5.1, 1.18), new MeshStandardMaterial({ map: mesh.texture, alphaTest: 0.4, side: DoubleSide, roughness: 0.9 }));
  web.rotation.y = Math.PI / 2;
  web.position.y = 0.97;
  web.castShadow = true;
  net.body.add(web);
  b.stick(X, 1.1, -2.4, X, 1.1, 2.4, 0.35, net);

  // a paddle on a pole it can slide up and down
  const paddle = (x: number, face: Paint, back: Paint, side: 1 | -1) => {
    const pole = b.part([...post(5.1, back, 0.13)], { x: x - side * 0.75, z: -0.9, h: 5.6, late: 0.08, axis: "x" });
    const slide = b.piece([turned([[0.13, -0.2], [0.27, -0.2], [0.27, 0.2], [0.13, 0.2]], "brass", { seg: 24 }), at(rod(0.07, 0.95), 0, 0, 0, Math.PI / 2)], pole.body, 0, LOW, 0);
    const hinge = new Group();
    hinge.position.set(side * 0.2, 0, 0.9);
    slide.add(hinge);
    const g = b.piece(
      [
        at(sawn([...arcPts(0.36, 0.46, 0.36, 0, Math.PI / 2, 8), ...arcPts(-0.36, 0.46, 0.36, Math.PI / 2, Math.PI, 8), ...arcPts(-0.42, -0.42, 0.3, Math.PI, Math.PI * 1.4, 6), [-0.17, -0.86], [0.17, -0.86], ...arcPts(0.42, -0.42, 0.3, -0.4 * Math.PI, 0, 6)].map(([p, q]) => [p * 1.12, q * 1.12] as [number, number]), 0.17, { paint: face, bare: (n) => Math.abs(n.z) < 0.3 }, { bevel: 0.035 }), 0, 0, 0, 0, Math.PI / 2),
        at(turned([[0, 0], [0.13, 0], [0.15, 0.1], [0.12, 0.2], [0.12, 0.72], [0.16, 0.8], [0, 0.86]], { bare: "all", grain: "y" }), 0, -1.76, 0),
      ],
      hinge,
    );
    return { pole, slide, hinge, g };
  };
  const near = paddle(LEFT - 0.45, "tomato", "marigold", 1);
  const far = paddle(RIGHT + 0.45, "marigold", "tomato", -1);

  const phone = screen(b, { shots: b.s.shots["pickle-ai"], aspect: 471 / 1024, w: 2.95, x: 3.7, z: 4, ry: -0.56, paint: "tomato" });
  const d = drum(b, -2.6, 5.6, "marigold", "sky");

  /* the marble */
  const at3 = (x: number, y: number, z: number, h: number) => path.hop(x, y, z, h);
  at3(LEFT + 1.5, FLOOR + R, 0.4, 5);
  path.knock("floor", 0.7);
  at3(LEFT, HIGH, 0.1, 0.12);
  const hit1 = b.now;
  path.knock("near");
  const one = shot(HIGH);
  path.carry(one.dur, (u, o) => void one.at(u * one.dur, o), 0.5);
  path.knock("floor", 1);
  at3(RIGHT, 2.5, -0.1, 0.1);
  const hit2 = b.now;
  path.knock("far");
  at3(LEFT + 1.3, FLOOR + R, 0.2, 1.3);
  path.knock("floor", 0.7);
  at3(LEFT, LOW, 0.1, 0.5);
  const hit3 = b.now;
  path.knock("near");
  const two = shot(LOW);
  path.carry(two.dur, (u, o) => void two.at(u * two.dur, o), 0.5);
  path.knock("floor", 0.7);
  at3(RIGHT, 1.35, 0.2, 0.25);
  const hit4 = b.now;
  path.knock("far");
  at3(-2.6, d.top + R, 5.6, 2);
  const end = b.now;
  path.knock("drum");

  /* where it flew */
  const N = 22;
  const dots = new InstancedMesh(new SphereGeometry(0.085, 12, 8), new MeshStandardMaterial({ roughness: 0.4 }), N * 3);
  dots.castShadow = true;
  dots.frustumCulled = false;
  const m = new Matrix4();
  const p = new Vector3();
  const o3 = new Vector3();
  const q = new (class {
    lay(row: number, f: ReturnType<typeof thrown>, upto: number, size: number) {
      for (let i = 0; i < N; i++) {
        const u = (i + 0.5) / N;
        f.at(u * f.dur, p);
        const s = size * clamp((upto - u) * 14);
        m.makeScale(s, s, s).setPosition(p);
        dots.setMatrixAt(row * N + i, m);
      }
      dots.instanceMatrix.needsUpdate = true;
    }
    paint(row: number, c: string) {
      const k = new Color(c);
      for (let i = 0; i < N; i++) dots.setColorAt(row * N + i, k);
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    }
  })();
  q.paint(0, PAINT.tomato);
  q.paint(1, PAINT.cream);
  q.paint(2, PAINT.marigold);
  net.pop.add(dots);

  /* a real pickleball for playing by hand: yellow, with holes */
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#FFD21F";
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#8A5A05";
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 8; i++) {
      const y = 18 + r * 23;
      const wide = 1 / Math.max(0.35, Math.sin((y / 128) * Math.PI));
      g.beginPath();
      g.ellipse((i + (r % 2) / 2) * 32 + 8, y, 5.4 * wide, 5.4, 0, 0, 7);
      g.fill();
    }
  const skin = new CanvasTexture(c);
  skin.colorSpace = "srgb";
  const pickle = new Mesh(new SphereGeometry(0.4, 28, 18), new MeshStandardMaterial({ map: skin, roughness: 0.55 }));
  pickle.castShadow = true;
  pickle.visible = false;
  b.group.add(pickle);

  let hands = false;
  let fly: { f: ReturnType<typeof thrown>; t: number; y: number } | null = null;
  let own = -1;
  const grip = new Spring(LOW, 3.4, 0.8);
  const wind = 0.24;
  const hit = (y: number) => {
    hands = true;
    grip.to = y;
    fly = { f: shot(y), t: -wind - 0.16, y };
    q.paint(2, y > 2.3 ? PAINT.tomato : PAINT.cream);
    b.say({ last: y > 2.3 ? "high" : "low" });
    b.s.stage.wake();
  };
  b.press(near.g, near.pole, undefined, {
    grab() {
      hands = true;
      fly = null;
      grip.set(near.slide.position.y);
      return true;
    },
    move(_, __, dy) {
      const k = b.s.stage.camera.position.distanceTo(b.group.position) * 0.00048;
      grip.set(clamp(grip.x - dy * k, LOW, HIGH));
    },
    drop: () => hit(grip.x),
  });
  const swing = (t: number) => (t < -wind || t > 0.7 ? 0 : t < -0.07 ? -0.75 * easeOut((t + wind) / (wind - 0.07)) : t < 0.1 ? -0.75 + ((t + 0.07) / 0.17) * 1.45 : 0.7 * (1 - (t - 0.1) / 0.6) ** 2);

  return {
    bench: b,
    best: hit3 + two.dur * 0.55,
    play: [hit1 - 0.55, hit4 + 0.1],
    feed: [X - 2, 8, 0.3],
    views: b.s.narrow
      ? [
          { t: hit1 - 0.4, az: -27, el: 21, fit: ["machine"], zoom: 0.92 },
          { t: hit3 + 0.4, az: -30, el: 20, fit: ["machine"] },
          { t: hit3 + 1.1, az: -32, el: 11, fit: ["screen"] },
          { t: hit4 + 0.2, az: -31, el: 12, fit: ["screen"] },
        ]
      : [
          { t: hit1 - 0.4, az: -31, el: 22, zoom: 0.94, up: -0.04 },
          { t: hit2, az: -29, el: 21, zoom: 0.94, up: -0.04 },
          { t: hit4, az: -26, el: 21 },
        ],
    load: phone.load,
    act(name, v) {
      if (name === "high") hit(HIGH);
      if (name === "low") hit(LOW);
      if (name === "screen") phone.show(v ?? 0);
    },
    knock(n, v) {
      if (n === "floor") b.s.sound.knock(260, v * 0.7, 0.08);
      if (n === "near" || n === "far") {
        b.s.sound.knock(620, 1, 0.07);
        nudge(n === "near" ? near.pole : far.pole, 5);
      }
      if (n === "drum") d.poke();
    },
    update(t, dt) {
      let more = phone.step(dt);
      if (d.update(t - end, dt)) more = true;
      const down = clamp((t - hit1 - 0.5) / (hit3 - hit1 - 0.9));
      if (hands) {
        if (grip.step(dt)) more = true;
      } else grip.set(HIGH + (LOW - HIGH) * down * down * (3 - 2 * down));
      near.slide.position.y = grip.x;
      far.slide.position.y = 2.5 + (1.35 - 2.5) * clamp((t - hit2 - 0.3) / 0.8);
      let sw = Math.abs(swing(t - hit1)) > 0 ? swing(t - hit1) : swing(t - hit3);
      if (fly) {
        fly.t += dt;
        more = true;
        sw = swing(fly.t);
        const f = fly.f;
        pickle.visible = true;
        if (fly.t < 0) {
          // tossed up to meet the paddle
          const u = (fly.t + wind + 0.16) / (wind + 0.16);
          pickle.position.set(LEFT + 0.4 * (1 - u), fly.y - 1.4 * (1 - u) + 1.2 * u * (1 - u), 0.1);
        } else if (fly.t < f.dur) f.at(fly.t, pickle.position);
        else {
          const s = fly.t - f.dur;
          f.at(f.dur, o3);
          pickle.position.set(o3.x + s * 3.2, FLOOR + R + Math.max(0, 3.4 * s - 11 * s * s), o3.z);
          pickle.scale.setScalar(clamp(1 - (s - 0.3) * 5, 0.001, 1));
          if (s > 0.5) {
            fly = null;
            pickle.visible = false;
          }
        }
        if (fly && fly.t < f.dur) pickle.scale.setScalar(1);
        pickle.rotation.z -= dt * 9;
        q.lay(2, f, fly ? clamp(fly.t / f.dur) : 1, 1);
      } else if (!hands) q.lay(2, two, 0, 0);
      near.hinge.rotation.z = -sw;
      far.hinge.rotation.z = Math.abs(swing(t - hit2)) > 0 ? swing(t - hit2) : swing(t - hit4);
      q.lay(0, one, hands ? 0 : clamp((t - hit1) / one.dur), 1);
      q.lay(1, two, hands ? 0 : clamp((t - hit3) / two.dur), 1);
      const want = t < hit1 ? 0 : t < hit2 ? 1 : t < hit3 + two.dur ? 2 : 3;
      if (!hands && want !== own) {
        own = want;
        phone.show(want);
      }
      return more;
    },
    reset() {
      hands = false;
      own = -1;
      fly = null;
      pickle.visible = false;
      b.say({ last: "" });
    },
    dispose() {
      phone.dispose();
      [lines.texture, mesh.texture, skin].forEach((x) => x.dispose());
      dots.dispose();
    },
  };
}


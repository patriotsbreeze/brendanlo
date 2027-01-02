import { CatmullRomCurve3, CircleGeometry, Mesh, MeshStandardMaterial, Plane, TubeGeometry, Vector3, type Group } from "three";
import { clamp, easeInOut, Spring } from "../../../../_worlds/kit/motion";
import { drawn } from "../../../../_worlds/kit/textures";
import { settle, squash, type Bench, type Machine } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { line } from "../path";
import { screen } from "../screen";
import { all, arcPts, at, ball, box, gutter, painted, post, rod, sawn, turned, type Geo } from "../shapes";

/* VizWeight: a kitchen scale. The marble tips two spoons on its way past and
 * an apple and a banana land on the plate: 359 g, as in the app's own
 * screens. They are eaten, and the dial falls back to the plate alone. Grams
 * are the app's: 359 in all, 106 of it banana, 210 eaten. */

const PLATE = 149;
const FRUIT = { apple: 104, banana: 106 } as const;
type Name = keyof typeof FRUIT;
const FULL = 500;
const SWEEP = Math.PI * 1.55;

export function scale(b: Bench): Machine {
  const { path } = b;
  const cx = -1.15;
  const cz = 0.1;

  // the overhead trough, on two posts
  const top = line([-5.2, 7.75, -2.1], [-3.4, 7.35, -1.9], [-1, 6.98, -1.75], [1.5, 6.6, -1.7], [2.7, 6.36, -1.6]);
  b.part([gutter(top, "tomato"), ...all(post(6.7, "cobalt", 0.2), -4.7, 0, -2.05), ...all(post(5.66, "cobalt", 0.2), 2.3, 0, -1.66)], { h: 8, late: 0.02, axis: "x" });
  b.railing(top);

  // two spoons hang from it
  const spoon = (x: number, y: number, paint: "jade" | "pink") => {
    const g = b.piece(
      [
        at(turned([[0, 0], [0.5, 0.08], [0.82, 0.36], [0.86, 0.44], [0.8, 0.46], [0.46, 0.2], [0, 0.12]], { paint, bare: "none" }), 0, -0.5, 0.95),
        at(box(0.22, 0.16, 1.3, { bare: "all" }, 0.06), 0, -0.28, 0.12),
        at(rod(0.09, 0.8), 0.4, 0, 0, 0, 0, Math.PI / 2),
      ],
      b.parts[0].body,
      x,
      y,
      -1.72,
    );
    return g;
  };
  const spoons = { apple: spoon(-2.05, 6.3, "jade"), banana: spoon(0.15, 5.95, "pink") };

  // the scale
  const body = b.part(
    [
      sawn(
        [[-2.15, 0.3], [2.15, 0.3], [2.15, 0.75], ...arcPts(1.35, 2.75, 0.45, 0, Math.PI / 2, 8), ...arcPts(-1.35, 2.75, 0.45, Math.PI / 2, Math.PI, 8), [-2.15, 0.75]],
        2.3,
        { paint: "cobalt", bare: "none" },
        { bevel: 0.12, seg: 5 },
      ),
      at(box(4.7, 0.34, 2.7, { bare: "xz" }, 0.12), 0, 0.2, 0),
      at(turned([[1.0, 0], [1.36, 0], [1.36, 0.14], [1.26, 0.2], [1.18, 0.12]], "brass", { seg: 48 }), 0, 1.75, 1.14, Math.PI / 2),
      rod(0.2, 3.55),
    ],
    { x: cx, z: cz, h: 4.6 },
  );
  b.stick(cx - 1.2, 1.9, cz, cx + 1.2, 1.9, cz, 1.25, body);

  let shown = -1;
  const face = drawn(b.s.stage, 512, 512, () => {});
  const paintDial = (g: CanvasRenderingContext2D, grams: number) => {
    g.fillStyle = "#F6EEDF";
    g.fillRect(0, 0, 512, 512);
    g.translate(256, 256);
    g.fillStyle = g.strokeStyle = "#17235C";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 0; i <= 50; i++) {
      const a = -SWEEP / 2 + (i / 50) * SWEEP;
      const big = i % 10 === 0;
      g.save();
      g.rotate(a);
      g.lineWidth = big ? 9 : 4;
      g.beginPath();
      g.moveTo(0, -232);
      g.lineTo(0, big ? -194 : i % 5 ? -216 : -206);
      g.stroke();
      if (big) {
        g.translate(0, -160);
        g.rotate(-a);
        g.font = `600 44px ${b.s.font}`;
        g.fillText(String(i * 10), 0, 0);
      }
      g.restore();
    }
    g.font = `700 76px ${b.s.font}`;
    g.fillText(`${grams} g`, 0, 172);
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  const dial = new Mesh(new CircleGeometry(1.2, 48), new MeshStandardMaterial({ map: face.texture, roughness: 0.5, envMapIntensity: 0.5 }));
  dial.position.set(0, 1.75, 1.2);
  dial.receiveShadow = true;
  body.body.add(dial);
  const needle = b.piece(
    [sawn([[-0.05, -0.25], [0.05, -0.25], [0.028, 0.94], [-0.028, 0.94]], 0.05, { paint: "tomato" }, { bevel: 0.012 }), at(ball(0.13, "brass", 16), 0, 0, 0.02)],
    body.body,
    0,
    1.75,
    1.27,
  );

  const pan = b.piece(
    [
      turned([[0, 0], [1.0, 0], [1.05, 0.12], [2.0, 0.34], [2.36, 0.56], [2.34, 0.66], [2.24, 0.66], [1.9, 0.46], [1.2, 0.26], [0, 0.22]], { paint: "cream" }, { seg: 64 }),
      at(turned([[2.2, 0], [2.375, 0], [2.375, 0.05], [2.2, 0.05]], { paint: "cobalt" }, { seg: 64, ease: 0.01 }), 0, 0.585, 0),
      at(turned([[0.2, 0], [0.55, 0], [0.7, 0.3], [0.2, 0.3]], { bare: "all" }), 0, -0.3, 0),
    ],
    body.body,
    0,
    3.75,
    0,
  );
  const panY = 3.75;

  // the fruit
  const fruit: Record<Name, { g: Group; at: Vector3; from: Vector3; land: number; off: number; eaten: number; hand: null | "plate" | "table" | "eaten" | "held"; pos: Vector3; size: Spring }> = {
    apple: mk([
      turned([[0.06, -0.52], [0.24, -0.62], [0.5, -0.52], [0.72, -0.12], [0.76, 0.16], [0.6, 0.48], [0.34, 0.56], [0.12, 0.44], [0, 0.36]], { paint: "tomato" }, { seg: 40, ease: 0.2 }),
      at(rod(0.05, 0.5, { bare: "all" }, 10), 0, 0.34, 0, 0, 0, -0.2),
      at(sawn([[0, 0], [0.2, 0.13], [0.46, 0.1], [0.62, -0.04], [0.42, -0.14], [0.16, -0.1]], 0.07, { paint: "jade" }, { bevel: 0.025 }), 0.07, 0.72, 0, 0.5, -0.3),
    ], new Vector3(-0.75, 0.9, -0.1), new Vector3(-2.05 - cx, 6.6 - panY, -0.75 - cz)),
    banana: mk([horn(), at(ball(0.1, { paint: "navy" }, 12), -0.95, 0.4, 0), at(rod(0.075, 0.3, { bare: "all" }, 10), 0.93, 0.32, 0, 0, 0, -0.55)], new Vector3(0.62, 0.66, 0.1), new Vector3(0.15 - cx, 6.2 - panY, -0.75 - cz)),
  };
  function mk(g: Geo[], to: Vector3, from: Vector3) {
    const o = b.piece(g, pan);
    return { g: o, at: to, from, land: 0, off: 0, eaten: 0, hand: null as null | "plate" | "table" | "eaten" | "held", pos: to.clone(), size: new Spring(1, 3.4, 0.5) };
  }

  const phone = screen(b, { shots: b.s.shots.vizweight, aspect: 471 / 1024, w: 2.95, x: 4.3, z: 1.2, ry: -0.3, paint: "tomato" });
  const d = drum(b, 0.9, 5.4, "cobalt", "pink");

  // the marble's way through
  const e = top.getPointAt(0);
  path.hop(e.x + 0.15, e.y, e.z, 2.2);
  path.knock("wood");
  const roll0 = b.now;
  path.roll(top, { v: 2.2, max: 4 });
  const roll = b.now - roll0;
  fruit.apple.off = roll0 + roll * 0.36;
  fruit.banana.off = roll0 + roll * 0.66;
  for (const f of Object.values(fruit)) f.land = f.off + 0.18 + Math.sqrt((2 * (f.from.y - f.at.y)) / 22);
  const orbit = 1.62;
  const a0 = 0.35;
  const spot = (a: number, r: number, o: Vector3) => o.set(cx + Math.cos(a) * r, panY + 0.36 + R + Math.max(0, r - 1.5) * 0.4, cz + Math.sin(a) * r);
  const q = spot(a0, orbit, new Vector3());
  path.hop(q.x, q.y, q.z, 0.35);
  path.knock("plate", 0.8);
  const on = b.now;
  const TURN = Math.PI * 4.1;
  path.carry(4.6, (u, o) => void spot(a0 + (u + 0.18 * Math.sin(u * Math.PI)) * TURN, orbit + 0.75 * clamp((u - 0.86) / 0.14) ** 2, o), 1);
  fruit.apple.eaten = on + 2.3;
  fruit.banana.eaten = on + 3.0;
  path.hop(d.part.sway.position.x, d.top + R, d.part.sway.position.z, 0.5);
  const end = b.now;
  path.knock("drum");

  const eat = (n: Name) => {
    const f = fruit[n];
    f.hand = here(n) ? "eaten" : "plate";
    b.s.sound.knock(f.hand === "eaten" ? 700 : 240, 0.8, 0.08);
    squash(body, f.hand === "eaten" ? 8 : -14);
    say();
    b.s.stage.wake();
  };
  const here = (n: Name) => {
    const f = fruit[n];
    return f.hand ? f.hand === "plate" : now >= f.land - 0.1 && now < f.eaten;
  };
  /** Still in its spoon, on the plate, or eaten. */
  const where = (n: Name) => (here(n) ? "plate" : !fruit[n].hand && now < fruit[n].eaten ? "waiting" : "eaten");
  const say = () => b.say({ apple: where("apple"), banana: where("banana") });
  let now = 0;
  let own = -1;
  const hold = new Plane();
  const hit = new Vector3();
  const load = new Spring(PLATE, 2.4, 0.32);
  let hands = false;
  (Object.keys(fruit) as Name[]).forEach((n) => {
    const f = fruit[n];
    let moved = 0;
    b.press(f.g, body, undefined, {
      grab(p) {
        if (now < f.land && !f.hand) return false;
        f.hand = "held";
        hands = true;
        moved = 0;
        hold.setFromNormalAndCoplanarPoint(b.s.stage.camera.getWorldDirection(hit).negate(), p);
        say();
        return true;
      },
      move(ray, dx, dy) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (!ray.ray.intersectPlane(hold, hit)) return;
        pan.worldToLocal(hit);
        f.pos.copy(hit);
        f.pos.y = Math.max(f.pos.y, -panY + 0.6);
      },
      drop() {
        if (moved < 7) {
          f.hand = "eaten";
          b.s.sound.knock(700, 0.8, 0.08);
          squash(body, 8);
        } else {
          const over = Math.hypot(f.pos.x, f.pos.z) < 2.5 && f.pos.y > -0.3;
          f.hand = over ? "plate" : "table";
          if (over) squash(body);
          b.s.sound.knock(over ? 240 : 180, 0.9);
        }
        say();
      },
    });
  });

  return {
    bench: b,
    best: on + 1.4,
    play: [fruit.apple.off - 0.5, on + 4.1],
    views: b.s.narrow
      ? [
          { t: 1.3, az: -16, el: 23, fit: ["machine"] },
          { t: on + 0.8, az: -14, el: 21, fit: ["machine"], zoom: 1.12, up: -0.05 },
          { t: on + 2.6, az: -17, el: 11, fit: ["screen"] },
          { t: on + 4.4, az: -16, el: 12, fit: ["screen"] },
        ]
      : [
          { t: 1.3, az: -18, el: 25 },
          { t: on + 0.6, az: -16, el: 22 },
          { t: on + 4.2, az: -12, el: 22 },
        ],
    feed: [-4.6, 8, -2.1],
    load: phone.load,
    act(name) {
      hands = true;
      if (name === "apple" || name === "banana") eat(name);
      else if (name === "screen") phone.show(phone.on + 1);
    },
    knock(n) {
      if (n === "wood") b.s.sound.knock(330, 0.7);
      if (n === "plate") b.s.sound.knock(880, 0.5, 0.2);
      if (n === "drum") d.poke();
    },
    update(t, dt) {
      now = t;
      let more = phone.step(dt);
      if (d.update(t - end, dt)) more = true;
      let grams = PLATE;
      for (const n of Object.keys(fruit) as Name[]) {
        const f = fruit[n];
        const w = FRUIT[n];
        spoons[n].rotation.x = 1.15 * settle(t - f.off, 5, 9);
        if (f.hand) {
          f.size.to = f.hand === "eaten" ? 0 : 1;
          if (f.size.step(dt)) more = true;
          const to = f.hand === "plate" ? f.at : f.hand === "table" ? hit.set(f.pos.x, -panY + 0.62, f.pos.z) : f.pos;
          const k = 1 - Math.exp(-14 * dt);
          if (f.pos.distanceToSquared(to) > 1e-5) {
            f.pos.lerp(to, k);
            more = true;
          }
        } else {
          grams += w * (settle(t - f.land, 4.5, 15) - settle(t - f.eaten, 5, 11));
          const fall = t - f.off - 0.18;
          const dur = f.land - f.off - 0.18;
          if (fall < 0) {
            f.pos.copy(f.from);
            const tip = spoons[n].rotation.x;
            f.pos.y -= tip * 0.25;
            f.pos.z += tip * 0.4;
          } else if (fall < dur) {
            const u = fall / dur;
            f.pos.lerpVectors(f.from, f.at, u);
            f.pos.y = f.from.y - 0.1 + (f.at.y - f.from.y + 0.1) * u * u;
            f.pos.z += (1 - u) * 0.3;
          } else {
            const s = fall - dur;
            f.pos.copy(f.at);
            f.pos.y += Math.abs(Math.sin(s * 11)) * 0.28 * Math.exp(-s * 5);
          }
          const gone = clamp((t - f.eaten) / 0.28);
          f.size.set(gone <= 0 ? 1 : gone < 0.35 ? 1 + gone * 0.5 : Math.max(0, 1.175 * (1 - easeInOut((gone - 0.35) / 0.65))));
        }
        f.g.position.copy(f.pos);
        f.g.scale.setScalar(Math.max(0.001, f.size.x));
        f.g.visible = f.size.x > 0.01;
      }
      if (hands) {
        load.to = PLATE + (here("apple") ? FRUIT.apple : 0) + (here("banana") ? FRUIT.banana : 0);
        if (load.step(dt)) more = true;
        grams = load.x;
      } else {
        load.x = grams;
        load.v = 0;
      }
      pan.position.y = panY - (grams / FULL) * 0.42;
      needle.rotation.z = SWEEP / 2 - (grams / FULL) * SWEEP;
      const r = Math.max(0, Math.round(grams));
      if (r !== shown) {
        shown = r;
        face.redraw((g) => paintDial(g, r));
      }
      // the phone says what the app would by now
      const both = here("apple") && here("banana");
      const none = !here("apple") && !here("banana");
      const should = PLATE + (here("apple") ? FRUIT.apple : 0) + (here("banana") ? FRUIT.banana : 0);
      const waiting = where("apple") === "waiting" || where("banana") === "waiting";
      // it weighs while the needle moves; the photo is up the rest of the time
      const want = !waiting && none ? 3 : waiting ? 0 : Math.abs(grams - should) > 4 ? 2 : both ? 0 : 1;
      if (want !== own) {
        own = want;
        phone.show(want);
      }
      say();
      return more;
    },
    nudgeMarble(t, p) {
      if (t > on && t < on + 4.6) p.y += pan.position.y - panY;
    },
    reset() {
      hands = false;
      for (const f of Object.values(fruit)) f.hand = null;
      say();
    },
    dispose: () => {
      phone.dispose();
      face.texture.dispose();
    },
  };

  function horn(): Geo {
    const c = new CatmullRomCurve3([new Vector3(-0.98, 0.42, 0), new Vector3(-0.6, 0.02, 0), new Vector3(0, -0.14, 0), new Vector3(0.6, 0.02, 0), new Vector3(0.95, 0.36, 0)]);
    const g = new TubeGeometry(c, 40, 1, 20);
    const p = g.attributes.position;
    const m = new Vector3();
    const v = new Vector3();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const r = 0.1 + 0.2 * Math.sin(Math.PI * clamp(u * 0.94 + 0.03)) ** 0.6;
      c.getPointAt(u, m);
      for (let k = 0; k <= 20; k++) {
        const j = i * 21 + k;
        v.fromBufferAttribute(p, j).sub(m).multiplyScalar(r).add(m);
        p.setXYZ(j, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    return painted(g);
  }
}

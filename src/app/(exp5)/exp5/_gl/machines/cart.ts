import { Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from "three";
import { clamp, easeInOut, Spring } from "../../../../_worlds/kit/motion";
import { drawn } from "../../../../_worlds/kit/textures";
import { dip, nudge, settle, squash, type Bench, type Machine } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { line } from "../path";
import { screen } from "../screen";
import { all, arcPts, at, ball, box, post, rod, roundRect, sawn, turned, wire, type Geo } from "../shapes";
import * as app from "./cartApp";

/* Sidewalk: a street cart. The marble lands on the roof and the awning swings
 * open under it, the phone takes a photo of the menu board, the board turns
 * over and is a store. The bell rings and somebody's order comes out. */

export function cart(b: Bench): Machine {
  const { path } = b;
  const X = -1.5;
  const f = b.s.font;
  const canvas = b.s.stage;
  const bits: { dispose(): void }[] = [];
  const sheet = (w: number, h: number, pw: number, ph: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const d = drawn(canvas, pw, ph, draw);
    bits.push(d.texture);
    const m = new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map: d.texture, roughness: 0.55, envMapIntensity: 0.5 }));
    m.receiveShadow = true;
    return { m, d };
  };

  // two spoked wheels, a body, a counter
  const wheel = (z: number): Geo[] => {
    const holes = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      return arcPts(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.165, 0, Math.PI * 2, 16).slice(0, -1);
    });
    return [
      at(sawn(arcPts(0, 0, 0.86, 0, Math.PI * 2, 44).slice(0, -1), 0.24, { paint: "navy", bare: (n) => Math.abs(n.z) > 0.5 }, { holes, bevel: 0.05 }), 0, 0, z),
      at(ball(0.17, "brass", 16), 0, 0, z + 0.12),
    ];
  };
  const body = b.part(
    [
      at(box(4.5, 1.75, 2.1, { paint: "tomato" }, 0.16), 0, 1.72, 0),
      at(box(5, 0.24, 2.7, { bare: "all" }, 0.09), 0, 2.72, 0),
      at(box(4.1, 0.16, 1.7, { bare: "all" }, 0.05), 0, 0.82, 0),
      ...[-1.35, 1.35].flatMap((x) => all([...wheel(1.18), ...wheel(-1.18)], x, 0.86, 0)),
      wire([new Vector3(-2.2, 2.2, 0.6), new Vector3(-3, 2.45, 0.6), new Vector3(-3.35, 2.5, 0), new Vector3(-3, 2.45, -0.6), new Vector3(-2.2, 2.2, -0.6)], 0.08, 40),
      ...[[-2.2, 1.05], [2.2, 1.05], [-2.2, -1.05], [2.2, -1.05]].map(([x, z]) => at(rod(0.09, 3.2, { bare: "all", grain: "y" }), x, 2.8, z)),
      // roof boards, with the awning's hinge along the front
      at(box(5, 0.2, 2.5, { paint: "cream", bare: "x" }, 0.08), 0, 5.95, -0.1, 0.06),
      at(rod(0.09, 5), -2.5, 5.82, 1.2, 0, 0, -Math.PI / 2),
      // what's for sale
      ...all(
        [
          turned([[0, 0], [0.55, 0], [0.55, 0.62], [0.62, 0.66], [0.62, 0.72], [0, 0.72]], "brass", { seg: 32 }),
          at(turned([[0.6, 0], [0.6, 0.05], [0.3, 0.2], [0, 0.24]], { paint: "cream" }), 0, 0.73, 0),
          at(ball(0.1, { paint: "tomato" }, 14), 0, 1.03, 0),
        ],
        -1.45,
        2.84,
        0.1,
      ),
      ...[0, 1, 2, 3, 4].map((i) =>
        at(turned([[0, -0.42], [0.1, -0.4], [0.19, -0.2], [0.19, 0.2], [0.1, 0.4], [0, 0.42]], { paint: i % 2 ? "jade" : "marigold", grain: "y" }, { seg: 14 }), -0.35 + (i % 3) * 0.42 + (i > 2 ? 0.2 : 0), 3.03 + (i > 2 ? 0.33 : 0), 0.45, 0, 0.3, Math.PI / 2 - 0.5),
      ),
    ],
    { x: X, h: 6.4, tap: () => ring() },
  );
  const sign = sheet(3.7, 0.8, 880, 190, (g, w, h) => {
    g.fillStyle = "#F6EEDF";
    g.fillRect(0, 0, w, h);
    g.font = `700 132px ${f}`;
    g.fillStyle = "#17235C";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("Rosa’s Tamales", w / 2, h / 2 + 8, w - 60);
  });
  sign.m.position.set(0, 2.06, 1.125);
  body.body.add(sign.m);
  b.fit([at(sawn(roundRect(3.9, 0.98, 0.12), 0.12, { paint: "cobalt" }, { bevel: 0.03 }), 0, 2.06, 1.05)], body.body);
  b.stick(X - 2.2, 5.95, -0.6, X + 2.2, 5.95, -0.6, 0.25, body);
  b.stick(X - 2.2, 5.9, 0.6, X + 2.2, 5.9, 0.6, 0.25, body);
  b.stick(X - 1.8, 1.8, 0, X + 1.8, 1.8, 0, 1.15, body);

  // the awning: nine slats on a hinge, a lip along the edge to run on
  const LEN = 2.5;
  const slats: Geo[] = [];
  for (let i = 0; i < 9; i++)
    slats.push(at(box(0.535, 0.11, LEN, { paint: i % 2 ? "cream" : "tomato", bare: "z" }, 0.045), -2.2 + i * 0.55, 0, LEN / 2));
  for (let i = 0; i < 9; i++)
    slats.push(at(turned([[0, 0], [0.267, 0], [0.267, 0.1], [0, 0.1]], { paint: i % 2 ? "cream" : "tomato" }, { seg: 24, ease: 0.03 }), -2.2 + i * 0.55, -0.04, LEN, Math.PI / 2 + 0.25));
  const awning = b.piece(slats, body.body, 0, 5.8, 1.2);
  const SHUT = Math.PI / 2 - 0.05;
  const OPEN = 0.3;

  // the bag: out of the dark of the cart, onto the counter
  const bag = b.piece(
    [
      at(sawn([[-0.46, 0], [0.46, 0], [0.5, 1.15], ...Array.from({ length: 9 }, (_, i) => [0.42 - i * 0.105, i % 2 ? 1.15 : 1.24] as [number, number]), [-0.5, 1.15]], 0.6, { bare: "none", paint: "marigold" }, { bevel: 0.04 }), 0, 0, 0),
      at(turned([[0, 0], [0.26, 0], [0.26, 0.03], [0, 0.03]], { paint: "tomato" }, { ease: 0.01 }), 0, 0.6, 0.3, Math.PI / 2),
    ],
    body.body,
    1.45,
    2.84,
    0,
  );

  // the board that turns over
  const stand = b.part([...post(3.9, "cobalt", 0.14).flatMap((g) => [g]), ...all(post(3.9, "cobalt", 0.14), 2.5, 0, 0), at(rod(0.06, 2.5), 0, 2.35, 0, 0, 0, -Math.PI / 2)], { x: -5.7, z: 2.35, ry: 0.32, h: 4.6, late: 0.06, axis: "x" });
  const leaf = b.piece([sawn(roundRect(2.18, 2.9, 0.16), 0.2, { bare: "all", grain: "y" }, { bevel: 0.05 })], stand.body, 1.25, 2.35, 0);
  const front = sheet(1.94, 2.66, 512, 702, (g, w, h) => app.board(g, f, w, h));
  front.m.position.z = 0.105;
  const rear = sheet(1.94, 2.66, 471, 646, (g) => {
    g.scale(1, 0.72);
    app.store(g, f, -1);
  });
  rear.m.position.z = -0.105;
  rear.m.rotation.x = Math.PI;
  leaf.add(front.m, rear.m);
  b.stick(-5.4, 2, 2.2, -3.4, 2, 1.7, 0.3, stand);

  // the bell, on its own post
  const bx = 1.75;
  const bz = 4.35;
  const bell = b.part(
    [
      ...post(1.25, "cobalt", 0.16),
      at(turned([[0.62, 0], [0.64, 0.05], [0.56, 0.3], [0.34, 0.48], [0.12, 0.53], [0, 0.54]], "brass", { seg: 40, ease: 0.02 }), 0, 1.3, 0),
      at(ball(0.09, "brass", 12), 0, 1.88, 0),
      at(turned([[0, 0], [0.7, 0], [0.7, 0.09], [0, 0.09]], { paint: "tomato" }), 0, 1.22, 0),
    ],
    { x: bx, z: bz, h: 2.2, late: 0.12, tap: () => ring() },
  );
  b.stick(bx, 1.35, bz, bx, 1.35, bz, 0.5, bell);

  const phone = screen(b, {
    shots: [],
    count: 4,
    aspect: 471 / 1024,
    w: 2.95,
    x: 4.4,
    z: 0.7,
    ry: -0.3,
    paint: "cobalt",
    foot: "tomato",
    onTap(u, v) {
      hands = true;
      const y = v * 1024;
      if (phone.on === 0) photo();
      else if (phone.on === 1) {
        const i = Math.floor((y - 298) / 178);
        if (y > 850) phone.show(2);
        else if (i >= 0 && i < 3) order(i);
      } else phone.show(1);
      say();
      return true;
    },
  });
  let pick = 0;
  const pages = [
    drawn(canvas, 471, 1024, (g) => app.camera(g, f)),
    drawn(canvas, 471, 1024, (g) => app.store(g, f, -1)),
    drawn(canvas, 471, 1024, (g) => app.map(g, f)),
    drawn(canvas, 471, 1024, (g) => app.ready(g, f, 0)),
  ];
  pages.forEach((p, i) => phone.setTexture(i, p.texture));
  const flash = new Mesh(new PlaneGeometry(2.94, 6.4), new MeshStandardMaterial({ color: 0, emissive: "#ffffff", emissiveIntensity: 1.2, transparent: true, opacity: 0 }));
  flash.position.set(0, 3.86, 0.1);
  flash.rotation.x = -0.06;
  flash.visible = false;
  phone.board.add(flash);

  const d = drum(b, 3.5, 5.7, "marigold", "tomato");

  // the marble: roof, awning, along the lip, bell, drum
  path.hop(X - 1.5, 6.5, -0.6, 1.8);
  const land = b.now;
  path.knock("roof");
  path.rest(0.25);
  const a = OPEN;
  const hinge = new Vector3(0, 5.8, 1.2);
  const on = (x: number, s: number): [number, number, number] => [X + x, hinge.y - Math.sin(a) * s + 0.05 + R, hinge.z + Math.cos(a) * s];
  path.roll(line([X - 1.5, 6.5, -0.6], [X - 1.45, 6.42, 0.5], on(-1.4, 0.35), on(-1.2, 1.4), on(-0.8, 2.15), on(0, 2.4), on(1.2, 2.42), on(2.5, 2.46)), { v: 0.5, max: 2.1, drag: 0.9 });
  const lip = b.now;
  path.hop(bx, 1.84 + R, bz, 0.12);
  const ding = b.now;
  path.knock("bell");
  path.hop(3.5, d.top + R, 5.7, 1.1);
  const end = b.now;
  path.knock("drum");
  const shot = land + 1.35;
  const turn = shot + 0.35;
  b.railing(gutterLine(), 0.4, 0.3, 4);
  function gutterLine() {
    return line([X - 2.3, 5.5, 3.6], [X + 2.3, 5.4, 3.6]);
  }

  let hands = false;
  let now = 0;
  let own = -1;
  const flip = new Spring(0, 1.5, 0.5);
  const out = new Spring(0, 2.2, 0.45);
  let blink = 9;
  let rung = 9;
  const ring = () => {
    rung = 0;
    nudge(bell, 16);
    b.s.sound.knock(1560, 1, 0.9);
    canvas.wake();
  };
  const photo = () => {
    hands = true;
    blink = 0;
    b.s.sound.puff(3200, 0.6, 0.06);
    flip.to = flip.to > 0.5 ? 0 : 1;
    if (flip.to) setTimeout(() => (phone.show(1), say()), 320);
    else phone.show(0);
    say();
    canvas.wake();
  };
  const order = (i: number) => {
    hands = true;
    pick = i;
    flip.to = 1;
    out.x = 0;
    out.to = 1;
    pages[1].redraw((g) => app.store(g, f, i));
    pages[3].redraw((g) => app.ready(g, f, i));
    ring();
    setTimeout(() => (phone.show(3), say()), 700);
    say();
  };
  const say = () => b.say({ store: hands ? flip.to > 0.5 : now > turn, screen: phone.on, pick });

  return {
    bench: b,
    best: lip - 0.4,
    play: [land - 0.1, ding + 0.15],
    feed: [X - 1.5, 7.2, -0.7],
    views: b.s.narrow
      ? [
          { t: land, az: -17, el: 21, fit: ["machine"] },
          { t: turn + 0.5, az: -12, el: 18, fit: ["machine"], zoom: 1.08 },
          { t: turn + 1.5, az: -17, el: 11, fit: ["screen"] },
          { t: lip, az: -16, el: 11, fit: ["screen"] },
        ]
      : [
          { t: land, az: -17, el: 22 },
          { t: turn + 1, az: -13, el: 19 },
          { t: ding, az: -11, el: 21 },
        ],
    act(name, v) {
      if (name === "photo") photo();
      if (name === "order") order(v ?? 0);
      if (name === "map") {
        hands = true;
        phone.show(phone.on === 2 ? 1 : 2);
        say();
      }
    },
    knock(n) {
      if (n === "roof") {
        b.s.sound.knock(210, 0.9);
        squash(body, -12);
      }
      if (n === "bell") ring();
      if (n === "drum") d.poke();
    },
    update(t, dt) {
      now = t;
      let more = phone.step(dt);
      if (d.update(t - end, dt)) more = true;
      const k = settle(t - land, 4.6, 9);
      awning.rotation.x = SHUT + (OPEN - SHUT) * k + dip(t - lip, 4, 14) * 0.05;
      if (blink < 1) {
        blink += dt;
        more = true;
      }
      const fl = Math.max(hands ? 0 : clamp(1 - Math.abs(t - shot) / 0.16), blink < 0.3 ? 1 - blink / 0.3 : 0);
      flash.visible = fl > 0.01;
      (flash.material as MeshStandardMaterial).opacity = fl;
      if (hands) {
        if (flip.step(dt)) more = true;
        if (out.step(dt)) more = true;
      } else {
        flip.set(easeInOut(clamp((t - turn) / 0.8)));
        out.set(settle(t - ding + 0.5, 5, 7));
      }
      leaf.rotation.x = flip.x * Math.PI;
      const o = out.x;
      bag.position.set(1.45, 2.84 + 0.12 * Math.sin(clamp(o) * Math.PI), -0.5 + o * 1.35);
      bag.scale.setScalar(clamp(0.02 + o * 1.4, 0.02, 1));
      bag.visible = o > 0.02;
      if (rung < 1.5) {
        rung += dt;
        more = true;
      }
      const want = t < turn + 0.35 ? 0 : t < lip - 0.9 ? 1 : t < ding - 0.1 ? 2 : 3;
      if (!hands && want !== own) {
        own = want;
        phone.show(want);
      }
      say();
      return more;
    },
    reset() {
      hands = false;
      own = -1;
      pages[1].redraw((g) => app.store(g, f, -1));
      pages[3].redraw((g) => app.ready(g, f, 0));
      say();
    },
    dispose() {
      pages.forEach((p) => p.texture.dispose());
      bits.forEach((x) => x.dispose());
    },
  };
}


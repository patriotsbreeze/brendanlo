import { Mesh, MeshStandardMaterial, PlaneGeometry, type Texture } from "three";
import { clamp, easeInOut, Spring } from "../../../../_worlds/kit/motion";
import { drawn, picture } from "../../../../_worlds/kit/textures";
import { PAINT, type Paint } from "../../_lib/look";
import { dip, type Bench, type Machine } from "../bench";
import { drum } from "../drum";
import { R } from "../marble";
import { at, box, turned } from "../shapes";

/* The smaller things: a stepped chest of nine drawers. Each opens in time to
 * catch the marble and stands its card up; the marble hops on to the next. */

const CW = 2.4;
const CH = 1.5;
const STEP = 1.15;
const N = 9;
const OUT = 1.55;
const PAINTS: Paint[] = ["cobalt", "tomato", "cream", "jade", "pink", "cobalt", "tomato", "sky", "jade"];

/** Down the steps back and forth, so the marble never has to cross over. */
const cell = (i: number) => {
  const row = Math.floor(i / 3);
  const k = i % 3;
  return { row, col: row % 2 ? 2 - k : k };
};

export function drawers(b: Bench): Machine {
  const { path } = b;
  const X = 0.2;
  const y0 = (row: number) => 0.55 + (2 - row) * CH + CH / 2;
  const front = (row: number) => -1.1 + row * STEP;
  const D = 2.4;

  const chest = b.part(
    [0, 1, 2].flatMap((row) => {
      const y = 0.5 + (2 - row) * CH;
      const z = front(row);
      const deep = D + row * STEP;
      return [
        // a shelf over and under, and the sides, so a drawer has a dark place to come from
        at(box(CW * 3 + 0.5, 0.16, deep, { bare: "all", grain: "x" }, 0.05), 0, y + CH, z - deep / 2),
        ...(row === 2 ? [at(box(CW * 3 + 0.5, 0.18, deep, { bare: "all", grain: "x" }, 0.05), 0, y, z - deep / 2)] : []),
        ...[0, 1, 2, 3].map((k) => at(box(0.16, CH, deep - 0.04, { bare: "all", grain: "z" }, 0.05), (k - 1.5) * (CW + 0.06), y + CH / 2, z - deep / 2)),
        at(box(CW * 3 + 0.3, CH, 0.1, { paint: "navy" }, 0.02), 0, y + CH / 2, z - 1.75),
      ];
    }).concat([-1, 1].flatMap((s) => [0.6, -3.2].map((z) => at(turned([[0, 0], [0.2, 0], [0.32, 0.36], [0.32, 0.5], [0, 0.5]], { paint: "tomato" }), s * 3.3, 0, z)))),
    { x: X, h: 6.2, axis: "x" },
  );
  for (let row = 0; row < 3; row++) b.stick(X - 3.5, 0.5 + (3 - row) * CH - 0.75, front(row) - 0.8, X + 3.5, 0.5 + (3 - row) * CH - 0.75, front(row) - 0.8, 0.82, chest);

  const cards: (Texture | null)[] = [];
  const labels: Texture[] = [];
  const all = Array.from({ length: N }, (_, i) => {
    const { row, col } = cell(i);
    const g = b.piece(
      [
        at(box(CW - 0.14, CH - 0.24, 0.17, { paint: PAINTS[i], bare: "none" }, 0.06), 0, 0, -0.085),
        at(turned([[0, 0], [0.1, 0], [0.1, 0.09], [0.2, 0.16], [0.2, 0.25], [0.1, 0.3], [0, 0.3]], "brass", { seg: 24 }), 0, 0.28, 0, Math.PI / 2),
        at(box(CW - 0.3, 0.1, 1.7, { bare: "all", grain: "z" }, 0.03), 0, -CH / 2 + 0.2, -0.95),
        ...[-1, 1].map((s) => at(box(0.1, CH - 0.55, 1.7, { bare: "all", grain: "z" }, 0.03), s * (CW / 2 - 0.2), -0.1, -0.95)),
        at(box(CW - 0.4, 0.05, 1.0, { paint: "tomato", felt: true }, 0.02), 0, -CH / 2 + 0.27, -0.65),
      ],
      chest.body,
      (col - 1) * (CW + 0.06),
      y0(row),
      front(row),
    );
    // its card, folded down while it is shut
    const card = b.piece([at(box(1.96, 1.36, 0.07, { bare: "all" }, 0.025), 0, 0.68, 0)], g, 0, -CH / 2 + 0.3, -1.3);
    const mat = new MeshStandardMaterial({ color: "#F6EEDF", roughness: 0.7, envMapIntensity: 0.4 });
    const face = new Mesh(new PlaneGeometry(1.84, 1.24), mat);
    face.position.set(0, 0.68, 0.04);
    face.receiveShadow = true;
    card.add(face);
    // what is in it, painted on the front
    const label = drawn(b.s.stage, 384, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = ["cream", "sky", "pink"].includes(PAINTS[i]) ? PAINT.navy : PAINT.cream;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const name = b.s.shots["smaller-names"][i];
      let size = 62;
      do c.font = `700 ${size}px ${b.s.font}`;
      while (c.measureText(name).width > w - 24 && (size -= 2) > 20);
      c.fillText(name, w / 2, h / 2);
    });
    labels.push(label.texture);
    const tag = new Mesh(new PlaneGeometry(1.98, 0.66), new MeshStandardMaterial({ map: label.texture, transparent: true, roughness: 0.6, envMapIntensity: 0.5 }));
    tag.position.set(0, -0.27, 0.006);
    tag.receiveShadow = true;
    g.add(tag);
    const open = new Spring(0, 2.6, 0.55);
    b.press(g, chest, () => pick(i));
    return { g, card, mat, open, row, land: 0, off: 0, hand: null as boolean | null };
  });

  const d = drum(b, 0.6, 6.1, "cobalt", "tomato");
  const beats: number[] = [];
  const spot = (i: number) => {
    const c = cell(i);
    return [X + (c.col - 1) * (CW + 0.06), y0(c.row) - CH / 2 + 0.32 + R, front(c.row) + OUT - 0.72] as const;
  };
  all.forEach((a, i) => {
    const [x, y, z] = spot(i);
    path.hop(x, y, z, i ? 1.35 : 2.4);
    a.land = b.now;
    path.knock("drawer", 0.8);
    path.rest(1.15);
    a.off = b.now;
    beats.push(a.land + 0.6);
  });
  path.hop(0.6, d.top + R, 6.1, 1);
  const end = b.now;
  path.knock("drum");

  let at_ = -1;
  const pick = (i: number) => {
    const a = all[i];
    a.hand = !(a.open.x > 0.5);
    b.s.sound.knock(a.hand ? 300 : 230, 0.7);
    b.say({ open: a.hand ? i : -1 });
    b.s.stage.wake();
  };

  return {
    bench: b,
    best: all[0].land + 0.6,
    play: [all[0].land, all[N - 1].land + 0.5],
    beats,
    feed: [X - 2.4, 8, -0.4],
    views: b.s.narrow
      ? [
          { t: all[0].land, az: -16, el: 23, fit: ["machine"] },
          { t: all[N - 1].land, az: 9, el: 25, fit: ["machine"] },
        ]
      : [
          { t: all[0].land, az: -20, el: 22 },
          { t: all[N - 1].land, az: 8, el: 25 },
        ],
    async load() {
      await Promise.all(
        all.map(async (a, i) => {
          const url = b.s.shots.smaller[i];
          let t: Texture;
          if (url) {
            t = await picture(b.s.stage, url);
            const im = t.image as { width: number; height: number };
            // fill the card from the picture's top
            const k = im.width / im.height / (1.84 / 1.24);
            if (k > 1) {
              t.repeat.x = 1 / k;
              t.offset.x = (1 - 1 / k) / 2;
            } else {
              t.repeat.y = k;
              t.offset.y = 1 - k;
            }
          } else
            t = drawn(b.s.stage, 512, 344, (g, w, h) => {
              g.fillStyle = PAINT.cobalt;
              g.fillRect(0, 0, w, h);
              g.fillStyle = PAINT.marigold;
              g.beginPath();
              g.arc(w - 60, h - 10, 120, 0, 7);
              g.fill();
              g.fillStyle = PAINT.cream;
              g.font = `700 104px ${b.s.font}`;
              g.fillText("Web Dev", 30, 124);
              g.fillText("Club", 30, 222);
            }).texture;
          cards[i] = t;
          a.mat.map = t;
          a.mat.color.set("#ffffff");
          a.mat.needsUpdate = true;
          b.s.stage.wake();
        }),
      );
    },
    act: (n, v) => n === "drawer" && pick(v ?? 0),
    knock(n) {
      if (n === "drawer") b.s.sound.knock(210, 0.8);
      if (n === "drum") d.poke();
    },
    update(t, dt) {
      let more = d.update(t - end, dt);
      all.forEach((a, i) => {
        const script = easeInOut(clamp((t - a.land + 0.62) / 0.5)) * (1 - easeInOut(clamp((t - a.off - 0.12) / 0.45)));
        if (a.hand === null) a.open.set(script);
        else {
          a.open.to = a.hand ? 1 : 0;
          if (a.open.step(dt)) more = true;
        }
        const o = a.open.x;
        a.g.position.z = front(a.row) + o * OUT + 0.06 * dip(t - a.land, 7, 20);
        const up = clamp((o - 0.62) / 0.38);
        a.card.rotation.x = -1.45 + 1.22 * up * up;
        // and is lifted out, near enough to be seen
        const big = easeInOut(clamp((o - 0.72) / 0.28));
        a.card.scale.setScalar(1 + 1.15 * big);
        a.card.position.z = -1.3 + 1.15 * big;
        // it comes up over the front as it stands
        a.card.position.y = -CH / 2 + 0.3 + 0.78 * up;
        a.card.visible = o > 0.3;
        if (script > 0.5 && at_ !== i) {
          at_ = i;
          b.say({ open: i });
        }
      });
      return more;
    },
    reset() {
      at_ = -1;
      all.forEach((a) => (a.hand = null));
    },
    dispose: () => [...cards, ...labels].forEach((t) => t?.dispose()),
  };
}

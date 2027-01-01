import { CanvasTexture, Group, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from "three";
import { Spring } from "../../../_worlds/kit/motion";
import { letter, lines, painted, type Pen } from "./art";
import { Bag, bent, block, orb, post, rod, sawn, Shades, turned, valance } from "./build";
import type { Kit, Stop, Tap } from "./hole";
import { C } from "./look";
import { FLOOR } from "./physics";
import { flamingo } from "./props/bits";
import { palms } from "./props/palm";

/* The clubhouse's souvenir stand. Each smaller project is a postcard on the
 * rack, with its own picture; pick one to read it. */

const CW = 1.72;
const CH = 1.24;

export type Card = { id: string; name: string; src: string | null };

export function shop(kit: Kit, cards: Card[], pick: (id: string) => void): Stop {
  const { look } = kit;
  const group = new Group();
  const stand = new Group();
  stand.rotation.y = 0.3;
  group.add(stand);
  const shades = new Shades();

  const slots: { g: Group; s: Spring; at: Vector3; tap: Tap; tilt: number }[] = [];
  let built: Group | null = null;
  let shape: boolean | null = null;

  /** The stand is built for the window: four across, or two. */
  function build(wide: boolean) {
    if (shape === wide) return;
    shape = wide;
    if (built) {
      stand.remove(built);
      built.traverse((o) => o instanceof Mesh && o.geometry.dispose());
    }
    built = new Group();
    const cols = wide ? 4 : 2;
    const rows = Math.ceil(cards.length / cols);
    const w = cols * (CW + 0.26) + 0.34;
    const h = rows * (CH + 0.3) + 0.3;
    const y0 = FLOOR + 1.25;
    const b = new Bag();
    b.add(block(w, h, 0.12, 0.05), C.blue, { y: y0 + h / 2, z: -0.1 });
    for (const s of [-1, 1]) {
      b.add(post(0.12, h + 2.0, 0.11, 0.03, 16), C.white, { x: s * (w / 2 + 0.06), y: FLOOR, z: -0.1 });
      b.add(orb(0.17, 18, 12), C.yellow, { x: s * (w / 2 + 0.06), y: FLOOR + h + 2.1, z: -0.1 });
    }
    // wire ledges the cards stand on
    for (let r = 0; r < rows; r++) {
      const y = y0 + 0.13 + (rows - 1 - r) * (CH + 0.3);
      b.add(block(w - 0.16, 0.05, 0.26, 0.02), C.white, { y: y - 0.02, z: 0.08 });
      b.add(rod(0.016, w - 0.2, 8), C.yellow, { y: y + 0.045, z: 0.2, rz: Math.PI / 2 });
    }
    // the counter
    b.add(block(w + 0.5, 0.95, 1.15, 0.08, 3), C.red, { y: FLOOR + 0.5, z: 0.62 });
    b.add(block(w + 0.72, 0.1, 1.38, 0.04), C.white, { y: FLOOR + 1.02, z: 0.62 });
    for (let i = 0; i < Math.round((w + 0.3) / 0.5); i++) b.add(block(0.36, 0.7, 0.05, 0.03), "#c42617", { x: -w / 2 + 0.12 + i * 0.5, y: FLOOR + 0.49, z: 1.2 });
    // awning
    const N = Math.round(w / 0.42) | 1;
    const aw = w + 0.9;
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N - 0.5) * aw;
      const c = i % 2 ? C.white : C.yellow;
      b.add(block(aw / N + 0.002, 0.05, 1.15, 0.012, 1), c, { x, y: FLOOR + h + 1.72, z: 0.32, rx: 0.42 });
      b.add(sawn(valance(aw / N, 0.17, 1), 0.03, 0.008, 10), c, { x, y: FLOOR + h + 1.31, z: 0.85 });
    }
    // on the counter: a bell, a globe with a palm in it, balls in a jar, pencils
    const top = FLOOR + 1.07;
    const l = -w / 2;
    b.add(post(0.2, 0.05, 0.2, 0.02, 22), C.plum, { x: l + 0.45, y: top, z: 0.75 });
    b.add(turned([[0.18, 0], [0.18, 0.03], [0.13, 0.12], [0, 0.16]], 22), C.yellow, { x: l + 0.45, y: top + 0.05, z: 0.75 });
    b.add(orb(0.03, 10, 8), C.white, { x: l + 0.45, y: top + 0.23, z: 0.75 });
    b.add(post(0.3, 0.16, 0.26, 0.04, 24), C.magenta, { x: l + 1.2, y: top, z: 0.8 });
    b.add(orb(0.17, 14, 10), C.white, { x: l + 1.2, y: top + 0.14, z: 0.8, s: [1.3, 0.35, 1.3] });
    b.add(bent([[0, 0, 0], [0.02, 0.12, 0], [0.07, 0.26, 0]], 0.022, 8, 8), C.wood, { x: l + 1.18, y: top + 0.18, z: 0.8 });
    for (let i = 0; i < 6; i++) b.add(orb(0.1, 10, 6), C.leafLight, { x: l + 1.25 + Math.cos(i * 1.05) * 0.08, y: top + 0.44 - (i % 2) * 0.03, z: 0.8 + Math.sin(i * 1.05) * 0.08, ry: -i * 1.05, rz: -0.35, s: [1.25, 0.16, 0.4] });
    const r = w / 2;
    // ten balls in a pile: four, three, three
    [4, 3, 3].forEach((n, row) => {
      for (let i = 0; i < n; i++) b.add(orb(0.12, 16, 12), [C.white, C.yellow, C.sky, C.white, C.magenta][(row * 4 + i) % 5], { x: r - 0.62 + i * 0.22 + (row === 1 ? 0.11 : 0), y: top + 0.12 + (row === 1 ? 0.19 : 0), z: 0.7 + (row === 2 ? 0.21 : row === 1 ? 0.06 : 0) });
    });
    built.add(b.mesh(look.paint));
    const glass = new Mesh(orb(0.34, 28, 20), new MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.22, roughness: 0.03, depthWrite: false }));
    glass.position.set(l + 1.2, top + 0.4, 0.8);
    built.add(glass);
    const name = painted(kit, Math.min(5, w * 0.72), 0.62, 170, (g: Pen, gw, gh) => letter(g, "Postcards", gw / 2, gh * 0.8, 92, kit.club, C.white, gw * 0.96), { clear: true });
    name.mesh.position.set(0, FLOOR + 0.5, 1.232);
    built.add(name.mesh);
    stand.add(built);

    slots.forEach((s, i) => {
      const c = i % cols;
      const q = Math.floor(i / cols);
      s.at.set((c - (cols - 1) / 2) * (CW + 0.26), y0 + 0.16 + CH / 2 + (rows - 1 - q) * (CH + 0.3), 0.07);
      s.tap.at.copy(s.at).applyAxisAngle(new Vector3(0, 1, 0), stand.rotation.y);
    });
  }

  cards.forEach((card, i) => {
    const g = new Group();
    const cv = document.createElement("canvas");
    cv.width = 640;
    cv.height = Math.round((640 * CH) / CW);
    const p = cv.getContext("2d")!;
    const tex = new CanvasTexture(cv);
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.anisotropy = 8;
    const paint = (img: ImageBitmap | null) => {
      const { width: w, height: h } = cv;
      const bar = 86;
      p.fillStyle = "#fff8ec";
      p.fillRect(0, 0, w, h);
      const bw = w - 40;
      const bh = h - bar - 24;
      if (img) {
        const k = Math.max(bw / img.width, bh / img.height);
        p.save();
        p.beginPath();
        p.rect(20, 20, bw, bh);
        p.clip();
        p.fillStyle = "#fff";
        p.fillRect(20, 20, bw, bh);
        p.drawImage(img, 20 + (bw - img.width * k) / 2, 20, img.width * k, img.height * k);
        p.restore();
        letter(p, card.name, w / 2, h - 30, 50, kit.club, C.plum, w - 70);
      } else {
        // big letters, as on a postcard from a town
        p.fillStyle = [C.yellow, C.sky, C.magenta][i % 3];
        p.fillRect(20, 20, w - 40, h - 40);
        for (let n = 0; n < 18; n++) {
          p.fillStyle = "rgba(255,255,255,.28)";
          p.beginPath();
          p.moveTo(w / 2, h * 0.62);
          p.arc(w / 2, h * 0.62, 700, (n / 18) * 6.2832, ((n + 0.5) / 18) * 6.2832);
          p.fill();
        }
        p.fillStyle = "#fff8ec";
        p.fillRect(0, 0, w, 20);
        p.fillRect(0, h - 20, w, 20);
        p.fillRect(0, 0, 20, h);
        p.fillRect(w - 20, 0, 20, h);
        p.font = `400 128px ${kit.club}`;
        const set = lines(p, card.name, w - 90);
        set.forEach((l, n) => {
          const y = h / 2 + (n - (set.length - 1) / 2) * 112 + 40;
          letter(p, l, w / 2 + 6, y + 7, 124, kit.club, C.plum, w - 90);
          letter(p, l, w / 2, y, 124, kit.club, C.red, w - 90);
        });
      }
      tex.needsUpdate = true;
      kit.stage.wake();
    };
    paint(null);
    if (card.src)
      fetch(card.src)
        .then((r) => r.blob())
        .then((b) => createImageBitmap(b, { resizeWidth: 1000, resizeQuality: "high" }))
        .then((b) => {
          paint(b);
          b.close();
        })
        .catch(() => {});
    const back = new Bag().add(block(CW, CH, 0.03, 0.012), C.white).mesh(look.matte);
    const face = new Mesh(new PlaneGeometry(CW - 0.02, CH - 0.02), new MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: "#fff", emissiveMap: tex, emissiveIntensity: 0.28 }));
    face.position.z = 0.0165;
    face.receiveShadow = true;
    g.add(back, face);
    stand.add(g);
    const tap: Tap = {
      at: new Vector3(),
      r: 0.82,
      go: () => {
        slots[i].s.v = 6;
        kit.sound.puff(1800, 0.4, 0.09);
        pick(card.id);
      },
    };
    slots.push({ g, s: new Spring(0, 2.6, 0.45), at: new Vector3(), tap, tilt: (((i * 37) % 11) / 11 - 0.5) * 0.07 });
  });
  build(true);

  const side = new Bag();
  flamingo(side, -6.6, 1.2, 0.2, 1);
  flamingo(side, -7.4, 0.3, 0.9, 0.85);
  shades.pool(-6.6, 1.2, 0.35, 0.3, "#7d1440", 0.5).pool(-7.4, 0.3, 0.3, 0.3, "#7d1440", 0.5).pool(0.2, 0.7, 5.2, 1.7, "#7d1440", 0.55);
  const trees = [
    { x: -5.9, z: -2.4, h: 5.6, turn: 0.4 },
    { x: 6.2, z: -2.8, h: 5.1, turn: 2.9 },
  ];
  for (const t of trees) shades.pool(t.x, t.z, 0.6, 0.6, "#7d1440", 0.65);
  const palm = palms(look, trees);
  group.add(side.mesh(look.gloss), shades.mesh(look.shade), ...palm.meshes);

  let over: Tap | null = null;
  const o = new Vector3();
  return {
    group,
    yaw: [0.42, 0.34],
    pitch: [0.3, 0.3],
    frame: (_n, wide) => {
      const k = wide ? [4.6, 5.7] : [2.45, 9.0];
      return [new Vector3(-k[0], FLOOR, 1.3), new Vector3(k[0], FLOOR, 1.3), new Vector3(-k[0], k[1], 0), new Vector3(k[0], k[1], 0)].map((p) => p.applyAxisAngle(o.set(0, 1, 0), 0.3));
    },
    taps: [...slots.map((s) => s.tap), ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1, go: () => palm.shake(i) }))],
    turn: (_n, wide) => build(wide),
    over(t) {
      over = t;
    },
    draw(dt) {
      let busy = palm.step(dt);
      for (const s of slots) {
        s.s.to = over === s.tap ? 1 : 0;
        if (s.s.step(dt)) busy = true;
        s.g.position.copy(s.at);
        s.g.position.z += s.s.x * 0.55;
        s.g.position.y += s.s.x * 0.12;
        s.g.rotation.set(-0.08 * (1 - s.s.x), 0, s.tilt * (1 - s.s.x));
        s.g.scale.setScalar(1 + s.s.x * 0.14);
      }
      return busy;
    },
  };
}

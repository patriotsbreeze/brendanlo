import { BufferGeometry, Color, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, damp, seeded, Spring } from "../../../../_worlds/kit/motion";
import { Bag, orb, rod, Shades } from "../build";
import { makeGreen } from "../green";
import type { Hole, Kit } from "../hole";
import { C, wind } from "../look";
import { FLOOR, type Field, type Loose, type Post } from "../physics";
import { makeFlag } from "../props/flag";
import { palms } from "../props/palm";
import { circle, join } from "../shape";

/* The cup is the pocket of a protein, and the ball is the drug. Bump the
 * phosphate tag and it docks beside the pocket, whose two sides move apart. */

/** A lump of protein: a ball with smaller balls pressed into it. */
function lump(r: number, seed: number, bumps: number): BufferGeometry {
  const g = mergeVertices(new IcosahedronGeometry(1, 14).deleteAttribute("normal").deleteAttribute("uv"));
  const rnd = seeded(seed);
  const at = Array.from({ length: bumps }, () => ({ v: new Vector3(rnd() * 2 - 1, rnd() * 1.6 - 0.6, rnd() * 2 - 1).normalize(), k: 0.1 + rnd() * 0.13, w: 0.4 + rnd() * 0.26, tone: rnd() }));
  const p = g.attributes.position;
  const col: number[] = [];
  const v = new Vector3();
  const low = new Color("#a3154f");
  const mid = new Color(C.magenta);
  const high = new Color("#ff6f9c");
  const c = new Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 0.86;
    let tone = 0;
    for (const b of at) {
      const d = v.distanceTo(b.v) / b.w;
      const k = b.k * Math.exp(-d * d);
      h += k;
      tone += k * (b.tone > 0.45 ? 2.6 : 0.7);
    }
    c.copy(low).lerp(mid, clamp((h - 0.84) * 4)).lerp(high, clamp(tone - 0.32) * 0.85);
    col.push(c.r, c.g, c.b);
    v.multiplyScalar(h * r);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function proteus(kit: Kit): Hole {
  const { look } = kit;
  const group = new Group();
  const wall = join(1.5, circle(0.1, 4.5, 1.25), circle(-0.5, 2.4, 1.5), circle(0.35, 0.2, 1.75), circle(0, -2.6, 2.35), circle(0, -4, 1.7));
  const cup = { x: 0, z: -3.7 };

  // shut enough to be a squeeze, open once the tag is on
  const open = new Spring(0, 1.1, 0.42);
  const L: Post = { x: -1, z: -2.55, r: 0.72, e: 0.35, hit: () => (wob[0].v += 5) };
  const R: Post = { x: 1, z: -2.55, r: 0.72, e: 0.35, hit: () => (wob[1].v += 5) };
  const wob = [new Spring(0, 2.3, 0.18), new Spring(0, 2.3, 0.18), new Spring(0, 1.8, 0.2)];
  const jaws = () => {
    const gap = 0.99 + open.x * 0.46;
    L.x = -gap;
    R.x = gap;
  };
  jaws();
  let docked = false;
  let fly = -1;
  const TAG = { x: -0.62, z: 1.35 };
  const tag: Loose = {
    ...TAG,
    vx: 0,
    vz: 0,
    r: 0.36,
    mass: 0.12,
    drag: 2.4,
    hit() {
      dock();
    },
  };
  const from = new Vector3();
  const dock = () => {
    if (docked || fly >= 0) return;
    fly = 0;
    from.set(tag.x, 0.42, tag.z);
    tag.off = true;
    kit.sound.knock(1050, 0.6, 0.35);
  };
  const field: Field = {
    wall,
    posts: [L, R, { x: -1.75, z: -3.9, r: 0.55, e: 0.4 }, { x: 1.75, z: -3.9, r: 0.55, e: 0.4 }],
    bars: [],
    loose: [tag],
    cups: [cup],
  };

  const bag = new Bag();
  const shades = new Shades();
  const { turf } = makeGreen(look, bag, shades, { wall, bounds: { x0: -3.4, x1: 3.4, z0: -6.8, z1: 6.6 }, cups: [cup], kerb: [C.plum, C.magenta, 0.62] });

  // the protein: a body behind the cup and two sides that move
  const skin = new MeshStandardMaterial({ vertexColors: true, roughness: 0.2 });
  const amp = { value: 0 };
  skin.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.uniforms.uAmp = amp;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uWind; uniform float uAmp;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat wv = sin(uWind * 2.1 + position.x * 3.1 + position.z * 2.3) + sin(uWind * 1.6 + position.y * 3.7); transformed += normal * wv * (0.022 + uAmp);");
  };
  const mass = (r: number, seed: number, bumps: number, x: number, y: number, z: number, s: [number, number, number]) => {
    const m = new Mesh(lump(r, seed, bumps), skin);
    m.castShadow = m.receiveShadow = true;
    m.position.set(x, y, z);
    m.scale.set(...s);
    group.add(m);
    return m;
  };
  const body = mass(1.55, 5, 26, 0, 0.7, -5.75, [1.5, 1, 0.9]);
  mass(1.05, 9, 18, -2.35, 0.35, -4.55, [1, 0.95, 1.15]);
  mass(1.05, 13, 18, 2.4, 0.2, -4.6, [1, 0.75, 1.15]);
  const left = mass(0.82, 21, 14, -1, 0.12, -2.75, [1.02, 0.66, 1.15]);
  const right = mass(0.82, 34, 14, 1, 0.12, -2.75, [1.02, 0.6, 1.15]);
  shades.pool(0, -5.6, 3.4, 2, "#7d1440", 0.7).pool(-1.1, -2.75, 1.2, 1.2, "#033d2a", 0.65, 0.007).pool(1.1, -2.75, 1.2, 1.2, "#033d2a", 0.65, 0.007);

  // the tag, a phosphate: one yellow in the middle of four red
  const tb = new Bag();
  tb.add(orb(0.24, 24, 18), C.yellow);
  for (const [x, y, z] of [
    [0, 0.36, 0],
    [0.34, -0.12, 0],
    [-0.17, -0.12, 0.3],
    [-0.17, -0.12, -0.3],
  ]) {
    tb.add(orb(0.175, 20, 14), C.red, { x, y, z });
    tb.add(rod(0.06, 0.36, 10), C.white, { x: x / 2, y: y / 2, z: z / 2, rz: x === 0 ? 0 : Math.PI / 2 - 0.34, ry: -Math.atan2(z, x || 1e-6) });
  }
  const mark = new Group();
  mark.add(tb.mesh(look.gloss));
  group.add(mark);
  const site = new Vector3(-1.95, 1.28, -3.15);

  const flag = makeFlag(look, cup.x, cup.z, C.white, C.magenta, 2.7);
  const trees = [
    { x: -4.2, z: -1.6, h: 4.3, turn: 0.8 },
    { x: 5.4, z: -5.2, h: 4.2, turn: 2.8 },
  ];
  for (const t of trees) shades.pool(t.x, t.z, 0.5, 0.5, "#7d1440", 0.65);
  // loose molecules about the green, like garden balls
  for (const [x, z, r, c] of [[-2.7, 1.9, 0.3, C.yellow], [-3.05, 2.4, 0.2, C.sky], [2.6, -0.3, 0.24, C.sky], [2.2, 4.3, 0.28, C.yellow]] as const) {
    bag.add(orb(r, 22, 16), c, { x, y: FLOOR + r, z });
    shades.pool(x, z, r * 1.3, r * 1.3, "#7d1440", 0.7);
  }
  const palm = palms(look, trees);
  group.add(turf, bag.mesh(look.gloss), shades.mesh(look.shade), flag.group, ...palm.meshes);

  let bob = 0;
  let t0 = 0;
  return {
    id: "proteus",
    group,
    field,
    yaw: 0.44,
    tee: { x: 0.1, z: 4.6 },
    cup,
    frame: [new Vector3(-1.2, FLOOR, 5.9), new Vector3(1.4, FLOOR, 5.9), new Vector3(-3.4, 0, 1), new Vector3(3.4, 1, -4.6), new Vector3(-3.4, 1, -4.6), new Vector3(0, 2.6, -6.6), new Vector3(-1.6, 1.4, -7.2)],
    close: [new Vector3(-3.2, 0, -1.4), new Vector3(3.2, 0, -1.4), new Vector3(0, 2.4, -6.6), new Vector3(-3.3, 1, -4.6), new Vector3(3.3, 1, -4.6)],
    taps: [
      { at: mark.position, r: 0.5, go: () => (docked ? undock() : dock()) },
      { at: new Vector3(0, 0.9, -5.4), r: 1.6, go: () => ((wob[2].v += 9), kit.sound.knock(120, 0.7, 0.3)) },
      { at: left.position, r: 0.85, go: () => void (wob[0].v += 9) },
      { at: right.position, r: 0.85, go: () => void (wob[1].v += 9) },
      ...trees.map((t, i) => ({ at: new Vector3(t.x + 0.6, t.h * 0.8, t.z), r: 1, go: () => palm.shake(i) })),
    ],
    bits: () => [
      new Bag().add(orb(0.11, 14, 10), C.magenta).geometry(),
      new Bag().add(orb(0.08, 12, 8), C.yellow).add(orb(0.06, 10, 8), C.red, { x: 0.11 }).add(orb(0.06, 10, 8), C.red, { x: -0.08, z: 0.08 }).geometry(),
      new Bag().add(orb(0.07, 12, 8), C.sky).geometry(),
    ],
    reset() {
      undock();
      Object.assign(tag, { ...TAG, vx: 0, vz: 0, off: false });
      fly = -1;
    },
    sink() {
      // it holds on
      open.to = docked ? 0.35 : -0.12;
      wob.forEach((w) => (w.v += 7));
    },
    draw(dt, _t, ball, run) {
      let busy = run;
      t0 += dt;
      bob = run ? Math.sin(t0 * 2.2) * 0.05 : damp(bob, 0, 4, dt);
      if (fly >= 0) {
        fly = Math.min(1, fly + dt / 0.55);
        const k = 1 - (1 - fly) ** 2;
        mark.position.lerpVectors(from, site, k);
        mark.position.y += Math.sin(fly * Math.PI) * 1.3;
        mark.rotation.set(fly * 7, fly * 5, 0);
        if (fly >= 1) {
          fly = -1;
          docked = true;
          open.to = 1;
          wob.forEach((w) => (w.v += 8));
          kit.sound.knock(330, 0.9, 0.3);
          kit.fx.ring(new Vector3(site.x + group.position.x, site.y, site.z + group.position.z), 1.1, C.yellow, 0.7);
        }
        busy = true;
      } else if (docked) {
        mark.position.copy(site);
        mark.position.x -= open.x * 0.3 - 0.3;
      } else mark.position.set(tag.x, 0.42 + bob, tag.z);
      for (const s of [open, ...wob]) if (s.step(dt)) busy = true;
      jaws();
      left.position.x = L.x - 0.04;
      right.position.x = R.x + 0.04;
      [left, right, body].forEach((m, i) => {
        const w = wob[i].x * 0.16;
        const b = i === 2 ? [1.5, 1, 0.9] : [1.02, 0.63, 1.15];
        m.scale.set(b[0] * (1 + w), b[1] * (1 - w), b[2] * (1 + w * 0.6));
      });
      amp.value = 0;
      return [busy, flag.step(dt, ball), palm.step(dt)].some(Boolean);
    },
  };
  function undock() {
    docked = false;
    open.to = 0;
    Object.assign(tag, { ...TAG, vx: 0, vz: 0, off: false });
  }
}

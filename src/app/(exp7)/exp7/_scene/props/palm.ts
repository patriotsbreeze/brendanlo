import { BufferAttribute, BufferGeometry, Color, InstancedMesh, Object3D } from "three";
import { Spring } from "../../../../_worlds/kit/motion";
import { bent, Bag, orb } from "../build";
import { C, type Look } from "../look";
import { FLOOR } from "../physics";

/* Palms. One trunk and one crown, stood about with different turns, sizes
 * and leans; each can be shaken. */

export type Palm = { x: number; z: number; h?: number; turn?: number };

function crown(): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const dark = new Color(C.leaf);
  const light = new Color(C.leafLight);
  const c = new Color();
  const FR = 11;
  for (let f = 0; f < FR; f++) {
    const a = (f / FR) * 6.2832 + (f % 2) * 0.12;
    const low = f % 2;
    const len = low ? 1.45 : 1.7;
    const at = (t: number): [number, number] => [t * len, (low ? 0.18 : 0.62) * Math.sin(t * 2.1) - t * t * (low ? 1.15 : 0.75)];
    const N = 15;
    const put = (x: number, y: number, z: number, shade: number, nx: number, nz: number) => {
      pos.push(x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a));
      nor.push(nx * Math.cos(a) - nz * Math.sin(a), 0.85, nx * Math.sin(a) + nz * Math.cos(a));
      c.copy(dark).lerp(light, shade);
      col.push(c.r, c.g, c.b);
    };
    for (let i = 0; i < N; i++) {
      const t0 = 0.08 + (i / N) * 0.92;
      const t1 = 0.08 + ((i + 1.35) / N) * 0.92;
      const [x0, y0] = at(t0);
      const [x1, y1] = at(Math.min(1, t1));
      const w = 0.4 * Math.sin(Math.min(1, t0 * 1.15 + 0.12) * Math.PI) ** 0.7 + 0.05;
      for (const s of [-1, 1]) {
        const tip = [x0 + 0.2, (y0 + y1) / 2 - w * 0.34, s * w];
        put(x0, y0, 0, 0.1, 0, s * 0.3);
        put(x1, y1, 0, 0.35, 0, s * 0.3);
        put(tip[0], tip[1], tip[2], 0.55 + 0.45 * (i % 2), 0.2, s * 0.55);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  return g;
}

function trunk(): BufferGeometry {
  const b = new Bag();
  const r = (t: number) => {
    const k = (t * 11) % 1;
    return 0.17 - t * 0.075 + (1 - k) * 0.028 + (t < 0.06 ? 0.05 : 0);
  };
  b.add(
    bent(
      [
        [0, 0, 0],
        [0.05, 0.3, 0],
        [0.2, 0.62, 0],
        [0.45, 1, 0],
      ],
      r,
      44,
      18,
    ),
    (_x, y) => (Math.floor(y * 11.4) % 2 ? "#d9925a" : "#b96d3f"),
  );
  for (const [x, z] of [
    [0.36, 0.07],
    [0.5, -0.09],
    [0.55, 0.06],
  ])
    b.add(orb(0.1, 12, 8), "#8a4a24", { x, y: 0.965, z, s: [0.75, 0.3, 0.75] });
  return b.geometry();
}

export function palms(look: Look, list: Palm[]) {
  const stems = new InstancedMesh(trunk(), look.paint, list.length);
  const heads = new InstancedMesh(crown(), look.leaf, list.length);
  for (const m of [stems, heads]) {
    m.castShadow = true;
    m.frustumCulled = false;
  }
  stems.receiveShadow = true;
  const shake = list.map(() => new Spring(0, 2.1, 0.13));
  const o = new Object3D();
  const place = () => {
    list.forEach((p, i) => {
      const h = p.h ?? 3.4;
      const lean = shake[i].x;
      o.position.set(p.x, FLOOR, p.z);
      o.rotation.set(lean * 0.25, p.turn ?? 0, lean * 0.3, "YXZ");
      o.scale.set(h * 0.62, h, h * 0.62);
      o.updateMatrix();
      stems.setMatrixAt(i, o.matrix);
      // the crown sits on the bent top and swings a little further
      o.translateX(0.45 * h * 0.62);
      o.translateY(h * 0.985);
      o.rotation.z += lean * 0.5;
      o.scale.setScalar(h * 0.3);
      o.updateMatrix();
      heads.setMatrixAt(i, o.matrix);
    });
    stems.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  };
  place();
  return {
    meshes: [stems, heads],
    shake(i: number) {
      shake[i].v = 7;
    },
    step(dt: number): boolean {
      let busy = false;
      for (const s of shake) if (s.step(dt)) busy = true;
      if (busy) place();
      return busy;
    },
  };
}

import { InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Color, Vector3, Vector4, SphereGeometry } from "three";
import { dress } from "./build";
import type { Kit } from "./lot";
import { lin } from "./palette";
import { halo, LAMPS, shared, type paint } from "./paint";

/* Every bulb on the street in two draw calls: the beads and their glow. And
 * the few lamps near enough to light what you are looking at. */

export function bulbs(kit: Kit, skin: ReturnType<typeof paint>) {
  const all = kit.bulbs;
  const g = dress(new SphereGeometry(1, 7, 4), "#ffffff", { glow: 1 });
  const beads = new InstancedMesh(g, skin, all.length);
  const m = new Matrix4();
  const mat = new Float32Array(all.length * 4);
  const at = new Float32Array(all.length * 4);
  const hue = new Float32Array(all.length * 4);
  all.forEach((b, i) => {
    beads.setMatrixAt(i, m.makeScale(b.r, b.r, b.r).setPosition(b.at));
    beads.setColorAt(i, new Color(b.color).multiplyScalar(1));
    mat.set([0.6, 1, b.lamp, 0], i * 4);
    at.set([b.at.x, b.at.y, b.at.z, b.halo], i * 4);
    const c = lin(b.color);
    hue.set([c[0] * b.bright, c[1] * b.bright, c[2] * b.bright, b.lamp], i * 4);
  });
  g.setAttribute("mat", new InstancedBufferAttribute(mat, 4));
  beads.frustumCulled = false;
  const q = new InstancedBufferGeometry();
  const plane = new PlaneGeometry(1, 1);
  q.index = plane.index;
  q.setAttribute("position", plane.getAttribute("position"));
  q.setAttribute("at", new InstancedBufferAttribute(at, 4));
  q.setAttribute("hue", new InstancedBufferAttribute(hue, 4));
  q.instanceCount = all.length;
  const glow = new Mesh(q, halo());
  glow.frustumCulled = false;
  glow.renderOrder = 5;
  kit.street.add(beads, glow);
}

/** Hand the shader the lamps nearest to where you look. Those further off
 * fade out before they are swapped, so none is seen to jump. */
export function lamps(kit: Kit) {
  const at = shared.uLampAt.value as Vector4[];
  const col = shared.uLampCol.value as Vector3[];
  const lit = shared.uLit.value as Float32Array;
  const list = kit.glows.map((g) => ({ g, d: 0 }));
  return (near: Vector3) => {
    for (const k of list) k.d = k.g.at.distanceTo(near) - k.g.reach;
    list.sort((a, b) => a.d - b.d);
    const edge = list[at.length]?.d ?? 1e3;
    for (let i = 0; i < at.length; i++) {
      const k = list[i];
      if (!k) {
        col[i].set(0, 0, 0);
        continue;
      }
      const f = Math.min(1, Math.max(0, (edge - k.d) / 2.5)) * lit[k.g.lamp];
      at[i].set(k.g.at.x, k.g.at.y, k.g.at.z, k.g.reach);
      col[i].set(k.g.color[0] * f, k.g.color[1] * f, k.g.color[2] * f);
    }
  };
}
export { LAMPS };

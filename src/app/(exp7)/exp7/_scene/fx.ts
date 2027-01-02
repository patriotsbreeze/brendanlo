import { Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, RingGeometry, SphereGeometry, Vector3, type BufferGeometry } from "three";
import type { Look } from "./look";
import { FLOOR } from "./physics";

/* Dust when something is hit, rings that spread, and what flies up out of
 * the cup when the ball goes in. */

type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; b: number; va: number; vb: number; s: number; age: number; life: number };

export function makeFx(look: Look, reduced: boolean) {
  const group = new Group();
  const o = new Object3D();

  const PUFFS = 48;
  const puffs = new InstancedMesh(new SphereGeometry(1, 10, 8), new MeshBasicMaterial({ color: "#ffe9d2", transparent: true, opacity: 0.85 }), PUFFS);
  puffs.frustumCulled = false;
  puffs.count = PUFFS;
  const dust: Bit[] = [];
  group.add(puffs);

  const rings: { m: Mesh; age: number; life: number; r: number }[] = [];
  for (let i = 0; i < 5; i++) {
    const m = new Mesh(new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#fff", transparent: true, depthWrite: false }));
    m.visible = false;
    m.renderOrder = 3;
    group.add(m);
    rings.push({ m, age: 9, life: 1, r: 1 });
  }
  let ringAt = 0;

  let bits: { mesh: InstancedMesh; list: Bit[] }[] = [];

  const put = (mesh: InstancedMesh, i: number, b: Bit | null, s: number) => {
    if (b) {
      o.position.set(b.x, b.y, b.z);
      o.rotation.set(b.a, b.b, 0);
    }
    o.scale.setScalar(b ? Math.max(0.0001, s) : 0.0001);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  };
  for (let i = 0; i < PUFFS; i++) put(puffs, i, null, 0);

  return {
    group,
    puff(x: number, y: number, z: number, n: number, force = 1) {
      if (reduced) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28;
        const v = (0.5 + Math.random()) * force;
        dust.push({ x, y, z, vx: Math.cos(a) * v, vy: 0.4 + Math.random() * force, vz: Math.sin(a) * v, a: 0, b: 0, va: 0, vb: 0, s: 0.05 + Math.random() * 0.07, age: 0, life: 0.35 + Math.random() * 0.25 });
      }
      while (dust.length > PUFFS) dust.shift();
    },
    ring(at: Vector3, r: number, color: string, life = 0.7) {
      const k = rings[ringAt++ % rings.length];
      k.m.position.copy(at);
      (k.m.material as MeshBasicMaterial).color.set(color);
      Object.assign(k, { age: 0, life, r });
    },
    /** Throw these shapes up from a point. */
    burst(shapes: BufferGeometry[], at: Vector3, each = 14) {
      bits.forEach((b) => {
        group.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.dispose();
      });
      bits = [];
      if (reduced) return shapes.forEach((g) => g.dispose());
      bits = shapes.map((g) => {
        const mesh = new InstancedMesh(g, look.paint, each);
        mesh.castShadow = true;
        mesh.frustumCulled = false;
        group.add(mesh);
        const list = Array.from({ length: each }, () => {
          const a = Math.random() * 6.28;
          const v = 0.6 + Math.random() * 2.6;
          return {
            x: at.x,
            y: at.y,
            z: at.z,
            vx: Math.cos(a) * v,
            vy: 5.5 + Math.random() * 4.5,
            vz: Math.sin(a) * v,
            a: Math.random() * 6,
            b: Math.random() * 6,
            va: (Math.random() - 0.5) * 14,
            vb: (Math.random() - 0.5) * 14,
            s: 0.75 + Math.random() * 0.6,
            age: -Math.random() * 0.12,
            life: 2.6 + Math.random() * 0.9,
          };
        });
        list.forEach((b, i) => put(mesh, i, b, 0));
        return { mesh, list };
      });
    },
    step(dt: number): boolean {
      let busy = false;
      if (dust.length) {
        for (let i = dust.length - 1; i >= 0; i--) {
          const p = dust[i];
          p.age += dt;
          if (p.age > p.life) {
            dust.splice(i, 1);
            continue;
          }
          const k = Math.exp(-5 * dt);
          p.vx *= k;
          p.vz *= k;
          p.vy = p.vy * k - dt * 0.4;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
        }
        for (let i = 0; i < PUFFS; i++) {
          const p = dust[i];
          const t = p ? p.age / p.life : 0;
          put(puffs, i, p ?? null, p ? p.s * (0.6 + t * 1.6) * (1 - t * t) : 0);
        }
        puffs.instanceMatrix.needsUpdate = true;
        busy = true;
      }
      for (const r of rings) {
        r.age += dt;
        const t = r.age / r.life;
        r.m.visible = t < 1;
        if (t < 1) {
          r.m.scale.setScalar(r.r * (0.3 + 0.7 * (1 - (1 - t) ** 3)));
          (r.m.material as MeshBasicMaterial).opacity = 0.9 * (1 - t) ** 1.5;
          busy = true;
        }
      }
      for (const { mesh, list } of bits) {
        let alive = false;
        list.forEach((b, i) => {
          b.age += dt;
          if (b.age < 0 || b.age > b.life) return put(mesh, i, b, 0);
          alive = true;
          b.vy -= 13 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;
          b.a += b.va * dt;
          b.b += b.vb * dt;
          if (b.y < FLOOR + 0.1 && b.vy < 0) {
            b.y = FLOOR + 0.1;
            b.vy *= -0.4;
            b.vx *= 0.6;
            b.vz *= 0.6;
            b.va *= 0.5;
            b.vb *= 0.5;
          }
          put(mesh, i, b, b.s * Math.min(1, b.age * 9, (b.life - b.age) * 3));
        });
        if (alive) {
          mesh.instanceMatrix.needsUpdate = true;
          busy = true;
        }
        mesh.visible = alive;
      }
      return busy;
    },
  };
}

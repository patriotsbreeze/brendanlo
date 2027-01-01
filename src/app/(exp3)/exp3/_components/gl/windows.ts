import { Vector3, type BufferAttribute, type Ray } from "three";
import type { Kit, Pane } from "./lot";

/* Every window upstairs can be switched on and off, the way people do. A
 * window is a few faces inside its building's one mesh, so its glow is what
 * changes, and a press is measured against its rectangle. */

export function windows(kit: Kit) {
  const n = new Vector3();
  const p = new Vector3();
  const set = (w: Pane, on: boolean) => {
    const a = w.mesh.geometry.getAttribute("mat") as BufferAttribute;
    const t = w.mesh.geometry.getAttribute("tint") as BufferAttribute;
    for (let i = w.from; i < w.from + w.count; i++) {
      const g = a.getY(i);
      // what was lit goes dark and what was dark gets a lamp's light
      a.setY(i, on ? Math.abs(g) || 0.9 : 0);
      if (!keep.has(w)) continue;
      const c = keep.get(w)!;
      const k = (i - w.from) * 4;
      if (on) t.setXYZW(i, c[k], c[k + 1], c[k + 2], c[k + 3]);
      else t.setXYZW(i, c[k] * 0.12, c[k + 1] * 0.2, c[k + 2] * 0.42 + 0.02, c[k + 3]);
    }
    a.needsUpdate = t.needsUpdate = true;
    w.on = on;
  };
  const keep = new Map<Pane, Float32Array>();
  const glowing = new Map<Pane, Float32Array>();
  function flip(w: Pane) {
    const t = w.mesh.geometry.getAttribute("tint") as BufferAttribute;
    const a = w.mesh.geometry.getAttribute("mat") as BufferAttribute;
    if (!keep.has(w)) {
      // a window that starts dark is given a warm room to show
      const c = new Float32Array(w.count * 4);
      const g = new Float32Array(w.count);
      for (let i = 0; i < w.count; i++) {
        g[i] = w.on ? a.getY(w.from + i) : 0.9;
        c.set(w.on ? [t.getX(w.from + i), t.getY(w.from + i), t.getZ(w.from + i), t.getW(w.from + i)] : [1, 0.56, 0.2, 1], i * 4);
      }
      keep.set(w, c);
      glowing.set(w, g);
    }
    const on = !w.on;
    set(w, on);
    if (on) {
      const g = glowing.get(w)!;
      for (let i = 0; i < w.count; i++) a.setY(w.from + i, g[i]);
      a.needsUpdate = true;
    }
  }
  return {
    /** The window a ray goes through, and how far off it is. */
    find(ray: Ray) {
      let best: { pane: Pane; at: Vector3; d: number } | null = null;
      for (const w of kit.panes) {
        n.set(-w.side, 0, 0);
        const k = ray.direction.dot(n);
        if (k > -0.05) continue;
        const d = p.copy(w.at).sub(ray.origin).dot(n) / k;
        if (d < 0 || d > 60 || (best && d > best.d)) continue;
        p.copy(ray.direction).multiplyScalar(d).add(ray.origin);
        if (Math.abs(p.z - w.at.z) < w.w / 2 && Math.abs(p.y - w.at.y) < w.h / 2) best = { pane: w, at: p.clone(), d };
      }
      return best;
    },
    flip,
  };
}

import { AdditiveBlending, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import type { Stage } from "../../../_worlds/kit/stage";
import { drawn } from "../../../_worlds/kit/textures";
import { WALL_Z } from "./layout";
import type { Glow } from "./light";

/* Now and then a car goes by outside: its headlights come in at the little
 * window and slide along the panelling. With every set off it is most of the
 * light there is. */

const EVERY = 21;
const LASTS = 3.4;

export function car(stage: Stage, glow: Glow, win: { x: number; y: number }, reach: number) {
  const pic = drawn(stage, 256, 128, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.filter = "blur(7px)";
    g.fillStyle = "#fff";
    // two panes, leaning the way light does through a high window
    for (const x of [42, 132]) {
      g.beginPath();
      g.moveTo(x, 30);
      g.lineTo(x + 78, 30);
      g.lineTo(x + 62, 98);
      g.lineTo(x - 16, 98);
      g.fill();
    }
    g.filter = "none";
  });
  const mat = new MeshBasicMaterial({ map: pic.texture, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false, color: "#ffc27a" });
  const mesh = new Mesh(new PlaneGeometry(1.7, 0.85), mat);
  mesh.position.set(win.x, win.y - 0.5, WALL_Z + 0.02);
  mesh.renderOrder = 2;
  const base = glow.uniforms.uWinC.value.clone();
  return {
    mesh,
    step(t: number, still: boolean) {
      const p = still ? -1 : ((t + 9) % EVERY) / LASTS;
      const k = p >= 0 && p < 1 ? Math.sin(p * Math.PI) ** 1.4 : 0;
      mesh.visible = k > 0.002;
      mat.opacity = k * 0.42;
      mesh.position.x = win.x - p * p * reach;
      mesh.scale.x = 1 + p * 0.9;
      glow.uniforms.uWinC.value.copy(base).multiplyScalar(1 + k * 1.6);
    },
  };
}

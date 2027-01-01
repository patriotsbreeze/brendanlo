import { CanvasTexture, Group, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, SRGBColorSpace, Vector3 } from "three";
import { Spring } from "../../../_worlds/kit/motion";
import { C } from "./look";
import { R, type Ball } from "./physics";

/* What the solver's ball looks like: dimpled, with a painted band and a star
 * so you can see it roll, and soft enough to squash when it hits something. */

export function makeBall() {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fff6ea";
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = C.red;
  g.fillRect(0, 116, 512, 24);
  const bump = document.createElement("canvas");
  bump.width = 512;
  bump.height = 256;
  const b = bump.getContext("2d")!;
  b.fillStyle = "#fff";
  b.fillRect(0, 0, 512, 256);
  // rows of dimples, fewer toward the poles so they stay round
  for (let j = 1; j < 14; j++) {
    const v = j / 14;
    const n = Math.round(26 * Math.sin(v * Math.PI));
    for (let i = 0; i < n; i++) {
      const x = ((i + (j % 2) / 2) / n) * 512;
      const rx = 7.4 / Math.sin(v * Math.PI);
      for (const ox of [0, x > 480 ? -512 : 512]) {
        b.fillStyle = "#777";
        b.beginPath();
        b.ellipse(x + ox, v * 256, rx, 7.2, 0, 0, 7);
        b.fill();
        g.fillStyle = "rgba(120,40,70,.11)";
        g.beginPath();
        g.ellipse(x + ox, v * 256, rx, 7.2, 0, 0, 7);
        g.fill();
      }
    }
  }
  const map = new CanvasTexture(cv);
  map.colorSpace = SRGBColorSpace;
  const geo = new SphereGeometry(R, 32, 24);
  const skin = new Mesh(geo, new MeshStandardMaterial({ map, bumpMap: new CanvasTexture(bump), bumpScale: 1.2, roughness: 0.25, emissive: "#fff0dc", emissiveIntensity: 0.12 }));
  skin.castShadow = true;
  // the outer one is turned to the knock and squashed, the skin rolls inside it
  const mesh = new Group();
  mesh.add(skin);

  const spin = new Quaternion();
  const q = new Quaternion();
  const axis = new Vector3();
  const squash = new Spring(0, 7, 0.32);
  const way = new Vector3(0, 1, 0);
  const turn = new Quaternion();
  const back = new Quaternion();

  return {
    mesh,
    /** A knock along (x, y, z). */
    squash(x: number, y: number, z: number, k: number) {
      way.set(x, y, z).normalize();
      squash.v = -Math.min(k, 9) * 3.4;
    },
    show(b: Ball, ox: number, oz: number, dt: number): boolean {
      const v = Math.hypot(b.vx, b.vz);
      if (v > 0.001 && !b.in) {
        axis.set(b.vz / v, 0, -b.vx / v);
        spin.premultiply(q.setFromAxisAngle(axis, (v * dt) / R));
      }
      const busy = squash.step(dt);
      const s = Math.max(-0.45, Math.min(0.35, squash.x));
      mesh.position.set(b.x + ox, b.y, b.z + oz);
      turn.setFromUnitVectors(axis.set(0, 1, 0), way);
      back.copy(turn).invert();
      mesh.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5);
      mesh.quaternion.copy(turn);
      skin.quaternion.copy(back).multiply(spin);
      return busy || v > 0.001 || !b.ground;
    },
  };
}

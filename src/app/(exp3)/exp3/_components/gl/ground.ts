import { BufferAttribute, BufferGeometry, Matrix4, Mesh, PerspectiveCamera, WebGLRenderTarget, LinearMipmapLinearFilter, HalfFloatType, type Object3D } from "three";
import type { Stage } from "../../../../_worlds/kit/stage";
import { CURB_Y, KERB, type Kit } from "./lot";
import { C, lin } from "./palette";
import { paint, PAT, shared } from "./paint";
import { Build } from "./build";

/* The wet road and pavements. What they reflect is the street itself, drawn a
 * second time from under the road at half the size, and blurred by the
 * shader where the ground is only damp. */

const FAR = -112;
const NEARZ = 40;

export function ground(kit: Kit) {
  const pos: number[] = [];
  const tint: number[] = [];
  const mat: number[] = [];
  const idx: number[] = [];
  const plate = (x0: number, x1: number, y: number, color: string, pat: number) => {
    const n = 38;
    const base = pos.length / 3;
    const c = lin(color);
    for (let i = 0; i <= n; i++) {
      const z = NEARZ + ((FAR - NEARZ) * i) / n;
      for (const x of [x0, x1]) {
        pos.push(x, y, z);
        tint.push(...c, 1);
        mat.push(0.3, 0, 0, pat);
      }
      if (i) {
        const k = base + i * 2;
        idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k);
      }
    }
  };
  plate(-KERB, KERB, 0, C.asphalt, 0);
  plate(-60, -KERB - 0.16, CURB_Y, C.slab, PAT.slabs);
  plate(KERB + 0.16, 60, CURB_Y, C.slab, PAT.slabs);
  const g = new BufferGeometry();
  const n = pos.length / 3;
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("tint", new BufferAttribute(new Float32Array(tint), 4));
  g.setAttribute("mat", new BufferAttribute(new Float32Array(mat), 4));
  g.setIndex(idx);
  const road = new Mesh(g, paint("GROUND"));
  road.receiveShadow = true;

  const b = new Build();
  for (const s of [-1, 1])
    for (let z = NEARZ; z > FAR; z -= 2.4) b.box(0.2, CURB_Y + 0.035, 2.38, [s * (KERB + 0.09), -0.02, z - 1.2], C.kerb, { bevel: 0.025, gloss: 0.3, top: "#a8939a" });
  // manhole covers and a storm drain at the kerb
  for (const [x, z] of [[1.5, -5.5], [-1.9, -21], [1.2, -39], [-1.4, -58], [1.7, -76]]) {
    b.cyl(0.4, 0.4, 0.012, [x, 0, z], "#3d3a58", { seg: 24, gloss: 0.5, bevel: 0.004 });
    for (let i = 0; i < 5; i++) b.box(0.6 - Math.abs(i - 2) * 0.12, 0.006, 0.03, [x, 0.012, z + (i - 2) * 0.12], "#57506f", { bevel: 0, gloss: 0.5 });
  }
  const kerbs = b.mesh(kit.skin, { cast: false });
  kit.street.add(road, kerbs);
  return road;
}

export function mirror(stage: Stage, hide: Object3D[]) {
  const target = new WebGLRenderTarget(8, 8, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const cam = new PerspectiveCamera();
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
  const bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  // The world upside down, and the picture left for right as well: two flips,
  // so every face still winds the way three expects.
  const under = new Matrix4().makeScale(1, -1, 1);
  const across = new Matrix4().makeScale(-1, 1, 1);
  shared.uMirror.value = target.texture;
  shared.uMirrorOn.value = 1;
  const off = stage.onResize((w, h) => {
    const k = Math.min(0.75, 800 / Math.max(w, h));
    target.setSize(Math.max(8, Math.round(w * k)), Math.max(8, Math.round(h * k)));
  });
  return {
    /** Start on this picture's shaders (three makes a second set for it) with the rest, not at the first frame. */
    compile() {
      stage.renderer.setRenderTarget(target);
      stage.renderer.compile(stage.scene, stage.camera);
      stage.renderer.setRenderTarget(null);
    },
    draw() {
      const { renderer, scene, camera } = stage;
      camera.updateMatrixWorld();
      cam.matrixWorld.multiplyMatrices(under, camera.matrixWorld);
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.projectionMatrix.multiplyMatrices(across, camera.projectionMatrix);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      (shared.uMirrorAt.value as Matrix4).copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const was = hide.map((o) => o.visible);
      hide.forEach((o) => (o.visible = false));
      const auto = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = auto;
      hide.forEach((o, i) => (o.visible = was[i]));
    },
    dispose() {
      off();
      target.dispose();
      shared.uMirror.value = null;
      shared.uMirrorOn.value = 0;
    },
  };
}

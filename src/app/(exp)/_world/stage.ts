import {

  Color,
  DirectionalLight,
  HemisphereLight,
  LinearMipmapLinearFilter,
  NoToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
  type Scene,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { makePhone, type Phone } from "../exp/_gl/device";

/* What /exp1 and /exp2 share under their scenes: the renderer, one sun, and
 * the phone with the app captures on it. Each page has its own scene code
 * and its own canvas; /exp's engine isn't touched. */

export type StageOpts = { reduced: boolean; tier: "mid" | "high"; narrow: boolean; onFail(): void };

export function makeRenderer(canvas: HTMLCanvasElement, o: StageOpts) {
  // throws when WebGL2 is refused; the page then keeps its server markup
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  // flat colors sampled from his apps have to come out as they went in
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const cap = o.tier === "high" ? 2 : 1.5;
  let ratio = Math.min(window.devicePixelRatio || 1, cap);
  renderer.setPixelRatio(ratio);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();

  // Slow frames give back pixels, then the page gives up and shows its
  // server markup: the last 40 intervals while moving, 30 of them slow.
  const ring: number[] = [];
  let strikes = 0;
  const backoff = !/[?&]backoff=off\b/.test(window.location.search);
  function pace(ms: number, resize: () => void) {
    if (!backoff || ms > 400) return; // a hitch or a hidden tab says nothing
    ring.push(ms);
    if (ring.length < 40) return;
    const slow = ring.filter((x) => x > 42).length;
    ring.length = 0;
    if (slow < 30) return;
    if (ratio > 0.8) {
      ratio = Math.max(0.75, ratio - 0.35);
      renderer.setPixelRatio(ratio);
      resize();
    } else if (++strikes > 1) o.onFail();
  }
  return {
    renderer,
    env: env.texture,
    pace,
    dispose() {
      env.dispose();
      renderer.dispose();
    },
  };
}

/** One sun and the sky's fill, set so a flat surface facing up comes out in
 * its own color (Lambert divides by pi). r: how far the shadows reach. */
export function daylight(scene: Scene, r: number, size: number) {
  const sky = new HemisphereLight(0xffffff, new Color("#9fb0a6"), 1.35);
  const sun = new DirectionalLight(0xfffaf0, 2.25);
  sun.position.set(-0.55, 1.15, 0.5).multiplyScalar(r * 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r * 0.1, far: r * 6 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3;
  scene.add(sky, sun, sun.target);
  return { sun, sky };
}

/** Captures as textures, loaded once each. */
export function screens(renderer: WebGLRenderer, wake: () => void) {
  const held = new Map<string, Texture | null>();
  let dead = false;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return {
    get(url: string): Texture | null {
      if (held.has(url)) return held.get(url)!;
      held.set(url, null);
      fetch(url)
        .then((r) => r.blob())
        .then((b) => createImageBitmap(b))
        .then((bmp) => {
          if (dead) return bmp.close();
          const t = new Texture(bmp);
          t.colorSpace = SRGBColorSpace;
          t.flipY = false;
          t.anisotropy = aniso;
          t.generateMipmaps = true;
          t.minFilter = LinearMipmapLinearFilter;
          t.needsUpdate = true;
          held.set(url, t);
          wake();
        })
        .catch(() => {});
      return null;
    },
    dispose() {
      dead = true;
      held.forEach((t) => t?.dispose());
    },
  };
}

export { makePhone, type Phone };

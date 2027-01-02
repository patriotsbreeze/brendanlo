import {
  ACESFilmicToneMapping,
  Material,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
  type Object3D,
  type ToneMapping,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { WorldEnv } from "./useWorld";

/* The renderer, the camera and the loop. It draws only while something moves:
 * a frame callback returns true to be called again, and anything else that
 * changes the picture calls wake(). A hidden tab or a canvas off the screen
 * draws nothing.
 *
 * Slow frames give back pixels first, and only then is the page left without
 * its scene. ?backoff=off turns that off, for testing on a machine with no
 * GPU. */

export type StageOptions = {
  fov?: number;
  near?: number;
  far?: number;
  tone?: ToneMapping;
  exposure?: number;
  shadows?: boolean;
  /** three's neutral room, for reflections. How strong, or false for none. */
  room?: number | false;
};
/** seconds since the last frame (held to 1/20), and since the start. */
export type Frame = (dt: number, t: number) => boolean | void;

export type Stage = ReturnType<typeof makeStage>;

export function makeStage(env: WorldEnv, o: StageOptions = {}) {
  // throws where WebGL2 is refused: useWorld then goes flat
  const renderer = new WebGLRenderer({ canvas: env.canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = o.tone ?? ACESFilmicToneMapping;
  renderer.toneMappingExposure = o.exposure ?? 1;
  renderer.shadowMap.enabled = o.shadows ?? env.tier !== "low";
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(o.fov ?? 35, 1, o.near ?? 0.1, o.far ?? 200);

  let room: Texture | null = null;
  if (o.room !== false) {
    const pmrem = new PMREMGenerator(renderer);
    const r = new RoomEnvironment();
    room = pmrem.fromScene(r, 0.04).texture;
    r.dispose();
    pmrem.dispose();
    scene.environment = room;
    scene.environmentIntensity = o.room ?? 0.5;
  }

  const cap = { low: 1.25, mid: 1.5, high: 2 }[env.tier];
  let ratio = Math.min(window.devicePixelRatio || 1, cap);
  const size = { w: 1, h: 1 };
  const onSize = new Set<(w: number, h: number) => void>();
  let draw: () => void = () => renderer.render(scene, camera);

  function resize() {
    const w = Math.max(1, env.canvas.clientWidth);
    const h = Math.max(1, env.canvas.clientHeight);
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    onSize.forEach((f) => f(w, h));
    wake();
  }

  const frames = new Set<Frame>();
  let raf = 0;
  let last = 0;
  let clock = 0;
  let seen = true;
  let dead = false;
  let started = false;

  const backoff = !/[?&]backoff=off\b/.test(window.location.search);
  let slow = 0;
  let counted = 0;
  let strikes = 0;
  let crawl = false; // the frame before this one took over 400 ms too
  function pace(ms: number) {
    if (!backoff) return;
    // One long frame is a hitch or a hidden tab, and says nothing. Two together are
    // a machine that can't keep up: each counts for more, as there are so few.
    const long = ms > 400;
    const was = crawl;
    crawl = long;
    if (long && !was) return;
    const n = long ? 5 : 1;
    counted += n;
    if (ms > 42) slow += n;
    if (counted < 45) return;
    const bad = slow > 33;
    counted = slow = 0;
    if (!bad) return void (strikes = 0);
    if (ratio > 0.8) {
      ratio = Math.max(0.75, ratio - 0.35);
      resize();
    } else if (++strikes > 2) env.fail();
  }

  function tick(now: number) {
    raf = 0;
    if (dead) return;
    const ms = last ? now - last : 0;
    if (ms) pace(ms);
    if (dead) return;
    const dt = Math.min(ms / 1000, 1 / 20) || 1 / 60;
    clock += dt;
    let more = false;
    frames.forEach((f) => {
      if (f(dt, clock)) more = true;
    });
    if (dead) return;
    draw();
    last = more ? now : 0;
    if (more) ask();
  }
  function ask() {
    if (!raf && started && seen && !document.hidden && !dead) raf = requestAnimationFrame(tick);
  }
  /** Something changed: draw again. */
  function wake() {
    ask();
  }
  const shown = () => {
    last = 0;
    ask();
  };
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) shown();
  });
  io.observe(env.canvas);
  const ro = new ResizeObserver(resize);
  const lost = (e: Event) => {
    e.preventDefault();
    env.fail();
  };
  document.addEventListener("visibilitychange", shown);
  env.canvas.addEventListener("webglcontextlost", lost);

  return {
    env,
    renderer,
    scene,
    camera,
    size,
    wake,
    /** Runs every frame that is drawn. Return true while it is still moving. */
    frame(f: Frame) {
      frames.add(f);
      wake();
      return () => void frames.delete(f);
    },
    onResize(f: (w: number, h: number) => void) {
      onSize.add(f);
      f(size.w, size.h);
      return () => void onSize.delete(f);
    },
    /** Draw some other way than render(scene, camera). */
    drawWith(f: () => void) {
      draw = f;
      wake();
    },
    /** Compile without blocking, draw once, then say the page is live. Await
     * the textures of the first view before calling it. */
    async start() {
      resize();
      await renderer.compileAsync(scene, camera);
      if (dead) return;
      started = true;
      ro.observe(env.canvas);
      tick(performance.now());
      env.ready();
      ask();
    },
    dispose() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", shown);
      env.canvas.removeEventListener("webglcontextlost", lost);
      disposeAll(scene);
      room?.dispose();
      renderer.dispose();
    },
  };
}

/** Free everything under an object: geometries, materials, their textures. */
export function disposeAll(from: Object3D) {
  const done = new Set<unknown>();
  from.traverse((n) => {
    const m = n as Mesh;
    if (m.geometry && !done.has(m.geometry)) {
      done.add(m.geometry);
      m.geometry.dispose();
    }
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const mat of mats as Material[]) {
      if (done.has(mat)) continue;
      done.add(mat);
      for (const v of Object.values(mat))
        if (v instanceof Texture && !done.has(v)) {
          done.add(v);
          v.dispose();
        }
      mat.dispose();
    }
    (n as { shadow?: { dispose?(): void } }).shadow?.dispose?.();
  });
}

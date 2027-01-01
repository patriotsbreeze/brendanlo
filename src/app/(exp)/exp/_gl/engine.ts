import {
  LinearMipmapLinearFilter,
  NeutralToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Bleed, FrameInfo, GlScene, Rect, SceneCfg, SceneCtx, SceneId, SpotShow } from "./types";
import { later } from "./later";

/* The page's one WebGL renderer. Theater loads it, with show.ts, after idle
 * (a bare import() in an effect; it and kit.ts are the only code that
 * imports three, so three is its own lazy chunk); show.ts creates the
 * engine once and attaches its canvas to whichever 3d box is shown.
 * Switching boxes moves the canvas; there is never a second context.
 *
 * Each scene is a chunk of its own one level further down, loaded by
 * later.ts the first time its box is shown, so a visitor fetches only the
 * scenes they look at (spec-final 5: this group <= 146 KB gzip, each scene's
 * chunks capped on their own; scripts/exp-3d-check.mjs check 6).
 *
 * Renders on demand: a frame only when an input, a texture or a spring asks
 * for one, and none at rest. Frame pacing backs off the pixel ratio when
 * frames run slow and gives up (the page keeps its posters) if that isn't
 * enough. Screen captures share an LRU of four textures. */

export type EngineOpts = {
  reduced: boolean;
  narrow: boolean; // (max-width: 959px) or (pointer: coarse)
  tier: "mid" | "high";
  className: string; // the canvas's class (gl.module.css)
  /** false only for tests on software GL (?backoff=off): there every frame is slow */
  backoff?: boolean;
  onFrame(f: FrameInfo): void;
  onLost(): void;
  onRestored(): void;
  onFail(reason: string): void;
};

/** calls and triangles are the last frame's, every pass of it (a scene may
 * draw into a render target first); targets, the render targets live now. */
export type Stats = {
  calls: number;
  triangles: number;
  textures: number;
  targets: number;
  frames: number;
  scene: SceneId | null;
};

export interface Engine {
  canvas: HTMLCanvasElement;
  /** Can this engine draw that scene? */
  supports(id: SceneId): boolean;
  /** arrive: the settle of a switch between two 3d stages; from: the last
   * phone's screen rect in this box's px, for the carry (spec-final 3.4) */
  attach(box: HTMLElement, cfg: SceneCfg, o: { arrive: boolean; from?: Rect }): Promise<boolean>;
  detach(): void;
  /** The grab's offset (hands.ts), -1..1 of the scene's range; null is none. */
  point(nx: number | null, ny: number | null): void;
  /** Let go: drive gives the offset each frame until it says null (the
   * grab's settle). null is a grab starting: it stops the settle where it
   * is, and until the next hand() each frame a move draws is followed by a
   * probe, a frame callback that draws nothing, so the backoff samples how
   * soon the device could draw again (a held grab's frames come one a
   * move, never in a run, and a slow move's gaps say nothing). */
  hand(drive: ((dt: number) => [number, number] | null) | null): void;
  scroll(p: number): void;
  step(id: SceneId, k: number): void;
  /** The shown scene's step action (pickle-ai: select the player); false
   * if that scene isn't the one shown, has none, or the step was left
   * before it finished. */
  act(id: SceneId): Promise<boolean | "more">;
  /** A press on the shown scene's target (healthar's chest), if it is id. */
  press(id: SceneId, down: boolean): void;
  /** Box px to map units on the shown scene (sidewalk's tile), or null. */
  pick(x: number, y: number): { x: number; y: number } | null;
  /** Show or clear a spot check on that scene, shown or not (sidewalk);
   * true once its scan has shown. */
  spot(id: SceneId, s: SpotShow | null): Promise<boolean>;
  statuses(s: string[]): void;
  hover(x: number, y: number): string | null;
  resize(): void;
  setPaused(p: boolean): void;
  /** Draw the current scene once more and copy it to a fresh 2d canvas (the
   * still a phone box keeps when the canvas moves on), or null. */
  snapshot(): HTMLCanvasElement | null;
  stats(): Stats;
  dispose(): void;
}

type Factory = (ctx: SceneCtx, cfg: SceneCfg) => GlScene;
const FACTORIES: Partial<Record<SceneId, Factory>> = {
  vizweight: later(() => import("./viz").then((m) => m.createViz)),
  "pickle-ai": later(() => import("./court").then((m) => m.createCourt)),
  sidewalk: later(() => import("./city").then((m) => m.createCity)),
  healthar: later(() => import("./cpr").then((m) => m.createCpr)),
};

const LRU_MAX = 4;
// Backoff (pinBed's numbers): a window of 45 frame intervals while moving;
// more than 36 over 45 ms (under 22 fps) is a slow window.
const SLOW_MS = 45;
const WINDOW = 45;
const SLOW_OF_WINDOW = 36;
// Slow windows allowed at a pixel ratio of 1 before the page goes back to its
// posters. Two, so a desktop that starts at 1 (no ratio to give back) gets the
// same grace as one that steps down from 2.
const STRIKES = 2;

type Entry = { p: Promise<Texture>; tex: Texture | null; bmp: ImageBitmap | null; last: number; dead: boolean };

export function createEngine(opts: EngineOpts): Engine {
  const canvas = document.createElement("canvas");
  canvas.className = opts.className;
  canvas.setAttribute("aria-hidden", "true");
  // throws if WebGL2 is refused, or only a software fallback is on offer
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "default",
    failIfMajorPerformanceCaveat: true,
    preserveDrawingBuffer: false,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true; // only the city casts
  // PCFSoftShadowMap is removed in this three (it warns and falls back);
  // PCF with the sun's shadow.radius softens the walls' edges the same way.
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  // A frame may be more than one render() (pickle-ai draws its phone's view
  // into a target first): the counts are reset per frame, not per render.
  renderer.info.autoReset = false;

  // the room light the phone scenes reflect, baked once
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT: WebGLRenderTarget = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();

  // ---- pixel ratio, by tier and screen, lowered by the backoff
  // Narrow high is 2, not 1.5: the loop only draws on demand, so a sharp phone
  // screen costs little, and the backoff still steps it down on a slow phone.
  const dprMax = opts.narrow ? (opts.tier === "high" ? 2 : 1.25) : opts.tier === "high" ? 2 : 1.5;
  let dpr = Math.min(window.devicePixelRatio || 1, dprMax);

  // ---- textures
  const lru = new Map<string, Entry>();
  const owned: Texture[] = [];
  const bmps: ImageBitmap[] = [];
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  async function load(url: string): Promise<{ tex: Texture; bmp: ImageBitmap }> {
    const blob = await (await fetch(url)).blob();
    // Uploaded as decoded, top row first: scenes author their uvs from the
    // capture's top left (v down), so no flip option is needed anywhere.
    const bmp = await createImageBitmap(blob);
    const tex = new Texture(bmp);
    tex.colorSpace = SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = maxAniso;
    tex.generateMipmaps = true;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    return { tex, bmp };
  }

  function evict() {
    if (lru.size <= LRU_MAX) return;
    const keep = new Set<string>();
    scenes.forEach((s) => s.showing().forEach((u) => keep.add(u)));
    const old = [...lru.entries()]
      .filter(([u, e]) => !keep.has(u) && e.tex)
      .sort((a, b) => a[1].last - b[1].last);
    for (const [u, e] of old) {
      if (lru.size <= LRU_MAX) break;
      e.dead = true;
      e.tex!.dispose();
      e.bmp!.close();
      lru.delete(u);
    }
  }

  function screen(url: string): Promise<Texture> {
    const hit = lru.get(url);
    if (hit) {
      hit.last = performance.now();
      return hit.p;
    }
    const e: Entry = { p: null!, tex: null, bmp: null, last: performance.now(), dead: false };
    e.p = load(url).then(({ tex, bmp }) => {
      if (disposed || e.dead) {
        tex.dispose();
        bmp.close();
        throw new Error("evicted");
      }
      e.tex = tex;
      e.bmp = bmp;
      evict();
      return tex;
    });
    e.p.catch(() => lru.delete(url));
    lru.set(url, e);
    return e.p;
  }

  function peek(url: string): Texture | null {
    const e = lru.get(url);
    if (!e?.tex || e.dead) return null;
    e.last = performance.now();
    return e.tex;
  }

  async function texture(url: string): Promise<Texture> {
    const { tex, bmp } = await load(url);
    if (disposed) {
      tex.dispose();
      bmp.close();
      throw new Error("disposed");
    }
    owned.push(tex);
    bmps.push(bmp);
    return tex;
  }

  // render targets the scenes hold, for stats (a target leaves on dispose)
  const targets = new Set<WebGLRenderTarget>();
  function target(tw: number, th: number, o?: ConstructorParameters<typeof WebGLRenderTarget>[2]) {
    const t = new WebGLRenderTarget(tw, th, o);
    targets.add(t);
    t.addEventListener("dispose", () => targets.delete(t));
    return t;
  }

  const ctx: SceneCtx = {
    renderer,
    env: envRT.texture,
    reduced: opts.reduced,
    narrow: opts.narrow,
    tier: opts.tier,
    screen,
    peek,
    texture,
    target,
    invalidate,
  };

  // ---- scenes, kept (with their state) across attach and detach
  const scenes = new Map<SceneId, GlScene>();
  const pendingStep = new Map<SceneId, number>();
  let current: GlScene | null = null;
  let attachGen = 0;
  let lastStatuses: string[] | null = null;
  let drive: ((dt: number) => [number, number] | null) | null = null;
  // a grab is held (hand(null) until hand(drive)); the next frame callback
  // is its probe; a move asked for a frame since the last one
  let held = false;
  let probing = false;
  let moved = false;

  function sceneFor(cfg: SceneCfg): GlScene {
    let s = scenes.get(cfg.id);
    if (!s) {
      s = FACTORIES[cfg.id]!(ctx, cfg);
      scenes.set(cfg.id, s);
      // the statuses the map showed before the scene existed, at rest
      if (lastStatuses) s.statuses?.(lastStatuses, true);
    }
    return s;
  }

  // ---- the loop
  let raf = 0;
  let last = 0;
  let prevNow = 0;
  let frames = 0;
  let paused = false;
  let disposed = false;
  let w = 0;
  let h = 0;
  const ring: number[] = [];
  let strikes = 0;
  // the last frame uploaded a texture or compiled a shader: a one-off cost
  // (first sight of a scene, a step's new capture) that says nothing about
  // how fast the device draws, so the interval after it isn't sampled
  let hitch = false;

  function invalidate() {
    if (!raf && !paused && current && !disposed) raf = requestAnimationFrame(tick);
  }

  function tick(now: number) {
    raf = 0;
    if (!current || w < 2 || h < 2) return;
    if (probing) {
      probing = false;
      if (!moved) {
        if (!hitch) sample(now - prevNow);
        last = 0;
        return;
      }
    }
    moved = false;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    const continuing = last !== 0;
    last = now;
    const info = renderer.info;
    info.reset();
    const tex0 = info.memory.textures;
    const prog0 = info.programs?.length ?? 0;
    // the grab's settle, before the scene's own springs
    let driven = false;
    if (drive) {
      const r = drive(dt);
      current.point(r?.[0] ?? null, r?.[1] ?? null);
      if (r) driven = true;
      else drive = null;
    }
    // update may draw into a scene's render target (pickle-ai's phone view)
    const moving = current.update(dt) || driven;
    renderer.render(current.scene, current.camera);
    frames++;
    opts.onFrame(current.frame(w, h));
    if (continuing && !hitch) sample(now - prevNow);
    hitch = info.memory.textures !== tex0 || (info.programs?.length ?? 0) !== prog0;
    prevNow = now;
    if (moving) invalidate();
    else {
      last = 0;
      if (held) {
        probing = true;
        invalidate();
      }
    }
  }

  // Backoff (as /experimental's pin bed): of the last 45 frame intervals
  // while moving, more than 36 over 45 ms lowers the pixel ratio by 0.25,
  // down to 1; two slow windows at 1 give up. Only intervals between two
  // frames of one motion count (idle gaps never do), and not the one after
  // a texture upload or shader compile.
  function sample(ms: number) {
    if (opts.backoff === false) return;
    ring.push(ms);
    if (ring.length < WINDOW) return;
    const slow = ring.filter((x) => x > SLOW_MS).length;
    ring.length = 0;
    if (slow <= SLOW_OF_WINDOW) return;
    if (dpr > 1) {
      dpr = Math.max(1, dpr - 0.25);
      resize();
    } else if (++strikes >= STRIKES) opts.onFail("slow");
  }

  // the bleed show.ts sets on the box (--bl --bt --br --bb), inherited by the
  // canvas, and the part of the box to keep clear (--kx --ky --kw --kh)
  function bleedOf(): Bleed {
    const cs = getComputedStyle(canvas);
    const px = (n: string) => Math.max(0, parseFloat(cs.getPropertyValue(n)) || 0);
    const kw = px("--kw");
    const kh = px("--kh");
    const keep = kw && kh ? { x: px("--kx"), y: px("--ky"), w: kw, h: kh } : null;
    // --kb: px at the box's bottom the scene leaves to the pins stacked there
    // (a narrow desktop box): it composes above them and draws on over them,
    // as over any bleed
    return { l: px("--bl"), t: px("--bt"), r: px("--br"), b: px("--bb") + px("--kb"), keep };
  }

  // the drawing buffer's size and pixel ratio as last set, and whether the
  // canvas is showing the current scene's drawn picture (from attach's first
  // frame to the next attach or detach)
  let size = "";
  let shown = false;

  /** Draw now, not on the next frame, through tick so the pins move with it. */
  function redraw() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0; // a first frame again: it is never sampled, so no way back here
    probing = false;
    tick(performance.now());
  }

  function resize() {
    if (!current) return;
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    const bl = bleedOf();
    const nw = cw - bl.l - bl.r;
    const nh = ch - bl.t - bl.b;
    if (nw < 2 || nh < 2) return;
    w = nw;
    h = nh;
    // setSize empties the buffer even at the size it has, so only when it changed
    const key = `${cw}x${ch}@${dpr}`;
    const emptied = key !== size;
    if (emptied) {
      size = key;
      renderer.setPixelRatio(dpr);
      renderer.setSize(cw, ch, false);
    }
    current.layout(w, h, bl);
    renderer.shadowMap.needsUpdate = true;
    // an emptied canvas on screen is drawn again before it is painted, so
    // dragging a window edge never flashes the stage's bare field
    if (emptied && shown) redraw();
    else invalidate();
  }

  const ro = new ResizeObserver(() => resize());
  ro.observe(canvas);

  // ---- context
  const onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
    size = "";
    shown = false;
    opts.onLost();
  };
  const onRestored = () => opts.onRestored();
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const checkedIndex = (box: HTMLElement) =>
    [...box.querySelectorAll<HTMLInputElement>('input[type="radio"]')].findIndex((r) => r.checked);

  const engine: Engine = {
    canvas,
    supports: (id) => Boolean(FACTORIES[id]),
    async attach(box, cfg, o) {
      const gen = ++attachGen;
      if (!FACTORIES[cfg.id]) return false;
      const t0 = performance.now();
      // a settle cut short leaves its scene in its own pose
      if (drive) current?.point(null, null);
      drive = null;
      held = probing = false;
      const s = sceneFor(cfg);
      box.prepend(canvas);
      if (current !== s) current?.leave?.();
      current = s;
      shown = false;
      last = 0;
      ring.length = 0;
      resize();
      const k = checkedIndex(box);
      const pend = pendingStep.get(cfg.id);
      pendingStep.delete(cfg.id);
      if (k >= 0 || pend !== undefined) s.step(k >= 0 ? k : pend!, false);
      await s.ready();
      if (gen !== attachGen || disposed || current !== s) return false;
      // The settle starts once the textures are in, so a first visit (which
      // waits on the network) still gets it: its first frame is the one the
      // canvas fades in on.
      // The carry only if the scene was here at once: one that had to load
      // arrives after the sweep, so it settles in place instead.
      if (o.arrive && !opts.reduced) s.arrive(o.from && performance.now() - t0 < 100 ? o.from : undefined);
      // one frame now, with its textures, before the box goes live
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      tick(performance.now());
      shown = true;
      return true;
    },
    detach() {
      attachGen++;
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      if (drive) current?.point(null, null);
      drive = null;
      held = probing = false;
      current?.leave?.();
      current = null;
      shown = false;
      canvas.remove();
    },
    point(nx, ny) {
      drive = null;
      moved = true;
      current?.point(nx, ny);
    },
    hand(d) {
      drive = d;
      held = !d;
      if (d) invalidate();
    },
    scroll(p) {
      current?.scroll(p);
    },
    step(id, k) {
      const s = scenes.get(id);
      if (!s) {
        pendingStep.set(id, k);
        return;
      }
      s.step(k, s === current);
    },
    async act(id) {
      const s = current;
      if (!s || s.id !== id || !s.act) return false;
      return s.act();
    },
    press(id, down) {
      if (current?.id === id) current.press?.(down);
    },
    pick: (x, y) => current?.pick?.(x, y) ?? null,
    spot: (id, s) => scenes.get(id)?.spot?.(s) ?? Promise.resolve(false),
    statuses(st) {
      lastStatuses = st;
      // a scene not on screen takes the new heights at once
      scenes.forEach((s) => s.statuses?.(st, s !== current));
    },
    hover(x, y) {
      // -1 is nothing; a scene may number other things below it (sidewalk's carts)
      const i = current?.hover?.(x, y) ?? -1;
      return i !== -1 ? (current?.readout?.(i) ?? null) : null;
    },
    resize,
    setPaused(p) {
      if (p === paused) return; // Theater says this on every scroll threshold
      paused = p;
      if (p) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      } else invalidate();
    },
    snapshot() {
      if (!current || w < 2 || h < 2 || disposed) return null;
      // the drawing buffer isn't kept after it is shown, so draw and copy in one go
      renderer.info.reset();
      renderer.render(current.scene, current.camera);
      frames++;
      const c = document.createElement("canvas");
      c.width = canvas.width;
      c.height = canvas.height;
      const g = c.getContext("2d");
      if (!g) return null;
      g.drawImage(canvas, 0, 0);
      return c;
    },
    stats() {
      const r = renderer.info.render;
      return {
        calls: r.calls,
        triangles: r.triangles,
        textures: renderer.info.memory.textures,
        targets: targets.size,
        frames,
        scene: current?.id ?? null,
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      scenes.forEach((s) => s.dispose());
      scenes.clear();
      current = null;
      for (const e of lru.values()) {
        e.dead = true;
        e.tex?.dispose();
        e.bmp?.close();
      }
      lru.clear();
      owned.forEach((t) => t.dispose());
      bmps.forEach((b) => b.close());
      envRT.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      canvas.remove();
    },
  };
  return engine;
}

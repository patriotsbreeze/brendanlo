import { PerspectiveCamera, Scene } from "three";
import * as kit from "./kit";
import type { Bleed, FrameInfo, GlScene, SceneCfg, SceneCtx, SpotShow } from "./types";

/* A scene behind its own lazy chunk. later(load) is a sync factory for the
 * engine: the GlScene it returns is a shell that owns the scene and camera
 * the engine renders, starts load() (a dynamic import) at once, keeps the
 * last layout, point, scroll, step and statuses it is told until the code is
 * in, then builds the real scene into that scene and camera, replays them
 * and forwards everything from then on. Until then it draws nothing and
 * never asks for a frame.
 *
 * The scene's code gets three and the shared helpers as `kit` (kit.ts), and
 * imports only types: a run-time import of three from its chunk would split
 * three across chunks. */

export type SceneBase = { scene: Scene; camera: PerspectiveCamera };
export type SceneImpl<C extends SceneCfg> = (k: typeof kit, ctx: SceneCtx, cfg: C, base: SceneBase) => GlScene;

export function later<C extends SceneCfg>(load: () => Promise<SceneImpl<C>>) {
  return (ctx: SceneCtx, cfg: SceneCfg): GlScene => {
    const base: SceneBase = { scene: new Scene(), camera: new PerspectiveCamera() };
    let impl: GlScene | null = null;
    let gone = false;
    // what arrived before the code did, replayed in the engine's own order
    let lay: [number, number, Bleed] | null = null;
    let st: string[] | null = null;
    let k = -1;
    let pt: [number | null, number | null] | null = null;
    let sc: number | null = null;
    const p = load().then((make) => {
      if (gone) throw new Error("disposed");
      const s = (impl = make(kit, ctx, cfg as C, base));
      if (st) s.statuses?.(st, true);
      if (lay) s.layout(...lay);
      if (k >= 0) s.step(k, false);
      if (sc !== null) s.scroll(sc);
      if (pt) s.point(...pt);
      ctx.renderer.shadowMap.needsUpdate = true;
      ctx.invalidate();
      return s;
    });
    p.catch(() => {});
    return {
      id: cfg.id,
      ...base,
      ready: () => p.then((s) => s.ready()),
      layout(w, h, b) {
        if (impl) impl.layout(w, h, b);
        else lay = [w, h, b];
      },
      point(x, y) {
        if (impl) impl.point(x, y);
        else pt = [x, y];
      },
      scroll(v) {
        if (impl) impl.scroll(v);
        else sc = v;
      },
      step(i, animate) {
        if (impl) impl.step(i, animate);
        else k = i;
      },
      statuses(s, snap) {
        if (impl) impl.statuses?.(s, snap);
        else st = s;
      },
      hover: (x, y) => impl?.hover?.(x, y) ?? -1,
      readout: (i) => impl?.readout?.(i) ?? null,
      arrive: (from) => impl?.arrive(from),
      update: (dt) => impl?.update(dt) ?? false,
      frame: (w, h): FrameInfo => impl?.frame(w, h) ?? { id: cfg.id, pins: {}, hit: null },
      showing: () => impl?.showing() ?? [],
      act: () => p.then((s) => s.act?.() ?? false),
      press(down) {
        p.then((s) => s.press?.(down), () => {});
      },
      pick: (x, y) => impl?.pick?.(x, y) ?? null,
      spot: (s: SpotShow | null) => p.then((i) => i.spot?.(s) ?? false),
      leave: () => impl?.leave?.(),
      dispose() {
        gone = true;
        impl?.dispose();
      },
    };
  };
}

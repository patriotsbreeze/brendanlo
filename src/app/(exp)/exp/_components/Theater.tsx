"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useCapability, useReducedMotion } from "../../../(lab)/experimental/_components/capability";
import type { SceneCfg, SceneId } from "../_gl/types";
import g from "./gl.module.css";

/* One per page. Decides whether the page gets 3d at all (the capability
 * ladder /experimental uses, plus reduced motion) and when to load it:
 * after idle with a bare import() (lazy-loading.md: no next/dynamic needed
 * for a module that renders nothing). Until then it only keeps which 3d
 * boxes there are and which one Index wants shown; everything else (the
 * canvas, which box holds it, each box's inputs and pins) comes with the
 * engine, in _gl/show.ts, so the page's first paint carries none of it.
 * Renders no DOM. */

export type Reg = { id: SceneId; box: HTMLElement; cfg: SceneCfg };

/** What the page holds before the engine; show.ts takes it from here. */
export class Front {
  regs = new Map<SceneId, Reg>();
  /** the stage Index shows (desktop) */
  want: SceneId | null = null;
  /** set while show.ts runs */
  hook: { changed(): void; removed(r: Reg): void } | null = null;
  /** a box registered (Theater's phone loader watches for it) */
  onReg: (() => void) | null = null;

  register(id: SceneId, box: HTMLElement, cfg: SceneCfg) {
    const reg: Reg = { id, box, cfg };
    this.regs.set(id, reg);
    this.onReg?.();
    this.hook?.changed();
    return () => {
      if (this.regs.get(id) !== reg) return;
      this.regs.delete(id);
      this.hook?.removed(reg);
    };
  }

  show(id: SceneId) {
    this.want = id;
    this.hook?.changed();
  }

  hide(id: SceneId) {
    if (this.want === id) this.want = null;
    this.hook?.changed();
  }
}

const Ctx = createContext<Front | null>(null);

export function useTheater(): Front | null {
  return useContext(Ctx);
}

const FINE = "(min-width: 960px) and (pointer: fine)";

export default function Theater({ children }: { children: ReactNode }) {
  const [front] = useState(() => new Front());
  const cap = useCapability();
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!cap?.ok) return;
    // The ladder calls any phone with 4 cores or 4 GB "low", which is most
    // phones' reported numbers (browsers round them down). Those get the mid
    // pixel ratio and the engine's own slow-frame check instead: two slow
    // strikes and the page goes back to posters. Only ?tier=low pins posters.
    const forcedLow = new URLSearchParams(window.location.search).get("tier") === "low";
    if (forcedLow) return;
    const tier = cap.tier === "low" ? "mid" : cap.tier;
    let alive = true;
    let started = false;
    let due = false;
    let stop: (() => void) | null = null;

    const start = () => {
      due = true;
      if (!alive || started || document.visibilityState !== "visible") return;
      started = true;
      import("../_gl/show").then(
        ({ runShow }) => {
          if (alive) stop = runShow(front, { reduced, tier, canvas: g.canvas, still: g.still });
        },
        () => {
          // the chunk didn't load: posters for the rest of this page view
          if (alive) document.querySelector("[data-js]")?.setAttribute("data-gl-off", "");
        },
      );
    };

    // When: desktop after idle (or the first move over a row); phones once
    // a 3d box is within a screen of view, and after idle.
    let idle = 0;
    const ric = (fn: () => void) =>
      typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 2000 }) : window.setTimeout(fn, 600);
    const cancelRic = (h: number) =>
      typeof window.cancelIdleCallback === "function" ? window.cancelIdleCallback(h) : window.clearTimeout(h);
    // IntersectionObserver here only decides when to fetch the engine; it
    // never reveals anything.
    let near: IntersectionObserver | null = null;
    if (window.matchMedia(FINE).matches) idle = ric(start);
    else {
      near = new IntersectionObserver(
        (entries) => {
          if (entries.some((en) => en.isIntersecting)) {
            near?.disconnect();
            idle = ric(start);
          }
        },
        { rootMargin: "100% 0px" },
      );
      const observe = () => front.regs.forEach((r) => near?.observe(r.box));
      front.onReg = observe;
      observe();
    }

    // The first real mouse move over a row warms the engine.
    const onRowMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if ((e.target as Element | null)?.closest?.("a[data-row]")) {
        document.removeEventListener("pointermove", onRowMove);
        start();
      }
    };
    document.addEventListener("pointermove", onRowMove, { passive: true });

    // a load that came due in a background tab happens once it is shown
    const onVis = () => {
      if (due) start();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      alive = false;
      if (idle) cancelRic(idle);
      near?.disconnect();
      front.onReg = null;
      document.removeEventListener("pointermove", onRowMove);
      document.removeEventListener("visibilitychange", onVis);
      stop?.();
    };
  }, [cap, reduced, front]);

  return <Ctx.Provider value={front}>{children}</Ctx.Provider>;
}

"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useCapability, useReducedMotion } from "../../(lab)/experimental/_components/capability";

/* Puts a scene behind a page that already works without one.
 *
 *   const { state, world } = useWorld(root, canvas, load)
 *
 * state goes on the page's root as data-world:
 *   wait   the server's markup, with the opening over it
 *   live   the scene has drawn its first frame
 *   flat   there is no scene (no WebGL, data saver, ?gl=off, or it failed or
 *          was too slow), and the page is an ordinary page
 * so the CSS decides what each looks like, and nothing is lost in flat.
 *
 * load is a module-level () => import("./scene").then((m) => m.create), so
 * three.js is fetched after the page is up. */

export type Tier = "low" | "mid" | "high";
export type WorldEnv = {
  canvas: HTMLCanvasElement;
  root: HTMLElement;
  reduced: boolean;
  /** low: phones with little to spare. Fewer pixels, small or no shadows. */
  tier: Tier;
  narrow: boolean;
  /** Call once the first real frame is on the canvas. */
  ready(): void;
  /** Give up: the scene is thrown away and the page goes flat. */
  fail(): void;
};
export type World = { dispose(): void };
export type State = "wait" | "live" | "flat";

/** Longer than this and a visitor should have the page instead. */
const PATIENCE = 15_000;

export function useWorld<W extends World>(
  root: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  load: () => Promise<(env: WorldEnv) => W | Promise<W>>,
): { state: State; world: RefObject<W | null>; reduced: boolean } {
  const cap = useCapability();
  const reduced = useReducedMotion();
  const world = useRef<W | null>(null);
  const [state, setState] = useState<State>("wait");

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!cap || !el || !cv) return;
    let alive = true;
    const end = () => {
      if (!alive) return;
      alive = false;
      clearTimeout(timer);
      world.current?.dispose();
      world.current = null;
      setState("flat");
    };
    const timer = setTimeout(end, PATIENCE);
    if (!cap.ok) {
      const t = setTimeout(end);
      return () => {
        alive = false;
        clearTimeout(t);
        clearTimeout(timer);
      };
    }
    const env: WorldEnv = {
      canvas: cv,
      root: el,
      reduced,
      tier: cap.tier,
      narrow: window.matchMedia("(max-width: 767px)").matches,
      ready() {
        if (!alive) return;
        clearTimeout(timer);
        setState("live");
      },
      fail: end,
    };
    load()
      .then((create) => (alive ? create(env) : null))
      .then((w) => {
        if (!w) return;
        if (alive) world.current = w;
        else w.dispose();
      })
      .catch((e) => {
        console.error(e);
        end();
      });
    return () => {
      alive = false;
      clearTimeout(timer);
      world.current?.dispose();
      world.current = null;
    };
  }, [cap, reduced, root, canvas, load]);

  return { state, world, reduced };
}

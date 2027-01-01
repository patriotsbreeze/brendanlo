"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useSyncExternalStore, type MouseEvent, type ReactNode, type RefObject } from "react";
import { useWorld, type State } from "../../../_worlds/kit/useWorld";
import type { Run as World } from "../_gl/create";
import { bus } from "../_lib/bus";
import { STOPS, type StopId } from "../_lib/look";
import Dock from "./Dock";
import Nav from "./Nav";
import s from "./run.module.css";

/* The page round the scene. Its words are all here from the server; this
 * adds the canvas behind them, the way about, and the buttons that do what a
 * hand can do on the canvas. */

const load = () => import("../_gl/create").then((m) => m.create);

type Ctx = { world: RefObject<World | null>; state: State };
const WorldContext = createContext<Ctx | null>(null);
export const useRun = () => useContext(WorldContext)!;
export const useNews = () => useSyncExternalStore(bus.hear, bus.get, bus.server);

const isStop = (x: string): x is StopId => (STOPS as readonly string[]).includes(x);
const inHash = (): StopId => {
  const h = decodeURIComponent(window.location.hash.slice(1));
  return isStop(h) ? h : "top";
};

export default function Run({ shots, takes, names, children }: { shots: Record<string, string[]>; takes: string[]; names: { id: StopId; name: string }[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // before useWorld's own effect, which starts the scene
  useEffect(() => {
    bus.shots = shots;
    bus.takes = takes;
  }, [shots, takes]);
  const { state, world } = useWorld<World>(root, canvas, load);

  useEffect(() => {
    if (state !== "live") return;
    if (window.location.hash) world.current?.go(inHash());
    const back = () => world.current?.go(inHash());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [state, world]);

  /** Any link to a stop: the scene takes you there, not the browser. */
  const click = useCallback(
    (e: MouseEvent) => {
      if (state !== "live" || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const id = a?.getAttribute("href")!.slice(1);
      if (!id || !isStop(id)) return;
      e.preventDefault();
      window.history.pushState(null, "", id === "top" ? window.location.pathname + window.location.search : `#${id}`);
      world.current?.go(id);
    },
    [state, world],
  );
  /** Tabbing into words that are off the screen brings their machine too. */
  const focus = useCallback(
    (e: React.FocusEvent) => {
      if (state !== "live") return;
      const sec = (e.target as Element).closest<HTMLElement>("[data-stop]");
      const id = sec?.dataset.stop;
      if (!id || !isStop(id) || bus.get().at === id || !(e.target as Element).matches(":focus-visible")) return;
      world.current?.go(id);
    },
    [state, world],
  );

  return (
    <WorldContext value={{ world, state }}>
      <div ref={root} className={s.root} data-world={state} data-at="top" onClick={click} onFocus={focus}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <Nav names={names} />
        {children}
        <Dock />
      </div>
    </WorldContext>
  );
}

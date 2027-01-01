"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useWorld, type WorldEnv } from "../../../_worlds/kit/useWorld";
import type { RibbonWorld } from "../_scene/scene";
import type { Data, Tell } from "../_scene/types";
import x from "../words.module.css";
import { connect, type Controls } from "./controls";

const NARROW = "(max-width: 767px), (max-aspect-ratio: 4/5)";

/** The scene is made once and the page's controls can be made again: what the
 * scene says goes to whichever are there. */
function makeHub() {
  let c: Controls | null = null;
  const tell: Tell = {
    at: (id) => c?.tell.at(id),
    along: (stop, part) => c?.tell.along(stop, part),
    field: (id) => c?.tell.field(id),
    want: (story, sheet) => c?.tell.want(story, sheet),
    play: (story, name, value) => c?.tell.play(story, name, value),
    follow: (id) => c?.tell.follow(id),
  };
  return {
    tell,
    use: (next: Controls | null) => void (c = next),
    live: (on: boolean) => c?.live(on),
  };
}

const loader = (data: Data, tell: Tell) => () => import("../_scene/scene").then((m) => (env: WorldEnv) => m.create(env, data, tell));

/** The root of the page, and the canvas behind it. */
export default function Ribbon({ data, nav, children }: { data: Data; nav: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hub] = useState(makeHub);
  const [load, setLoad] = useState(() => loader(data, hub.tell));
  const { state, world } = useWorld<RibbonWorld>(root, canvas, load);

  // before the scene can call it: effects run in order, but loading takes longer still
  useEffect(() => {
    const c = connect(root.current!, () => world.current);
    hub.use(c);
    return () => {
      hub.use(null);
      c.dispose();
    };
  }, [hub, world]);

  useEffect(() => {
    if (state !== "live") return;
    // the world is handed over just after the state is
    const t = setTimeout(() => hub.live(true));
    return () => {
      clearTimeout(t);
      hub.live(false);
    };
  }, [state, load, hub]);

  // what is printed where differs between tall and wide: turned, make it again
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const turn = () => setLoad(() => loader(data, hub.tell));
    mq.addEventListener("change", turn);
    return () => mq.removeEventListener("change", turn);
  }, [data, hub]);

  return (
    <main ref={root} className={x.root} data-world={state}>
      <canvas ref={canvas} className={x.canvas} aria-hidden="true" />
      {children}
      {nav}
    </main>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWorld, type WorldEnv } from "../../../_worlds/kit/useWorld";
import Arch from "./Arch";
import Nav from "./Nav";
import { StreetContext, type StreetNow } from "./street";
import type { Pack, Said, StopId, Street } from "./talk";
import s from "./block.module.css";

/* The page round the street: the canvas behind, the opening over it, the
 * signs along the top, and the bar under the phone when it is held up. */

const NAMES: Partial<Record<StopId, string[]>> = {
  vizweight: ["Scan", "Check", "Weigh", "Answer"],
  healthar: ["Ask", "Hands", "Push"],
  "pickle-ai": ["Tap yourself", "Measure", "The fix", "The drill"],
  resource: ["Start", "Draft", "Map", "Claim"],
  trading: ["Zetamath"],
};
/** These have a live screen as well: pressing the picture you are on goes back to it. */
const LIVE = new Set<StopId>(["vizweight", "sidewalk", "healthar", "pickle-ai"]);

export default function Block({ pack, stops, children }: { pack: Pack; stops: { id: StopId; name: string }[]; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [here, setHere] = useState<StopId>("start");
  const [said, setSaid] = useState<Partial<Record<StopId, Said>>>({});
  const [held, setHeld] = useState<{ shot: number } | null>(null);
  const [sound, setSound] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const back = useRef<HTMLElement | null>(null);
  const bar = useRef<HTMLButtonElement>(null);

  // made once: useWorld starts the scene over if this changes
  const [load] = useState(() => () =>
    import("./scene").then(({ create }) => (env: WorldEnv) =>
      create(env, pack, {
        say: (id, q) => setSaid((was) => ({ ...was, [id]: { ...was[id], ...q } })),
        here: setHere,
        phone: (up, shot) => setHeld(up ? { shot } : null),
        go: (href) => window.location.assign(href),
      }),
    ),
  );
  const { state, world } = useWorld<Street>(root, canvas, load);
  const live = state === "live";

  const act = useCallback((id: StopId, what: string, arg?: number) => world.current?.act(id, what, arg), [world]);
  const show = useCallback(
    (id: StopId, shot: number) => {
      back.current = document.activeElement as HTMLElement | null;
      world.current?.show(id, shot);
    },
    [world],
  );
  const now = useMemo<StreetNow>(() => ({ live, here, said, act, show }), [live, here, said, act, show]);

  // the address follows you, so a reload or a shared link comes back here
  const first = useRef(true);
  useEffect(() => {
    if (!live) return;
    if (first.current) {
      first.current = false;
      return;
    }
    window.history.replaceState(window.history.state, "", here === "start" ? window.location.pathname + window.location.search : `#${here}`);
  }, [here, live]);

  // with the phone up, the bar under it has the focus; then it goes back
  const up = Boolean(held);
  useEffect(() => {
    if (!up) return;
    if (back.current) bar.current?.focus({ preventScroll: true });
    return () => {
      back.current?.focus({ preventScroll: true });
      back.current = null;
    };
  }, [up]);

  useEffect(() => {
    if (!live) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        world.current?.down();
        if (said.posters?.step === "one") world.current?.act("posters", "back");
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest?.("input, textarea")) return;
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      const to = stops[stops.findIndex((x) => x.id === here) + d];
      if (!to) return;
      e.preventDefault();
      document.getElementById(to.id)?.scrollIntoView();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [live, here, stops, world, said.posters?.step]);

  // any press gets rid of the opening
  useEffect(() => {
    if (state !== "wait") return;
    const skip = () => setSkipped(true);
    window.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [state]);

  const screens = NAMES[here] ?? [];
  return (
    <StreetContext value={now}>
      <div ref={root} className={s.root} data-world={state} data-here={here} data-held={up || undefined} data-skipped={skipped || undefined}>
        <header className={s.head}>
          <h1 className={s.name}>{pack.name}</h1>
          <Nav
            stops={stops}
            here={state === "flat" ? undefined : here}
            live={live}
            sound={sound}
            onSound={() => {
              setSound(!sound);
              world.current?.sound(!sound);
            }}
          />
        </header>
        <div className={s.stage} aria-hidden="true">
          <canvas ref={canvas} className={s.canvas} />
          <div className={s.opening}>
            <Arch />
          </div>
        </div>
        <main className={s.main}>{children}</main>
        {up && (
          <div className={s.bar} role="group" aria-label="Your phone">
            {screens.length > 1 || LIVE.has(here)
              ? screens.map((n, i) => (
                  <button key={n} type="button" className={s.button} aria-pressed={held?.shot === i} onClick={() => world.current?.show(here, held?.shot === i && LIVE.has(here) ? -1 : i)}>
                    {n}
                  </button>
                ))
              : null}
            <button ref={bar} type="button" className={s.go} onClick={() => world.current?.down()}>
              Put it down
            </button>
          </div>
        )}
      </div>
    </StreetContext>
  );
}

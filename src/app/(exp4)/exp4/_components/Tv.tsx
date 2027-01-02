"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useWorld, type WorldEnv } from "../../../_worlds/kit/useWorld";
import type { Channel } from "../_data";
import type { World } from "../_gl/scene";
import Card from "./Card";
import { TvContext } from "./context";
import Remote from "./Remote";
import s from "./tv.module.css";

/* The page as a television. It keeps what is on in the address (#vizweight),
 * so links, Back and sharing work, and passes it to the scene; without a scene
 * the same markup is a page to scroll. */

type On = { ch: number; item?: number };
const COUCH: On = { ch: 0 };
/** Taller than it is wide: the heap is a tower and the remote is at the thumb. */
const TALL = "(max-aspect-ratio: 19/20)";

type Props = {
  channels: Channel[];
  pics: Record<string, string>;
  takes: { text: string; why: string[] }[];
  small: string[];
  head: ReactNode;
  /** The room as a picture, for when there is no scene (yet). */
  room: ReactNode;
  children: ReactNode;
};

const angle = (el: Element | null | undefined) => {
  const m = el ? new DOMMatrix(getComputedStyle(el).transform) : null;
  return m ? (Math.atan2(m.b, m.a) * 180) / Math.PI : 0;
};

export default function Tv({ channels, pics, takes, small, head, room, children }: Props) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<SVGSVGElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState<On>(COUCH);
  const [over, setOver] = useState<On | null>(null);
  const [said, setSaid] = useState<{ say: string; ok: string | null }>({ say: "", ok: null });
  const [power, setPower] = useState(true);
  const [sound, setSound] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [shape, setShape] = useState(0);
  const [open, setOpen] = useState(false);

  // what the scene may ask for at any time, without being made again
  const now = useRef({ on, skipped, opened: false, focus: 0 });
  const pick = useRef<(to: On) => void>(() => {});

  const read = useCallback((): On => {
    const id = location.hash.slice(1);
    const c = channels.find((x) => x.id === id);
    return c ? { ch: c.ch } : COUCH;
  }, [channels]);

  const load = useMemo(
    () => () =>
      import("../_gl/scene").then(({ create }) => (env: WorldEnv) => {
        const start = now.current.on.ch ? now.current.on : read();
        const again = shape > 0 || now.current.opened;
        return create(env, {
          pics,
          takes,
          small,
          start: start.ch || again ? start : null,
          free() {
            const el = root.current;
            const w = window.innerWidth;
            const h = canvas.current?.clientHeight ?? window.innerHeight;
            const at = canvas.current?.getBoundingClientRect().top ?? 0;
            const top = el?.querySelector("[data-keep=top]")?.getBoundingClientRect().bottom ?? 60;
            const low = el?.querySelector("[data-keep=bottom]")?.getBoundingClientRect().top ?? h - 120;
            const side = w > 800 ? Math.max(40, w * 0.04) : 16;
            const y = Math.max(16, top - at + 12);
            return { x: side, y, w: w - side * 2, h: Math.max(160, low - at - 16 - y) };
          },
          card: () => ({ turn: angle(card.current?.querySelector("[data-rays]")), sweep: angle(card.current?.querySelector("[data-sweep]")) }),
          over: (ch, item) => setOver(ch === null ? null : { ch, item }),
          pick: (ch, item) => pick.current({ ch, item }),
          said: (say, ok) => setSaid({ say, ok }),
          opened: () => {
            now.current.opened = true;
            setOpen(true);
            setPower(true);
          },
        });
      }),
    [pics, takes, small, read, shape],
  );
  const { state, world, reduced } = useWorld<World>(root, canvas, load);
  const live = state === "live";

  /* The scene has drawn the card on the big set: let it take over. */
  useEffect(() => {
    if (!live) return;
    const start = read();
    if (start.ch) {
      now.current.opened = true;
      now.current.on = start;
      // the address is only known in the browser
      const t = setTimeout(() => {
        setOn(start);
        setOpen(true);
        // the browser had scrolled down to where its page was without a scene
        window.scrollTo({ top: 0, behavior: "instant" });
      });
      return () => clearTimeout(t);
    }
    // after the card has begun to fade, so there is no moment without it
    const t = setTimeout(
      () => {
        world.current?.open();
        if (now.current.skipped) world.current?.skip();
      },
      reduced || now.current.skipped ? 0 : 120,
    );
    return () => clearTimeout(t);
  }, [live, read, world, reduced]);

  /* Any press skips the opening, before or after the scene is there. */
  useEffect(() => {
    const skip = () => {
      if (now.current.opened) return;
      now.current.skipped = true;
      now.current.opened = true;
      setSkipped(true);
      setOpen(true);
      world.current?.skip();
    };
    window.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [world]);

  /* The remote grows by a line or a key: the picture makes room for it. */
  useEffect(() => {
    const hand = root.current?.querySelector("[data-hand]");
    if (!live || !hand) return;
    const ro = new ResizeObserver(() => world.current?.refit());
    ro.observe(hand);
    return () => ro.disconnect();
  }, [live, world]);

  /* Turning a phone needs the other heap. */
  useEffect(() => {
    const q = window.matchMedia(TALL);
    let t: ReturnType<typeof setTimeout>;
    const turned = () => {
      clearTimeout(t);
      t = setTimeout(() => setShape((n) => n + 1), 250);
    };
    q.addEventListener("change", turned);
    return () => {
      clearTimeout(t);
      q.removeEventListener("change", turned);
    };
  }, []);

  /** Show a channel (or the couch), whoever asked. */
  const show = useCallback(
    (to: On) => {
      const was = now.current.on;
      if (was.ch === to.ch && was.item === to.item) return;
      now.current.on = to;
      setOn(to);
      setOver(null);
      if (to.ch) setPower(true);
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [],
  );
  // after the page has moved the remote, so the picture knows its room
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const w = world.current;
    if (!w) return;
    if (on.ch) {
      if (w.at() !== on.ch || on.item !== undefined) w.go(on.ch, on.item);
      else w.refit();
    } else w.back();
  }, [on, world]);

  const tune = useCallback(
    (to: On) => {
      if (state !== "live") return;
      if (!to.ch) {
        if (!now.current.on.ch) return;
        // the couch is one step back if that is where they came from
        if (window.history.state?.couch) window.history.back();
        else {
          window.history.replaceState(null, "", location.pathname + location.search);
          show(COUCH);
        }
        return;
      }
      const url = `#${channels[to.ch - 1].id}`;
      if (now.current.on.ch) window.history.replaceState({ couch: !!window.history.state?.couch }, "", url);
      else window.history.pushState({ couch: true }, "", url);
      show(to);
    },
    [state, channels, show],
  );
  useEffect(() => {
    pick.current = tune;
  }, [tune]);
  useEffect(() => {
    if (!live) return;
    const moved = () => show(read());
    window.addEventListener("popstate", moved);
    window.addEventListener("hashchange", moved);
    return () => {
      window.removeEventListener("popstate", moved);
      window.removeEventListener("hashchange", moved);
    };
  }, [live, read, show]);

  const step = useCallback(
    (by: 1 | -1) => {
      const n = channels.length;
      const at = now.current.on.ch;
      tune({ ch: at ? ((at - 1 + by + n) % n) + 1 : by > 0 ? 1 : n });
    },
    [channels, tune],
  );
  const digit = useCallback(
    (n: number) => {
      const w = world.current;
      const at = now.current.on.ch;
      window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
      if (at === 7 && w?.key(n)) return;
      if (n) tune({ ch: n });
      else if (at) tune(COUCH);
      else w?.name();
    },
    [tune, world, reduced],
  );

  useEffect(() => {
    if (!live) return;
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, iframe")) return;
      const at = now.current.on.ch;
      if (/^[0-9]$/.test(e.key)) digit(Number(e.key));
      else if (e.key === "Escape" && at) tune(COUCH);
      else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !t.closest("[data-strip]")) {
        e.preventDefault();
        step(e.key === "ArrowRight" ? 1 : -1);
      } else if ((e.key === "Enter" || e.key === " ") && at && t === document.body && window.scrollY < 60) {
        e.preventDefault();
        world.current?.act();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [live, digit, step, tune, world]);

  /* Links to a channel anywhere on the page tune the set instead of jumping. */
  const follow = (e: MouseEvent) => {
    if (!live || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const a = (e.target as Element).closest?.("a[href^='#']");
    if (!a) return;
    const id = a.getAttribute("href")!.slice(1);
    const c = channels.find((x) => x.id === id);
    if (!c && id !== "couch") return;
    e.preventDefault();
    now.current.focus = c ? 1 : 2;
    tune({ ch: c?.ch ?? 0 });
  };
  /* What was pressed is gone with its page: carry the keyboard over. */
  useEffect(() => {
    if (!live) return;
    if (now.current.focus && on.ch) backButton.current?.focus({ preventScroll: true });
    else if (now.current.focus) root.current?.querySelector<HTMLElement>("[data-keep=bottom] button")?.focus({ preventScroll: true });
    now.current.focus = 0;
  }, [on, live]);

  const pointed = over ? channels[over.ch - 1] : null;
  const text = on.ch
    ? { top: "", line: said.say || channels[on.ch - 1].line }
    : !power
      ? { top: "Off", line: "Press the red key." }
      : pointed
        ? over?.item !== undefined
          ? { top: small[over.item], line: "Smaller things, channel 8" }
          : { top: pointed.name, line: pointed.line }
        : { top: "", line: "Tap a set to go in, or press its number." };

  const context = useMemo(() => ({ state, reduced, on: on.ch, pics, takes, small }), [state, reduced, on.ch, pics, takes, small]);

  return (
    <main ref={root} className={s.tv} data-world={state} data-on={on.ch} data-skip={skipped || undefined} data-open={open || undefined} onClick={follow}>
      <noscript>
        <style>{"[data-card]{display:none!important}"}</style>
      </noscript>
      <Card ref={card} gone={state !== "wait" || skipped} />
      <header className={s.head} data-keep={on.ch ? undefined : "top"} id="couch">
        {head}
      </header>
      {live && on.ch ? (
        <div className={s.bar} data-keep="top">
          <button
            ref={backButton}
            type="button"
            className={s.back}
            onClick={() => {
              now.current.focus = 2;
              tune(COUCH);
            }}
          >
            Back to the couch
          </button>
        </div>
      ) : null}
      <div className={s.stage} aria-hidden="true">
        {live ? null : room}
        <canvas key={shape} ref={canvas} />
      </div>
      {state !== "flat" ? (
        <div className={s.hand} data-hand="">
          <Remote
            channels={channels}
            on={on.ch}
            text={text}
            ok={said.ok}
            lit={power}
            sound={sound}
            onDigit={digit}
            onPoint={(n) => {
              if (now.current.on.ch) return;
              setOver(n ? { ch: n } : null);
              world.current?.point(n);
            }}
            onStep={step}
            onOk={() => world.current?.act()}
            onPower={() => {
              const next = !power;
              if (!next && now.current.on.ch) tune(COUCH);
              setPower(next);
              world.current?.power(next);
            }}
            onSound={() => {
              world.current?.sound(!sound);
              setSound(!sound);
            }}
          />
        </div>
      ) : null}
      <TvContext.Provider value={context}>{children}</TvContext.Provider>
    </main>
  );
}

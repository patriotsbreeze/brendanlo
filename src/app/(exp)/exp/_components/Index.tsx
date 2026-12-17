"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import s from "./index.module.css";

/* The switchboard. Rows on the left, one stage on the right (desktop), or
 * every flagship open and the rest an accordion (phone). Everything it does is
 * to server-rendered markup: it sets data-active on a stage and aria-current
 * on its row, so the stages never re-render when the active one changes.
 *
 * Without JS the rows are hash links and CSS shows the :target stage
 * (index.module.css); with JS, data-js on the wrapper turns that off.
 *
 * Hover switches only after real mouse movement plus 70 ms on one row, so
 * wheel-scrolling under a still cursor changes nothing. Things inside a stage
 * that are mid-use (a zetamath round, sidewalk playing, the night range held)
 * hold the stage with useLock; clicks, focus and keys still switch. */

export type ClipHandle = { el: HTMLVideoElement | null; show(): void; autoplay(): void; pause(): void };

type Api = {
  locks: { n: number };
  lock(): () => void;
  clips: Map<string, ClipHandle>;
  register(stage: string, clip: ClipHandle): () => void;
};

const Ctx = createContext<Api | null>(null);

function makeApi(): Api {
  const locks = { n: 0 };
  const clips = new Map<string, ClipHandle>();
  return {
    locks,
    clips,
    lock() {
      locks.n++;
      let done = false;
      return () => {
        if (done) return;
        done = true;
        locks.n--;
      };
    },
    register(stage, clip) {
      clips.set(stage, clip);
      return () => {
        if (clips.get(stage) === clip) clips.delete(stage);
      };
    },
  };
}

/** Hold the current stage against hover while `on`. */
export function useLock(on: boolean) {
  const api = useContext(Ctx);
  useEffect(() => {
    if (!on || !api) return;
    return api.lock();
  }, [on, api]);
}

/** Let the index play and pause this stage's video. */
export function useClip(stage: string, handle: ClipHandle | null) {
  const api = useContext(Ctx);
  useEffect(() => {
    if (!api || !handle) return;
    return api.register(stage, handle);
  }, [api, stage, handle]);
}

const WIDE = "(min-width: 960px)";
const REDUCE = "(prefers-reduced-motion: reduce)";

export default function Index({ rows, children }: { rows: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [api] = useState(makeApi);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const wide = window.matchMedia(WIDE);
    const reduce = window.matchMedia(REDUCE);
    const rowEls = [...root.querySelectorAll<HTMLAnchorElement>("a[data-row]")];
    const ids = rowEls.map((r) => r.dataset.row!);
    const stageOf = (id: string) => document.getElementById(`p-${id}`);
    const rowOf = (id: string) => document.getElementById(`r-${id}`);
    const parse = (hash: string) => {
      const h = decodeURIComponent(hash.replace(/^#/, "")).replace(/^p-/, "");
      return ids.includes(h) ? h : null;
    };

    let active: string | null = parse(window.location.hash) ?? ids[0];

    const paint = () => {
      for (const id of ids) {
        const on = id === active;
        stageOf(id)?.toggleAttribute("data-active", on);
        if (on) rowOf(id)?.setAttribute("aria-current", "true");
        else rowOf(id)?.removeAttribute("aria-current");
      }
    };

    const activate = (id: string | null) => {
      if (id === active) return;
      const prev = active;
      active = id;
      paint();
      if (prev) api.clips.get(prev)?.pause();
      if (id) api.clips.get(id)?.show();
      if (id && wide.matches && !reduce.matches) api.clips.get(id)?.autoplay();
    };

    paint();
    root.dataset.js = "";
    if (active) api.clips.get(active)?.show();
    if (active && wide.matches && !reduce.matches) api.clips.get(active)?.autoplay();

    // Hover holds while something in the stage is mid-use, or while the
    // keyboard is working inside it.
    const locked = () => {
      if (api.locks.n > 0) return true;
      const st = active ? stageOf(active) : null;
      const f = document.activeElement;
      return Boolean(st && f && st.contains(f) && f.matches(":focus-visible"));
    };

    // Images: lazy until they might be wanted. The first movement over the
    // rows warms every flagship's first image and the rows either side.
    const warm = (st: Element | null, all = false) => {
      const imgs = st?.querySelectorAll<HTMLImageElement>('img[loading="lazy"]');
      if (!imgs?.length) return;
      for (const img of all ? [...imgs] : [imgs[0]]) img.loading = "eager";
    };
    let warmed = false;

    let timer = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !wide.matches) return;
      const row = (e.target as Element).closest<HTMLAnchorElement>("a[data-row]");
      if (!row) {
        window.clearTimeout(timer);
        return;
      }
      // A wheel scroll moves rows under a still cursor and fires no movement.
      if (!e.movementX && !e.movementY) return;
      const id = row.dataset.row!;
      if (!warmed) {
        warmed = true;
        root.querySelectorAll('[data-tier="1"] > section').forEach((st) => warm(st));
      }
      const k = ids.indexOf(id);
      warm(stageOf(id));
      if (k > 0) warm(stageOf(ids[k - 1]));
      if (k < ids.length - 1) warm(stageOf(ids[k + 1]));
      window.clearTimeout(timer);
      if (id === active) return;
      timer = window.setTimeout(() => {
        if (!locked()) activate(id);
      }, 70);
    };
    const onLeave = () => window.clearTimeout(timer);

    // A stepper's later frames load as soon as a pointer is over its stage.
    const onOver = (e: PointerEvent) => {
      const st = (e.target as Element).closest("section[data-stage]");
      if (st && !st.hasAttribute("data-warm")) {
        st.setAttribute("data-warm", "");
        warm(st, true);
      }
    };

    const onFocus = (e: FocusEvent) => {
      const row = (e.target as Element).closest<HTMLAnchorElement>("a[data-row]");
      if (row && wide.matches) activate(row.dataset.row!);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const row = (e.target as Element).closest<HTMLAnchorElement>("a[data-row]");
      if (!row) return;
      e.preventDefault();
      const id = row.dataset.row!;
      const accordion = !wide.matches && row.closest<HTMLElement>("[data-tier]")?.dataset.tier === "2";
      if (wide.matches) {
        activate(id);
      } else if (accordion) {
        // Keep the tapped row under the finger when the one above closes.
        const before = row.getBoundingClientRect().top;
        activate(active === id ? null : id);
        const after = row.getBoundingClientRect().top;
        window.scrollBy(0, after - before);
      }
      // The row's own href form: it targets the stage, so the URL also works
      // reloaded on a phone and with no JS. A closed accordion drops it.
      const to = accordion ? active : id;
      history.replaceState(null, "", to ? `#p-${to}` : location.pathname + location.search);
    };

    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const row = t.closest<HTMLAnchorElement>("a[data-row]");
      if (row) {
        const k = rowEls.indexOf(row);
        const to =
          e.key === "ArrowDown"
            ? Math.min(rowEls.length - 1, k + 1)
            : e.key === "ArrowUp"
              ? Math.max(0, k - 1)
              : e.key === "Home"
                ? 0
                : e.key === "End"
                  ? rowEls.length - 1
                  : -1;
        if (to >= 0) {
          e.preventDefault();
          rowEls[to].focus();
        }
        return;
      }
      // Esc inside a stage goes back to its row. Not from the zetamath answer
      // box: there Esc quits the round, as it does on /zetamath.
      if (e.key === "Escape" && !t.matches('input[type="text"]')) {
        const st = t.closest<HTMLElement>("section[data-stage]");
        if (st) rowOf(st.dataset.stage!)?.focus();
      }
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerover", onOver);
    root.addEventListener("focusin", onFocus);
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);

    // Phone: the open stage's video plays while half of it is on screen.
    // video play/pause only (research 4.5), never reveal.
    const io = new IntersectionObserver(
      (entries) => {
        if (wide.matches) return;
        for (const en of entries) {
          const id = (en.target as HTMLElement).closest<HTMLElement>("section[data-stage]")?.dataset.stage;
          const clip = id ? api.clips.get(id) : undefined;
          if (!clip) continue;
          if (en.isIntersecting) clip.show();
          if (en.isIntersecting && id === active && !reduce.matches) clip.autoplay();
          else clip.pause();
        }
      },
      { threshold: 0.5 },
    );
    api.clips.forEach((c) => c.el && io.observe(c.el));

    const onHide = () => {
      if (document.visibilityState === "hidden") api.clips.forEach((c) => c.pause());
    };
    document.addEventListener("visibilitychange", onHide);

    return () => {
      window.clearTimeout(timer);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerover", onOver);
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
      io.disconnect();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [api]);

  return (
    <Ctx.Provider value={api}>
      <div ref={ref} className={s.index} style={{ "--rows": rows } as CSSProperties}>
        {children}
      </div>
    </Ctx.Provider>
  );
}

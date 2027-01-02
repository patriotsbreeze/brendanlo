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
 * that are mid-use (a zetamath round, sidewalk playing)
 * hold the stage with useLock; clicks, focus and keys still switch.
 *
 * The page layer (spec-final 3.4 and 3.5):
 * - The band: one div behind the rows (desktop, with JS) that glides to the
 *   active row and takes its field (--by --bh --bc), 200 ms.
 * - The sweep, the page's one transition: on a desktop switch the stage
 *   being left stays shown under the new one (data-leaving) while the new
 *   one uncovers top-down under a 2 px line in its own scan color (--sc),
 *   220 ms (140 ms with no carry while browsing, a switch within 1.5 s of
 *   the last). A third row mid-sweep takes the in-flight stage's place at
 *   the same point; nothing queues. "exp-swept" says it is done. A tier-2
 *   stage opening on a phone gets the same sweep.
 * - Memory: the last stage and each stage's step, in localStorage, read
 *   back before first paint by the layout's inline script (a hash wins;
 *   ?fresh ignores it). Nothing is said about it and nothing is sent.
 * - ping (spec-final 3.6.4): "ping" typed anywhere but a text field gives
 *   easyanswer's line in everything else (the 2020 discord bot that answers
 *   ping with Pong) the band's colors for one beat, and a polite live
 *   region says "Pong". No visible copy. */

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
/** localStorage key; layout.tsx's inline script reads the same */
const MEM = "exp:v1";
type Mem = { v: 1; stage: string | null; steps: Record<string, number> };
const SWEEP_MS = 220;
const FAST_MS = 140;
/** a switch this soon after the last is browsing */
const BROWSE_MS = 1500;
/** one beat at healthar's 110 a minute (facts.ts HEALTHAR.beat) */
const BEAT_MS = 60_000 / 110;

export default function Index({ rows, children }: { rows: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const pongRef = useRef<HTMLParagraphElement>(null);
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
      let h = hash.replace(/^#/, "");
      try {
        h = decodeURIComponent(h);
      } catch {} // a stray % in the address
      h = h.replace(/^p-/, "");
      return ids.includes(h) ? h : null;
    };

    const html = document.documentElement;
    const band = root.querySelector<HTMLElement>("[data-band]");
    const radiosOf = (id: string) =>
      [...(stageOf(id)?.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(id)}"]`) ?? [])];

    // ---- memory (what the layout's script already applied before paint)
    const mem: Mem = { v: 1, stage: null, steps: {} };
    const fresh = /[?&]fresh\b/.test(window.location.search);
    if (!fresh)
      try {
        const m = JSON.parse(localStorage.getItem(MEM) ?? "null");
        if (m?.v === 1) {
          if (typeof m.stage === "string" && ids.includes(m.stage)) mem.stage = m.stage;
          for (const [id, k] of Object.entries(m.steps ?? {}))
            // a step this stage has (round-5 review F5: 99 or -1 were kept)
            if (ids.includes(id) && Number.isInteger(k) && (k as number) >= 0 && (k as number) < radiosOf(id).length)
              mem.steps[id] = k as number;
        }
      } catch {}
    const save = () => {
      try {
        localStorage.setItem(MEM, JSON.stringify(mem));
      } catch {}
    };
    // each stage back on its step, before the engine starts (it reads the
    // checked radio when it attaches)
    for (const [id, k] of Object.entries(mem.steps)) {
      const r = radiosOf(id)[k];
      if (r && !r.checked) {
        r.checked = true;
        r.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    // a hash beats memory; memory's stage is a desktop thing (a phone shows
    // every flagship, and a tier-2 one opening far down the page helps no one)
    // the layout's script only runs on a full load: coming back from the resume, ask mem
    const want = html.dataset.expLast ?? (window.location.hash ? null : mem.stage);
    const last = !fresh && want && ids.includes(want) ? want : null;
    let active: string | null = parse(window.location.hash) ?? (wide.matches ? last : null) ?? ids[0];

    // ---- the band
    const placeBand = (snap: boolean) => {
      const row = active ? rowOf(active) : null;
      if (!band) return;
      if (snap) band.setAttribute("data-snap", "");
      if (row && wide.matches) {
        const cs = getComputedStyle(row);
        band.style.setProperty("--by", `${row.offsetTop}px`);
        band.style.setProperty("--bh", `${row.offsetHeight}`);
        band.style.setProperty("--bc", cs.getPropertyValue("--bf").trim() || cs.getPropertyValue("--f").trim());
      } else band.style.setProperty("--bh", "0");
      if (snap) {
        void band.offsetWidth;
        band.removeAttribute("data-snap");
      }
    };

    const paint = () => {
      for (const id of ids) {
        const on = id === active;
        stageOf(id)?.toggleAttribute("data-active", on);
        if (on) rowOf(id)?.setAttribute("aria-current", "true");
        else rowOf(id)?.removeAttribute("aria-current");
      }
    };

    // ---- the sweep
    let sw: { a: Animation; l: Animation; old: string | null; to: string; dur: number; fast: boolean } | null = null;
    let lastSwitch = -Infinity;
    const finish = () => {
      if (!sw) return;
      if (sw.old) stageOf(sw.old)?.removeAttribute("data-leaving");
      stageOf(sw.to)?.removeAttribute("data-entering");
      sw = null;
      root.dispatchEvent(new CustomEvent("exp-swept", { bubbles: true }));
    };
    const stop = () => {
      sw?.a.cancel();
      sw?.l.cancel();
      finish();
    };
    /** Uncover `to` top-down from time t (ms) of a dur-long sweep. */
    const run = (to: string, old: string | null, dur: number, t: number, fast: boolean, h: number) => {
      const el = stageOf(to);
      if (!el) return;
      el.setAttribute("data-entering", fast ? "fast" : "");
      const o: KeyframeAnimationOptions = { duration: dur, easing: "ease-out" };
      const a = el.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], o);
      const l = el.animate([{ transform: "translateY(-2px)" }, { transform: `translateY(${h - 2}px)` }], {
        ...o,
        pseudoElement: "::after",
      });
      a.currentTime = t;
      l.currentTime = t;
      sw = { a, l, old, to, dur, fast };
      a.finished.then(
        () => {
          if (sw?.a === a) finish();
        },
        () => {},
      );
    };
    // desktop: called before paint, so show.ts sees data-leaving and
    // data-entering when the stages' clips hear of the switch
    const sweepTo = (prev: string | null, id: string | null) => {
      const now = performance.now();
      const fast = now - lastSwitch < BROWSE_MS;
      lastSwitch = now;
      // browsing: the band and the rows' colors keep the sweep's 140 ms
      root.toggleAttribute("data-browse", fast);
      const h = window.innerHeight;
      if (sw) {
        // mid-sweep: the first stage stays under the line, and this one takes
        // the in-flight one's place where the line is
        const { old, dur, fast: f } = sw;
        const t = Number(sw.a.currentTime ?? 0);
        sw.a.cancel();
        sw.l.cancel();
        stageOf(sw.to)?.removeAttribute("data-entering");
        if (!id || id === old) {
          sw.to = id ?? sw.to;
          finish();
          return;
        }
        run(id, old, dur, t, f, h);
        return;
      }
      if (!prev || !id) return;
      stageOf(prev)?.setAttribute("data-leaving", "");
      run(id, prev, fast ? FAST_MS : SWEEP_MS, 0, fast, h);
    };

    const activate = (id: string | null) => {
      if (id === active) return;
      if (id) warmShown(id);
      const prev = active;
      active = id;
      const motion = !reduce.matches;
      if (wide.matches && motion) sweepTo(prev, id);
      else stop();
      paint();
      placeBand(!motion);
      if (prev) api.clips.get(prev)?.pause();
      if (id) api.clips.get(id)?.show();
      if (id && wide.matches && !reduce.matches) api.clips.get(id)?.autoplay();
      if (id) {
        mem.stage = id;
        save();
      }
    };

    paint();
    root.dataset.js = "";
    placeBand(true);
    // the script's pre-paint stage has been handed to data-active
    delete html.dataset.expLast;
    const bandRo = new ResizeObserver(() => placeBand(true));
    bandRo.observe(root);

    // a step moved (a radio, or StepAct moving on): kept as that stage's
    const onStep = (e: Event) => {
      const t = e.target as HTMLInputElement;
      if (t.type !== "radio") return;
      const st = t.closest<HTMLElement>("section[data-stage]")?.dataset.stage;
      if (!st || t.name !== st) return;
      const k = radiosOf(st).indexOf(t);
      if (k < 0) return;
      mem.steps[st] = k;
      save();
    };
    root.addEventListener("change", onStep);
    if (active) api.clips.get(active)?.show();
    if (active && wide.matches && !reduce.matches) api.clips.get(active)?.autoplay();

    // Hover holds while something in the stage is mid-use, or while the
    // keyboard is working inside it. (Not on it: a link to a stage that scrolls
    // puts the focus there.)
    const locked = () => {
      if (api.locks.n > 0) return true;
      const st = active ? stageOf(active) : null;
      const f = document.activeElement;
      return Boolean(st && f && f !== st && st.contains(f) && f.matches(":focus-visible"));
    };

    // Images: lazy until they might be wanted. The first movement over the
    // rows warms every flagship's first image and the rows either side.
    const warm = (st: Element | null, all = false) => {
      const imgs = st?.querySelectorAll<HTMLImageElement>('img[loading="lazy"]');
      if (!imgs?.length) return;
      for (const img of all ? [...imgs] : [imgs[0]]) img.loading = "eager";
    };
    let warmed = false;
    // The screen a phone stage opens on (its checked radio's): until it is
    // in, the CSS phone the sweep uncovers is a black slab (round-5 review
    // R3). Other stages: their first image, as warm().
    const warmShown = (id: string) => {
      const st = stageOf(id);
      const screens = st?.querySelectorAll<HTMLImageElement>('[role="group"] img');
      const k = radiosOf(id).findIndex((r) => r.checked);
      const img = screens?.length && k >= 0 ? screens[k] : null;
      if (img) {
        if (img.loading === "lazy") img.loading = "eager";
      } else warm(st);
    };
    // desktop: each flagship's shown screen once the page is idle, so a
    // keyboard or click switch (no row hover to warm it) never uncovers an
    // empty phone
    const idle = (fn: () => void) =>
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(fn, { timeout: 3000 })
        : window.setTimeout(fn, 1500);
    if (wide.matches)
      idle(() => root.querySelectorAll<HTMLElement>('[data-tier="1"] > section[data-stage]').forEach((st) => warmShown(st.dataset.stage!)));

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
    // Not where the 3d scene is up (data-gl, show.ts): it covers them and
    // loads its own. Left unmarked, so if the scene goes, the next move warms
    // them after all.
    const onOver = (e: PointerEvent) => {
      const st = (e.target as Element).closest("section[data-stage]");
      if (st && !st.hasAttribute("data-warm")) {
        if (root.hasAttribute("data-gl") && st.querySelector("[data-gl-box]")) return;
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
        // the stage it opened comes in under its scan line
        const st = active === id ? stageOf(id) : null;
        if (st && !reduce.matches) run(id, null, SWEEP_MS, 0, false, st.clientHeight);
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

    // ---- ping
    let typed = "";
    let pong = 0;
    const onType = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      const t = e.target as Element;
      if (t.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed !== "ping") return;
      typed = "";
      const el = document.querySelector<HTMLElement>("[data-ping]");
      const said = pongRef.current;
      if (!el || !said) return;
      // the band's field and ink: the active row's (the band's own --bc)
      const row = active ? rowOf(active) : null;
      const cs = row ? getComputedStyle(row) : null;
      const f = (cs?.getPropertyValue("--bf") || cs?.getPropertyValue("--f") || "").trim();
      const i = (cs?.getPropertyValue("--bi") || cs?.getPropertyValue("--i") || "").trim();
      // with no active row, the page's own ink and paper (exp.css --ink, --paper)
      el.style.setProperty("--pf", f || "#121821");
      el.style.setProperty("--pi", i || "#ffffff");
      el.setAttribute("data-pong", "");
      window.clearTimeout(pong);
      pong = window.setTimeout(() => el.removeAttribute("data-pong"), BEAT_MS);
      // emptied first, so a second ping is said again
      said.textContent = "";
      window.setTimeout(() => (said.textContent = "Pong"), 50);
    };
    document.addEventListener("keydown", onType);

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
      root.removeEventListener("change", onStep);
      bandRo.disconnect();
      sw?.a.cancel();
      sw?.l.cancel();
      io.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      document.removeEventListener("keydown", onType);
      window.clearTimeout(pong);
    };
  }, [api]);

  return (
    <Ctx.Provider value={api}>
      <div ref={ref} className={s.index} style={{ "--rows": rows } as CSSProperties}>
        <div className={s.band} data-band aria-hidden="true" />
        {children}
        <p ref={pongRef} className="visually-hidden" aria-live="polite" />
      </div>
    </Ctx.Provider>
  );
}

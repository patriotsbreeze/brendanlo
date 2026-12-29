"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useCapability, useReducedMotion } from "../../../(lab)/experimental/_components/capability";
import type { PressDetail } from "../../exp/_components/PushPad";
import { COMMIT_WALL, statusesAt, type Rules } from "../../exp/_lib/street";
import type { Board, Id, Info } from "./scene";
import x from "./point.module.css";

/* The page's side of the board (scene.ts): the pointer moves the phone, a
 * click opens what it's over, and the address keeps which one is open, so
 * back closes it and a link can point at one.
 *
 * The projects' words are server-rendered articles (children). With the
 * scene live one shows at a time, as the open project's panel; without it
 * (data-flat, or no scripts) they are the page, in order. */

export type Item = Info & { steps: string[] };

export default function Point({
  items,
  figs,
  card,
  rules,
  head,
  children,
}: {
  items: Item[];
  figs: string[];
  card: string;
  rules: Rules;
  head: ReactNode;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const board = useRef<Board | null>(null);
  const cap = useCapability();
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<"wait" | "live" | "flat">("wait");
  const [open, setOpen] = useState<Id | null>(null);
  const [over, setOver] = useState<Id>("vizweight");
  const [step, setStep] = useState(0);
  const touched = useRef(false);
  const main = items.filter((i) => i.id !== "small");

  const fromHash = useCallback((): Id | null => {
    const id = location.hash.slice(1);
    return main.find((i) => i.id === id)?.id ?? null;
  }, [main]);
  const hashRef = useRef(fromHash);
  const openRef = useRef(open);
  const returnTo = useRef<Id | null>(null);
  useEffect(() => {
    hashRef.current = fromHash;
    openRef.current = open;
  });

  /** Open a project (null: back to the board) and put it in the address. */
  const show = useCallback((id: Id | null, push = true) => {
    touched.current = true;
    if (id === "small") {
      document.getElementById("more")?.scrollIntoView();
      return;
    }
    setOpen(id);
    setStep(0);
    if (push && location.hash.slice(1) !== (id ?? "")) history.pushState(null, "", id ? `#${id}` : location.pathname + location.search);
  }, []);

  // ---- the scene
  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !cap) return;
    let alive = true;
    const flat = () => {
      if (!alive) return;
      board.current?.dispose();
      board.current = null;
      setMode("flat");
    };
    let timer = 0;
    (async () => {
      if (!cap.ok || new URLSearchParams(location.search).get("tier") === "low") return flat();
      const face = getComputedStyle(cv).fontFamily;
      try {
        const [{ createBoard }] = await Promise.all([
          import("./scene"),
          document.fonts.load(`800 40px ${face}`).catch(() => []),
          document.fonts.load(`500 40px ${face}`).catch(() => []),
        ]);
        if (!alive) return;
        const b = createBoard(cv, {
          reduced,
          tier: cap.tier === "high" ? "high" : "mid",
          narrow: innerWidth < 960,
          info: items,
          face,
          figs,
          card,
          head: top.current!,
          onOver: setOver,
          onPhone(r) {
            const s = handle.current?.style;
            if (!s) return;
            s.transform = `translate(${r.x}px,${r.y}px)`;
            s.width = `${r.w}px`;
            s.height = `${r.h}px`;
          },
          onReady() {
            if (!alive) return;
            setMode("live");
            const id = hashRef.current();
            if (id) setOpen(id);
          },
          onFail: flat,
        });
        board.current = b;
        b.statuses(statusesAt(rules, COMMIT_WALL));
        // once over each project, unless someone takes the phone first
        if (!reduced) {
          let n = 0;
          const next = () => {
            if (touched.current || !alive || ++n >= main.length) return;
            b.go(main[n].id);
            timer = window.setTimeout(next, 2500);
          };
          timer = window.setTimeout(next, 3200);
        }
      } catch {
        flat();
      }
    })();
    return () => {
      alive = false;
      clearTimeout(timer);
      board.current?.dispose();
      board.current = null;
    };
    // items, figs and rules are the server's, the same for the page's life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cap, reduced]);

  useEffect(() => {
    board.current?.open(open, step);
  }, [open, step, mode]);

  // the panel's heading takes focus as it opens, its link gets it back
  const first = useRef(true);
  useEffect(() => {
    if (mode !== "live") return;
    if (first.current && !open) {
      first.current = false;
      return;
    }
    first.current = false;
    const el = root.current!;
    if (open) {
      returnTo.current = open;
      el.querySelector<HTMLElement>(`article[data-id="${open}"] h2`)?.focus({ preventScroll: true });
    } else if (returnTo.current) el.querySelector<HTMLElement>(`[data-go="${returnTo.current}"]`)?.focus({ preventScroll: true });
  }, [open, mode]);

  // no scene: the articles are only on the page now, so a link to one (or the
  // one that was open) is found here
  useEffect(() => {
    const id = mode === "flat" ? (openRef.current ?? hashRef.current()) : null;
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [mode]);

  // ---- back, forward, escape, and the scene's events
  useEffect(() => {
    const pop = () => show(hashRef.current(), false);
    // after popstate the browser moves focus off the heading, to the hash's article
    const hash = () => {
      const id = root.current!.dataset.live === undefined ? null : openRef.current;
      if (id) root.current!.querySelector<HTMLElement>(`article[data-id="${id}"] h2`)?.focus({ preventScroll: true });
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openRef.current) show(null);
    };
    const st = (e: Event) => board.current?.statuses((e as CustomEvent<string[]>).detail);
    const press = (e: Event) => board.current?.press((e as CustomEvent<PressDetail>).detail.down);
    const el = root.current!;
    addEventListener("popstate", pop);
    addEventListener("hashchange", hash);
    addEventListener("keydown", key);
    addEventListener("exp1-statuses", st);
    el.addEventListener("exp-press", press);
    return () => {
      removeEventListener("popstate", pop);
      removeEventListener("hashchange", hash);
      removeEventListener("keydown", key);
      removeEventListener("exp1-statuses", st);
      el.removeEventListener("exp-press", press);
    };
  }, [show]);

  const docked = Boolean(open && items.find((i) => i.id === open)?.screens.length);
  const push = (down: boolean) =>
    root.current
      ?.querySelector<HTMLElement>("[data-push]")
      ?.dispatchEvent(new CustomEvent<PressDetail>("exp-press", { bubbles: true, detail: { down } }));
  const drag = useRef<{ x: number; y: number; dx: number; dy: number; moved: boolean } | null>(null);
  const steps = items.find((i) => i.id === open)?.steps ?? [];

  return (
    <div
      ref={root}
      className={x.point}
      data-live={mode === "live" ? "" : undefined}
      data-flat={mode === "flat" ? "" : undefined}
      data-open={open ?? undefined}
    >
      <div className={x.hero}>
        <canvas
          ref={canvas}
          className={x.canvas}
          aria-hidden="true"
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse" || docked) return;
            touched.current = true;
            board.current?.point(e.clientX, e.clientY);
          }}
          onPointerDown={(e) => {
            if (!board.current?.onChest(e.clientX, e.clientY)) return;
            push(true);
            const up = () => push(false);
            addEventListener("pointerup", up, { once: true });
            addEventListener("pointercancel", up, { once: true });
          }}
          onClick={(e) => {
            if (mode !== "live") return;
            const id = board.current?.under(e.clientX, e.clientY);
            if (id && id !== open) show(id);
          }}
        />
        {/* the phone itself, for a finger: drag it, or tap it to open */}
        <div
          ref={handle}
          className={x.handle}
          hidden={docked}
          aria-hidden="true"
          onPointerDown={(e) => {
            touched.current = true;
            const r = e.currentTarget.getBoundingClientRect();
            drag.current = { x: e.clientX, y: e.clientY, dx: r.x + r.width / 2 - e.clientX, dy: r.y + r.height / 2 - e.clientY, moved: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
            if (d.moved) board.current?.point(e.clientX + d.dx, e.clientY + d.dy);
          }}
          onPointerUp={() => {
            const d = drag.current;
            drag.current = null;
            if (d && !d.moved && !open) show(over);
          }}
          onPointerCancel={() => (drag.current = null)}
        />
        <div ref={top} className={x.head}>
          {head}
          <nav aria-label="main projects" className={x.nav}>
            {main.map((i) => (
              <a
                key={i.id}
                href={`#${i.id}`}
                data-go={i.id}
                data-over={over === i.id ? "" : undefined}
                aria-current={open === i.id ? "true" : undefined}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  touched.current = true;
                  if (!open) board.current?.go(i.id);
                }}
                onClick={(e) => {
                  if (mode !== "live" || e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  show(open === i.id ? null : i.id);
                }}
              >
                {i.name}
              </a>
            ))}
          </nav>
        </div>
      </div>
      <div className={x.panel}>
        {open && mode === "live" ? (
          <div className={x.tools}>
            <button type="button" onClick={() => show(null)}>
              back to the board
            </button>
            {steps.length > 1 ? (
              <div role="group" aria-label="the app’s screens" className={x.steps}>
                {steps.map((s, k) => (
                  <button key={s} type="button" aria-pressed={k === step} onClick={() => setStep(k)}>
                    {s}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useCapability, useReducedMotion } from "../../../(lab)/experimental/_components/capability";
import type { PressDetail } from "../../exp/_components/PushPad";
import { COMMIT_WALL, statusesAt, type Rules } from "../../exp/_lib/street";
import type { Pull as Scene, View } from "./scene";
import x from "./pull.module.css";

/* Reads the page's scroll and tells the scene where along the pull it is.
 * The page scrolls natively; nothing here moves it. Each [data-shot] is a
 * stretch of page: the camera holds while its placard is pinned, then
 * travels to the next shot while the placard scrolls away.
 *
 * No WebGL, or a scene that fails: data-flat, and the sections close up into
 * an ordinary page (pull.module.css). */

type Stop = { id: string; name: string; small?: boolean };

const wide = (m: number) =>
  m < 1 ? `${Math.round(m * 100)} cm` : m < 10 ? `${m.toFixed(1)} m` : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 1e4 ? 1 : 0)} km`;

export default function Pull({
  screens,
  near,
  rules,
  stops,
  children,
}: {
  screens: Record<string, string[]>;
  near: number[];
  rules: Rules;
  stops: Stop[];
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const out = useRef<HTMLSpanElement>(null);
  const cap = useCapability();
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv || !cap) return;
    let at = ""; // the section being read, "" for the intro
    const flat = () => {
      // the page gets much shorter: put the reader back where they were
      const end = el.getBoundingClientRect().bottom;
      const linked = document.getElementById(location.hash.slice(1));
      const to = at ? document.getElementById(at) : linked && Math.abs(linked.getBoundingClientRect().top) < 2 ? linked : null;
      el.dataset.flat = "";
      delete el.dataset.live;
      if (end < innerHeight / 2) scrollBy(0, el.getBoundingClientRect().bottom - end);
      else to?.scrollIntoView();
    };
    if (!cap.ok || new URLSearchParams(location.search).get("tier") === "low") return flat();
    let scene: Scene | null = null;
    let alive = true;
    const links = [...el.querySelectorAll<HTMLAnchorElement>("[data-to]")];
    const sections = [...el.querySelectorAll<HTMLElement>("[data-shot]")];
    let marks: { i: number; top: number; hold: number; len: number; intro: boolean; id: string }[] = [];

    const measure = () => {
      const y0 = el.getBoundingClientRect().top + scrollY;
      const vh = cv.getBoundingClientRect().height;
      marks = sections.map((s) => {
        const pin = s.firstElementChild as HTMLElement;
        return {
          i: Number(s.dataset.shot),
          top: s.offsetTop + y0,
          hold: Math.max(1, pin.offsetHeight - vh),
          len: s.offsetHeight,
          intro: "intro" in s.dataset,
          id: s.id,
        };
      });
      read();
    };
    let here = "";
    const read = () => {
      const y = scrollY;
      let n = 0;
      while (n + 1 < marks.length && y >= marks[n + 1].top - 1) n++;
      const m = marks[n];
      if (!m) return;
      const past = y - m.top - m.hold;
      const last = n === marks.length - 1;
      const v: View = m.intro
        ? { intro: true, i: 0, hold: 0, go: 0 }
        : { intro: false, i: m.i, hold: Math.min(1, Math.max(0, (y - m.top) / m.hold)), go: last ? 0 : Math.min(1, Math.max(0, past / (m.len - m.hold))) };
      scene?.set(v);
      at = v.go > 0.5 ? marks[n + 1].id : m.intro ? "" : m.id;
      const now = at || "vizweight";
      if (now !== here) {
        here = now;
        links.forEach((a) => (a.dataset.to === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      }
    };

    import("./scene")
      .then(({ createPull, SHOTS }) => {
        if (!alive) return;
        scene = createPull(cv, {
          reduced,
          tier: cap.tier === "high" ? "high" : "mid",
          narrow: window.matchMedia("(max-width: 959px)").matches,
          shots: SHOTS.map((s) => ({ ...s, screens: screens[s.id] ?? [] })),
          near,
          onWidth(m) {
            if (out.current) out.current.textContent = wide(m);
          },
          onReady() {
            el.dataset.live = "";
          },
          onFail() {
            scene?.dispose();
            scene = null;
            flat();
          },
        });
        scene.statuses(statusesAt(rules, COMMIT_WALL));
        measure();
      })
      .catch(() => alive && flat());

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      scene?.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      cv.style.cursor = scene?.onChest(e.clientX, e.clientY) ? "pointer" : "";
    };
    // a press on the 3d chest goes through the push button, which keeps the rate
    const btn = el.querySelector<HTMLElement>("[data-push]");
    const send = (down: boolean) => btn?.dispatchEvent(new CustomEvent<PressDetail>("exp-press", { bubbles: true, detail: { down } }));
    const down = (e: PointerEvent) => {
      if (!scene?.onChest(e.clientX, e.clientY)) return;
      send(true);
      window.addEventListener("pointerup", () => send(false), { once: true });
      window.addEventListener("pointercancel", () => send(false), { once: true });
    };
    const press = (e: Event) => scene?.press((e as CustomEvent<PressDetail>).detail.down);
    const st = (e: Event) => scene?.statuses((e as CustomEvent<string[]>).detail);
    addEventListener("scroll", read, { passive: true });
    addEventListener("pointermove", move, { passive: true });
    addEventListener("exp1-statuses", st);
    cv.addEventListener("pointerdown", down);
    el.addEventListener("exp-press", press);
    return () => {
      alive = false;
      scene?.dispose();
      ro.disconnect();
      removeEventListener("scroll", read);
      removeEventListener("pointermove", move);
      removeEventListener("exp1-statuses", st);
      cv.removeEventListener("pointerdown", down);
      el.removeEventListener("exp-press", press);
    };
  }, [cap, reduced, near, rules, screens]);

  return (
    <div ref={root} className={x.pull}>
      <div className={x.stage}>
        <canvas ref={canvas} className={x.canvas} aria-hidden="true" />
        <nav className={x.ruler} aria-label="main projects, by size">
          <p className={x.across} aria-hidden="true">
            <span ref={out}>52 cm</span> across
          </p>
          <ol>
            {stops.map((s) => (
              <li key={s.id} data-small={s.small ? "" : undefined}>
                <a href={`#${s.id}`} data-to={s.id}>
                  {s.name}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      {children}
    </div>
  );
}

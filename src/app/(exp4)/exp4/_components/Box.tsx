"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Ctx, Frame, Show } from "../_shows/types";
import { useTv } from "./context";
import s from "./box.module.css";

/* One set on a page with no scene: the channel's own show, drawn on a plain
 * canvas, so it can be played there too. Until it runs, and with no script,
 * the picture inside is a still of it. */

export default function Box({ ch, name, children }: { ch: number; name: string; children: ReactNode }) {
  const { state, reduced, pics, takes, small } = useTv();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const show = useRef<Show | null>(null);
  const [text, setText] = useState<{ say: string; ok: string | null } | null>(null);
  const flat = state === "flat";

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!flat || !el || !cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    let raf = 0;
    let alive = true;
    let seen = false;
    let loading = false;
    let last = 0;
    let until = 0;
    let words = "";
    let frame: Frame = { w: 1, h: 1, free: { x: 0, y: 0, w: 1, h: 1 }, full: true, wide: true };
    let k = 1;
    const opened: ImageBitmap[] = [];
    const size = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      k = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * k);
      cv.height = Math.round(h * k);
      const m = w > 600 ? 40 : 14;
      frame = { w, h, free: { x: m, y: m, w: w - m * 2, h: h - m * 2 }, full: true, wide: w > h };
    };
    const tick = (ms: number) => {
      raf = 0;
      const w = show.current;
      if (!w || !seen || document.hidden) return;
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0;
      last = ms;
      g.setTransform(k, 0, 0, k, 0, 0);
      w.draw(g, frame, ms / 1000, dt);
      const say = w.say();
      const ok = w.ok();
      if (say + ok !== words) {
        words = say + ok;
        setText({ say, ok });
      }
      if (!reduced || ms < until) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      until = performance.now() + 2000;
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    const start = async () => {
      loading = true;
      const css = getComputedStyle(el);
      const big = css.getPropertyValue("--big").trim() || "sans-serif";
      const txt = css.getPropertyValue("--text").trim() || "sans-serif";
      // a font that does not come is no reason not to play
      const fonts = Promise.allSettled([document.fonts.load(`48px ${big}`), document.fonts.load(`700 20px ${txt}`)]);
      const [{ makeShow }] = await Promise.all([import("../_shows/index"), fonts]);
      if (!alive) return;
      const ctx: Ctx = { fonts: { big, text: txt }, pics: {}, sfx: { knock() {}, puff() {} }, still: reduced, takes, small };
      const mine = Object.entries(pics).filter(([key]) => key.startsWith({ 1: "viz", 3: "health", 4: "pickle", 5: "resource", 8: "small" }[ch] ?? "none"));
      show.current = makeShow(ch, ctx, { auto: false });
      size();
      wake();
      for (const [key, url] of mine) {
        const r = await fetch(url).catch(() => null);
        if (!r?.ok) continue;
        const b = await createImageBitmap(await r.blob());
        if (!alive) return b.close();
        opened.push(b);
        ctx.pics[key] = b;
        wake();
      }
    };
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        if (!seen) return;
        if (!loading) void start();
        else if (show.current) wake();
      },
      { rootMargin: "120px" },
    );
    io.observe(el);
    const ro = new ResizeObserver(() => {
      if (!show.current) return;
      size();
      wake();
    });
    ro.observe(cv);

    let held = -1;
    const at = (e: PointerEvent): [number, number] => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const down = (e: PointerEvent) => {
      const [x, y] = at(e);
      if (!show.current?.press?.(x, y, frame)) return;
      held = e.pointerId;
      cv.setPointerCapture(held);
      wake();
    };
    const move = (e: PointerEvent) => {
      const [x, y] = at(e);
      if (e.pointerId === held) show.current?.drag?.(x, y, frame);
      else cv.style.cursor = show.current?.hover?.(x, y, frame) ? "pointer" : "";
      if (e.pointerId === held) wake();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== held) return;
      held = -1;
      show.current?.release?.();
      wake();
    };
    // the page still scrolls from the picture, unless something was taken hold of
    const hold = (e: TouchEvent) => held >= 0 && e.preventDefault();
    const vis = () => !document.hidden && show.current && wake();
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("touchmove", hold, { passive: false });
    el.addEventListener("boxkey", wake);
    document.addEventListener("visibilitychange", vis);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("touchmove", hold);
      el.removeEventListener("boxkey", wake);
      document.removeEventListener("visibilitychange", vis);
      show.current = null;
      opened.forEach((b) => b.close());
    };
  }, [flat, ch, reduced, pics, takes, small]);

  const then = (f: () => void) => () => {
    f();
    box.current?.dispatchEvent(new Event("boxkey"));
  };
  return (
    <div ref={box} className={s.set}>
      <div className={s.screen}>
        {children}
        {flat ? <canvas ref={canvas} aria-hidden="true" data-up={text ? "" : undefined} /> : null}
      </div>
      <div className={s.panel}>
        <span className={s.no} aria-hidden="true">
          {ch}
        </span>
        {text ? (
          <>
            <p aria-live="polite">{text.say}</p>
            {ch === 7 ? (
              <div className={s.pad} role="group" aria-label={`${name}, your answer`}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
                  <button key={n} type="button" onClick={then(() => show.current?.key?.(n))}>
                    {n}
                  </button>
                ))}
              </div>
            ) : text.ok ? (
              <button type="button" onClick={then(() => show.current?.act?.())}>
                {text.ok}
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

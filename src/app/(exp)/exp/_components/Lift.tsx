"use client";

import type { StaticImageData } from "next/image";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import s from "./index.module.css";

/* Click a still to see it full size. One <dialog> for the page. Without JS
 * each still is a link to its image file.
 *
 * The open is a same-document view transition: the thumb and the dialog's
 * image share the name "lift" for one frame each, so the browser morphs one
 * into the other (200 ms, exp.css). React's <ViewTransition> is still
 * experimental in this Next (next-config-js/viewTransition.md), so this calls
 * document.startViewTransition itself. Reduced motion, or no API: it just
 * opens. Esc, a click outside the image, or "close" shuts it, and focus goes
 * back to the still. On a phone a landscape image opens wider than the
 * screen and pans (data-wide, index.module.css).
 *
 * The full size loads and decodes before the dialog opens, so it never
 * opens on a blank. That starts as a mouse goes down on the still (a finger
 * going down is as often a scroll, so it waits for the tap), and the still
 * is aria-busy, outlined, until then. One open at a time: a second press
 * meanwhile does nothing. */

type Shown = { src: string; w: number; h: number; alt: string };
type Open = (link: HTMLElement, full: StaticImageData, alt: string) => void;

/** The full size, loaded and decoded. The last one is kept, so the press
 * that started it and the click that opens it share it. */
let last: { src: string; img: HTMLImageElement; ready: Promise<void> } | null = null;
function decoded(src: string): Promise<void> {
  if (last?.src === src) return last.ready;
  const img = new Image();
  img.src = src;
  const one = { src, img, ready: img.decode() };
  last = one;
  one.ready.catch(() => {
    if (last === one) last = null; // the next press tries again
  });
  return one.ready;
}

const noop = () => {};

const LiftCtx = createContext<Open | null>(null);

export function LiftProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const opening = useRef(false);
  const from = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);

  const open = useCallback<Open>(async (link, full, alt) => {
    const d = dialog.current;
    if (!d || d.open || opening.current) return;
    opening.current = true;
    from.current = link;
    link.setAttribute("aria-busy", "true");
    try {
      // failed: show it anyway; the dialog's <img> loads it
      await decoded(full.src).catch(noop);
      if (!d.isConnected) return;
      const thumb = link.querySelector("img");
      const next = { src: full.src, w: full.width, h: full.height, alt };
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (still || !thumb || typeof document.startViewTransition !== "function") {
        flushSync(() => setShown(next));
        d.showModal();
        return;
      }
      // the outline is not part of the picture that grows
      link.removeAttribute("aria-busy");
      thumb.style.viewTransitionName = "lift";
      const t = document.startViewTransition(() => {
        thumb.style.viewTransitionName = "";
        flushSync(() => setShown(next));
        if (img.current) img.current.style.viewTransitionName = "lift";
        d.showModal();
      });
      // a skipped transition (a hidden tab, a resize) rejects these; the
      // dialog opens all the same
      t.ready.catch(noop);
      t.finished.catch(noop);
      await t.updateCallbackDone.catch(noop);
    } finally {
      opening.current = false;
      link.removeAttribute("aria-busy");
    }
  }, []);

  return (
    <LiftCtx.Provider value={open}>
      {children}
      <dialog
        ref={dialog}
        className={s.lift}
        aria-label={shown?.alt}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        onClose={() => {
          if (img.current) img.current.style.viewTransitionName = "";
          // the browser gives focus back to what had it, which isn't the
          // still where a click on a link doesn't focus it (safari)
          const l = from.current;
          if (l && l !== document.activeElement) l.focus({ preventScroll: true });
        }}
      >
        {shown ? (
          <figure>
            {/* The full-size file itself, already decoded above; next/image
                would pick a different size than the one just decoded. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={img}
              src={shown.src}
              width={shown.w}
              height={shown.h}
              alt={shown.alt}
              data-wide={shown.w > shown.h ? "" : undefined}
            />
            <figcaption>{shown.alt}</figcaption>
          </figure>
        ) : null}
        <button type="button" className={s.close} onClick={() => dialog.current?.close()}>
          close
        </button>
      </dialog>
    </LiftCtx.Provider>
  );
}

export function Liftable({
  full,
  alt,
  label,
  className,
  children,
}: {
  full: StaticImageData;
  alt: string;
  /** The link's aria-label, for a still that can go visibility: hidden (the 3d stages). */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const open = useContext(LiftCtx);
  return (
    <a
      href={full.src}
      className={className}
      aria-label={label}
      onPointerDown={(e) => {
        if (e.pointerType !== "touch" && e.button === 0) decoded(full.src).catch(noop);
      }}
      onClick={(e) => {
        if (!open || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open(e.currentTarget, full, alt);
      }}
    >
      {children}
    </a>
  );
}

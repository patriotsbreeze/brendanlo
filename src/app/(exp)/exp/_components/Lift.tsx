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
 * back to the still natively. On a phone a landscape image opens wider than
 * the screen and pans (data-wide, index.module.css). */

type Shown = { src: string; w: number; h: number; alt: string };
type Open = (thumb: HTMLImageElement | null, full: StaticImageData, alt: string) => void;

const LiftCtx = createContext<Open | null>(null);

export function LiftProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [shown, setShown] = useState<Shown | null>(null);

  const open = useCallback<Open>(async (thumb, full, alt) => {
    const pre = new Image();
    pre.src = full.src;
    try {
      await pre.decode();
    } catch {
      // show it anyway; the dialog's <img> loads it
    }
    const d = dialog.current;
    if (!d) return;
    const next = { src: full.src, w: full.width, h: full.height, alt };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !thumb || typeof document.startViewTransition !== "function") {
      flushSync(() => setShown(next));
      d.showModal();
      return;
    }
    thumb.style.viewTransitionName = "lift";
    document.startViewTransition(() => {
      thumb.style.viewTransitionName = "";
      flushSync(() => setShown(next));
      if (img.current) img.current.style.viewTransitionName = "lift";
      d.showModal();
    });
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
      onClick={(e) => {
        if (!open || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open(e.currentTarget.querySelector("img"), full, alt);
      }}
    >
      {children}
    </a>
  );
}

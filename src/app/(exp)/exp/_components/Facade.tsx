"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLock } from "./Index";
import s from "./index.module.css";

/* Click to load a live thing in place: the demo videos. Until the click
 * it's a plain link and nothing from the live host loads. The click swaps
 * the FacadeBox for an iframe at the same size and moves focus into it; Tab
 * leaves it normally.
 *
 * <Facade> holds the state; <FacadeBox> is what gets replaced; <FacadeLink>
 * (anywhere inside) opens it. A closable one (sidewalk's) gives its link
 * another label while it is open, and that click puts the box back; focus
 * stays on the link. useFacadeOpen() tells anything inside whether it is
 * open (sidewalk's spot check hides itself then).
 *
 * An open video holds its stage against hover (useLock), and when its stage
 * stops being the shown one on desktop (a click or focus on another row) it
 * closes, which unmounts the iframe, so nothing plays behind another stage. */

type Ctx = {
  href: string;
  embed: string;
  title: string;
  preconnect?: string;
  setBox(el: HTMLElement | null): void;
  open: number | null; // the box's height when it was opened
  openIt(): void;
  closable: boolean;
  closeIt(): void;
};

const FacadeCtx = createContext<Ctx | null>(null);

const warmed = new Set<string>();
function preconnect(origin?: string) {
  if (!origin || warmed.has(origin)) return;
  warmed.add(origin);
  const l = document.createElement("link");
  l.rel = "preconnect";
  l.href = origin;
  l.crossOrigin = "";
  document.head.append(l);
}

export function Facade({
  href,
  embed,
  title,
  preconnect: origin,
  closable = false,
  children,
}: {
  href: string;
  embed?: string;
  title: string;
  preconnect?: string;
  closable?: boolean;
  children: ReactNode;
}) {
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const closeIt = useCallback(() => setOpen(null), []);
  const ctx: Ctx = {
    href,
    embed: embed ?? href,
    title,
    preconnect: origin,
    setBox,
    open,
    openIt: () => setOpen(box?.getBoundingClientRect().height ?? 0),
    closable,
    closeIt,
  };
  return <FacadeCtx.Provider value={ctx}>{children}</FacadeCtx.Provider>;
}

export function FacadeBox({
  className,
  style,
  frame,
  children,
}: {
  className?: string;
  style?: CSSProperties;
  /** The iframe's size, when it isn't simply the box's. */
  frame?: CSSProperties;
  children: ReactNode;
}) {
  const { open, embed, title, setBox, closeIt } = useContext(FacadeCtx)!;
  const iframe = useRef<HTMLIFrameElement>(null);
  const opened = open !== null;
  useLock(opened);

  useEffect(() => {
    if (opened) iframe.current?.focus();
  }, [opened]);

  // desktop: the stage switched away closes the video (Index.tsx sets
  // data-active on the shown stage; a phone shows every flagship at once)
  useEffect(() => {
    const st = opened ? iframe.current?.closest<HTMLElement>("section[data-stage]") : null;
    if (!st) return;
    const wide = window.matchMedia("(min-width: 960px)");
    const mo = new MutationObserver(() => {
      if (wide.matches && !st.hasAttribute("data-active")) closeIt();
    });
    mo.observe(st, { attributes: true, attributeFilter: ["data-active"] });
    return () => mo.disconnect();
  }, [opened, closeIt]);

  if (opened) {
    return (
      <div className={`${className ?? ""} ${s.frameBox}`} style={style}>
        <iframe
          ref={iframe}
          className={s.frame}
          src={embed}
          title={title}
          loading="eager"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          style={frame ?? { height: open || undefined }}
        />
      </div>
    );
  }
  return (
    <div className={className} style={style} ref={setBox}>
      {children}
    </div>
  );
}

/** Whether the facade around this is open (false outside one). */
export function useFacadeOpen(): boolean {
  return (useContext(FacadeCtx)?.open ?? null) !== null;
}

export function FacadeLink({
  className,
  back,
  children,
}: {
  className?: string;
  /** a closable facade's label while it is open */
  back?: ReactNode;
  children: ReactNode;
}) {
  const ctx = useContext(FacadeCtx)!;
  // the same <a> either way, so focus stays on it when the label changes
  const closing = ctx.closable && ctx.open !== null;
  return (
    <a
      href={ctx.href}
      className={className}
      onPointerEnter={() => preconnect(ctx.preconnect)}
      onFocus={() => preconnect(ctx.preconnect)}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (closing) ctx.closeIt();
        else ctx.openIt();
      }}
    >
      {closing ? (back ?? children) : children}
    </a>
  );
}

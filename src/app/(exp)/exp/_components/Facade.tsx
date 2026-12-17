"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import s from "./index.module.css";

/* Click to load a live thing in place: the cba3 judge, kids jeopardy and the
 * resource demo. Until the click it's a plain link and nothing from the live
 * host loads. The click swaps the FacadeBox for an iframe at the same size
 * and moves focus into it; Tab leaves it normally.
 *
 * <Facade> holds the state; <FacadeBox> is what gets replaced; <FacadeLink>
 * (anywhere inside) opens it. No sandbox: these are his own pages, and
 * jeopardy's hidden youtube player needs same-origin. */

type Ctx = {
  href: string;
  embed: string;
  title: string;
  preconnect?: string;
  setBox(el: HTMLElement | null): void;
  open: number | null; // the box's height when it was opened
  openIt(): void;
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
  children,
}: {
  href: string;
  embed?: string;
  title: string;
  preconnect?: string;
  children: ReactNode;
}) {
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const ctx: Ctx = {
    href,
    embed: embed ?? href,
    title,
    preconnect: origin,
    setBox,
    open,
    openIt: () => setOpen(box?.getBoundingClientRect().height ?? 0),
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
  const { open, embed, title, setBox } = useContext(FacadeCtx)!;
  const iframe = useRef<HTMLIFrameElement>(null);
  const opened = open !== null;

  useEffect(() => {
    if (opened) iframe.current?.focus();
  }, [opened]);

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

export function FacadeLink({
  className,
  phoneOut,
  children,
}: {
  className?: string;
  /** On a phone, just follow the link instead. */
  phoneOut?: boolean;
  children: ReactNode;
}) {
  const ctx = useContext(FacadeCtx)!;
  return (
    <a
      href={ctx.href}
      className={className}
      onPointerEnter={() => preconnect(ctx.preconnect)}
      onFocus={() => preconnect(ctx.preconnect)}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (phoneOut && !window.matchMedia("(min-width: 960px)").matches) return;
        e.preventDefault();
        ctx.openIt();
      }}
    >
      {children}
    </a>
  );
}

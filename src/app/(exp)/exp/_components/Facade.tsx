"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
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
 * Until the video's page is in, the frame shows what it replaced (the
 * checked screen, or the map) behind it, so a press never leaves a blank
 * box; it is a copy, in the frame's own box, so nothing moves when it goes.
 *
 * An open video holds its stage against hover (useLock), and when its stage
 * stops being the shown one on desktop (a click or focus on another row) it
 * closes, which unmounts the iframe, so nothing plays behind another stage. */

/** The box's height when it was opened, and a copy of its picture. */
type Opened = { h: number; pic: Element | null };

type Ctx = {
  href: string;
  embed: string;
  title: string;
  preconnect?: string;
  setBox(el: HTMLElement | null): void;
  open: Opened | null;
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
  document.head.append(l);
}

/** What the box shows now, for behind the frame: the street map, or the
 * picture that is on (the checked screen's; the others take no room). */
function picture(box: HTMLElement | null): Element | null {
  const map = box?.querySelector("svg[data-gl-poster]");
  if (map) {
    const c = map.cloneNode(true) as Element;
    ["data-gl-poster", "class", "style", "role", "aria-label"].forEach((n) => c.removeAttribute(n));
    return c;
  }
  const on = [...(box?.querySelectorAll("img") ?? [])].find((i) => i.getClientRects().length && i.complete && i.naturalWidth);
  if (!on) return null;
  const c = new Image();
  c.src = on.currentSrc;
  c.alt = "";
  return c;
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
  const [open, setOpen] = useState<Opened | null>(null);
  const closeIt = useCallback(() => setOpen(null), []);
  const ctx: Ctx = {
    href,
    embed: embed ?? href,
    title,
    preconnect: origin,
    setBox,
    open,
    openIt: () => setOpen({ h: box?.getBoundingClientRect().height ?? 0, pic: picture(box) }),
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
  // the opening whose page is in; a new one starts with its picture again
  const [inFor, setInFor] = useState<Opened | null>(null);
  const waiting = opened && inFor !== open;
  const hold = useRef<HTMLDivElement>(null);
  useLock(opened);

  useLayoutEffect(() => {
    if (waiting && open.pic) hold.current?.replaceChildren(open.pic);
  }, [waiting, open]);

  useEffect(() => {
    const f = iframe.current;
    if (!opened || !f) return;
    f.focus();
    // on a phone the video is much shorter than the picture it replaced, and
    // can land above the link that was pressed, out of view: bring it back
    const r = f.getBoundingClientRect();
    const seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (seen < r.height / 2) f.scrollIntoView({ block: "center" });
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
        {waiting ? <div ref={hold} className={s.hold} aria-hidden="true" /> : null}
        <iframe
          ref={iframe}
          className={s.frame}
          src={embed}
          title={title}
          loading="eager"
          data-waiting={waiting ? "" : undefined}
          onLoad={() => setInFor(open)}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          style={frame ?? { height: open.h || undefined }}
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

"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { SpotShow } from "../_gl/types";
import { loadSpots, type Report, type Spots, type Where } from "../_lib/spot";
import type { Wall } from "../_lib/street";
import { useFacadeOpen } from "./Facade";
import { useLock } from "./Index";
import sp from "./spot.module.css";

/* sidewalk's "check a spot": the app's own action (StreetRulesWorkspace.jsx,
 * a tap on its map runs queryPointReport) on the stage's map. A tap on the
 * 3d tile or on a sample cart's pin (_gl/show.ts sends "exp-spot"), a click
 * on the flat map (the poster), or "check the next spot" (six stops in a
 * fixed order) checks that spot with _lib/spot.ts, the app's check ported.
 *
 * The answer is decided here, once, and handed on: as a cancelable
 * "exp-spot-show" on the map's box, which the live 3d tile takes (it dives,
 * sweeps its 120 m ring and lights the matches, then calls done), and as
 * attributes on the flat map's marker and rows, always, so a poster shows
 * the same check. The card (the app's report panel, StreetRuleReport.jsx,
 * in its words, lowercased) shows once the scene says done, or at once if
 * no scene took it. The clock moves the card's body: the same matches,
 * their status at the new minute.
 *
 * Rendered only after hydration (StreetClock), so the no-JS page has no
 * prompt and no dead button. Hidden while the demo video is open. */

type Cur = { w: Where; r: Report; n: number };

// The list's data isn't loaded with the page but once the button is on
// screen, so by a press it is usually in. A miss here says nothing: the
// press asks again.
const warm = () => void loadSpots().catch(() => {});

// the app's report panel, StreetRuleReport.jsx:111-113 (caveatScopeMobileFood,
// caveatCenterline, caveatNotOnlyRule), lowercased; the last one's pair of
// em dashes is a pair of parentheses here
const CAVEATS = [
  "this list covers mobile food vending only. general-vendor restricted streets are published separately and are not in this dataset.",
  "block extents come from street centerlines and are approximate.",
  "other rules also govern where vending is allowed (permits, parks, sidewalk clearance, and private property). this tool does not check any of them.",
];

export default function SpotCheck({ wall, maps }: { wall: Wall; maps: RefObject<HTMLDivElement | null> }) {
  const open = useFacadeOpen();
  const [spots, setSpots] = useState<Spots | null>(null);
  const [cur, setCur] = useState<Cur | null>(null);
  const [shown, setShown] = useState(false);
  const [said, setSaid] = useState("");
  const [mh, setMh] = useState(0);
  // a press is waiting for the list (a second one then changes nothing)
  const [busy, setBusy] = useState(false);
  const waiting = useRef(false);
  const gen = useRef(0);
  const stop = useRef(0);
  const btn = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // hover can't switch the stage away mid-dive (released at the answer)
  useLock(cur !== null && !shown);

  const box = useCallback(() => maps.current?.querySelector<HTMLElement>("[data-gl-box]") ?? null, [maps]);

  /** Show w's check: decide it, mirror it on the flat map, hand it to the
   * scene, and show the card when the scene is done (or now). */
  const run = useCallback(
    async (pick: (s: Spots) => Where | null) => {
      if (waiting.current) return;
      waiting.current = true;
      setBusy(true);
      const was = gen.current;
      let s: Spots;
      try {
        s = await loadSpots();
      } catch {
        return; // the button works again; the next press asks again
      } finally {
        waiting.current = false;
        setBusy(false);
      }
      // the video opened in the meantime
      if (gen.current !== was) return;
      setSpots(s);
      const w = pick(s);
      if (!w) return;
      const r = s.check(w);
      const n = ++gen.current;
      setCur({ w, r, n });
      setShown(false);
      mirror(maps.current, s, w, r);
      const b = box();
      setMh(b ? b.clientHeight - 48 : 0);
      const show = () => {
        if (gen.current === n) setShown(true);
      };
      const detail: SpotShow & { done(): void } = {
        x: w.x,
        y: w.y,
        vendor: w.vendor,
        // every listed row in the ring, in map units (the scene lights them)
        matches: r.near.map(({ i, d_m }) => ({ i, d: d_m / s.m })),
        nearest: r.near[0] ? { i: r.near[0].i, d: r.near[0].d_m / s.m } : null,
        done: show,
      };
      const ev = new CustomEvent("exp-spot-show", { cancelable: true, detail });
      b?.dispatchEvent(ev);
      if (!ev.defaultPrevented) show();
    },
    [box, maps],
  );

  const clear = useCallback(() => {
    gen.current++;
    const had = cardRef.current?.contains(document.activeElement) ?? false;
    setCur(null);
    setShown(false);
    mirror(maps.current, null, null, null);
    box()?.dispatchEvent(new CustomEvent("exp-spot-show", { detail: null }));
    if (had) btn.current?.focus();
  }, [box, maps]);

  // the scene's taps (show.ts), and clicks on the flat map while it is the
  // stage's picture (no live 3d)
  useEffect(() => {
    const root = maps.current;
    if (!root || open) return;
    const onSpot = (e: Event) => {
      const d = (e as CustomEvent<{ x: number; y: number } | { vendor: number }>).detail;
      run((s) => ("vendor" in d ? s.stops.find((w) => w.vendor === d.vendor) ?? null : { x: d.x, y: d.y, vendor: null }));
    };
    const onClick = (e: MouseEvent) => {
      const svg = (e.target as Element).closest?.<SVGSVGElement>("svg[data-gl-poster]");
      if (!svg || box()?.hasAttribute("data-gl-live")) return;
      const m = svg.getScreenCTM();
      if (!m) return;
      const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      const [x0, y0, w0, h0] = (svg.dataset.frame ?? svg.getAttribute("viewBox")!).split(" ").map(Number);
      if (q.x < x0 || q.y < y0 || q.x > x0 + w0 || q.y > y0 + h0) return;
      run(() => ({ x: q.x, y: q.y, vendor: null }));
    };
    root.addEventListener("exp-spot", onSpot);
    root.addEventListener("click", onClick);
    return () => {
      root.removeEventListener("exp-spot", onSpot);
      root.removeEventListener("click", onClick);
    };
  }, [maps, run, box, open]);

  // Esc anywhere in the stage goes back to the city, with focus on the
  // button (and not, this once, back to the stage's row, as Index does)
  useEffect(() => {
    const stage = maps.current?.closest<HTMLElement>("section[data-stage]");
    if (!stage || !cur) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      clear();
      btn.current?.focus();
    };
    stage.addEventListener("keydown", onKey);
    return () => stage.removeEventListener("keydown", onKey);
  }, [maps, cur, clear]);

  // the video swaps the box out: the check goes with it
  useEffect(() => {
    if (open) {
      gen.current++;
      setCur(null);
      setShown(false);
    }
  }, [open]);

  // IntersectionObserver for the download, never a reveal: the button is on
  // screen once sidewalk's stage is (a hidden stage's button never is)
  useEffect(() => {
    const b = btn.current;
    if (!b) return;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      warm();
    });
    io.observe(b);
    return () => io.disconnect();
  }, [open]);

  // A fresh scene (a lost context, a new engine) starts at the city: when
  // the box goes live again with a check out, hand the check over again. A
  // scene that still has this check keeps it as it is (no rescan).
  useEffect(() => {
    const b = box();
    if (!b || !cur) return;
    const obs = new MutationObserver(() => {
      if (!b.hasAttribute("data-gl-live") || !spots) return;
      const { w, r } = cur;
      b.dispatchEvent(
        new CustomEvent("exp-spot-show", {
          cancelable: true,
          detail: {
            x: w.x,
            y: w.y,
            vendor: w.vendor,
            matches: r.near.map(({ i, d_m }) => ({ i, d: d_m / spots.m })),
            nearest: r.near[0] ? { i: r.near[0].i, d: r.near[0].d_m / spots.m } : null,
            done() {},
          },
        }),
      );
    });
    obs.observe(b, { attributes: true, attributeFilter: ["data-gl-live"] });
    return () => obs.disconnect();
  }, [box, cur, spots]);

  const card = spots && cur ? spots.card(cur.w, cur.r, wall) : null;

  // said once, when the card shows (cleared first, so the same words are
  // said again for the same spot)
  const say = card && shown ? card.say : "";
  useEffect(() => {
    if (!say) return;
    flushSync(() => setSaid(""));
    const t = window.setTimeout(() => setSaid(say), 80);
    return () => window.clearTimeout(t);
    // once per check, not per minute of the clock
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.n, shown]);

  if (open) return null;

  return (
    <div className={sp.spot} data-spotcheck="">
      <p className={sp.prompt}>
        tap the map to check a spot.{" "}
        <button
          ref={btn}
          type="button"
          className={sp.next}
          aria-busy={busy || undefined}
          onPointerDown={warm}
          onFocus={warm}
          onClick={() =>
            run((s) => {
              const w = s.stops[stop.current % s.stops.length];
              stop.current++;
              return w;
            })
          }
        >
          check the next spot
        </button>
      </p>
      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>
      {card && shown ? (
        <div className={sp.wrap} ref={cardRef} style={{ "--mh": mh > 0 ? `${mh}px` : undefined } as CSSProperties}>
          <section className={sp.card} data-off={card.off ? "" : undefined} aria-labelledby="spot-h">
            {card.cart ? (
              // the app's vendor block, StreetRulesWorkspace.jsx:281-338 (no menu)
              <div className={sp.cart}>
                <span>
                  <span className={sp.small}>street vendor</span> <strong>{card.cart}</strong>
                </span>
                <span className={sp.small}>what the published list says about this spot:</span>
              </div>
            ) : card.place ? (
              <strong className={sp.place}>{card.place}</strong>
            ) : null}
            <h2 id="spot-h" className={sp.title}>
              {card.title}
            </h2>
            {card.street ? (
              <div className={sp.street}>
                <strong>{card.street}</strong>
                <span className={sp.small}>{card.span}</span>
                <span className={sp.small}>{card.cite}</span>
              </div>
            ) : null}
            {/* the site's line: how far the nearest listed block is */}
            <p className={sp.caption}>{card.caption}</p>
            <p>{card.body}</p>
            {card.side ? <p className={sp.side}>{card.side}</p> : null}
            {/* ruleNotADecision, marketplace.js:107 */}
            <p className={sp.constant}>
              sidewalk reports what the published list says. it does not decide whether vending is allowed here, and it is
              not legal advice.
            </p>
            <div className={sp.foot}>
              <details className={sp.more}>
                <summary>what this list leaves out</summary>
                <ul>
                  {CAVEATS.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </details>
              <button type="button" className={sp.back} onClick={clear}>
                back to the city
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

/** The flat map shows the same check: the 25 m and 120 m circles and the
 * spot (StreetMap's [data-spot]), the matches marked (data-hit) and the
 * rest faded (data-far), and the view cut to the spot. null puts it back. */
function mirror(root: HTMLElement | null, s: Spots | null, w: Where | null, r: Report | null) {
  const svg = root?.querySelector<SVGSVGElement>("svg[data-gl-poster]");
  const g = svg?.querySelector<SVGGElement>("[data-spot]");
  if (!svg || !g) return;
  svg.dataset.frame ??= svg.getAttribute("viewBox")!;
  const rows = svg.querySelectorAll<SVGElement>("[data-rows] [data-i]");
  if (!s || !w || !r) {
    g.removeAttribute("data-on");
    svg.setAttribute("viewBox", svg.dataset.frame);
    rows.forEach((el) => {
      el.removeAttribute("data-hit");
      el.removeAttribute("data-far");
    });
    return;
  }
  const hit = new Set(r.near.map((m) => m.i));
  rows.forEach((el) => {
    const on = hit.has(Number(el.dataset.i));
    el.toggleAttribute("data-hit", on);
    el.toggleAttribute("data-far", !on);
  });
  const [r25, r120, dot] = g.children;
  for (const [el, rad] of [
    [r25, s.r25 / s.m],
    [r120, s.r120 / s.m],
    [dot, 0.45],
  ] as const) {
    el.setAttribute("cx", String(w.x));
    el.setAttribute("cy", String(w.y));
    el.setAttribute("r", String(rad));
  }
  g.setAttribute("data-on", "");
  // the spot, 24 units either side (the frame's aspect kept): the 120 m
  // ring about 80 px across at 1440
  const [, , fw, fh] = svg.dataset.frame.split(" ").map(Number);
  const vw = 48;
  const vh = (vw * fh) / fw;
  svg.setAttribute("viewBox", `${(w.x - vw / 2).toFixed(1)} ${(w.y - vh / 2).toFixed(1)} ${vw} ${vh.toFixed(1)}`);
}

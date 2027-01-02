"use client";

import { useLayoutEffect, useRef } from "react";
import { NextUp } from "./stats/NextUp";
import { ReadinessList } from "./stats/ReadinessList";
import { TLink } from "./TLink";
import { useTrader } from "./TraderProvider";

/** How big this part was last time in this browser, as {w, h}. */
const ROOM = "trader.overview";

/* Runs as the page is read, before anything is painted: when this browser has an
 * account or attempts of its own, hold the room this part took last time, so the
 * page below does not jump when the attempts arrive. Another width would be another
 * height, and the first time there is none: then it holds a windowful, which puts
 * the page below out of sight. Logging out leaves the text "null" for the account,
 * and handing attempts over leaves "[]". An account seen here for the first time may
 * have no attempts, so it holds nothing for that. */
const HOLD = `try{var s=localStorage,a=s.getItem("zetamath.account"),g=s.getItem("trader.guest"),r=JSON.parse(s.getItem("${ROOM}")),e=document.currentScript.parentNode;g=g&&g!=="[]";if(g||r&&a&&a!=="null"){e.style.minHeight=r&&Math.abs(r.w-e.offsetWidth)<2?r.h+"px":"100svh";e.classList.add("held")}}catch(_){}`;

/* The overview's personal part: the one thing to do next, and how ready you are
 * for each firm you have started. Empty until there is an attempt to go on. */
export function OverviewStats() {
  const { status, attempts } = useTrader();
  const box = useRef<HTMLDivElement>(null);
  const loading = status === "loading";
  const shown = !loading && attempts.some((a) => !a.excluded);

  // Let go of the held room once the real thing is in, and note its size for next
  // time. After an error the old size stands: the attempts are still there.
  useLayoutEffect(() => {
    const room = box.current;
    if (loading || !room) return;
    room.style.minHeight = "";
    room.classList.remove("held");
    try {
      if (shown) localStorage.setItem(ROOM, JSON.stringify({ w: room.offsetWidth, h: room.offsetHeight }));
      else if (status === "ready") localStorage.removeItem(ROOM);
    } catch {
      // Storage is off: the page jumps, as it would the first time.
    }
  }, [loading, shown, status, attempts]);

  return (
    <div ref={box} className="overviewRoom" suppressHydrationWarning>
      {loading && (
        <>
          {/* Only the HTML's own script runs. One made in the browser never would,
              and React warns of it unless its type says it isn't one. */}
          <script
            type={typeof window === "undefined" ? undefined : "text/plain"}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: HOLD }}
          />
          <div className="overviewWait">
            <NextUp />
            <section className="section">
              <p className="kicker">readiness</p>
              <ReadinessList compact />
            </section>
          </div>
        </>
      )}
      {shown && (
        <>
          <NextUp />
          <section className="section">
            <p className="kicker">readiness</p>
            <ReadinessList compact />
            <p className="note">
              <TLink href="/trader/stats">all your stats</TLink>
            </p>
          </section>
        </>
      )}
    </div>
  );
}

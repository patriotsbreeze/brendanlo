"use client";

import { NextUp } from "./stats/NextUp";
import { ReadinessList } from "./stats/ReadinessList";
import { TLink } from "./TLink";
import { useTrader } from "./TraderProvider";

/* The overview's personal part: the one thing to do next, and how ready you are
 * for each firm you have started. Hidden until there is an attempt to go on. */
export function OverviewStats() {
  const { status, attempts } = useTrader();
  if (status === "loading" || attempts.every((a) => a.excluded)) return null;
  return (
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
  );
}

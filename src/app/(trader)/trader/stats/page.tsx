import type { Metadata } from "next";
import { Suspense } from "react";
import { TraderStats } from "../_components/stats/TraderStats";
import { firmPreps } from "../_lib/firmPrep";

export const metadata: Metadata = {
  title: "stats",
  description:
    "your trading-test practice added up: each test over time, every skill's accuracy and pace, your weak spots down to the kind of question, and how ready you are for each firm.",
  alternates: { canonical: "/trader/stats" },
  robots: { index: false, follow: true },
};

export default function StatsTab() {
  // The period is in the address, which is only known in the browser.
  return (
    <Suspense fallback={<p className="lede holding">loading attempts…</p>}>
      <TraderStats preps={firmPreps()} />
    </Suspense>
  );
}

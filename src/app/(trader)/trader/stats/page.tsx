import type { Metadata } from "next";
import { Suspense } from "react";
import { TraderStats } from "../_components/stats/TraderStats";

export const metadata: Metadata = {
  title: "stats",
  description:
    "your trading-test practice added up: each test over time, every skill's accuracy and pace, your weak spots, and how ready you are for each firm.",
  alternates: { canonical: "/trader/stats" },
  robots: { index: false, follow: true },
};

export default function StatsTab() {
  // The period is in the address, which is only known in the browser.
  return (
    <Suspense fallback={<p className="lede holding">loading attempts…</p>}>
      <TraderStats />
    </Suspense>
  );
}

"use client";

import dynamic from "next/dynamic";
import { Suspense, useState, useSyncExternalStore } from "react";
import type { DrillSpec } from "../_lib/drills";
import type { Asks } from "../_lib/make";

const RUN = {
  math: dynamic(() => import("./run/math")),
  sequence: dynamic(() => import("./run/sequence")),
  probability: dynamic(() => import("./run/probability")),
  interval: dynamic(() => import("./run/interval")),
  rank: dynamic(() => import("./run/rank")),
  orderbook: dynamic(() => import("./run/orderbook")),
  memory: dynamic(() => import("./run/memory")),
  mix: dynamic(() => import("./run/mix")),
};
const Market = dynamic(() => import("./MarketGame").then((m) => m.MarketGame));

const never = () => () => {};

export function DrillRunner({ spec, asks }: { spec: DrillSpec; asks: Asks | null }) {
  // From a link, the page comes up at once and the drill when its code is here. On
  // a full load the drill is in the HTML already, so nothing may replace it.
  const [linked] = useState(useSyncExternalStore(never, () => true, () => false));
  const Run = spec.engine === "market" || !asks ? null : RUN[spec.engine];
  const drill = Run && asks ? <Run spec={spec} asks={asks} /> : <Market spec={spec} />;
  return linked ? <Suspense fallback={<p className="note" role="status">loading the drill…</p>}>{drill}</Suspense> : drill;
}

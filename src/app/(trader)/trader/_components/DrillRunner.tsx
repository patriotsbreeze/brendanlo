"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { DrillSpec } from "../_lib/drills";
import type { Asks } from "../_lib/make";
import { fetchRunner, runnerHere, type Runner } from "./run/load";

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
  if (linked) return <Linked key={spec.id} spec={spec} asks={asks} />;
  const Run = spec.engine === "market" || !asks ? null : RUN[spec.engine];
  return Run && asks ? <Run spec={spec} asks={asks} /> : <Market spec={spec} />;
}

/** The drill at once if its code is here, as it is when its link was reached for.
 * Not a Suspense boundary: React keeps a fallback up for 300 ms once it has shown
 * one, and a lazy component shows one even when its code is here. */
function Linked({ spec, asks }: { spec: DrillSpec; asks: Asks | null }) {
  const [Run, setRun] = useState<Runner | null>(() => runnerHere(spec.engine));
  const [failed, setFailed] = useState<{ error: unknown } | null>(null);
  useEffect(() => {
    if (Run) return;
    let gone = false;
    fetchRunner(spec.engine).then(
      (code) => !gone && setRun(() => code),
      (error: unknown) => !gone && setFailed({ error }),
    );
    return () => {
      gone = true;
    };
  }, [Run, spec.engine]);
  if (failed) throw failed.error;
  // Only the market game has no asks, and it takes none.
  return Run ? <Run spec={spec} asks={asks as Asks} /> : <p className="note" role="status">loading the drill…</p>;
}

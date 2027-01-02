import type { ComponentType } from "react";
import type { DrillSpec } from "../../_lib/drills";
import type { Asks } from "../../_lib/make";

/* The code of each kind of drill, fetched ahead of the press that opens one, and
 * kept here for the drill's page to show at once (DrillRunner's Linked). The page
 * takes it from here rather than from an import() of its own: the build cuts each
 * page's files to what that page lacks, so its own would be fetched again. */

export type Runner = ComponentType<{ spec: DrillSpec; asks: Asks }>;

const CODE: Record<DrillSpec["engine"], () => Promise<Runner>> = {
  math: () => import("./math").then((m) => m.default),
  sequence: () => import("./sequence").then((m) => m.default),
  probability: () => import("./probability").then((m) => m.default),
  interval: () => import("./interval").then((m) => m.default),
  rank: () => import("./rank").then((m) => m.default),
  orderbook: () => import("./orderbook").then((m) => m.default),
  memory: () => import("./memory").then((m) => m.default),
  mix: () => import("./mix").then((m) => m.default),
  market: () => import("../MarketGame").then((m) => m.MarketGame),
};

const here: Partial<Record<DrillSpec["engine"], Runner>> = {};

/** A kind's runner, if its code is here already. */
export const runnerHere = (engine: DrillSpec["engine"]): Runner | null => here[engine] ?? null;

/** Fetch a kind's code, once: a repeat costs nothing. */
export async function fetchRunner(engine: DrillSpec["engine"]): Promise<Runner> {
  return (here[engine] ??= await CODE[engine]());
}

/** Ahead of need, so a failure is left for the drill's page, which asks again. */
function warm(engine: DrillSpec["engine"]): void {
  fetchRunner(engine).catch(() => {});
}

/** For a link to a drill: warm it when it is reached for. */
export function warmOn(engine: DrillSpec["engine"]) {
  const go = () => warm(engine);
  return { onPointerEnter: go, onTouchStart: go, onFocus: go };
}

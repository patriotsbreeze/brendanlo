import type { DrillSpec } from "../../_lib/drills";

/* The code of each kind of drill, fetched ahead of the press that opens one.
 * DrillRunner keeps its own import() of each: Next reads those to put a drill's
 * code in its page's HTML. */
const LOAD: Record<DrillSpec["engine"], () => Promise<unknown>> = {
  math: () => import("./math"),
  sequence: () => import("./sequence"),
  probability: () => import("./probability"),
  interval: () => import("./interval"),
  rank: () => import("./rank"),
  orderbook: () => import("./orderbook"),
  memory: () => import("./memory"),
  mix: () => import("./mix"),
  market: () => import("../MarketGame"),
};

/** Fetch a kind's code now, once: a repeat costs nothing. A failure is left for
 * the drill's page, which asks again and says so. */
export function warm(engine: DrillSpec["engine"]): void {
  LOAD[engine]().catch(() => {});
}

/** For a link to a drill: warm it when it is reached for. */
export function warmOn(engine: DrillSpec["engine"]) {
  const go = () => warm(engine);
  return { onPointerEnter: go, onTouchStart: go, onFocus: go };
}

let asked = false;

/** Once the page is quiet, the commonest kind, and with it the runner that every
 * kind shares. Not for a browser asked to save data. */
export function warmWhenIdle(): void {
  if (asked) return;
  asked = true;
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return;
  const go = () => warm("math");
  // Safari has no requestIdleCallback.
  if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}

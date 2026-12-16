import type { Engine, EngineId } from "../questions.ts";
import { intervalEngine } from "./interval.ts";
import { mathEngine } from "./math.ts";
import { memoryEngine } from "./memory.ts";
import { mixEngine } from "./mix.ts";
import { orderbookEngine } from "./orderbook.ts";
import { probabilityEngine } from "./probability.ts";
import { rankEngine } from "./rank.ts";
import { sequenceEngine } from "./sequence.ts";

/* Every question engine, by id. The market-making game is not one: it has its
 * own component (_components/MarketGame.tsx). */

export const ENGINES: Record<EngineId, Engine> = {
  math: mathEngine,
  sequence: sequenceEngine,
  probability: probabilityEngine,
  interval: intervalEngine,
  rank: rankEngine,
  orderbook: orderbookEngine,
  memory: memoryEngine,
  mix: mixEngine,
};

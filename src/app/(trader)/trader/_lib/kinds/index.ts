import { INTERVAL_KINDS } from "./interval.ts";
import { MATH_KINDS } from "./math.ts";
import { MEMORY_KINDS } from "./memory.ts";
import { ORDERBOOK_KINDS } from "./orderbook.ts";
import { PROBABILITY_KINDS } from "./probability.ts";
import { RANK_KINDS } from "./rank.ts";
import { SEQUENCE_KINDS } from "./sequence.ts";

/* The name of every kind of question, by its id ("prob.count.sum"): a skill
 * and the tag its engine gives the question (Question.tag). One file an engine,
 * each written next to the engine's tags and checked by its verify script, so
 * every tag a question can carry has a name here. Nothing in this folder
 * imports an engine: the stats pages load it. */

export const KIND_NAMES: Readonly<Record<string, string>> = {
  ...MATH_KINDS,
  ...SEQUENCE_KINDS,
  ...PROBABILITY_KINDS,
  ...INTERVAL_KINDS,
  ...ORDERBOOK_KINDS,
  ...RANK_KINDS,
  ...MEMORY_KINDS,
};

/** A kind's name; for an id this version does not know, its tag in words. */
export function kindName(id: string): string {
  const known = KIND_NAMES[id];
  if (known) return known;
  const tag = id.split(".").slice(2).join(".");
  return tag ? tag.replace(/-/g, " ") : id;
}

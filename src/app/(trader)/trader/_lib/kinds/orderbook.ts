/* The kinds of puzzle the orderbook engine (_lib/engines/orderbook.ts) tags,
 * keyed by "skill.tag", with the name the stats show. Stored with each
 * answer, so a key is never renamed or reused. Imports nothing: the stats
 * page loads it. */

export const ORDERBOOK_KINDS: Readonly<Record<string, string>> = {
  "arb.bundle.1-fruit": "a pack of one fruit against the fruit",
  "arb.bundle.2-fruit": "a 2-fruit bundle against its parts",
  "arb.bundle.3-fruit": "a 3-fruit bundle against its parts",
  "arb.chain.plus-fruit": "a bundle = a smaller one + a fruit",
  "arb.chain.two-bundles": "a bundle = two smaller bundles",
  "arb.chain.doubled": "two of a bundle = a bigger one + a fruit",
};

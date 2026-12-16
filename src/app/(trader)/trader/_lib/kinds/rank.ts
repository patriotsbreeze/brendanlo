/* The kinds of likelihood-ranking question (_lib/engines/rank.ts), by
 * "skill.tag" as the stats store them, with the name a reader sees. A tag is
 * the family that made the question. Imports nothing: the stats page loads it. */

export const RANK_KINDS: Readonly<Record<string, string>> = {
  "rank.prob.dice2": "events on two dice",
  "rank.prob.dice3": "events on three dice",
  "rank.prob.sixes": "how many sixes in four to six dice",
  "rank.prob.coins": "events in a run of coin flips",
  "rank.prob.cards": "events in a hand of cards",
  "rank.prob.trials": "repeated rolls and flips (binomial)",
  "rank.prob.walk": "where a random walk ends up",
};

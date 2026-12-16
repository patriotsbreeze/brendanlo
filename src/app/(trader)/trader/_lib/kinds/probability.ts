/* What each kind of probability question is called in the stats, by
 * `${skill}.${tag}` (the tag is the family id after the skill's short name, in
 * _lib/engines/probability.ts). Stored ids never change; add, don't rename.
 * Imports nothing: the stats page loads it. */

export const PROBABILITY_KINDS: Readonly<Record<string, string>> = {
  "prob.count.differ": "dice all showing different numbers",
  "prob.count.sum": "sums of dice",
  "prob.count.coins": "counting coin flip sequences",
  "prob.count.max": "highest or lowest number on the dice",
  "prob.count.product": "products of two dice",

  "prob.comb.two": "two cards, or which card comes first",
  "prob.comb.hand": "hands of cards: aces, suits, pairs",
  "prob.comb.people": "lines, round tables and committees",
  "prob.comb.boxes": "birthdays, balls in boxes, hat checks",

  "prob.cond.test": "bayes with a medical test",
  "prob.cond.breakdown": "overlapping causes of a breakdown",
  "prob.cond.dice": "two dice, given a condition",
  "prob.cond.bags": "bayes with bags and two-headed coins",
  "prob.cond.coins": "coin flips, given a condition",

  "prob.binom.exact": "exactly k heads, sixes or hits",
  "prob.binom.atleast": "at least one success, tries needed",
  "prob.binom.tail": "at least k heads in n flips",
  "prob.binom.series": "winning a best-of-n series",
  "prob.binom.same": "comparing two players' head counts",

  "prob.ev.order": "expected max, min or gap of dice",
  "prob.ev.reroll": "best re-roll strategy for a die",
  "prob.ev.linear": "linearity of expectation",
  "prob.ev.game": "fair price of a dice or coin game",

  "prob.geom.first": "waiting for a first success",
  "prob.geom.pattern": "waiting for a pattern in flips or rolls",
  "prob.geom.coupon": "coupon collector: seeing every face",
  "prob.geom.urn": "draws without replacement until a hit",
  "prob.geom.wald": "total of rolls until a stop (wald)",

  "prob.markov.winby": "first to lead by k points (deuce)",
  "prob.markov.ruin": "gambler's ruin",
  "prob.markov.turns": "taking turns until someone wins",
  "prob.markov.walk": "random walk on a polygon or cube",
  "prob.markov.total": "hitting an exact running total",
  "prob.markov.score": "winning a match from a given score",
  "prob.markov.penney": "penney's game: which pattern first",
};

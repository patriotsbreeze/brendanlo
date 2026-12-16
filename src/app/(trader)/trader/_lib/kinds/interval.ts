/* The kinds of interval-estimate question (_lib/engines/interval.ts), by
 * "skill.tag" as the stats store them, with the name a reader sees. A tag is
 * its spec family without the prefix, in kebab case. Imports nothing: the
 * stats page loads it. */

export const INTERVAL_KINDS: Readonly<Record<string, string>> = {
  "est.calc.mul2": "a product of two numbers",
  "est.calc.muldec": "a decimal times a whole number",
  "est.calc.mul3": "a product of three numbers",
  "est.calc.recip": "one over a small decimal",
  "est.calc.sqrt": "a square root",
  "est.calc.cube": "a number cubed",
  "est.calc.div": "a division",

  "est.prob.sixes": "a six among several dice",
  "est.prob.double-six": "a double six in many rolls",
  "est.prob.birthday": "a shared birthday",
  "est.prob.no-card": "an ace, heart or face card in a hand",
  "est.prob.coin-half": "exactly half heads",
  "est.prob.coin-tail": "at least k heads in n flips",
  "est.prob.all-faces": "every face in n rolls of a die",
  "est.prob.derange": "people getting their own hat back",
  "est.prob.head-run": "a run of heads in a row",

  "est.growth.seq": "a term of a growing sequence",
  "est.growth.compound": "yearly compound interest",
  "est.growth.decay": "a value falling by a % each year",
  "est.growth.halving": "what a half-life leaves",
  "est.growth.to-multiple": "years to grow to a multiple",
  "est.growth.rate-needed": "the growth rate to reach a multiple",
  "est.growth.monthly": "monthly compounding",

  "est.fermi.seconds": "seconds, minutes or hours in a span",
  "est.fermi.pow2": "a power of two",
  "est.fermi.factorial": "a factorial",
  "est.fermi.digits": "how many digits a big number has",
  "est.fermi.choose": "ways to choose k of n",
  "est.fermi.grid-squares": "squares on a grid",
  "est.fermi.grid-rects": "rectangles on a grid",
  "est.fermi.primes": "primes below a number",
  "est.fermi.fib": "a fibonacci number",
};

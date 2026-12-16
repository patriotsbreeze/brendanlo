/* The kinds of number-sequence question (engines/sequence.ts), by
 * `${skill}.${tag}`, named as the stats show them. One per maker; a key here is
 * stored with answers, so it is never renamed or reused. Imports nothing: the
 * stats page loads it. */

export const SEQUENCE_KINDS: Readonly<Record<string, string>> = {
  "seq.arith.constant": "the same step each time",
  "seq.arith.second": "second differences",
  "seq.arith.geom-diff": "differences that multiply",
  "seq.arith.third": "third differences",

  "seq.geom.constant": "the same ratio each time",
  "seq.geom.alternating": "two ratios taking turns",
  "seq.geom.growing": "a multiplier that goes up by 1",
  "seq.geom.affine": "multiply, then add",

  "seq.alt.two-steps": "two steps taking turns",
  "seq.alt.growing": "a multiply and a growing add, in turn",
  "seq.alt.three-steps": "three steps in a cycle",

  "seq.inter.two-series": "two series on alternate terms",
  "seq.inter.dependent": "every other term from the two before",

  "seq.rec.fibonacci": "sum of the two before",
  "seq.rec.linear": "weighted sum of the two before",
  "seq.rec.fibonacci-offset": "sum of the two before ± a constant",
  "seq.rec.product": "product of the two before",

  "seq.frac.num-den-steps": "numerator and denominator each step",
  "seq.frac.num-den-mixed": "numerator and denominator, mixed rules",
  "seq.frac.num-den-famous": "numerator, denominator: squares, primes",
  "seq.frac.value-step": "add the same fraction each time",
  "seq.frac.value-ratio": "multiply by the same fraction",
  "seq.frac.two-series": "whole numbers and fractions in turn",

  "seq.poly.squares": "the squares",
  "seq.poly.closed-form": "formulas like n² + 1, n³, n(n + 1)",
  "seq.poly.primes": "the primes in order",
  "seq.poly.prime-diff": "differences are the primes",
  "seq.poly.square-diff": "differences are the squares",
  "seq.poly.prime-squares": "squares of the primes",
};

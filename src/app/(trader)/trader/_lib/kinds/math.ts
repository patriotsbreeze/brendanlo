/* What each kind of mental-math question is called in the stats, by
 * `${skill}.${tag}` (the tag is set where _lib/engines/math.ts makes the
 * question: the sizes of the numbers, or the kind of question). Stored ids
 * never change; add, don't rename. Imports nothing: the stats page loads it. */

export const MATH_KINDS: Readonly<Record<string, string>> = {
  "math.add.2d-2d": "two-digit + two-digit",
  "math.add.3d-2d": "three-digit + two-digit",
  "math.add.3d-3d": "three-digit + three-digit",
  "math.add.4d-3d": "four-digit + three-digit",
  "math.add.4d-4d": "four-digit + four-digit",

  "math.sub.2d-2d": "two-digit − two-digit",
  "math.sub.3d-2d": "three-digit − two-digit",
  "math.sub.3d-3d": "three-digit − three-digit",
  "math.sub.4d-3d": "four-digit − three-digit",
  "math.sub.4d-4d": "four-digit − four-digit",

  "math.mul.table": "times tables, to 12 × 12",
  "math.mul.2d-1d": "two-digit × one-digit",
  "math.mul.3d-1d": "three-digit × one-digit",
  "math.mul.4d-1d": "four-digit × one-digit",

  "math.div.table": "times tables backwards (56 ÷ 7)",
  "math.div.2d-1d": "two-digit ÷ one-digit",
  "math.div.3d-1d": "three-digit ÷ one-digit",
  "math.div.4d-1d": "four-digit ÷ one-digit",
  "math.div.2d-2d": "two-digit ÷ two-digit",
  "math.div.3d-2d": "three-digit ÷ two-digit",
  "math.div.4d-2d": "four-digit ÷ two-digit",

  "math.dec.add-sub": "decimal + and − (0.33 − 0.025)",
  "math.dec.friendly": "× 0.25, 0.75, 1.25 and the like",
  "math.dec.pow10": "digits, then the point (0.04 × 300)",
  "math.dec.chain": "chains of three (0.7 × 6000 × 60)",
  "math.dec.fit": "missing factor (66 × ? = 138.6)",
  "math.dec.div": "decimal division (14.4 ÷ 0.6)",
  "math.dec.square": "decimal squares (6.5 × 6.5)",
  "math.dec.long-mul": "long products (23.8 × 16.7)",

  "math.frac.add": "adding fractions",
  "math.frac.sub": "subtracting fractions",
  "math.frac.mul": "multiplying fractions",
  "math.frac.div": "fraction ÷ fraction",
  "math.frac.int-div": "whole number ÷ fraction",
  "math.frac.of": "a fraction of a number (3/8 of 240)",
  "math.frac.of-missing": "the whole from a part (3/4 of ? = 18)",
  "math.frac.missing": "missing fraction (2/3 − ? = 1/4)",

  "math.pct.of": "percent of a number (15% of 240)",
  "math.pct.over-100": "over 100% (135% of 240)",
  "math.pct.find-pct": "what percent (?% of 80 = 12)",
  "math.pct.find-whole": "the whole (15% of ? = 36)",

  "math.sq.square": "two-digit squares (37²)",
  "math.sq.near-100": "squares near 100 (97², 104²)",
  "math.sq.ends-in-5": "squares ending in 5 (65²)",
  "math.sq.cube": "cubes",
  "math.sq.power": "powers of 2, 3 and 5",
  "math.sq.root": "square roots",

  "math.big.teens": "teen × teen",
  "math.big.2d-2d": "two-digit × two-digit",
  "math.big.3d-2d": "three-digit × two-digit",
  "math.big.missing": "missing factor (? × 37 = 1517)",

  "math.missing.add": "missing term in a sum (48 + ? = 85)",
  "math.missing.sub": "missing term in a difference",
  "math.missing.mul": "missing factor (? × 7 = 56)",
  "math.missing.div": "missing term in a division",
};

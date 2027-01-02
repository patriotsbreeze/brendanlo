import type { DrillSpec } from "./drills.ts";

/* The market drills, apart from the game that plays them (market.ts), so a page
 * that only lists or adds up drills does not load the game too. */

const SCORING = { right: 1, wrong: 0, skip: 0 };

export const MARKET_DRILLS: readonly DrillSpec[] = [
  {
    id: "mm-dice",
    name: "three dice",
    firm: null,
    engine: "market",
    questions: 6,
    seconds: 10 * 60,
    scoring: SCORING,
    skip: "none",
    options: { style: "dice", level: 1 },
    blurb:
      "6 rounds of make-me-a-market on the sum of three dice: quote, see a die, quote again. half the rounds the other side has seen the third die, and you are told which.",
    target: 0.7,
  },
  {
    id: "mm-cards",
    name: "five cards",
    firm: null,
    engine: "market",
    questions: 5,
    seconds: 10 * 60,
    scoring: SCORING,
    skip: "none",
    options: { style: "cards", level: 2 },
    blurb:
      "5 rounds on the sum of five cards dealt from ten numbered 1 to 10, no repeats: four quotes a round as three cards come out, against a trader who may have seen the last card.",
    target: 0.7,
  },
  {
    id: "mm-mixed",
    name: "mixed markets",
    firm: null,
    engine: "market",
    questions: 6,
    seconds: 12 * 60,
    scoring: SCORING,
    skip: "none",
    options: { style: "mixed", level: 3 },
    blurb:
      "6 rounds across heads in twenty flips, the product of two dice, three dice and five cards. you are not told whether the other side has seen anything: read it from its trades.",
    target: 0.7,
  },
];

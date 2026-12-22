import type { Lesson } from "./types.ts";

/* Number sequences: Optiver NumberLogic, Flow Traders and All Options (26 in
 * 25), Akuna (24 in 12, typed), Maven (20 in 4, typed, with wrong-term and
 * odd-one-out questions). Every sequence here is checked against its rule on
 * every term; keep it that way. */
export const seqLesson: Lesson = {
  area: "seq",
  title: "number sequences",
  why:
    "sequence tests are the second filter at the options market makers. Optiver's NumberLogic is 27 in 25 minutes on tradermath (several other reports say 26), 5 choices, +1 / −1, and in recent sittings skipped questions come back at the end while the clock runs. Flow Traders and All Options give 26 in 25, 5 choices, +1 / −1 with blanks scoring 0. Akuna's older test is 24 in 12, typed; its newer trading test puts 30 sequences in front of 30 bets on one 28-minute clock. Maven's is 20 in 4, typed, and asks for the wrong term, the odd one out or the next letter as well as the next number. PEAK6's aptitude test mixes them in too, and tradermath reports them in the first stage of Old Mission's OA. the rules come from a short list: differences, ratios, alternating operations, two sequences woven together, each term from the last two, fractions, famous lists. the options often sit within 1 or 2 of the answer, so a rule that is nearly right picks a wrong one. what wins is a fixed checklist, a memory full of the building blocks, and the discipline to answer only a rule that fits every term.",
  tactics: [
    {
      title: "run the same checklist every time, in this order",
      body: "most people stare at a sequence and wait for it to click. fast people run a fixed list and stop at the first rule that fits every term: (1) differences, (2) differences of the differences, (3) ratios, (4) odd and even positions split apart, (5) a cycle of operations, (6) each term from the last two (sum, k × last + the one before, mean), (7) famous lists: squares, cubes, primes, factorials, Fibonacci, (8) fractions: simplify, then split top and bottom, (9) digits and letters. steps 1–3 take 5–10 s and catch the most; give 4–6 about 10–15 s each; if nothing fits by about 45 s, skip it and come back.",
      example: "6, 8, 11, 16, 23, 34, 47 → differences 2, 3, 5, 7, 11, 13 are the primes → +17 → 64",
    },
    {
      title: "under −1 marking, answer only a rule that fits every term",
      body: "on NumberLogic and the Flow Traders and All Options tests, a blind guess among 5 is worth 0.2 − 0.8 = −0.6, a guess among 3 is −1/3, and a 50/50 only breaks even. so check your rule against every given term, not just the last three: the options are built so a rule that fits most terms lands on a neighbour of the answer. if your answer isn't among the options, your rule is wrong; don't take the closest one. on typed tests with no reported penalty (Akuna, Maven), always type your best guess before moving on.",
      example: "5 choices, +1 / −1: blind −0.6 · down to 3: −0.33 · down to 2: 0 · verified: +1",
    },
    {
      title: "glance at the shape before you calculate",
      body: "a two-second look tells you where on the checklist to start. slow, steady growth: differences. explosive growth: ratios or a recurrence. an up-down zigzag: two interleaved sequences or alternating operations. signs that alternate: a negative ratio, or a recurrence with a minus. terms closing in on a number: a mean of the previous terms. fractions or long decimals: split them. no pattern in the sizes at all: primes, digits or letters in disguise.",
      example: "3, 20, 6, 17, 12, 14 → zigzag → odd places 3, 6, 12 (× 2), even places 20, 17, 14 (− 3) → 24",
    },
    {
      title: "know the building blocks by heart",
      body: "seeing 343 as 7³, 89 as a Fibonacci number or 91 as 7 × 13 is instant; working them out is not. learn primes to 113, squares to 30, cubes to 12, powers of 2 to 2^12 and of 3 to 3^7, factorials to 8!, triangular numbers, the Fibonacci and Lucas numbers, and alphabet positions (anchor on E 5, J 10, O 15, T 20, Y 25).",
      example: "primes 2 3 5 7 11 13 17 19 23 29 31 37 41 43 47 53 59 61 67 71 73 79 83 89 97 · Fibonacci 1 1 2 3 5 8 13 21 34 55 89 144 · Lucas 2 1 3 4 7 11 18 29 47 76 123",
    },
    {
      title: "first pass fast, second pass on what's left",
      body: "recent NumberLogic sittings bring skipped questions back at the end and Flow Traders lets you move between questions, so don't fight a hard one on the first pass. take everything you can crack in about 40 s, skip the rest, then spend what's left of the clock on the skipped ones with the full checklist. 25 minutes for 26–27 questions is about 55 s each; Akuna's 24 in 12 is 30 s (give up at about 40); Maven's 20 in 4 is 12 s (give up at about 15).",
      example: "NumberLogic: pass 1 ≈ 15 min for the 20 or so you crack quickly · pass 2 ≈ 10 min on the rest",
    },
    {
      title: "fractions: simplify, split, then look at the gaps",
      body: "a fraction sequence is two sequences stacked. first simplify every term (24/12 is 2) and turn decimals back into fractions (0.71429 is 5/7). then solve the tops and the bottoms separately, and check whether one feeds the other (each top is the last bottom). if that fails, subtract neighbouring terms: the gaps are often 1/2, 1/3, 1/4 … with alternating signs.",
      example: "3/2, 4/3, 7/5, 11/8, 18/13, 29/21 → tops each the sum of the two before (Lucas), bottoms Fibonacci → 47/34",
    },
    {
      title: "wrong term and odd one out: find the rule all but one obey",
      body: "Maven asks for the term that breaks the pattern or the number that doesn't belong. find a rule every term but one satisfies, fix that one, and check the fix repairs the whole chain; the bad term can sit anywhere, not only at the end. for odd one out, test properties in turn: prime, square, cube, even or odd, digit sum, divisible by 3, 7 or 11. a property most of the terms happen to share can be the decoy.",
      example: "11, 12, 14, 18, 26, 38, 74 → gaps should be 1, 2, 4, 8, 16, 32 → 38 should be 42, and 74 then fits",
    },
    {
      title: "letters and words: turn them into numbers",
      body: "letter sequences are number sequences in disguise: convert to positions (A = 1 … Z = 26), solve, and wrap around past Z (27 is A again). if no number rule fits, they are initials of a list: One Two Three, Monday Tuesday, January February, First Second Third.",
      example: "K, O, S, W, A → 11, 15, 19, 23, 27 = 1 → + 4 → E",
    },
    {
      title: "use the options as a check, not a source",
      body: "the options are packed close (7680, 7681, 7685, 7687, 7689), so size alone won't choose. but once you have a rule, the next term's last digit or parity is usually quick, and it confirms the pick without finishing the arithmetic.",
      example: "5, 10, 55, 285, 1480 → rule 5 × last + the one before → 5 × 1480 + 285 ends in 0 + 5 = 5 → 7685",
    },
  ],
  skills: [
    {
      skill: "seq.arith",
      idea: "subtract neighbours. if the differences aren't constant, they are a simpler sequence of their own: constant again, growing by a step, primes, doubling.",
      method: [
        "write the first differences under the terms; constant means add it again.",
        "if they aren't constant, take differences of the differences; a constant there means an n² shape.",
        "if the differences are a known list (primes, squares, Fibonacci, doubling, × 3), continue the list.",
        "add the next difference to the last term, then re-check the rule on the first two terms too.",
        "letters: convert to positions first (A = 1) and do the same.",
      ],
      examples: [
        { q: "10, 29, 54, 85, 122, 165, ?", a: "214", how: "differences 19, 25, 31, 37, 43 rise by 6, so the next is 49." },
        { q: "2, 5, 10, 17, 26, ?", a: "37", how: "differences 3, 5, 7, 9 (second differences all 2), so + 11. it is n² + 1." },
        { q: "13, 24, 57, 156, ?", a: "453", how: "differences 11, 33, 99 triple, so + 297." },
        { q: "one term is wrong: 11, 12, 14, 18, 26, 38, 74", a: "38", how: "the first gaps go 1, 2, 4, 8, so the next are 16 and 32: 26 + 16 = 42, not 38, and 42 + 32 = 74 confirms it." },
        { q: "B, E, I, N, ?", a: "T", how: "positions 2, 5, 9, 14: gaps 3, 4, 5, so + 6 = 20 = T." },
      ],
      traps: [
        "a rule that fits three terms but not the first: check every difference",
        "differences that are primes or Fibonacci look irregular until you name them",
        "an off-by-one option next to the answer: re-add the last difference",
      ],
    },
    {
      skill: "seq.geom",
      idea: "when terms grow fast, divide neighbours: the ratio is constant, itself a simple sequence, or the rule is × k plus or minus a constant.",
      method: [
        "divide each term by the one before; constant means multiply again.",
        "if the ratios move steadily (× 2, × 3, × 4 … or × 6, × 5, × 4 …), continue them.",
        "if the ratio is nearly constant but not exact, try × k + c: get c from one pair and test it on another.",
        "if the leftover after × k changes from term to term, compare it with the term two back: that is a recurrence.",
        "a negative ratio makes the signs alternate.",
      ],
      examples: [
        { q: "6, 36, 180, 720, 2160, 4320, ?", a: "4320", how: "× 6, × 5, × 4, × 3, × 2, so × 1. the options were 4316 to 4324, set to catch an additive guess." },
        { q: "4, 7, 13, 25, 49, ?", a: "97", how: "× 2 − 1 each time (the differences 3, 6, 12, 24 double)." },
        { q: "3, 4, 7, 16, 43, ?", a: "124", how: "× 3 − 5: 3 × 43 − 5." },
        { q: "2, −6, 18, −54, ?", a: "162", how: "× (−3)." },
      ],
      traps: [
        "near-miss options that catch an additive guess on a multiplicative rule",
        "× k + c and × k + the term two back look alike for a few terms: test them all",
        "a ratio of exactly 1 is allowed; the term can repeat",
      ],
    },
    {
      skill: "seq.alt",
      idea: "if the step between terms follows a cycle of two or three operations, write the step between each pair and read the cycle.",
      method: [
        "write the simplest operation between each pair (+, −, ×, ÷).",
        "look for a cycle of length 2 or 3: × 2, + 6, × 2, + 6 …",
        "if no cycle shows after two rounds, the steps may grow inside the cycle: + 1, × 2, + 3, × 4 …",
        "pick the next operation by counting positions from the start, not by looking only at the last step.",
      ],
      examples: [
        { q: "3, 30, 39, 390, 399, ?", a: "3990", how: "× 10, then + 9, alternating." },
        { q: "2, 4, 10, 20, 26, 52, ?", a: "58", how: "× 2, then + 6, alternating; the next step is + 6." },
        { q: "0, −10, −9, −2, −1, −11, −10, −3, ?", a: "−2", how: "a cycle of four steps: − 10, + 1, + 7, + 1." },
        { q: "5, 6, 12, 15, 60, 65, ?", a: "390", how: "+ 1, × 2, + 3, × 4, + 5, so × 6." },
      ],
      traps: [
        "the wrong operation next: count positions",
        "a 3- or 4-step cycle mistaken for noise; you need two full cycles to see it",
        "a zigzag can be alternating operations or two interleaved sequences: test both",
      ],
    },
    {
      skill: "seq.inter",
      idea: "when a sequence zigzags, the odd places and the even places are often two separate, simple sequences.",
      method: [
        "read off positions 1, 3, 5 … and 2, 4, 6 … as two lists.",
        "solve each with the checklist; each is usually a plain difference or ratio.",
        "work out which list the missing term belongs to from its position.",
        "watch for one list of whole numbers woven with one of fractions, or one rising and one falling.",
        "if a split in two fails, try three (positions 1, 4, 7 …), then alternating operations, then a recurrence.",
      ],
      examples: [
        { q: "3, 20, 6, 17, 12, 14, ?", a: "24", how: "odd places 3, 6, 12 double; even places 20, 17, 14 drop by 3. place 7 is odd: 24." },
        { q: "1, 50, 3, 45, 6, 40, 10, ?", a: "35", how: "odd places 1, 3, 6, 10 (+ 2, + 3, + 4); even places 50, 45, 40 (− 5). place 8 is even: 35." },
        { q: "4, 9, 8, 16, 12, 25, 16, ?", a: "36", how: "odd places 4, 8, 12, 16 (+ 4); even places 9, 16, 25 are squares. place 8 is even: 36." },
      ],
      traps: [
        "answering with the next term of the wrong list",
        "a question asking for a term two ahead",
        "missing a split into three lists (positions 1, 4, 7 …) when two doesn't work",
      ],
    },
    {
      skill: "seq.rec",
      idea: "when differences and ratios are both messy but the growth is steady, each term is built from the last two: their sum, k × the last + the one before, or their mean.",
      method: [
        "try the sum of the previous two; if it's off by the same amount every time, add that constant.",
        "if the ratio is roughly k, compute each term minus k × the one before; if the leftover equals the term two back (or a multiple of it), the rule is k × last + the one before.",
        "if terms close in on a value with gaps halving and flipping sign, try the mean of the previous two (or three).",
        "also try the previous two multiplied, or subtracted (a(n) = a(n−2) − a(n−1)).",
        "confirm the rule on the last two given terms before answering.",
      ],
      examples: [
        { q: "2, 3, 6, 10, 17, ?", a: "28", how: "sum of the previous two, plus 1: 10 + 17 + 1." },
        { q: "1, 2, 5, 11, 26, 59, ?", a: "137", how: "each term is the last plus 3 × the one before: 59 + 3 × 26." },
        { q: "5, 10, 55, 285, 1480, ?", a: "7685", how: "the ratio is about 5 but not exact: 5 × last + the one before (5 × 285 + 55 = 1480), so 5 × 1480 + 285." },
        { q: "4, −12, 40, −132, 436, ?", a: "−1440", how: "a ratio near −3.3 with a leftover: −3 × last + the one before. −3 × 436 + (−132)." },
        { q: "106, 90, 98, 94, 96, 95, ?", a: "95.5", how: "each term is the mean of the two before; the gaps halve and flip sign." },
        { q: "one term is wrong: 5, 7, 13, 19, 31, 50", a: "13", how: "each term is the sum of the two before, so 13 should be 12; then 7 + 12 = 19, 12 + 19 = 31, 19 + 31 = 50. the mostly-prime look is a decoy." },
      ],
      traps: [
        "a near-constant ratio tempts you to multiply only (5 × 1480 = 7400 is not an answer)",
        "sign-flipping sequences that look like a messy negative ratio",
        "mean-of-previous sequences that look like noise until you see them converge",
      ],
    },
    {
      skill: "seq.frac",
      idea: "a fraction sequence is two sequences stacked: simplify first, then solve the tops and bottoms separately, or look at the gaps between terms.",
      method: [
        "simplify every term: hidden whole numbers (24/12 = 2) are common, in the question and the options.",
        "turn decimals back into fractions: 0.333 = 1/3, 0.6 = 3/5, 0.71429 = 5/7, 0.8333 = 5/6, 0.857 = 6/7.",
        "split: tops on their own, bottoms on their own; each is usually a difference, a ratio or a Fibonacci-style list.",
        "check links between them: each top is the last bottom, or top + bottom makes the next top.",
        "if splitting fails, subtract neighbours: the gaps may be unit fractions (1/2, 1/3, 1/4 …) with alternating signs.",
        "un-simplify if it helps: 1/2 might be 2/4 or 3/6 in a sequence whose tops go 1, 2, 3.",
      ],
      examples: [
        { q: "5/6, 14/8, 23/9, 32/11, 41/12, 50/14, ?", a: "59/15", how: "tops + 9; bottoms alternate + 2, + 1 (6, 8, 9, 11, 12, 14, 15)." },
        { q: "1/7, 7/9, 9/11, 11/15, 15/19, 19/27, ?", a: "27/35", how: "each top is the last bottom; the bottoms rise by 2, 2, 4, 4, 8, so 8 again: 35." },
        { q: "0.33333, 0.5, 0.6, 0.66667, 0.71429, ?", a: "0.75", how: "1/3, 2/4, 3/5, 4/6, 5/7, so 6/8." },
        { q: "4, 7/2, 23/6, 43/12, 227/60, ?", a: "217/60", how: "the gaps are − 1/2, + 1/3, − 1/4, + 1/5, so − 1/6: 227/60 − 10/60." },
        { q: "1, 2, 24/12, 3, 36/12, 21/7, ?", a: "4", how: "simplified: 1, 2, 2, 3, 3, 3: each n appears n times." },
      ],
      traps: [
        "options with one half right and the other off by one",
        "unsimplified fractions among the options (20/10 is just 2)",
        "converting to decimals hides unit-fraction gaps",
      ],
    },
    {
      skill: "seq.poly",
      idea: "some sequences are a famous list, shifted, every other member, or a formula in the position n: recognise the numbers on sight.",
      method: [
        "know by heart: squares to 30, cubes to 12, primes to 113, powers of 2 and 3, factorials to 8!, triangular numbers, Fibonacci.",
        "test n² ± k and n³ ± k: 3, 8, 15, 24, 35 is n² − 1.",
        "test every other member: every second prime, the odd squares.",
        "test formulas in n: n² + n, n³ − n, 2^n − 1, n! + 1.",
        "odd one out: test prime, square, cube, parity, digit sum and divisibility by 3, 7, 11 in turn, and find the property all but one share.",
        "quick prime check under 120: not even, digit sum not a multiple of 3, not ending in 5, and not 49, 77, 91 or 119 (multiples of 7).",
      ],
      examples: [
        { q: "11, 17, 23, 31, 41, 47, 59, ?", a: "67", how: "every second prime (the 5th, 7th, 9th …): after 59 skip 61, take 67." },
        { q: "3, 8, 15, 24, 35, ?", a: "48", how: "n² − 1 for n = 2, 3, 4 …; next 7² − 1." },
        { q: "2, 9, 28, 65, 126, ?", a: "217", how: "n³ + 1: 6³ + 1." },
        { q: "odd one out: 59, 41, 29, 83, 47, 73, 93", a: "93", how: "all primes except 93 = 3 × 31 (its digit sum, 12, is a multiple of 3)." },
      ],
      traps: [
        "91 = 7 × 13 and 51 = 3 × 17 look prime",
        "1 is not a prime",
        "a property most terms happen to share can be a decoy: check the real rule covers every term",
      ],
    },
  ],
  benchmarks: [
    "Optiver NumberLogic (27 in 25, +1 / −1): /trader's target is a net 21 (78% of the maximum): say 22 right, 1 wrong and the rest skipped. at −1 a wrong answer, 24 right and 3 wrong is no better. Optiver publishes no pass mark; one candidate's unverified report says 20 of 26 right.",
    "Flow Traders and All Options (26 in 25, +1 / −1, blanks 0): about 58 s a question; /trader's target is a net 19 (73%), so leave blank anything you couldn't verify.",
    "Akuna 24 in 12 typed: 30 s a question; guess and move after about 40 s (tradermath). in the newer 60-question trading test, finish the 30 sequences in 12–13 minutes so the bets get 15+.",
    "Maven 20 in 4 typed, with wrong-term and odd-one-out questions: 12 s each; if no rule shows in about 15 s, guess and move (tradermath).",
    "practice standard: 90% right at under 20 s a sequence on mixed sets. at that pace every 25-minute test leaves a long second pass, and speed-gated screens (tradermath describes Old Mission's first OA stage that way) stop being a problem.",
    "building blocks: say whether any number under 120 is prime, a square or a cube without working it out.",
  ],
  routine: [
    "week 1, 20 min a day: 10 min learning the building blocks (primes to 113, squares to 30, cubes to 12, powers of 2 and 3, factorials, Fibonacci and Lucas, alphabet positions); 10 min of focus drills, one family a day in checklist order: differences, ratios, alternating, interleaved, recurrences, fractions, famous lists.",
    "week 2, 25 min a day: mixed sets of 20 with a 60 s cap each, typed, with no options to lean on. for every miss, log the family and how far down the checklist you got before you found it (or didn't).",
    "week 3, 30 min a day: a full mock of your target test every other day under its real scoring (NumberLogic 27 in 25, Flow Traders 26 in 25), practising the two-pass skip; on the other days a fast format: Akuna 24 in 12, or Maven 20 in 4 with wrong-term and odd-one-out questions.",
    "week 4, 25 min a day: one full mock a day plus 10 min on the families your log says cost the most. the day before, one short set and stop.",
    "alongside all four weeks: keep the mental math going. slow subtraction and shaky times tables are what make sequences slow.",
  ],
  resources: [
    { label: "tradermath: Optiver NumberLogic simulator", url: "https://www.tradermath.org/online-assessments/sequence-test/lobby" },
    {
      label: "tradermath: Flow Traders sequences test (26 in 25)",
      url: "https://www.tradermath.org/sequences/flow-traders/sequence-test/realistic-test-mode/lobby",
    },
    {
      label: "tradermath: Akuna sequences test (typed)",
      url: "https://www.tradermath.org/sequences/akuna-capital/sequence-test/realistic-test-mode/lobby",
    },
    {
      label: "tradermath: Maven sequences, with wrong-term and odd-one-out questions",
      url: "https://www.tradermath.org/sequences/maven-securities/sequence-test/new-format/lobby",
    },
    {
      label: "OEIS, the encyclopedia of integer sequences: look up a sequence you couldn't crack, after the drill",
      url: "https://oeis.org/",
    },
    { label: "list of prime numbers (Wikipedia)", url: "https://en.wikipedia.org/wiki/List_of_prime_numbers" },
    { label: "Lucas numbers, a Fibonacci lookalike that turns up in sequence tests (Wikipedia)", url: "https://en.wikipedia.org/wiki/Lucas_number" },
  ],
};

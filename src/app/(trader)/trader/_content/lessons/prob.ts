import type { Lesson } from "./types.ts";

/* Probability and expected value: Optiver's Beat the Odds, the exact-answer
 * tests (SIG, Citadel Securities, DRW, Wincent, IMC, Maven) and the dice-and-
 * cards games of live interviews. Formats are from tradermath's firm pages,
 * cross-checked against other prep sites and candidate reports; every number
 * in an example was checked by hand or by script. */
export const probLesson: Lesson = {
  area: "prob",
  title: "probability and expected value",
  why:
    "every trading firm tests probability, in one of three shapes. multiple choice with a point off for a wrong answer: Optiver's Beat the Odds (about 5 numbers to choose from, pick the closest, +1 / −1 / 0 for a skip, 90 seconds each; 15 questions in 23 minutes on tradermath's model, 30 in older candidate reports) and Maven's older 18 in 30. exact answers typed as reduced fractions or rounded decimals against the clock: SIG's Problem Solving (17 in 60, calculator allowed), Citadel Securities (15 in 30, pen and paper only), DRW (6 in 45), Wincent (12 in 100, in two sections you can't go back to), IMC's HackerRank (4 in 12) and Maven's newer 20 in 10, which leaves 30 seconds a question. and out loud, where Jane Street and SIG turn a dice game into a price, a bet size or a market. the same seven kinds of question run through all of them, and almost all fall to five moves: the complement, counting the smaller side, Bayes as counts, adding up indicators, and conditioning on the first step. what separates scores is recognising the template in the first 10 seconds and then doing the arithmetic without a slip.",
  tactics: [
    {
      title: "flip 'at least one' into 'none'",
      body: "any question with 'at least one', 'not all the same', 'someone shares' or 'ever' is usually one subtraction away: work out the chance it never happens, which is a single product of independent misses, and take it from 1. the same move works when counting: if the event has many cases and its opposite has few, count the few. reach for it before anything else; it is the most common shortcut on Beat the Odds and Maven.",
      example: "P(at least one six in 4 rolls) = 1 − (5/6)⁴ = 1 − 625/1296 = 671/1296 ≈ 0.518",
    },
    {
      title: "do Bayes as a table of counts",
      body: "imagine 1,000 cases. split them by hypothesis (the prior), then split each part by whether the evidence shows up (the likelihood). the answer is the count with both, over the count with the evidence. it kills base-rate neglect, handles unequal priors and keeps every number whole. for repeated evidence switch to odds: posterior odds = prior odds × likelihood ratio, so k heads from a maybe-two-headed coin multiplies the odds by 2ᵏ.",
      example: "5% have it, the test flags 80% of them and 20% of the rest. per 1,000: 40 true flags, 190 false → 40/230 = 4/23 ≈ 0.17",
    },
    {
      title: "expected counts: add up indicators",
      body: "for 'expected number of …' never build the distribution. write the count as a sum of 0/1 indicators, one per place, pair or person, find each one's chance, and add. linearity holds even when the pieces depend on each other, which is what makes it fast: fixed points of a shuffle, matching pairs, runs, distinct faces, local peaks.",
      example: "shuffled deck, expected neighbouring pairs of the same colour = 51 pairs × 25/51 = 25",
    },
    {
      title: "guess or skip: know the break-even",
      body: "with +r for a right answer and −w for a wrong one, answering pays when your chance of being right beats w/(r + w). on Beat the Odds (+1 / −1) that is 50%: a blind guess among 5 averages −0.6 and among 4 −0.5, but cut it to two and the guess is free, and any lean makes it positive. on the 80 in 8, at the −2 a miss tradermath reports (other prep sites say −1), you need 67%. no one reports anything taken off a wrong answer at SIG, Citadel, DRW, Wincent or IMC, so never leave a box empty there. on Beat the Odds a question that times out reportedly counts as skipped even with an option picked: press submit.",
      example: "+1/−1, 5 choices: blind = 1/5 − 4/5 = −0.6; cut to 2 = 0; cut to 2 with a 70% lean = 0.7 − 0.3 = +0.4",
    },
    {
      title: "condition on the first step",
      body: "waiting times, ruin, races and win-by-two all fall to one recipe: name the states, write one line per state saying what happens after one more step, and solve the little system. for an expected time every line gets a +1; for a probability the end states are 1 and 0. two or three states is all that fits in 90 seconds, and all you will usually need.",
      example: "flips to HH: a = 1 + ½a + ½b (from scratch), b = 1 + ½·0 + ½a (just saw H) → b = 4, a = 6",
    },
    {
      title: "symmetry before algebra",
      body: "if nothing tells two outcomes apart, they have the same chance. two players with the same dice: set ties aside and each wins half of the rest. independent draws from one continuous distribution: every ordering is equally likely, so the last of n is the biggest with chance 1/n and any one order of 3 has chance 1/6. a die that is uniform mod 3 makes the whole total uniform mod 3, whatever else is rolled. one line of symmetry saves a page of cases.",
      example: "P(your die beats mine) = (1 − 1/6) / 2 = 5/12",
    },
    {
      title: "min and max: all above, all below",
      body: "the max is below x exactly when every draw is below x, and the min is above x exactly when every draw is above x. so P(max < x) = Fⁿ and P(min > x) = (1 − F)ⁿ, and a 'between' question is the difference of two of those. for uniforms on [0, 1]: E[max of n] = n/(n + 1), E[min of n] = 1/(n + 1). SIG and Citadel both like these.",
      example: "two uniforms on [0, 10]: P(the smaller is between 2 and 5) = 0.8² − 0.5² = 0.39",
    },
    {
      title: "two uniforms: draw the unit square",
      body: "when two independent uniforms appear (arrival times, a broken stick, x + y < c), draw the square and shade the event. the answer is an area, nearly always triangles: a meeting problem is 1 minus two corner triangles, x + y < 1 is a half. with three uniforms, fix the shared one and integrate a polynomial. n uniforms summing to less than 1 has chance 1/n!.",
      example: "both arrive at a uniform time in one hour and wait 20 minutes: P(meet) = 1 − (40/60)² = 5/9",
    },
    {
      title: "carry a results sheet in your head",
      body: "Maven's 20 in 10 gives 30 seconds a question and Beat the Odds 90: there is no time to derive the classics, only to recognise them. know cold: (5/6)ⁿ for n = 1 to 6 is 0.833, 0.694, 0.579, 0.482, 0.402, 0.335. waiting for chance p: 1/p tries. every face of a dN: N(1 + 1/2 + … + 1/N), 14.7 for a die. patterns: HH 6, HT 4, HHH 14, a given face twice running 1/p + 1/p². fair ruin from i to N: i/N, taking i(N − i) steps. win by two: p²/(p² + q²). n people each pick a different one of n: n!/nⁿ. a shuffle with no card in place: about 1/e ≈ 0.368. 23 people share a birthday: 0.507. n points on a circle in one semicircle: n/2ⁿ⁻¹.",
      example: "harmonic numbers: H₂ 1.5, H₃ 1.833, H₄ 2.083, H₅ 2.283, H₆ 2.45, H₈ 2.718, H₁₀ 2.929",
    },
    {
      title: "binomial tails: walk the terms by ratio",
      body: "for 'at least k' with k near an end, compute the short side. get the first term, then each next term is the last one times (n − k)/(k + 1) × p/q, so there are no factorials to redo. check the size with mean np and sd √(npq): beyond 2 sd is about 2.3% on one side, beyond 3 sd about 0.13%.",
      example: "20 dice, at least 2 sixes: P(0) = (5/6)²⁰ ≈ 0.0261, P(1) = 0.0261 × 20 × 1/5 ≈ 0.1043 → 1 − 0.1304 = 0.870",
    },
    {
      title: "round once, at the end, and watch 0.999 vs 1.000",
      body: "carry full precision and round only the final answer, to exactly the places asked. near-certain events are a classic trap: to 3 decimals, 1.000 is right whenever the chance of a miss is under 0.0005, and 0.999 only when it is between 0.0005 and 0.0015. setters put both on the grid. at the other end, 0.003 vs 0.997 is a complement slip, not a rounding one.",
      example: "20 fair coins, at least 3 heads: miss = (1 + 20 + 190)/2²⁰ ≈ 0.0002 → 1.000; 0.999 is the trap",
    },
    {
      title: "closest answer: estimate, then stop",
      body: "Beat the Odds asks for the closest of about five numbers, and the exact value is sometimes not on the grid. once a one- or two-figure estimate separates the options, click. the wrong options are predictable: the complement (1 − p), the answer without the conditioning, order counted once instead of twice, 'with replacement' when it was without. if two options are your answer and its complement, re-read which event is asked. (1 − p)ⁿ ≈ e^(−np) is the estimate you will use most.",
      example: "at least one double six in 24 rolls of two dice: 1 − e^(−24/36) ≈ 1 − 0.51 = 0.49 (exact 0.491)",
    },
    {
      title: "exact-answer tests: fractions, reduced, in the asked format",
      body: "SIG, Citadel, IMC and Wincent mark a typed answer right or wrong. keep fractions to the end, reduce fully (6/27 is 2/9), read the last line for the format ($13.00, a whole percent, 4 decimals), and check the range: a probability between 0 and 1, an expectation inside what the variable can take. tests re-skin the same template with new numbers, so never type an answer you remember.",
      example: "5 people each pick one of 5 places: 5!/5⁵ = 120/3125 = 24/625, not the 3/32 you remember for 4 people",
    },
    {
      title: "pace by test",
      body: "Beat the Odds: 90 s each; no template in 20 s means cut options or skip. Maven 20 in 10: 30 s, recognition only. Citadel 15 in 30: 2 minutes each; if you don't see the method in 30 s, guess and move on. SIG 17 in 60: questions get harder, so bank the first 9 in about 20 minutes and flag anything stuck at 90 s. DRW 6 in 45 (7.5 minutes each) and Wincent 12 in 100 (6 in 40 minutes, then 6 in 60): spend the slack checking with a second method (a small case, symmetry, the complement). IMC 4 in 12: 3 minutes each, no going back, best guess at 2:30.",
      example: "SIG: 9 done by minute 20 leaves 40 minutes for the last 8, 5 each",
    },
    {
      title: "in live games, price it backwards and say it out loud",
      body: "Jane Street, SIG and Optiver interviews grade the route: state the sample space, give a quick number, then refine, and when the interviewer changes a rule re-price only what changed. most games are a chain of choices, so value the last choice first and keep a roll only if it beats the value of going on. know Kelly: stake edge ÷ odds of your bankroll, 2p − 1 at even money, and say why you'd bet about half of it when the edge is an estimate.",
      example: "paid a die's face, one free reroll: keep 4–6 → ½ × 5 + ½ × 3.5 = 4.25; two rerolls: keep 5–6 first → 14/3 ≈ 4.67",
    },
  ],
  skills: [
    {
      skill: "prob.count",
      idea: "when every outcome is equally likely, the chance is good outcomes over all outcomes. choose a sample space where that is true (dice in order, coins as sequences) and count whichever side is smaller.",
      method: [
        "pick a sample space of equally likely outcomes: ordered dice (36 for two, 216 for three), coins as sequences (2ⁿ).",
        "count the smaller side, the event or its complement, and subtract if needed.",
        "for 'all different', multiply down: 6 × 5 × 4 over 6³ = 5/9 for three dice.",
        "know the two-dice counts (1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1 for sums 2 to 12, i.e. 6 − |s − 7|) and the three-dice peak (27 of 216 for each of 10 and 11).",
        "for divisibility, look for one die that is uniform modulo the divisor before enumerating anything.",
        "sanity check: your answer times the total must be a whole number of outcomes.",
      ],
      examples: [
        {
          q: "two 12-sided dice. probability they show different numbers?",
          a: "11/12",
          how: "whatever the first shows, the second avoids it 11 times in 12. no 144-cell table needed.",
        },
        {
          q: "two dice. probability the sum is 10 or more?",
          a: "1/6",
          how: "3 ways for 10, 2 for 11, 1 for 12: 6 of 36.",
        },
        {
          q: "three dice. probability the sum is 10?",
          a: "1/8",
          how: "three-dice counts for sums 3 to 10 run 1, 3, 6, 10, 15, 21, 25, 27; 10 and 11 are the peak, 27 of 216.",
        },
        {
          q: "four dice rolled in turn. probability each is strictly bigger than the one before?",
          a: "5/432",
          how: "every set of 4 different faces has exactly one rising order, so count sets: C(6, 4) = 15 of 6⁴ = 1296.",
        },
        {
          q: "a d4, a d10 and a d12 are rolled. probability the total is divisible by 3?",
          a: "1/3",
          how: "the d12 has 4 faces in each class mod 3 and is independent of the others, so whatever the d4 and d10 show, exactly 4 of its 12 faces make the total divisible. neither the d4 nor the d10 would do this on its own.",
        },
        {
          q: "six coins. probability they all land the same way?",
          a: "1/32",
          how: "2 good sequences (all heads, all tails) of 64.",
        },
      ],
      traps: [
        "treating the 11 sums of two dice as equally likely (1/11 for a 7 instead of 1/6)",
        "counting unordered pairs: {3, 4} is two outcomes, {3, 3} is one",
        "'strictly increasing' vs 'never decreasing': 15 vs C(9, 4) = 126 of 1296 for four dice",
        "'exactly one six' vs 'at least one six': the wrong one is always among the options",
        "forgetting the first die can be anything: two dice match with chance 1/6, not 1/36",
      ],
    },
    {
      skill: "prob.comb",
      idea: "decide once whether order matters and use the same convention on top and bottom. the quickest count is often a product of card-by-card chances, and the quickest side is the smaller one: what is left behind, not what is taken.",
      method: [
        "ordered: n!/(n − k)!. unordered: C(n, k). identical items: n!/(a! b! c!). same convention in numerator and denominator.",
        "card by card: multiply the conditional chances, e.g. both of the first two cards aces = 4/52 × 3/51 = 1/221.",
        "let the first card be anything: the top two cards are a pair with chance 3/51 = 1/17.",
        "count the smaller side: taking 10 of 12 is choosing which 2 stay.",
        "grid paths: C(right + up, up). to avoid a point, subtract the paths through it, which is the product of the two legs.",
        "stars and bars: n identical things into k boxes is C(n + k − 1, k − 1); for at least one each, hand those out first.",
        "a circle of n has (n − 1)! orders; halve it if mirror images count as the same.",
        "anchors: C(52, 2) = 1326, C(52, 5) = 2,598,960, C(10, 5) = 252, C(8, 4) = 70.",
      ],
      examples: [
        {
          q: "6 red and 4 blue balls; you take 8 at random. probability the 2 left behind are the same colour?",
          a: "7/15",
          how: "look at the 2 left, a random pair from 10: (C(6, 2) + C(4, 2)) / C(10, 2) = (15 + 6)/45 = 21/45.",
        },
        {
          q: "hang 9 flags in a row: 2 red, 3 blue, 4 green, same colours identical. how many different rows?",
          a: "1260",
          how: "9!/(2! 3! 4!) = 362880/288. faster: place the reds, C(9, 2) = 36, then the blues, C(7, 3) = 35: 36 × 35.",
        },
        {
          q: "4 cards are dealt from a pile of 30 different numbers. probability they come out in rising or falling order?",
          a: "1/12",
          how: "the pile size is a distraction: any 4 values arrive in one of 4! = 24 equally likely orders, and 2 are monotone.",
        },
        {
          q: "4 people each pick one of 5 restaurants at random. probability they all pick different ones?",
          a: "24/125",
          how: "multiply down: 5 × 4 × 3 × 2 / 5⁴ = 120/625. with as many restaurants as people it is n!/nⁿ, which goes 1/2, 2/9, 3/32, 24/625 for n = 2 to 5.",
        },
        {
          q: "shortest grid paths from (0, 0) to (3, 3) that avoid the point (1, 1)?",
          a: "8",
          how: "all paths C(6, 3) = 20; through (1, 1): C(2, 1) × C(4, 2) = 2 × 6 = 12; 20 − 12.",
        },
        {
          q: "ordered ways to write 12 as a sum of 3 positive whole numbers?",
          a: "55",
          how: "give each part 1 first, leaving 9 to split freely 3 ways: C(9 + 2, 2) = C(11, 2) = 55.",
        },
        {
          q: "probability the top two cards of a shuffled deck share a suit?",
          a: "4/17",
          how: "the first card can be anything; 12 of the 51 left match it: 12/51.",
        },
      ],
      traps: [
        "ordered on top and unordered on the bottom, or the reverse",
        "forgetting identical items: LEVEL has 5!/(2! 2!) = 30 orders, not 120",
        "a line (n!) vs a circle ((n − 1)!)",
        "answering for the group taken when the question asks about the leftovers",
        "numbers put in as distractions (the pile size, the number of rounds)",
        "not reducing: 21/45 must go in as 7/15",
      ],
    },
    {
      skill: "prob.cond",
      idea: "conditioning shrinks the world to the cases where the given thing happened; the answer is the share of those cases where your event happens too. Bayes is the same thing with weights, fastest as counts out of 1,000 or as odds times a likelihood ratio.",
      method: [
        "write the given event first, in words, before any number.",
        "make a table: one row per hypothesis, its prior times the chance of the evidence under it.",
        "answer = the row you want ÷ the sum of all rows.",
        "repeated or independent evidence: odds form, multiplying the prior odds by each likelihood ratio.",
        "if the given is an 'or' of independent failures, its chance is 1 − (1 − a)(1 − b), not a + b.",
        "for 'the next one too' with an unknown coin, P(next heads | heads) = E[p²]/E[p].",
        "check the direction: evidence must move you toward the hypothesis that predicted it better.",
      ],
      examples: [
        {
          q: "a condition hits 2% of people. a test flags 90% of those who have it and 10% of those who don't. you're flagged. chance you have it?",
          a: "9/58 ≈ 0.155",
          how: "per 1,000: 20 have it and 18 are flagged; 980 don't and 98 are flagged. 18/(18 + 98) = 18/116.",
        },
        {
          q: "a purse holds 3 fair coins and 1 two-headed coin. you draw one and flip 3 heads. chance it's the two-headed one?",
          a: "8/11",
          how: "prior odds 1 : 3; each head is twice as likely from the two-headed coin, so the likelihood ratio is 2³ = 8; posterior odds 8 : 3.",
        },
        {
          q: "a car breaks down if its engine fails (20%) or its wheels fail (10%), independently. it broke down. chance the wheels failed?",
          a: "5/14 ≈ 0.36",
          how: "wheels failing always means a breakdown, so P = 0.10 / P(breakdown) = 0.10 / (1 − 0.8 × 0.9) = 0.10/0.28.",
        },
        {
          q: "bag A (3 red, 2 black) is picked with chance 1/4 and bag B (1 red, 4 black) with 3/4. you draw red. chance it came from A?",
          a: "1/2",
          how: "A and red: 1/4 × 3/5 = 3/20. B and red: 3/4 × 1/5 = 3/20. equal weights, so a half. ignoring the unequal pick gives 3/4, the trap.",
        },
        {
          q: "three coins land heads with chance 0.2, 0.5 and 0.8. you pick one at random and flip heads. chance the next flip of the same coin is heads?",
          a: "0.62",
          how: "E[p²]/E[p] = (0.04 + 0.25 + 0.64)/(0.2 + 0.5 + 0.8) = 0.93/1.5. above the prior 0.5, as it must be after a head.",
        },
        {
          q: "two dice are rolled and you're told at least one shows a six. chance both do?",
          a: "1/11",
          how: "the given leaves 11 of the 36 outcomes, and one of them is the double six. told instead that the red die shows a six, it's 1/6: the exact wording of the given decides the answer.",
        },
      ],
      traps: [
        "base-rate neglect: answering the test's accuracy (90%) instead of about 15%",
        "flipping the conditional: P(flag | ill) is not P(ill | flag)",
        "adding the failure chances (0.30) instead of taking the union (0.28)",
        "dropping an unequal prior on which bag was picked",
        "answering the joint chance of two heads (0.31) instead of dividing by the chance of the first",
        "in a Monty Hall setup, forgetting the host's choice is information: switching wins 2/3",
      ],
    },
    {
      skill: "prob.binom",
      idea: "k successes in n independent tries is C(n, k) pᵏ qⁿ⁻ᵏ. most questions want a tail, so compute the side with fewer terms and step between terms by a ratio instead of redoing factorials.",
      method: [
        "'at least one' = 1 − qⁿ; 'exactly k' = C(n, k) pᵏ qⁿ⁻ᵏ.",
        "step up: P(k + 1) = P(k) × (n − k)/(k + 1) × p/q.",
        "compute the short tail, subtract from 1 if needed, then re-read which tail was asked.",
        "sense-check with mean np and sd √(npq): beyond 2 sd is about 2.3% on each side, beyond 3 sd about 0.13%.",
        "rare events: 1 − (1 − p)ⁿ ≈ 1 − e^(−np), which is about np when np is small.",
        "fair-coin anchors: 2¹⁰ = 1024, and exactly half heads in n flips has chance about 0.8/√n (0.246 at n = 10, 0.08 at n = 100).",
      ],
      examples: [
        {
          q: "20 dice. probability at least 2 show a six, to 3 decimals?",
          a: "0.870",
          how: "(5/6)²⁰ ≈ 0.0261; P(1) = 0.0261 × 20 × (1/5) ≈ 0.1043; 1 − 0.1304.",
        },
        {
          q: "8 fair coins. probability of at most one tail?",
          a: "9/256 ≈ 0.035",
          how: "1 sequence with no tails and 8 with one: 9 of 2⁸.",
        },
        {
          q: "5 customers each want one of the last items with chance 1/2, and 3 are left. probability everyone who wants one gets one?",
          a: "13/16",
          how: "it fails only if 4 or 5 want one: (5 + 1)/32 = 6/32, so 26/32.",
        },
        {
          q: "16 fair coins. probability of at least 2 heads, to 3 decimals?",
          a: "1.000",
          how: "the miss side is (1 + 16)/2¹⁶ = 17/65536 ≈ 0.00026, under 0.0005, so it rounds up. 0.999 sits on the grid to catch people who think nothing rounds to certain.",
        },
        {
          q: "probability of at least one double six in 24 rolls of two dice?",
          a: "≈ 0.491",
          how: "1 − (35/36)²⁴, and (35/36)²⁴ ≈ e^(−24/36) ≈ 0.51 (exactly 0.509). one six in 4 rolls of one die is 0.518: the famous near miss.",
        },
      ],
      traps: [
        "answering the tail you computed instead of the one asked (0.13 vs 0.87)",
        "'at least k' vs 'exactly k' vs 'more than k'",
        "forgetting the C(n, k): exactly 2 heads in 3 flips is 3/8, not 1/8",
        "rounding a near-certain answer down to 0.999 out of caution, or a 0.0013 miss up to 1.000",
        "treating draws without replacement from a small pool as binomial",
      ],
    },
    {
      skill: "prob.ev",
      idea: "expected value is the probability-weighted average of what you get, and the average of a sum is the sum of the averages whatever the dependence. when there are choices, work backwards from the last one and take the better branch at each.",
      method: [
        "a fair dN averages (N + 1)/2 and k of them k(N + 1)/2; a card counted A = 1 to K = 13 averages 7.",
        "'expected number of …': indicators and linearity, never the full distribution.",
        "games with choices: value the last decision first; each earlier one keeps a result only if it beats the value of going on.",
        "a fair price is the EV of the payoff, not the payoff at the average: an option is Σ p × max(V − K, 0).",
        "pay-per-try games: the fair fee per try is the prize ÷ the expected number of tries.",
        "E[max] of whole-number values: Σ P(max ≥ k). for n uniforms on [0, 1]: n/(n + 1).",
        "independent product: E[XY] = E[X]E[Y], 12.25 for two dice.",
        "a bet at b to 1: EV per $1 = p·b − (1 − p). Kelly stake = edge ÷ odds, which is 2p − 1 at even money.",
      ],
      examples: [
        {
          q: "you're paid the face of a die and may reroll up to twice, keeping the last roll. what is the game worth?",
          a: "14/3 ≈ 4.67",
          how: "the last roll is worth 3.5. with one reroll left keep 4–6: ½ × 5 + ½ × 3.5 = 4.25. with two left keep only 5–6: (2/6) × 5.5 + (4/6) × 4.25 = 14/3.",
        },
        {
          q: "expected number of different faces seen in 6 rolls of a die?",
          a: "≈ 3.99",
          how: "each face shows up with chance 1 − (5/6)⁶ ≈ 0.665; six indicators: 6 × 0.665.",
        },
        {
          q: "expected value of the larger of two dice?",
          a: "161/36 ≈ 4.47",
          how: "P(max ≥ k) = 1 − ((k − 1)/6)²; add over k = 1 to 6: 6 − (0 + 1 + 4 + 9 + 16 + 25)/36 = 6 − 55/36.",
        },
        {
          q: "a token is worth 100 with chance 0.2, 50 with chance 0.3, and 0 otherwise. fair price of the right to buy it at 60 once you know its value?",
          a: "8",
          how: "only the 100 state is worth exercising: 0.2 × 40. the token's EV (35) against the 60 strike is the trap.",
        },
        {
          q: "4 boxes, one hides 200. each box you open costs c and you stop at the prize. what c is fair?",
          a: "80",
          how: "the prize is equally likely to be in any spot, so you open (4 + 1)/2 = 2.5 boxes on average: 200/2.5.",
        },
        {
          q: "a $1 bet pays 30 to 1 if two dice show a double six. take it?",
          a: "no: −5/36 per $1",
          how: "(1/36) × 30 − (35/36) × 1 = −5/36. fair odds would be 35 to 1.",
        },
      ],
      traps: [
        "E[f(X)] is not f(E[X]): price the payoff, not the payoff of the average",
        "valuing a game with choices at the plain average instead of taking the better branch at each step",
        "leaving out the per-try cost, or counting the winning try twice",
        "distractions like 'three rounds' when the question asks about one",
        "betting full Kelly on an edge you only estimated",
      ],
    },
    {
      skill: "prob.geom",
      idea: "if each try succeeds with chance p, independently, the wait for the first success averages 1/p and has no memory: having failed changes nothing. longer waits are sums of these, and races are a geometric series.",
      method: [
        "tries until the first success: mean 1/p. failures before it: q/p.",
        "P(first success on try k) = qᵏ⁻¹p; P(none in k tries) = qᵏ.",
        "collect all n equally likely kinds: n(1 + 1/2 + … + 1/n).",
        "taking turns, first success wins: P(first player wins) = p₁ / (1 − q₁q₂), which is 1/(2 − p) when both have chance p.",
        "a constant rate in time: P(none in t) = P(none in T)^(t/T), so take roots and powers, never scale linearly.",
        "patterns: first-step states give HH 6, HT 4, HHH 14, two equal flips in a row 3, a given face twice running 1/p + 1/p².",
        "without replacement: k special items among n, the first special one sits at position (n + 1)/(k + 1) on average.",
      ],
      examples: [
        {
          q: "expected rolls of a die to see all six faces?",
          a: "14.7",
          how: "6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 6 × 49/20.",
        },
        {
          q: "A and B take turns rolling a die, A first; the first six wins. chance A wins?",
          a: "6/11",
          how: "A wins at once, or both miss and it starts over: (1/6) / (1 − 25/36) = (1/6)/(11/36).",
        },
        {
          q: "buses come at a constant rate and there's a 90% chance one comes within 10 minutes. chance one comes within 5?",
          a: "≈ 0.684",
          how: "P(none in 10) = 0.1, so P(none in 5) = √0.1 ≈ 0.316 and the answer is 1 − 0.316. halving to 45% is the trap.",
        },
        {
          q: "expected position of the first ace in a shuffled deck?",
          a: "53/5 = 10.6",
          how: "the 4 aces split the other 48 cards into 5 gaps of 48/5 = 9.6 on average, so the first ace sits at 10.6.",
        },
        {
          q: "expected rolls of a die until two sixes in a row?",
          a: "42",
          how: "1/p + 1/p² = 6 + 36.",
        },
        {
          q: "expected flips of a coin until both heads and tails have appeared?",
          a: "3",
          how: "the first flip is one of them; then wait 1/(1/2) = 2 flips for the other.",
        },
      ],
      traps: [
        "1/p (tries) vs q/p (failures before the success)",
        "scaling a chance linearly in time instead of with powers",
        "HT and HH have different waits (4 vs 6) even though each pair has chance 1/4",
        "with vs without replacement: one prize in n boxes takes (n + 1)/2 openings, not n",
        "'have children until boys equal girls' has an infinite expected length; prep sites list it among Beat the Odds questions",
      ],
    },
    {
      skill: "prob.markov",
      idea: "name the states, write one equation per state for what happens after one step, fix the end states, and solve. the classics have closed forms worth knowing: fair ruin i/N, biased ruin (1 − rⁱ)/(1 − rᴺ) with r = q/p, win by two p²/(p² + q²), and a fair walk lasting i(N − i) steps.",
      method: [
        "states: only what you need to remember to carry on (the lead, the bankroll, the last flip).",
        "probabilities: x(state) = Σ P(move) × x(next), with 1 at the win state and 0 at the loss state.",
        "times: t(state) = 1 + Σ P(move) × t(next), with 0 at every end state.",
        "a fair walk between 0 and N from i reaches N with chance i/N, after i(N − i) steps on average.",
        "a biased walk reaches N with chance (1 − rⁱ)/(1 − rᴺ), r = q/p.",
        "win by two from level is p²/(p² + q²): ruin from the middle of a board 4 wide. with alternating servers, step two points at a time.",
        "merge states that symmetry makes equal before solving.",
        "extinction of a branching process: solve x = Σ P(k children) xᵏ and take the smallest root.",
      ],
      examples: [
        {
          q: "you have $4 and bet $1 on fair flips until you have $10 or nothing. chance you reach $10, and expected number of flips?",
          a: "2/5, and 24 flips",
          how: "fair ruin i/N = 4/10; duration i(N − i) = 4 × 6.",
        },
        {
          q: "you win each $1 bet with chance 0.6. you start with $2 and stop at $4 or $0. chance you reach $4?",
          a: "9/13 ≈ 0.69",
          how: "r = 0.4/0.6 = 2/3: (1 − 4/9)/(1 − 16/81) = (5/9)/(65/81) = 9/13.",
        },
        {
          q: "from deuce you win each point with chance 0.6 and need to get two ahead. chance you win?",
          a: "9/13 ≈ 0.69",
          how: "0.36/(0.36 + 0.16). the same as the last answer, because winning by two from level is ruin from 2 on a board of 4.",
        },
        {
          q: "deuce again, but you win 0.8 of points on your serve and 0.3 on theirs, and serves alternate. chance you win?",
          a: "12/19 ≈ 0.63",
          how: "step two points at a time: win both 0.8 × 0.3 = 0.24, lose both 0.2 × 0.7 = 0.14, otherwise back to level. 0.24/(0.24 + 0.14).",
        },
        {
          q: "a fair coin is flipped until HH or TH appears. chance HH comes first?",
          a: "1/4",
          how: "HH wins only if the first two flips are HH. once any T has appeared, the next H completes TH before HH can.",
        },
        {
          q: "each minute a cell either dies or splits into 3, with chance 1/2 each. chance the line dies out?",
          a: "(√5 − 1)/2 ≈ 0.618",
          how: "x = 1/2 + x³/2 → x³ − 2x + 1 = (x − 1)(x² + x − 1) = 0; take the smallest root in [0, 1]. it is below 1 because each cell leaves 1.5 on average.",
        },
      ],
      traps: [
        "using the fair formula i/N when p is not 1/2",
        "forgetting the +1 per step in an expected-time equation",
        "taking win-by-two as just p: at p = 0.6 it is 0.69, the format magnifies an edge",
        "ranking pattern races by waiting time alone: TH beats HH 3 to 1",
        "guessing the length of a best of 7 between equal teams: it averages 93/16 ≈ 5.8 games, and 6 and 7 games are equally likely (5/16 each)",
      ],
    },
  ],
  benchmarks: [
    "Optiver Beat the Odds: no published pass mark. older Glassdoor reports mention about 17 of 25 (68%), and elsewhere about 19, as passing marks on a probability section of earlier versions; treat both as hearsay. on tradermath's 15-in-23 model, aim for a net 11 of 15, the first whole score over this site's 70% bar, with no blind guesses.",
    "SIG Problem Solving (17 in 60, calculator): no published cutoff; prep sites report that people who pass usually miss no more than a couple. aim for 15+ with the first 9 done by minute 20.",
    "Citadel Securities (15 in 30, no calculator): no cutoff or negative marking reported. practise until you finish 15 in 25 minutes and score 12+.",
    "DRW (6 in 45, calculator, rounded entries): one 2023 Chicago candidate believed 5 of 6 was needed, possibly 6. aim for 5+ of 6, each checked once.",
    "Wincent (12 in 100, sections of 40 and 60 minutes, no going back): one candidate heard 7 of 10 was the minimum on a 90-minute version. aim for 9+ of 12.",
    "Maven (20 in 10, typed, in an August 2026 US sitting; a September 2026 London sitting reported 15 in 40; 18 in 30 multiple choice at +1 / −1 before that): 30 seconds each means recognition only. aim for 14+ of 20, and no blind guesses on the −1 version.",
    "IMC HackerRank (4 in 12, 3 minutes each, no going back, per tradermath): aim for 4 of 4; anything stuck gets your best estimate at 2:30.",
    "recall: the two- and three-dice counts, (5/6)ⁿ to n = 6, H₂ to H₁₀ and the results sheet in under 2 seconds each; 10 classics (complement, Bayes table, coupon collector, ruin, win by two) in under 10 minutes with no misses.",
    "on this site: 11 of 12 on each probability focus drill (12 in 12 minutes, a minute each; the stats count 85% as ready) and a net 11 of 15 on the Beat the Odds simulator.",
    "live rounds (Jane Street, SIG, Optiver) have no score: the bar is a clean setup said out loud in under 30 seconds, a right price, and a right re-price when the interviewer changes a rule.",
  ],
  routine: [
    "every day, 5 minutes: say the results sheet out loud (dice counts, (5/6)ⁿ, harmonic numbers, the closed forms), then one 2-minute Zetamac round so the arithmetic inside a probability stays quick.",
    "week 1, 40 minutes a day: counting, cards and the complement. 15 problems a day answered as reduced fractions, plus the counting and combinatorics focus drills. log every miss by its trap (ordered vs unordered, wrong side, not reduced).",
    "week 2, 40 minutes a day: Bayes tables, conditioning and binomial tails. 10 problems a day with a table drawn for every Bayes one, the conditional and binomial focus drills, and 3 problems from Fifty Challenging Problems in Probability.",
    "week 3, 45 minutes a day: expected value, waiting times and states. write the state equations by hand for 5 problems a day, then the expected value, waiting time and recursion drills; work the probability chapter of the green book alongside.",
    "week 4, 60 minutes, 4 days on and 1 off: full timed sims in the formats you will sit: Beat the Odds 15 in 23 with skips scored, a 17-in-60 SIG-style set with a calculator, a 15-in-30 Citadel-style set on paper. review every miss the same day and redo it from scratch two days later.",
    "if live rounds are coming: 3 dice or card games a day priced out loud to a friend, who changes one rule after each answer (the reroll costs $1, one die is shown, you choose when to stop).",
    "the day before: nothing new. 20 minutes of classics and one short drill, then sleep. on the day: a 10-minute warm-up, a quiet room, every other tab closed (a tab switch can end a SIG attempt, and Wincent forces full screen).",
  ],
  resources: [
    {
      label: "Jane Street, Probability & Markets: their own free primer for trading interviews",
      url: "https://www.janestreet.com/static/pdfs/trading-interview.pdf",
    },
    { label: "Jane Street, trading interviews page, with a mock interview video", url: "https://www.janestreet.com/trading-interviews/" },
    {
      label: "Xinfeng Zhou, A Practical Guide to Quantitative Finance Interviews (the green book)",
      url: "https://openlibrary.org/works/OL16985487W",
    },
    { label: "Timothy Falcon Crack, Heard on the Street", url: "https://openlibrary.org/works/OL20006096W" },
    { label: "Frederick Mosteller, Fifty Challenging Problems in Probability", url: "https://openlibrary.org/works/OL1248541W" },
    {
      label: "Grinstead and Snell, Introduction to Probability (free PDF; Markov chains and random walks near the end)",
      url: "https://math.dartmouth.edu/~prob/prob/prob.pdf",
    },
    { label: "Brainstellar: probability puzzles with walkthroughs", url: "https://brainstellar.com/puzzles/probability" },
    {
      label: "tradermath: Beat the Odds simulator (15 in 23, +1 / −1)",
      url: "https://www.tradermath.org/online-assessments/probability-test/lobby",
    },
    { label: "QuantVault: Beat the Odds format notes and question families", url: "https://quantvault.org/optiver-beat-the-odds.html" },
    { label: "Zetamac: arithmetic speed", url: "https://arithmetic.zetamac.com/" },
  ],
};

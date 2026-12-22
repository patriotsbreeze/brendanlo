import type { Lesson } from "./types.ts";

/* Likelihood ranking: Optiver's Likelihood-list. Format from tradermath,
 * cross-checked against QuantVault's and EverythingQuant's reports; every
 * number in an example was checked by hand or by script. */
export const rankLesson: Lesson = {
  area: "rank",
  title: "likelihood ranking",
  why: "Optiver's Likelihood-list gives you a setup (a data table, a chart, or a few lines of story) and three statements (some reports say four) to drag into order from most to least likely. 90 seconds each: tradermath models 10 in 14 minutes, QuantVault and EverythingQuant report 15. only the whole order scores, and a wrong order scores 0, so guessing costs nothing but there is no partial credit. setups reported from the real test: tables of scores or match results, density curves, scatter plots, a random walk on a directed graph after many steps, forecasts built as weighted averages of past values, and funds with different return histories. this site's drills add dice, coin and card setups (how many sixes, whether a pattern shows up, a pair against two pairs, one six in 4 rolls against one double six in 24), which train the same comparisons. the skill is not computing three probabilities. it is finding the order with as little computing as possible: take the orderings you get for free, rough-place the rest, and do real work only on the closest pair.",
  tactics: [
    {
      title: "rough-place, then compute only the close pair",
      body: "put each statement on a coarse scale (about 0, 1%, 10%, a half, 90%, about 1) using one anchor each. usually one pair is far apart and one is close. all your time goes on the close pair, and compare those two directly, as a ratio, a difference or a z-score, rather than working each one out in full.",
      example: "sum of 7+ on two dice = 21/36 ≈ 0.58 is clearly first; at least one six in 4 rolls (0.518) vs at least one double six in 24 (0.491) is close, so that is the one to compute",
    },
    {
      title: "know the standard setups cold",
      body: "most questions are built on a roll of dice, a run of flips or a hand of cards, and the same numbers keep coming back. two dice: a sum of 7 and a double are each 1/6; a difference of d (d ≥ 1) is 2(6 − d)/36. three dice: all different 5/9, exactly two the same 5/12, all three 1/36. five cards: no pair about 51%, one pair 42%, two pairs 4.8%, three of a kind 2.1%. two cards are a pair 1/17 of the time. sixes among n dice: none is (5/6)ⁿ, and exactly one is n/5 times that, so exactly one overtakes none from 6 dice on (they tie at 5).",
      example: "6 dice: exactly one six (0.402) > no six (0.335) > two or more (0.263)",
    },
    {
      title: "take the free orderings first",
      body: "before any number, look for statements that contain one another. if A can only happen when B does (wins by 3+ vs wins, a red face card vs a red card, both vs either), A can never be more likely. then strike impossibilities: a count that can't reach its target in the tries left, a node the walk can't be on at that parity. on many questions this fixes two of the three places in 10 seconds.",
      example: "red card (1/2) > heart (1/4) > red face card (6/52): hearts and red face cards both sit inside red",
    },
    {
      title: "always submit an order",
      body: "a wrong order scores the same as no order, so a guess can only help: a random order of three is right 1 time in 6, and once the top is settled a guess at the rest is right half the time. drag in a provisional order within 15 seconds and improve it from there. one prep site says the clock submits whatever order is showing when it runs out, but no other source confirms it, so press submit yourself.",
      example: "top known, other two guessed: worth 0.5 a question instead of 0",
    },
    {
      title: "compare with logs and ratios, not decimals",
      body: "to rank pᵃ against qᵇ, compare a·ln p with b·ln q, or divide one expression by the other and see whether it beats 1; shared factors cancel. for two binomial statements, the ratio of neighbouring terms says which is bigger without computing either.",
      example: "(5/6)²⁰ vs (1/2)⁵: 20 × (−0.182) = −3.65 vs 5 × (−0.693) = −3.47, so (1/2)⁵ is bigger. sixes in n dice: P(k + 1)/P(k) = (n − k)/(k + 1) × 1/5",
    },
    {
      title: "more trials pull everything toward the mean",
      body: "as n grows, the share of successes settles near p. so 'at least 60% heads' gets less likely with more flips, 'between 40% and 60%' more likely, and 'exactly half' less likely (about 0.8/√n). to compare across different n, measure how many standard deviations each bar sits from the mean; the count has sd √(npq).",
      example: "≥ 6 heads in 10 (0.377) > exactly 5 in 10 (0.246) > ≥ 60 in 100 (1.9 sd out, 0.028)",
    },
    {
      title: "patterns that overlap themselves show up less",
      body: "'HH appears somewhere in n flips' and 'HT appears somewhere' sound equally likely, since each pair has chance 1/4. they are not: HH overlaps itself, so its appearances clump together, and a clumped pattern is more often missing altogether. of patterns the same length, the one that can't overlap itself (HT, HHT) is likeliest to show up, and the one that overlaps most (HH, HHH) least. same reason HH takes 6 flips to arrive on average and HT only 4.",
      example: "4 flips: HT shows up 11/16, HH 8/16. 6 flips: HHT 31/64 > HTH 27/64 > HHH 20/64",
    },
    {
      title: "walks on graphs: parity first, then the long-run share",
      body: "if every cycle in the graph has even length (a square, a star, anything you can 2-colour), the walk alternates colours, so after an even number of steps the other colour has chance 0. otherwise, after many steps the walk forgets where it started: on an undirected graph a node's long-run share is its number of edges over twice the total; on a directed graph, solve flow in = flow out at each node. for a small graph, 100 steps counts as many.",
      example: "triangle A–B–C with D hanging off A, after 100 steps: A 3/8 > B 1/4 > D 1/8 (degrees 3, 2, 1 out of 8)",
    },
    {
      title: "forecasts: check the weights, then ask how the series moves",
      body: "a forecast that is a weighted average of past values is unbiased only if the weights add to 1. weights adding to 0.9 on a level of 100k are 10k off, so unless the noise is far bigger than 10k that forecast rarely lands within 1k and goes last. then the order depends on the series. noise around a steady level: averaging more days cuts the error, whose variance is σ²(1 + Σw²), so equal weights over more days win. a random walk, like a price: the latest value is the best forecast and every older value adds error.",
      example: "noise: average of 3 (1.33σ²) > 0.6·today + 0.4·yesterday (1.52σ²) > today (2σ²). random walk: reversed, today (σ²) > 0.6/0.4 (1.16σ²) > average of 3 (1.56σ²)",
    },
    {
      title: "short horizon: noise wins. long horizon: drift wins",
      body: "over a time t a fund's return has mean μt but spread σ√t, so the mean outgrows the noise. over a day or a month the most volatile series is the likeliest to finish top (and bottom); over decades the one with the higher mean is. for two independent normal returns, P(A beats B) = Φ(Δμ × √t / √(σA² + σB²)).",
      example: "A: mean 10%, sd 5%. B: mean 5%, sd 20%. P(A beats B) ≈ Φ(0.24) ≈ 0.60 over 1 year, Φ(1.21) ≈ 0.89 over 25",
    },
    {
      title: "carry general anchors",
      body: "the fastest comparison is against a number you already know. normal tails, one side: beyond 1 sd 16%, 2 sd 2.3%, 3 sd 0.13%. 'at least one' when you expect one: 1 − 1/e ≈ 0.63. (5/6)ⁿ for n = 1 to 6: 0.83, 0.69, 0.58, 0.48, 0.40, 0.33. shared birthday: 0.51 with 23 people, 0.97 with 50. some run of 5 heads in 100 flips: 0.81; of 7 heads: 0.32. at least 1, 2, 3 sixes in 6, 12, 18 rolls: 0.665, 0.619, 0.597.",
      example: "1 − (1 − p)ⁿ ≈ 1 − e^(−np): 100 tries at 1% ≈ 0.63, at 2% ≈ 0.87",
    },
    {
      title: "tables and charts: same base before comparing",
      body: "from a table, a probability is a count over a count. before comparing two counts make sure they have the same denominator; a 'given …' statement changes the denominator to one row or column. on a density curve the probability is area: compare shaded areas, and remember a tall, narrow curve has more mass near its centre and less in its tails. on a scatter plot, 'given x is high' means look only at that vertical strip.",
      example: "class A: 18 of 30 pass; class B: 12 of 15 pass. a random B student passes more likely (0.8 vs 0.6) though A has more passes",
    },
    {
      title: "a specific sequence is not a pattern",
      body: "every specific sequence of fair flips is equally likely: HHHHH and HTHHT are both 1/32. what differs is how many sequences a statement covers. 'some run of 5 in 100 flips' or 'exactly 5 heads in 10' cover many, so they beat any one sequence, however random it looks. rank by counting what each statement covers, not by how typical it looks.",
      example: "10 flips: HTHHTTHTHT (1/1024) = HHHHHHHHHH (1/1024) < exactly 5 heads (252/1024)",
    },
  ],
  skills: [
    {
      skill: "rank.prob",
      idea: "you need the order, not the numbers. settle what you can for free, rough-place the rest against anchors, and do real arithmetic only on the closest pair.",
      method: [
        "read the setup and every statement first, and note what kind each is: a count, a tail, a walk, a forecast, a table.",
        "take the free orderings: subsets, 'and' vs 'or', impossibilities, two statements that are the same event in disguise.",
        "rough-place the rest on the scale about 0, 1%, 10%, a half, 90%, about 1, with an anchor for each.",
        "find the closest pair and compare it directly: a ratio, logs, z-scores, or counts over the same base.",
        "check the order reads most likely first, then submit with 10 seconds or more to spare.",
        "in review, write down which pair broke; it is nearly always one of the same few comparisons.",
      ],
      examples: [
        {
          q: "rank: (A) at least one six in 6 rolls, (B) at least two sixes in 12 rolls, (C) at least three sixes in 18 rolls.",
          a: "A > B > C",
          how: "each asks for at least its expected count. with more rolls the distribution gets more symmetric, so the chance of reaching the mean falls toward a half: 0.665, 0.619, 0.597. Newton worked this out for Samuel Pepys.",
        },
        {
          q: "6 dice are rolled once. rank: (A) no sixes, (B) exactly one six, (C) at least two sixes.",
          a: "B > A > C",
          how: "P(exactly 1)/P(none) = 6 × (1/6)/(5/6) = 6/5, so B beats A without computing either. none is (5/6)⁶ ≈ 0.335, so B ≈ 0.402 and C is what's left, 0.263.",
        },
        {
          q: "a coin is flipped 6 times. rank: (A) HHH appears somewhere, (B) HHT appears somewhere, (C) HTH appears somewhere.",
          a: "B > C > A",
          how: "same length, so rank by how much each overlaps itself: HHT can't (31/64), HTH overlaps by one flip (27/64), HHH by two (20/64).",
        },
        {
          q: "5 cards are dealt. rank: (A) exactly one pair, (B) two pairs, (C) three of a kind.",
          a: "A > B > C",
          how: "anchors: 42%, 4.8%, 2.1%. to check B vs C by count: two pairs = 78 pairs of ranks × 6 × 6 suit choices × 44 fifth cards = 123,552; three of a kind = 13 × 4 × 66 pairs of other ranks × 16 = 54,912.",
        },
        {
          q: "rank: (A) at least 6 heads in 10 flips, (B) exactly 5 heads in 10 flips, (C) at least 60 heads in 100 flips.",
          a: "A > B > C",
          how: "C is 1.9 sd above the mean (sd 5), about 3%. A = 386/1024 ≈ 0.38 and B = 252/1024 ≈ 0.25; only A vs B needed arithmetic.",
        },
        {
          q: "a walk on a triangle P–Q–R plus a node S joined only to P, moving to a random neighbour each step, starts at S. after 100 steps rank: (A) it is at P, (B) it is at Q, (C) it is at S.",
          a: "A > B > C",
          how: "the triangle is an odd cycle, so there is no parity lock. the long-run share is degree over 8: P 3/8, Q 2/8, S 1/8. after 100 steps the start no longer matters.",
        },
        {
          q: "a directed walk: from P go to Q or R, half each; from Q and from R go back to P. it starts at P. rank: (A) at P after 100 steps, (B) at Q after 101 steps, (C) at Q after 100 steps.",
          a: "A > B > C",
          how: "every cycle has length 2, so the walk is at P on every even step (chance 1) and at Q or R on odd steps (Q half the time). Q after 100 steps is impossible.",
        },
        {
          q: "daily sales are a steady level plus independent noise. which forecast of tomorrow is likeliest to land within 1k: (A) today's figure, (B) the average of the last 3 days, (C) 0.6 × today + 0.4 × yesterday?",
          a: "B > C > A",
          how: "error variance is σ²(1 + Σw²): 4/3, 1.52 and 2. same band, smaller variance, higher chance.",
        },
        {
          q: "the same three forecasts, but the series is a stock price that moves like a random walk.",
          a: "A > C > B",
          how: "now old values are stale: error variances σ², 1.16σ² and 14/9 σ². the order flips completely, which is exactly what this kind of question checks.",
        },
        {
          q: "a 60% free-throw shooter has made 60 of his first 100 and takes 100 more. rank: (A) he finishes at 70% or better, (B) at 50% or better, (C) at 85% or better.",
          a: "B > A > C",
          how: "C needs 110 of the next 100: impossible. B needs 40+ when he expects 60 (about 4 sd below), so near certain. A needs 80+ (about 4 sd above): tiny, but possible.",
        },
      ],
      traps: [
        "putting the least likely first: check the instruction on every question",
        "ranking by how typical a sequence looks instead of how many outcomes a statement covers",
        "forgetting parity on a 2-colourable graph, or thinking the start still matters after 100 steps on one that isn't",
        "treating 'at least 60%' as equally likely at every n",
        "a forecast whose weights don't add to 1",
        "ranking forecasts with the wrong model of the series: noise and random walk flip the order",
        "spending the 90 seconds on the obvious pair",
      ],
    },
  ],
  benchmarks: [
    "Optiver Likelihood-list: 90 seconds a question; 10 in 14 minutes on tradermath's model, 15 in QuantVault's and EverythingQuant's reports; the whole order or nothing. no published cutoff. aim for 7 of 10 (this site's 70% bar). random orders would average under 2 of 10.",
    "per question: free orderings and rough placement by 20 seconds, the close pair settled by 60, the order submitted with 10+ seconds to spare.",
    "per pair: an order of three needs two pairs right, so 90% per pair is only about 81% per question. track pair accuracy in review and push it past 90%.",
    "anchors (normal tails, (5/6)ⁿ, birthdays, runs, the 6/12/18 sixes, 1 − e^(−np)) recalled in under 2 seconds each.",
    "on this site: 11 of 12 on the ranking focus drill (12 in 16 minutes, 80 seconds each), and 7 of 10 on the Likelihood-list simulator.",
  ],
  routine: [
    "every day, 5 minutes: say the anchor list out loud.",
    "week 1, 20 minutes a day: free orderings and the law of large numbers. write 5 triples of statements a day where one contains another, and 5 that compare the same share at different n. rank them before computing anything, then check.",
    "week 2, 25 minutes a day: graphs. draw 3 small graphs a day (a cycle, a star, a triangle with a tail, a directed loop), decide the parity question, then work out long-run shares by degree or by flow in = flow out.",
    "week 3, 25 minutes a day: forecasts and funds. for 3 weightings, write the error variance under noise and under a random walk; for pairs of funds, compute P(A beats B) at 1 year and at 25 with Φ.",
    "week 4, 30 minutes, 4 days a week: full Likelihood-list simulations at 90 seconds each, then the ranking focus drill. for every miss, name the pair that broke and the tactic that would have fixed it.",
    "alongside: keep the probability lesson's results sheet warm, since every ranking question is three small probability questions.",
  ],
  resources: [
    {
      label: "tradermath: Likelihood-list simulator",
      url: "https://www.tradermath.org/online-assessments/likelihood-test/lobby",
    },
    {
      label: "QuantVault: Likelihood List notes (setups seen, scoring, worked items)",
      url: "https://quantvault.org/optiver-likelihood-list.html",
    },
    {
      label: "Jane Street, Probability & Markets: free primer on probability, expectation and intervals",
      url: "https://www.janestreet.com/static/pdfs/trading-interview.pdf",
    },
    {
      label: "Grinstead and Snell, Introduction to Probability (free PDF; Markov chains and random walks near the end)",
      url: "https://math.dartmouth.edu/~prob/prob/prob.pdf",
    },
    { label: "Frederick Mosteller, Fifty Challenging Problems in Probability", url: "https://openlibrary.org/works/OL1248541W" },
    { label: "Brainstellar: probability puzzles with walkthroughs", url: "https://brainstellar.com/puzzles/probability" },
  ],
};

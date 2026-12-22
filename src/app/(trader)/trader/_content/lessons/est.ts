import type { Lesson } from "./types.ts";

/* Interval estimation: Optiver's Intervals stage, Maven's spoken confidence
 * interval, Five Rings' nearest-integer estimates, Da Vinci's bucket questions
 * and the Fermi questions in trader interviews. The width advice is derived
 * from intervalPoints() in _lib/questions.ts (expected score = chance the
 * interval holds the answer × the points it earns). In our own words. */

export const estLesson: Lesson = {
  area: "est",
  title: "interval estimation",
  why:
    "estimation tests check two things: can you get close fast, and do you know how close you are. Optiver's Intervals stage is 15 questions in 12 minutes in tradermath's version (about 45 seconds each; other reports say 15 or 18 at 60 seconds each): you type a lower and an upper bound, a tighter interval that still holds the answer earns more, and a miss earns nothing. Maven ends its numerical test with one 80% confidence interval in 2 minutes, with your reasoning explained. Five Rings wants a single typed number to a stated precision (tradermath's practice version accepts anything within one unit of it; the firm doesn't publish its rule). Da Vinci's Career Match, a campus test, often asks which bucket (0.005 to 0.010, 0.010 to 0.015, …) a probability falls in. and Fermi questions come up in trader interviews at CTC, Citadel Securities, IMC, DRW, Akuna, Old Mission and PEAK6; CTC, Citadel Securities and IMC are reported to ask for a confidence range with the number. one toolkit covers all of them: decide fast whether to compute or estimate, lean on numbers you know cold, and pick the width from the scoring rule, not from nerves.",
  tactics: [
    {
      title: "compute or estimate: decide in 3 seconds",
      body: "read the question once and ask: is there an exact route I can finish in about 20 seconds? two-digit products, a dice probability with a few dice, a count with a formula (squares on a board, 1 + 2 + … + n) and short compounding all have one. if yes, compute it and type a hair-thin interval around the answer, worth 0.95 to 1. if no (a Fermi quantity, a long product, a tail probability), estimate and set the width with the next tactic. the expensive mistake is the middle path: half-computing for 40 seconds, then panicking into a wide interval.",
      example: "31 × 49 = (40 − 9)(40 + 9) = 1600 − 81 = 1519 → type 1515 to 1525: scores about 1",
    },
    {
      title: "never wider than a factor of 2, and usually much tighter",
      body: "on this site a ratio-scale interval that holds the answer scores 1 − log(high ÷ low) ÷ log 4, and a miss scores 0: ×1.1 is worth 0.93, ×1.5 is 0.71, ×2 is 0.5, ×4 is nothing. Optiver doesn't publish its formula, but candidates describe the same shape (tighter pays more, a miss pays 0). multiply your chance of a hit by the points and the expected score peaks at a total ratio of 2 even when you know nothing, and much tighter when you know something. rule of thumb: total width ≈ 4 × your typical error, capped at ×2. so you should miss sometimes: about 1 in 30 of the ones you know to ±5%, 1 in 13 at ±10%, 1 in 5 at ±20%, and close to half once you are only good to ×1.5. a perfect hit rate test after test means you are giving points away.",
      example:
        "your error (1 sd) ±2% → best total ratio 1.11, hits 99%, expected 0.92 · ±5% → 1.23, 0.82 · ±10% → 1.40, 0.70 · ±20% → 1.62, 0.53 · ±50% or worse → about 2, 0.3 or less",
    },
    {
      title: "anchor on numbers you know cold",
      body: "an estimate is fast only when its last step is a lookup, not a calculation. learn this sheet until it is reflex: log₁₀ 2 = 0.301, log₁₀ 3 = 0.477, log₁₀ 7 = 0.845, ln 2 = 0.693, ln 10 = 2.303, e = 2.718, √2 = 1.414, √3 = 1.732, √10 = 3.162; 2^10 = 1024 ≈ 10³; doubling time ≈ 72 ÷ rate in %; e^x ≈ 1 + x for small x, so (1 + r)^n ≈ e^(nr); (5/6)^n for n = 2 to 6 is 0.694, 0.579, 0.482, 0.402, 0.335; 1 − 1/e = 0.632; one-tail normal: 1 sd 0.16, 2 sd 0.023, 3 sd 0.0013; a year is about π × 10^7 seconds.",
      example: "P(at least one six in 4 rolls) = 1 − (5/6)^4 = 1 − 0.482 = 0.518 → type 0.51 to 0.53",
    },
    {
      title: "center big numbers in log space, probabilities in plain space",
      body: "a quantity built by multiplying (a population, a product, compounding) has proportional errors, so put the bounds at best guess ÷ k and best guess × k, with k = √(the total ratio you chose). a plain ± interval tilts low: it wastes room under the guess and runs out above it. probabilities and other fixed-scale answers are scored on width itself against a fixed span (on this site a probability interval 0.5 wide scores nothing, so 0.02 wide is worth 0.96 and the cap is 0.25), so go symmetric around your guess, clip at 0 and 1, and remember that a tiny probability needs a tiny absolute interval: 0 to 0.01 is already tight.",
      example: "best guess 300, total ratio 1.4: k = √1.4 = 1.18 → 254 to 355, not 250 to 350 (same ratio, tilted low)",
    },
    {
      title: "Fermi: 3 to 5 factors, each a geometric mean",
      body: "split the unknown into a chain of factors you can anchor (people → homes → share that own one → uses a year ÷ what one worker handles). for each factor name a low and a high you would bet on and take √(low × high), not the midpoint: between 10 and 1,000 the right middle is 100. errors in a product partly cancel, so with n factors each off by about ×f the total is off by about f^√n, not f^n. in an interview say each factor out loud; the chain is scored as much as the number.",
      example:
        "piano tuners in Chicago: 2.7M people ÷ 2.5 per home ≈ 1.1M homes × 1/20 with a piano ≈ 55k, + ~5k in schools and halls ≈ 60k pianos, each tuned about once a year ÷ (4 a day × 250 days = 1,000 per tuner) ≈ 60 tuners",
    },
    {
      title: "know which interval game you are playing",
      body: "the right width depends entirely on the scoring. tightness-scored (Optiver, this site): never wider than ×2. calibration (Maven's 80% interval; a 90% range in CTC or Citadel Securities interviews, a confidence interval at IMC): the range must hold the truth that often, so it is honest and wide, often ×2 to ×3 either side of a Fermi guess. Jane Street's Estimathon: the lowest score wins and every missed problem doubles it, while a hit only adds its max ÷ min (rounded down), so coverage matters more than tightness. buckets (Da Vinci's Career Match): the width is chosen for you; compute only until you know the bucket. Five Rings: one number to the stated precision (tradermath's version takes anything within one unit), so never compute past that.",
      example:
        "houses that fit in Central Park (best guess ~3,000): Optiver-style 2,200 to 4,200 (×1.9) · 80% interval 1,500 to 7,000 · Estimathon-style 1,000 to 10,000",
    },
    {
      title: "never leave one blank",
      body: "on Optiver's Intervals and on this site's simulator a miss and a skip both score 0, and Five Rings is reported to have no negative marking either (unconfirmed by the firm). so with the clock running out, type a ×2 interval around your best single number rather than nothing; it hits more often than you would think. pace on a 45-second clock: if you are 30 seconds in without a number, stop computing and size the width to the error you still have.",
      example: "out of time on 1.12^9? doubling every ~6 steps → 9 steps ≈ 2^1.5 ≈ 2.8 → type 2.5 to 3.1 (worth 0.84; the answer is 2.77)",
    },
    {
      title: "keep a miss log and check your calibration",
      body: "after every test, sort the misses into three piles: wrong method, arithmetic slip, or right method but too tight. slips mean slow down on the calculable ones; too-tight misses on estimates are fine at the rates in tactic 2 (about 1 in 13 of the ones you know to ±10%); wide hits on sure ones are points left behind. for interview-style 90% ranges, answer 20 trivia questions and count: you should catch about 18, and 15 or fewer means your ranges are too narrow. almost everyone catches fewer the first time; overconfident ranges are one of the best-replicated results in calibration research.",
    },
  ],
  skills: [
    {
      skill: "est.calc",
      idea: "most 'estimate this' calculations have an exact route you can finish in 20 seconds: take it and pin the answer. when there isn't one, round in opposite directions so the errors cancel, and set the width from what you rounded.",
      method: [
        "look for structure first: a difference of squares (a − b)(a + b), a number near a round one, a divisor that nearly goes into a round number (37 × 27 = 999), a power you know.",
        "if exact is in reach, type a thin interval around it: ±0.5% costs about 0.01 points and covers a slip in the last digit.",
        "if not, round one factor up and another down by about the same percentage so the errors cancel, and keep track of the net percent you are off.",
        "for roots and reciprocals, step off a known point: √(a² + d) ≈ a + d/(2a), and 1/(a + d) ≈ (1/a)(1 − d/a).",
        "for huge numbers, work in logs: the log of a product is the sum of the logs; for n! use Stirling, ln n! ≈ n ln n − n + ½ ln(2πn).",
        "size the width from the leftover error: a careful approximation is good to 1–2%, so a total ratio of about 1.05 to 1.1.",
      ],
      examples: [
        {
          q: "estimate 31 × 49",
          a: "1519",
          how: "(40 − 9)(40 + 9) = 1600 − 81. exact, so type 1515 to 1525 and take about full credit.",
        },
        {
          q: "estimate √2000",
          a: "44.72",
          how: "45² = 2025 is 25 too big, so √2000 ≈ 45 − 25/90 = 44.72. the step-off is good to a few hundredths here: 44.6 to 44.85 still scores about 1.",
        },
        {
          q: "estimate 1 ÷ 0.037",
          a: "27.03",
          how: "1 ÷ 0.037 = 1000 ÷ 37, and 37 × 27 = 999, so it is 27 and a hair (27.027). exact enough to pin: 27 to 27.06 scores 1.",
        },
        {
          q: "log₂(40!) to the nearest integer (a Five Rings style question)",
          a: "159",
          how: "Stirling: ln 40! ≈ 40 ln 40 − 40 + ½ ln(80π) = 147.6 − 40 + 2.8 = 110.3, and ÷ ln 2 = 0.693 gives 159.2. the nearest integer is all that is asked (tradermath's version, which takes anything within 1 of 159.16, accepts 160 too), so stop there.",
        },
      ],
      traps: [
        "rounding both factors the same way: 48 × 73 as 50 × 75 = 3,750 is 7% above the true 3,504",
        "a decimal-place slip is a miss, not a small error: check the magnitude with one-significant-figure arithmetic before you type",
        "a pinpoint after an approximate step: a 1% slip then scores 0 instead of about 0.97",
        "spending 40 seconds hunting an exact route that isn't there",
      ],
    },
    {
      skill: "est.prob",
      idea: "turn the question into a closed form you already know (a complement, a power of 5/6, a normal tail, the birthday approximation) and estimate that. probabilities sit on a fixed scale, so the interval is plus-or-minus, not a ratio.",
      method: [
        "rewrite 'at least one' as 1 − P(none), and 'at most k' as a short sum.",
        "for P(none) = (1 − p)^n use the table for p = 1/6, or e^(−np) when p is small (under about 0.1).",
        "for a count of successes over many trials use the normal: mean np, sd √(np(1 − p)), half a unit of continuity correction, then the one-tail values you know: 1 sd 0.16, 1.645 sd 0.05, 1.96 sd 0.025, 2 sd 0.023, 2.33 sd 0.01, 3 sd 0.0013.",
        "for 'do any two match' questions use the birthday approximation 1 − e^(−n(n − 1)/(2N)).",
        "try symmetry before arithmetic: fair-coin tails mirror each other, a dice sum mod 3 is uniform if one die is uniform mod 3, and n uniform(0, 1) numbers sum below 1 with chance 1/n!.",
        "size the width from the approximation's error, about 4 to 5 × your typical error in all: exact fractions get ±0.005, a normal approximation near the middle about ±0.02, less far out in a tail. here a 0.5-wide interval scores nothing, so 0.04 wide is still worth 0.92.",
      ],
      examples: [
        {
          q: "P(at least one six in 5 rolls of a die)",
          a: "0.598",
          how: "1 − (5/6)^5 = 1 − 0.402. exact from the table, so type 0.59 to 0.61.",
        },
        {
          q: "P(60 or more heads in 100 fair flips)",
          a: "about 0.028",
          how: "mean 50, sd 5; 59.5 is 1.9 sd out, and one tail at 1.9 sd is about 0.029 (exact 0.0284). 0.02 to 0.04 is safe and still tight on a probability scale.",
        },
        {
          q: "30 people in a room: P(at least two share a birthday)",
          a: "about 0.71",
          how: "1 − e^(−30 · 29 / 730) = 1 − e^(−1.19) ≈ 0.70. the approximation runs a little low at this size (exact 0.706), so 0.67 to 0.74.",
        },
        {
          q: "which bucket holds P(5 uniform(0, 1) numbers sum to less than 1)? (Da Vinci style)",
          a: "0.005 to 0.010",
          how: "the chance is 1/5! = 1/120 ≈ 0.0083, well inside the bucket. no need for more digits.",
        },
      ],
      traps: [
        "'at least one' as n × p: 5 × 1/6 = 0.83 is far above the true 0.60",
        "e^(−np) when p isn't small: (5/6)^20 is 0.026, but e^(−20/6) is 0.036",
        "skipping the continuity correction on small counts",
        "an interval that runs below 0 or above 1 spends width you can never use",
      ],
    },
    {
      skill: "est.growth",
      idea: "compounding is an exponential in disguise: turn it into doublings (rule of 72) or into e^(n·r), get a quick number, then set the width from how far the shortcut can be off.",
      method: [
        "count the steps first: term 10 from term 1 is 9 steps; 3 years of monthly compounding is 36.",
        "doubling time ≈ 72 ÷ rate in % (closer: 69.3 ÷ rate + 0.35); turn the steps into doublings and use 2^0.25 = 1.19, 2^0.5 = 1.41, 2^1.5 = 2.83.",
        "or use logs: (1 + r)^n = e^(n ln(1 + r)), with ln(1 + r) ≈ r − r²/2; then e^0.69 = 2, e^1 = 2.72, e^1.1 ≈ 3, e^2.3 ≈ 10.",
        "anchors worth knowing: 1.1^7 ≈ 1.95, 1.07^10 ≈ 1.97, 1.05^14 ≈ 1.98, 1.15^5 ≈ 2.01, 1.01^70 ≈ 2.01.",
        "for decay, ln(1 − r) ≈ −r − r²/2, so losing 3% a step for 24 steps leaves e^(−0.73) ≈ 0.48.",
        "the rule of 72 is good to about 2–3% at rates of 5–15%, so a total ratio near 1.1 is right; widen at high rates or many steps.",
      ],
      examples: [
        {
          q: "a sequence starts at 109 and grows 12% a step. what is term 10?",
          a: "about 302",
          how: "9 steps at 12%: doubling every ~6 steps gives 2^1.5 ≈ 2.83, so about 308; the exact 1.12^9 = 2.773 gives 302.3. 290 to 318 (ratio 1.1) holds both and is worth 0.93.",
        },
        {
          q: "$1,000 at 7% a year for 30 years",
          a: "about $7,600",
          how: "72 ÷ 7 ≈ 10.3 years per doubling, so about 2.9 doublings ≈ ×7.5; by logs 30 × 0.0677 = 2.03 and e^2.03 ≈ 7.6. type 7,200 to 8,000.",
        },
        {
          q: "a price falls 3% a month. what fraction is left after 2 years?",
          a: "about 0.48",
          how: "ln 0.97 ≈ −0.0305, × 24 = −0.73, and e^(−0.73) is a bit under e^(−0.69) = 0.5. type 0.46 to 0.50.",
        },
      ],
      traps: [
        "off by one step: term 10 is 9 growth steps after term 1",
        "simple instead of compound: 7% for 30 years is ×7.6, not 1 + 30 × 0.07 = ×3.1",
        "the rule of 72 at high rates: at 30% it says 2.4 periods per doubling, the truth is 2.64",
        "averaging percentage moves: +50% then −50% leaves 0.75, not 1",
      ],
    },
    {
      skill: "est.fermi",
      idea: "two kinds of question live here. a big count with an exact answer (2²⁵, 13!, the digits of 3⁴⁰, primes below 10,000) falls to one formula in logs. a true Fermi question falls to a few factors you can anchor, each a geometric mean, with a range honest about how many guesses went into it.",
      method: [
        "for a big exact count, use its formula: 2¹⁰ = 1,024 ≈ 10³ (then add 2.4% per factor of 2¹⁰); the digits of bᵉ are ⌊e · log₁₀ b⌋ + 1; n! from 10! = 3,628,800 or Stirling; primes below n ≈ n ÷ (ln n − 1); the n-th Fibonacci number ≈ φⁿ ÷ √5 with φ = 1.618; squares on an n × n board = 1² + … + n² = n(n + 1)(2n + 1)/6.",
        "write the chain before any arithmetic: quantity = factor × factor × … with 3 to 5 factors (each extra one adds error faster than insight).",
        "anchor each factor on a fact you know, or on a low and a high you would bet on, and use √(low × high): 10 to 1,000 gives 100, not 505.",
        "multiply in powers of ten: keep a leading number and an exponent, and round leading numbers to 1, 2, 3 or 5.",
        "check against a second route (supply against demand, per person against per km²); if the two disagree by more than ×3, find the bad factor.",
        "width: if each factor is good to about ×f, the product is good to about f^√n; for an 80% range that is about ×2 to ×3 either side for a 4-factor chain. for a tightness-scored test, cap the total at ×2 anyway.",
        "facts worth carrying: world about 8 billion people; US about 340 million in about 130 million households; Chicago about 2.7 million (metro about 9 million); Earth 40,000 km around with about 150 million km² of land; a year ≈ 3.15 × 10^7 s; US GDP roughly $30 trillion; about 3.6 million US births a year; an acre ≈ 4,000 m²; a mile ≈ 1.6 km.",
        "in an interview: say the chain, the point estimate, then the range and why it is lopsided, and invite a correction to any factor.",
      ],
      examples: [
        {
          q: "how many piano tuners work in Chicago?",
          a: "about 60 (80% range 25 to 150)",
          how: "2.7M people ÷ 2.5 per home ≈ 1.1M homes; 1 in 20 has a piano ≈ 55k, plus ~5k in schools, churches and venues ≈ 60k pianos, each tuned about once a year; a tuner does ~4 a day × 250 days = 1,000 a year → 60.",
        },
        {
          q: "how many grains of rice are in a 1 kg bag?",
          a: "about 40,000 (80% range 30,000 to 60,000)",
          how: "one grain weighs about 20 to 30 mg (growers quote rice at roughly 20–30 g per thousand grains); the geometric middle is about 25 mg, and 1,000,000 mg ÷ 25 mg = 40,000.",
        },
        {
          q: "how many suburban houses would fit in Central Park? (Maven's style)",
          a: "about 3,000",
          how: "the park is about 840 acres (3.4 km²); a house with its yard takes about a quarter acre, so ~3,400, less ~15% for streets ≈ 2,900. an honest 80% range is about 1,500 to 7,000.",
        },
        {
          q: "how many digits does 3⁴⁰ have?",
          a: "20",
          how: "40 × log₁₀ 3 = 40 × 0.477 = 19.08, so 3⁴⁰ ≈ 10^19.08 ≈ 1.2 × 10¹⁹: 20 digits. a whole number you are sure of: pin it.",
        },
        {
          q: "how many primes are there below 10,000?",
          a: "1,229",
          how: "ln 10,000 = 4 × 2.303 = 9.21, and 10,000 ÷ (9.21 − 1) ≈ 1,218, within 1%. plain n ÷ ln n gives 1,086, about 12% low. 1,170 to 1,290 (×1.1) is worth 0.93.",
        },
        {
          q: "how many squares of any size are on a chessboard?",
          a: "204",
          how: "a k × k square fits in (9 − k)² places, so the count is 1² + 2² + … + 8² = 8 · 9 · 17 / 6 = 204. exact: pin it.",
        },
      ],
      traps: [
        "too many factors: each one adds error, so stop at the fewest you can anchor",
        "plain midpoints of wide ranges: halfway between 10 and 1,000 is 100 on the scale that matters",
        "false precision: '2,847 tuners' says you don't know how unsure you are",
        "carrying an 80% habit into an Optiver-style question, or Optiver's ×2 cap into a 90% interview range",
        "never checking the answer against something you know (per person, per km², per year)",
      ],
    },
  ],
  benchmarks: [
    "Optiver Intervals: 15 questions in 12 minutes, about 45 s each, a miss scores 0 (tradermath's format; other candidate reports give 15 or 18 at 60 s each). Optiver publishes no pass mark; on this site's simulator a strong score is 55% of the maximum, 8.25 points of 15.",
    "pacing: a number on the screen within 30 s on every question, and the exact-able ones (products, small dice probabilities, counts, short compounding) typed with intervals tighter than ×1.05.",
    "hit rate on the simulator: roughly 85–95% overall (the best widths in tactic 2 hit 92–99% when you are within 2–10%). 100% test after test means you are too wide; under 75% means too tight or sloppy arithmetic.",
    "Maven confidence interval: one question, 2 minutes, an 80% range with your reasoning. tradermath scores whether it holds the answer and how tight it is; in its Central Park sample (reference about 3,000) a lopsided 2,500 to 15,000 held the answer and was rated in the ballpark.",
    "Five Rings: 17 typed questions, each on its own 60 s clock with no going back (2025–26 reports; 19 before that), so time cannot be banked: have a number saved by about 45 s on every one. tradermath's practice version accepts answers within one unit of the stated precision and takes nothing off for a wrong one; Five Rings confirms neither.",
    "Da Vinci Career Match (a campus test, reported mostly in India): 18 multiple-choice questions in 12 minutes (40 s each), no going back, many answers given as buckets (one prep source). pick the bucket in 30 s.",
    "interview Fermi: a spoken chain and a number inside 60 seconds (DRW is reported to time these), within ×2 to ×3 of the reference value.",
    "calibration: on 20 trivia questions with 90% ranges, catch about 18; 15 or fewer means your ranges are too narrow.",
  ],
  routine: [
    "week 1, 15 min a day: 5 minutes of flashcards on the anchor sheet (logs, roots, (5/6)^n, rule of 72, e^x, normal tails, the facts list), then one 8-minute focus drill on estimating a calculation. say the exact route out loud before you type.",
    "week 2, 20 min a day: alternate focus drills on probabilities and on compounding. for every miss write which pile it is in: method, arithmetic or width.",
    "week 3, 25 min a day: one full Optiver Intervals simulator (12 minutes), then review hit rate, average credit and whether your widths match the table in tactic 2. add 3 spoken Fermi questions on a 60-second timer, each ending in an 80% range.",
    "week 4, 30 min a day: two simulators back to back; twice in the week, a calibration set of 10 trivia questions with 90% ranges. the day before the real test, one simulator only, then stop.",
    "interview season: 10 Fermi questions a week with a partner who picks the topics and scores both the number and the range.",
  ],
  resources: [
    { label: "tradermath: Optiver practice (Intervals and the rest of the online assessment)", url: "https://www.tradermath.org/practice/firms/optiver" },
    { label: "Estimathon rules (Jane Street's team estimation contest; good group practice)", url: "https://estimathon.com/how-to-play" },
    { label: "Calibrate Your Judgment (Clearer Thinking): free calibration practice", url: "https://programs.clearerthinking.org/calibrate_your_judgment.html" },
    { label: "Sanjoy Mahajan, Street-Fighting Mathematics (free on MIT OpenCourseWare)", url: "https://ocw.mit.edu/courses/18-098-street-fighting-mathematics-january-iap-2008/" },
    { label: "Weinstein and Adam, Guesstimation: a book of Fermi problems worked out", url: "https://press.princeton.edu/books/paperback/9780691129495/guesstimation" },
    { label: "Douglas Hubbard, How to Measure Anything: calibration and 90% ranges", url: "https://www.howtomeasureanything.com/" },
    { label: "Fermi problem (Wikipedia): why errors in a long product partly cancel", url: "https://en.wikipedia.org/wiki/Fermi_problem" },
    { label: "Timothy Falcon Crack, Heard on the Street: the classic quant interview question bank", url: "https://openlibrary.org/works/OL8824764W/Heard_on_the_Street" },
  ],
};

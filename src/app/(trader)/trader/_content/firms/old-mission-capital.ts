import type { FirmGuide } from "./types.ts";

export const oldMissionCapital: FirmGuide = {
  slug: "old-mission-capital",
  name: "Old Mission Capital",
  short: "OM",
  kind: "ETF and options market maker (prop)",
  hq: "Chicago",
  offices: ["Chicago", "New York", "London"],
  about:
    "Old Mission is a self-funded Chicago trading firm founded in 2008 by a former Susquehanna trader and a former Jane Street trader. Most of its trading is market making in ETFs, with a speciality in thinly traded, hard-to-value funds and ADRs, and it serves as an authorized participant for big fund issuers; options are a smaller line. It is small and flat, so senior people, sometimes a founder, interview you early.",
  roles: [
    "Quantitative Trader Micro-Internship (3 weeks in January, Chicago)",
    "Quantitative Trader Graduate Program (February and August starts)",
    "Quantitative Researcher",
    "Floor Trader (Cboe, Chicago)",
    "ETF Sales Trader (New York)",
    "C++ Software Engineer (summer intern and full time)",
  ],
  timeline:
    "The student trading way in is the January micro-internship. It posts around 1 October (2 October 2023, 1 October 2025, 1 October 2026), interviews run October to December, and the program runs about three weeks in early January (4-22 January 2027) for students graduating about 1.5 years later. The 2027 graduate program (August start) posted around July 2026, and February starts also exist. There is no summer quant-trader internship; the summer internship is engineering only. TraderMath puts application to decision at about 18 days, sometimes under a week; other guides say anywhere from 2 weeks to 2 months, rolling.",
  process: [
    {
      stage: "Application",
      what: "Online application, plus autumn recruiting at US career fairs. There is a real resume screen: some report rejection before any test.",
      format:
        "Micro-internship: $2,500 a week, housing plus breakfast and lunch; asks for a quantitative degree in progress and some probability, statistics and Python. Graduate quant trader: $200k posted base in Chicago or New York plus bonus.",
      tips: [
        "Set a reminder for 1 October; cohorts are small and offers roll.",
        "First and second years: the micro-internship targets students about 1.5 years from graduating, so most apply in the fall of their third year.",
      ],
    },
    {
      stage: "HackerRank online assessment",
      what: "A tightly timed multiple-choice test on probability, counting, expected value and Bayes, with number sequences in some versions, getting harder as it goes, plus a short Python problem. Some cycles split it: a fast sequences-and-probability part, and only if you clear it, a deeper probability part with Python.",
      format: "About 35 multiple-choice questions in 25 minutes (about 43 s each) plus 1-2 short Python problems. Scoring and cutoff unpublished.",
      tips: [
        "Speed decides it more than depth: most items are manageable on their own, and what separates people is how many they get through.",
        "Engineers get something else: a HackerRank of about 30 multiple choice in 60 minutes plus 2 medium-hard problems (interns), or a long Codility test, then up to five 1-hour C++ interviews.",
      ],
    },
    {
      stage: "Recruiter call",
      what: "About 20 minutes on background, why trading, why Old Mission and logistics; it can include a quick probability or market question.",
      tips: ["The answer that stands out is a specific one about ETFs (pricing illiquid baskets, create and redeem), not a generic prop-firm answer."],
    },
    {
      stage: "Technical rounds",
      what: "One or two 45-60 minute calls with traders: one on probability and mental math, one on ETFs, options and market making, where the interviewer trades against your quotes.",
      format: "1-2 rounds of 45-60 minutes. A strong round can let you skip the next.",
    },
    {
      stage: "Onsite final (Chicago)",
      what: "Back-to-back interviews with traders and senior people (head of desk, a partner, sometimes the CEO): game EV, mental math, live market making with adverse selection and sizing, and a real fit conversation.",
      format: "About 2 hours in person in Chicago.",
      tips: ["Markets here are on open-ended real-world quantities, not just dice; practise giving a centre and an honest width from a Fermi estimate."],
    },
  ],
  tests: [
    {
      name: "Trading online assessment",
      official: "HackerRank trading assessment",
      drill: "old-mission-oa",
      when: "After the resume screen, before any call.",
      format:
        "About 35 multiple-choice questions in 25 minutes (about 43 s each), fixed order and getting harder, plus 1-2 short Python problems. Penalties, skip rules and calculator use are not published: assume no calculator, and read the instructions for a penalty before you start. Our simulator runs 12 sequences then 23 probability questions, 5 choices, in 25 minutes with skipped questions coming back; it has no Python problem.",
      covers: [
        "number and letter sequences",
        "dice and card probability",
        "counting",
        "expected value and waiting times",
        "conditional probability and Bayes",
        "coin pattern races and small Markov chains",
        "one short Python problem",
      ],
      samples: [
        {
          q: "Next term: 5, 40, 10, 36, 20, 32, ?",
          a: "40",
          how: "No single rule fits, so split odd and even positions: 5, 10, 20 doubles and 40, 36, 32 drops by 4. The next term is in an odd position, so 20 × 2.",
        },
        {
          q: "Roll three fair dice in a row. What is the chance each is strictly bigger than the one before?",
          a: "5/54 (about 9.3%)",
          how: "Each set of three different faces can be arranged in exactly one increasing order, so count sets: C(6,3) = 20 out of 216. 'Never decreasing' would be C(8,3) = 56 out of 216, a planted wrong option.",
        },
        {
          q: "Shuffle a deck. What is the chance the top two cards share a suit?",
          a: "4/17",
          how: "The first card can be anything; 12 of the other 51 match its suit. Options like 1/4 (with replacement) are traps.",
        },
        {
          q: "A bag holds five coins, one of them two-headed. You draw one blind and it lands heads four times running. How likely is it to be the two-headed coin?",
          a: "4/5",
          how: "Bayes: 0.2 / (0.2 + 0.8 × 1/16) = 0.2/0.25.",
        },
        {
          q: "Flip a fair coin until either TT or HT appears. Which comes first, and how likely is it?",
          a: "HT, with probability 3/4",
          how: "TT can only win if the first two flips are both tails. Once an H appears, the next T completes HT before any TT can form.",
        },
      ],
      traps: [
        "Counting ordered outcomes when the question is about sets (120 ordered rolls of three different faces versus 20 increasing ones)",
        "Strictly increasing versus never decreasing",
        "Near-miss options such as 1/13 or 1/4 on card questions",
        "Base-rate neglect on Bayes questions (answering the test's accuracy)",
        "A slow start: the questions get harder, so time spent early is taken from the hard end",
        "Interleaved sequences missed because you only looked at neighbouring differences",
      ],
      strategy: [
        "Pace: 43 s is the average, so take 20-25 s on the early easy items and bank the rest for the harder later ones.",
        "Sequences: fixed checklist (differences, ratios, second differences, odd/even split, squares, cubes, primes, factorials), and move on after about 20 s.",
        "Use the choices: eliminate by size, parity and last digit before solving fully.",
        "Probability defaults: complement, symmetry and 'count sets, not orders'; natural frequencies for Bayes; first-step equations for waiting times and races.",
        "Check the instructions for a penalty. If there is none, never leave an item blank; guess and move on.",
        "Python: write a plain correct function first (a running median with two heaps, a nested-list parser, an array count), test it by hand on duplicates and odd/even lengths, then go back to multiple choice if time remains.",
        "Know factorials up to 10!, squares up to 30², cubes up to 12³ and the primes under 100 on sight; spotting one saves most of an item's time.",
      ],
      target:
        "No cutoff is published; reviewers stress speed, and one who called the 25-minute clock tight did not pass. Attempt all 35, and on our simulator score 23+ of 35 three runs in a row before the 1 October posting.",
    },
  ],
  interviews: [
    {
      round: "Probability and mental math call",
      format: "45-60 minutes with a trader, answers out loud, with follow-ups.",
      topics: ["2-3 digit multiplication and fractions aloud", "dice and card probability", "expected value and Kelly", "statistics and confidence intervals", "Fermi estimates"],
      examples: [
        {
          q: "Roll a die and be paid its face. You may reroll up to twice, and you keep whatever you roll last. What is the game worth?",
          a: "14/3 ≈ 4.67. Work backward: with one reroll left the game is worth 4.25 (reroll 1-3), so on the first roll keep only a 5 or 6: (2/6)(5.5) + (4/6)(4.25).",
        },
        {
          q: "A bet pays 2 to 1 and you win it 40% of the time. What fraction of your bankroll do you bet?",
          a: "Kelly: p − q/b = 0.4 − 0.6/2 = 10%. Mention that many traders bet half Kelly to cut variance.",
        },
        {
          q: "Two dice: given the larger is 4, what is the chance the sum is odd?",
          a: "4/7: seven outcomes have a maximum of 4, and four of them (4-1, 1-4, 4-3, 3-4) have an odd sum.",
        },
      ],
    },
    {
      round: "ETF, options and market-making call",
      format: "45-60 minutes; the interviewer trades against your quotes.",
      topics: ["ETF fair value from the basket", "create and redeem arbitrage", "basis risk", "put-call parity", "Greeks for a view", "live two-way markets"],
      examples: [
        {
          q: "An ETF share holds 0.4 of stock A at $50, 0.2 of stock B at $120 and $3 of cash. Where is fair, and what do you do if it trades at 47.50?",
          a: "20 + 24 + 3 = 47. At 47.50, sell the ETF, buy the basket and deliver it to create units, if the fees are under 0.50.",
        },
        {
          q: "Stock at 50, zero rates and no dividends; the 50-strike call is 3.50 and the put 2.50. Arbitrage?",
          a: "Parity says call minus put should be 0 here, but it is 1. Sell the call, buy the put, buy the stock: you lock in 1.",
        },
        {
          q: "You bought the ETF and sold its basket against it. What risk is left?",
          a: "Basis and tracking risk: underlying markets that are closed or stale, the cash component, fees, and halts in a constituent. It is mostly hedged, not perfectly.",
        },
      ],
    },
    {
      round: "Onsite final with senior traders",
      format: "About 2 hours in Chicago; more market making, set-piece puzzles and fit.",
      topics: ["markets on open-ended quantities", "adverse selection and sizing", "classic puzzles", "why Old Mission, why ETFs, why a small firm"],
      examples: [
        {
          q: "Quote a market on how many Olympic golds the US has won in its history. The interviewer buys from you twice. Now what?",
          a: "Give a Fermi centre and a width that reflects real uncertainty; after two lifts move your mid up and skew your quotes, since the buyer may know more and you are now short.",
        },
        {
          q: "Five pirates split 100 coins by seniority; a plan passes with at least half the votes. What does the most senior propose?",
          a: "Work backward from two pirates. With five, the leader keeps 98 and pays 1 coin each to the third and fifth most senior, the two who would receive nothing if the leader were thrown out and four remained.",
        },
        {
          q: "A knight walks randomly on a chessboard from a corner. Expected moves to return?",
          a: "168: the walk's long-run share of time at a square is its degree over the total degree (336), and a corner has degree 2.",
        },
      ],
    },
  ],
  screensFor: [
    "Pace on the online test, where volume decides who passes",
    "Probability, counting, EV and Bayes done in about 40 seconds apiece",
    "How ETFs really work: price against NAV, premiums and discounts, creating and redeeming units, valuing a thin basket",
    "Put-call parity and the basic Greeks used to make trading decisions, not recited",
    "Disciplined quoting: a reasoned mid, a width that matches your uncertainty, and a move after every fill",
    "Reasoning out loud clearly, and fit with a small, flat firm",
  ],
  plan: [
    "Set a reminder for about 1 October; the micro-internship posts then and fills on a rolling basis.",
    "Arithmetic: the focus drills focus-math.mul, focus-math.frac and focus-math.big to 85% so pace is never the bottleneck (/trader/learn/math).",
    "Sequences: /trader/learn/seq, then focus-seq.inter, focus-seq.alt, focus-seq.rec and focus-seq.poly to 85% at under 20 s an item.",
    "Probability volume: /trader/learn/prob, then focus-prob.comb, focus-prob.count, focus-prob.cond, focus-prob.geom and focus-prob.markov to 85%; Zhou's A Practical Guide to Quantitative Finance Interviews, chapters 2 and 4.",
    "Run the old-mission-oa simulator until you score 23+ of 35 three times in a row; review every miss and write its one-line shortcut.",
    "Python, timed: a running median with two heaps, parsing a nested list from a string, and a simple array count, each under 20 minutes and tested by hand.",
    "ETFs: compute fair value from a basket with cash and FX, explain create and redeem, and why an ETF of closed or illiquid stocks trades at a premium or discount; ADR value is ratio × local price × FX. Drill focus-arb.bundle (bundles against their parts) and read /trader/learn/arb.",
    "Options: parity arbitrage, call and put spreads, straddles for a vol view, and delta, gamma and vega in plain words.",
    "Market making: /trader/learn/mm, then the market games mm-dice, mm-cards and mm-mixed (which makes you read whether the other side is informed) to 70%; then Fermi-quantity markets with a partner, three times a week, keeping a position and P&L ledger.",
    "Set pieces: the pirate game, Markov chain return times, geometric probability on circles and spheres.",
    "Behavioural: a specific why Old Mission, why ETFs and why a small firm.",
  ],
  disagreements: [
    "Number of stages: EverythingQuant says 3 (test, recruiter call, desk interviews), QuantVault 4, and Extern 6 including the resume screen and a 2-hour Chicago onsite. They fit together as test, short call, 1-2 technical calls, then onsite, with the round count varying by cycle.",
    "One test or two: TraderMath describes a speed-gated sequences part that unlocks a 35-question probability part with Python; recent Glassdoor, QuantVault and EverythingQuant reports describe one sitting of about 35 probability questions (sometimes with sequences) plus coding. Prepare for both; the content is the same.",
    "Test size: Glassdoor and QuantVault agree on about 35 questions in 25 minutes plus coding. Extern's 30 questions in 60 minutes with 2 coding problems matches the engineering test. Trust 35 in 25 for traders.",
    "Market-making games: an older QuantVault summary found no set game, but 2025-26 candidates describe interviewers trading against their live quotes. Be ready to quote.",
    "Internship: aggregators talk about an 'Old Mission internship' generically, but postings show the only student trading program is the January micro-internship; the summer internship is engineering.",
    "Offices: guides list Chicago, New York and London; a 2023 listing adds Singapore and recent feeds show Hong Kong roles. Check current postings.",
  ],
  sources: [
    { label: "TraderMath: Old Mission practice page", url: "https://www.tradermath.org/practice/firms/old-mission-capital" },
    { label: "TraderMath: Old Mission interview guide", url: "https://www.tradermath.org/articles/old-mission-capital-interview-guide" },
    { label: "TraderMath: brainteasers tagged Old Mission", url: "https://www.tradermath.org/brainteasers?firm=Old%20Mission%20Capital" },
    { label: "TraderMath: ascending quadruple", url: "https://www.tradermath.org/brainteasers/ascending-quadruple" },
    { label: "TraderMath: drawing a pair", url: "https://www.tradermath.org/brainteasers/drawing-a-pair" },
    { label: "TraderMath: mastering sequence problems", url: "https://www.tradermath.org/articles/mastering-sequence-problems-trading-interviews" },
    { label: "Old Mission: careers", url: "https://www.oldmissioncapital.com/careers" },
    { label: "Old Mission: working at Old Mission", url: "https://www.oldmissioncapital.com/working-at-old-mission/" },
    { label: "OpenQuant: January 2026 micro-internship posting", url: "https://openquant.co/job/microinternship-quant-trader-january-2026-old-mission-capital/2977" },
    { label: "Simplify: micro-internship posting", url: "https://simplify.jobs/p/7048d009-c8ba-491d-b7f9-b07bccd7aa14/Micro-Internship" },
    { label: "QuantVault: Old Mission interview process", url: "https://quantvault.org/old-mission-interview-process.html" },
    { label: "QuantVault: Old Mission interview guide", url: "https://quantvault.org/old-mission-interview-guide.html" },
    { label: "QuantVault: Old Mission interview questions", url: "https://quantvault.org/old-mission-interview-questions.html" },
    { label: "EverythingQuant: Old Mission guide", url: "https://everythingquant.com/guides/old-mission-capital/" },
    { label: "Extern: Old Mission internship guide", url: "https://www.extern.com/post/old-mission-internship-guide" },
    { label: "Quantt: Old Mission guide", url: "https://www.quantt.co.uk/resources/old-mission-capital-guide" },
    { label: "1point3acres: Old Mission phone screen", url: "https://www.1point3acres.com/interview/thread/1142896" },
    { label: "Glassdoor: Old Mission review (OA)", url: "https://www.glassdoor.com/Interview/Old-Mission-Interview-E484782-RVW42796387.htm" },
    { label: "Wall Street Oasis: Old Mission interviews", url: "https://www.wallstreetoasis.com/company/old-mission-capital/interview" },
  ],
  checked: "2026-12",
};

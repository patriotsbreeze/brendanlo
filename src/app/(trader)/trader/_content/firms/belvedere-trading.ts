import type { FirmGuide } from "./types.ts";

export const belvedereTrading: FirmGuide = {
  slug: "belvedere-trading",
  name: "Belvedere Trading",
  short: "BT",
  kind: "Options market maker (prop)",
  hq: "Chicago",
  offices: ["Chicago", "Boulder", "New York", "Singapore"],
  about:
    "Belvedere started in 2002 as an S&P 500 index options market maker in the Chicago pit and now makes markets in equity index, commodity, interest-rate and ETF options, on its own in-house software. It has roughly 300 people. Every new trader goes through its internal training program, so you do not need to know options to apply, but you do need fast probability and clean code.",
  roles: [
    "Quantitative Trading Intern (10 weeks, Chicago)",
    "Winter Quarter Quantitative Trading Intern (January-March, Chicago)",
    "Quantitative Trader (entry level)",
    "Software Engineer (intern and entry level)",
    "Quantitative Researcher (master's or PhD)",
  ],
  timeline:
    "Next-summer postings go live in early August (Summer 2027 roles went up 4 August 2026). First rounds start in late August, Super Days run mostly in September, and decisions come within a few weeks; most candidates report 1-3 weeks end to end. Review is rolling. A Winter Quarter internship (4 January to 12 March 2027) recruits on its own track and cannot be swapped for summer. Full-time return offers go only to interns who intern the summer before their final year.",
  process: [
    {
      stage: "Application",
      what: "Apply to exactly one track (trader, engineer or researcher); role, office and dates are fixed once an offer is made. Belvedere says it does not screen on school, major or GPA.",
      format:
        "Summer 2027 trading intern: 10 weeks in Chicago at $140k annualised (about $26.9k for the summer). Entry-level trader base $140k plus bonus. 2027 trader postings ask for some C++, C# or Python and 'AI fluency'; the SIE and Series 57 licences are required, with study materials provided.",
      tips: [
        "Apply in the first days of August; review is rolling.",
        "Choose summer or winter on purpose: the winter cohort cannot be deferred to summer.",
      ],
    },
    {
      stage: "Technical challenge (online assessment)",
      what: "A timed at-home test on Belvedere's own platform. Traders get probability, statistics and logic, then (in almost every candidate report) a short coding section. Developers get a coding challenge built around order books and trade aggregation.",
      format:
        "About 60-90 minutes. Reports: ~20 multiple-choice questions in 60 minutes, sometimes plus 1 coding problem; or ~13 math questions plus 2 coding problems; or 90 minutes of math then code. The 2026-27 cycle may add an AI-assisted data problem in a Jupyter notebook.",
      tips: [
        "Keep a copy of your code and your reasoning: the first round may ask you to change a parameter and adapt it.",
        "Engineers: build a limit order book (add, cancel, match by price-time priority) and a trade aggregator (VWAP and OHLC per window) from scratch until each takes 30 minutes.",
      ],
    },
    {
      stage: "Virtual first round",
      what: "A video call with a trader, developer or researcher, roughly half technical and half behavioural: mental math out loud, probability and EV, estimation, some market-making questions, sometimes a walk-through of your OA code or a small Python task on a game's data file.",
      format: "About 45 minutes on video; starts in late August. Some older cycles began with a short HR call.",
      tips: ["Reread your OA solution the night before and think through what changes if an input or constraint changes."],
    },
    {
      stage: "Final round (Super Day)",
      what: "Half a day: one-on-ones with traders and engineers (a product analyst in some cases), a market-making game played against the other candidates, and lunch with the team. In one version the game was pricing an option on a die roll. Expect harder probability, options basics and plenty of fit questions.",
      format: "Techinterview.org counts 4-5 interviews in a row and 1-2 timed trading exercises. Chicago in person, or Zoom, depending on the team. Mostly held in September, with a decision a few weeks later.",
      tips: [
        "Options intuition (Greeks, skew and smile, term structure) shows up in later rounds even though they will train you.",
        "In the group game, narrate your reasoning: they grade how you price and manage risk, not only your P&L.",
      ],
    },
  ],
  tests: [
    {
      name: "Quantitative trader assessment",
      official: "Belvedere technical challenge (in-house platform)",
      when: "Emailed after the resume screen, in August-September; done at home.",
      format:
        "Shape varies by cycle and track: about 20 multiple-choice probability and statistics questions in 60 minutes, sometimes plus 1 coding problem; or about 13 math questions plus 2 coding problems; or 90 minutes split math then code. No negative marking reported; calculator rules not reported. There is no simulator for it here: use the probability focus drills and market games in the plan.",
      covers: [
        "counting and conditional probability",
        "Bayes",
        "expected value and optimal stopping",
        "statistics: means, variance, regression basics",
        "options and volatility concepts",
        "quick arithmetic",
        "Python: parsing, simulation, streaming aggregates",
        "SQL joins (some versions)",
      ],
      samples: [
        {
          q: "Roll four fair dice. What is the chance at least two of them show the same face?",
          a: "13/18 (about 0.72)",
          how: "Go through the complement. All four different is 6 × 5 × 4 × 3 = 360 of the 6⁴ = 1296 ordered rolls, or 5/18, so the answer is 1 − 5/18. Counting the matching cases directly means juggling pairs, triples and two pairs.",
        },
        {
          q: "A contract pays whatever a die roll exceeds 4 by, and nothing otherwise. What is it worth?",
          a: "0.5",
          how: "It is a call struck at 4 on a die: 5 and 6 pay 1 and 2, so (1 + 2)/6 = 0.5. Plugging in the average roll (3.5) would say it is worthless; the payoff is convex, so the average of the payoffs beats the payoff of the average.",
        },
        {
          q: "Jar A has 4 red and 1 white ball, jar B has 1 red and 4 white. You pick a jar at random and draw a red, then put it back. What is a contract paying $100 if the next draw from the same jar is red worth?",
          a: "$68",
          how: "P(A | red) = 0.4/(0.4 + 0.1) = 0.8. Then P(next red) = 0.8 × 0.8 + 0.2 × 0.2 = 0.68.",
        },
        {
          q: "Pay $10 to roll a die and receive 4 times the face in dollars. You may reroll once and must keep the reroll. What is your expected profit?",
          a: "$7",
          how: "A reroll is worth 4 × 3.5 = 14, so keep 4-6 (16, 20, 24) and reroll 1-3. Expected payout 0.5 × 20 + 0.5 × 14 = 17, minus the $10.",
        },
        {
          q: "A backtest shows 60 trades: 36 made $5 and 24 lost $6, and costs are $0.70 a trade. Is the strategy profitable?",
          a: "No: it loses $0.10 a trade",
          how: "Gross mean (180 − 144)/60 = 0.60, minus 0.70. Even before costs the edge is under one standard error from zero (the per-trade SD is about 5.4, so 5.4/√60 ≈ 0.70).",
        },
      ],
      traps: [
        "The test switches from probability to coding partway through; candidates run out of time for the code",
        "Loosely worded multiple choice (flagged in a 2025 report): settle ordered versus unordered and with versus without replacement before computing",
        "Raw string parsing in the coding part (empty input, repeated values, stray spaces), which reports call the hardest piece",
        "Self-joins that count each pair twice or keep people who have left",
        "Trusting numbers an AI assistant produces in the notebook task",
      ],
      strategy: [
        "Split the clock before you start. In a 60-minute version with about 20 questions and one problem, give the multiple choice about 35 minutes (under 2 minutes each) and keep 20+ minutes for the code; in a 90-minute version, roughly half and half.",
        "Use the fastest route on each probability item: complements and symmetry for counting, natural frequencies (per 100 or per 1,000) for Bayes, and 'a reroll is worth X, so keep anything above X' for stopping games.",
        "Treat options items as expected payoffs: a call on a die is the average of its payoffs; know intrinsic versus time value, parity and why a call spread is worth between 0 and the strike gap.",
        "For the code, write the plain correct version first and test it by hand on empty input, duplicates and ties before optimising; a fast wrong answer scores nothing.",
        "No penalty has been reported, so do not leave multiple choice blank; confirm in the instructions first.",
        "If a notebook or AI task appears, check every number the assistant gives you with an independent quick calculation (row counts, a sum, one hand-worked row).",
      ],
      target:
        "No cutoff is published. Reviewers say it starts easy, gets hard and is the main filter. Aim to finish all the multiple choice with time to spare and get the code fully right.",
    },
  ],
  interviews: [
    {
      round: "First round (video, ~45 min)",
      format: "One interviewer; technical discussion plus behavioural questions.",
      topics: ["mental math out loud", "Bayes and expected value", "your OA code with a changed parameter", "a small Python data task", "why trading, why Belvedere"],
      examples: [
        { q: "What is 17 × 19?", a: "323: it is 18² − 1 = 324 − 1." },
        { q: "What is 35 cubed?", a: "42,875: 35² = 1,225, and 1,225 × 35 is half of 1,225 × 70 = 85,750." },
        {
          q: "2% of people carry a condition, and a test is right 90% of the time whether or not you have it. You test positive. How likely is it you have it?",
          a: "About 15.5%: per 1,000 people, 18 true positives against 98 false ones, and 18/116 ≈ 0.155.",
        },
        {
          q: "The book shows 100 shares bid at 25.20 and 400 offered at 25.30. Where is the size-weighted fair price?",
          a: "Weight each price by the size on the other side: (25.20 × 400 + 25.30 × 100)/500 = 25.22. The heavy offer pulls value toward the bid.",
        },
      ],
    },
    {
      round: "Super Day: group trading game",
      format: "A market-making game against other candidates; you explain your reasoning as you go.",
      topics: ["two-way markets and edge", "pricing an option on a die-roll game", "position management", "composure in a live setting"],
      examples: [
        {
          q: "Make a market on a contract paying the amount a die roll exceeds 2 by.",
          a: "It pays 1, 2, 3 or 4 on rolls of 3 to 6, so fair is 10/6 ≈ 1.67. Quote around it, say 1.45 @ 1.90, and shift both sides away from whichever side keeps getting traded.",
        },
        {
          q: "You are making a market on the total of two dice when one of them is turned over and shows a 5. Where do you quote now?",
          a: "Before: centred on 7, wide enough for an SD of about 2.4. After the 5: fair is 5 + 3.5 = 8.5 and the SD drops to about 1.7, so recentre on 8.5 and tighten.",
        },
      ],
    },
    {
      round: "Super Day: one-on-ones",
      format: "Several back-to-back interviews with traders and engineers, sometimes a product analyst.",
      topics: ["harder probability and brainteasers", "option payoffs, parity, vertical spreads", "skew and term structure", "teamwork and self-assessment"],
      examples: [
        {
          q: "A chessboard loses its a1 and h8 squares. Can the other 62 squares be covered exactly by 31 two-square dominoes?",
          a: "No. a1 and h8 are the same colour, so 32 squares of one colour and 30 of the other remain, while every domino covers one of each.",
        },
        {
          q: "What is the most a long call spread can pay at expiry, and why?",
          a: "The gap between the strikes. You own the lower-strike call and are short the higher one, so above the higher strike every extra dollar on one leg is given back on the other.",
        },
        {
          q: "Why don't all the options on one index trade at the same implied vol?",
          a: "Black-Scholes uses one constant vol for every strike and expiry. Real markets charge extra for downside puts (crash risk, fat tails), which is the skew, and price each expiry's vol differently, which is the term structure.",
        },
      ],
    },
  ],
  screensFor: [
    "Arithmetic and probability that come out fast and out loud",
    "Python and SQL that are right the first time",
    "Disciplined pricing and position management in a group game, explained as you go",
    "Curiosity about options over memorised vocabulary",
    "Teamwork and fit in a small, low-turnover firm",
    "Using AI tools while checking what they produce",
  ],
  plan: [
    "Arithmetic: the focus drills focus-math.mul, focus-math.sq and focus-math.big to 85%; know squares and cubes to 30 and say answers aloud (/trader/learn/math).",
    "Probability, timed: /trader/learn/prob, then focus-prob.count, focus-prob.comb, focus-prob.cond, focus-prob.ev and focus-prob.geom, each to 85%.",
    "For a test-shaped run, take the mako-codility simulator (mostly-probability multiple choice at about a minute each); it is the nearest shape on this site to Belvedere's multiple choice. Then give yourself 20 minutes for a Python task straight after.",
    "Python: a running VWAP over trades with sequence numbers (skip duplicates), reconciling two datasets, parsing messy input strings, and a short simulation, each in under 20 minutes.",
    "SQL: 10-15 problems on self-joins, multi-table joins, GROUP BY reports and NULL handling.",
    "Jupyter and pandas: clean a trade blotter, compute P&L by symbol and positions over time with an AI assistant, and check every line it writes.",
    "Market making: /trader/learn/mm, then the market games mm-dice, mm-cards and mm-mixed to 70%; then play aloud with friends, quoting options on die rolls and moving after fills.",
    "Options basics before the Super Day: payoff diagrams, put-call parity, vertical spreads and replication, how vol moves option values, skew and term structure (Natenberg or Hull's introductory chapters).",
    "Brainteasers: Zhou's A Practical Guide to Quantitative Finance Interviews, chapter 2, and chapter 4 for probability.",
    "Behavioural: why trading, why Belvedere, a teamwork story, a strength and a weakness you can back with examples.",
  ],
  disagreements: [
    "OA length and shape: Glassdoor (September 2024) says about 90 minutes, math then code; 1point3acres says 60 minutes with about 20 multiple choice, sometimes plus a coding problem; EverythingQuant says about 13 math questions and 2 coding problems; TraderMath says about an hour. These look like versions of one two-part test that change by cycle and track. Expect 60-90 minutes with a math block and a short coding block.",
    "What the OA covers: Belvedere's page says only 'probability and logic', but nearly every candidate report includes coding. Trust the candidates and prepare light Python.",
    "Final location: QuantVault and older Glassdoor reviews put the Super Day in the Chicago office, while Belvedere's own page and techinterview.org say it can be in person or virtual by team. Plan on Chicago and check with your recruiter.",
    "Difficulty: some call the trading game simple if your mental math is solid, while a 2024 reviewer called the OA's probability and statistics very hard. The OA is the main filter; the game rewards composure and arithmetic more than theory.",
    "Offices: the 2026 intern posting allowed Chicago or Boulder; 2027 trading postings appear to be Chicago only. Trust the newer postings.",
  ],
  sources: [
    { label: "TraderMath: Belvedere practice page", url: "https://www.tradermath.org/practice/firms/belvedere-trading" },
    { label: "TraderMath: Belvedere interview guide", url: "https://www.tradermath.org/articles/belvedere-trading-interview-guide" },
    { label: "TraderMath: brainteasers tagged Belvedere", url: "https://www.tradermath.org/brainteasers?firm=Belvedere%20Trading" },
    { label: "TraderMath: cover a chessboard", url: "https://www.tradermath.org/brainteasers/cover-a-chessboard" },
    { label: "TraderMath: coding problems tagged Belvedere", url: "https://www.tradermath.org/coding?firms=Belvedere%20Trading" },
    { label: "TraderMath: SQL employee pairs", url: "https://www.tradermath.org/coding/problems/sql-employee-pairs" },
    { label: "Belvedere: internships and new graduates", url: "https://www.belvederetrading.com/new-graduates-campus-recruiting" },
    { label: "Built In: Quantitative Trading Intern Summer 2026 posting", url: "https://builtin.com/job/quantitative-trading-intern-summer-2026/6846799" },
    { label: "Extern: Belvedere internship guide", url: "https://www.extern.com/post/belvedere-trading-internship-guide" },
    { label: "EverythingQuant: Belvedere guide", url: "https://everythingquant.com/guides/belvedere-trading/" },
    { label: "QuantVault: Belvedere interview guide", url: "https://quantvault.org/belvedere-trading-interview-guide.html" },
    { label: "QuantVault: Belvedere interview process", url: "https://quantvault.org/belvedere-trading-interview-process.html" },
    { label: "QuantVault: Belvedere probability and EV", url: "https://quantvault.org/belvedere-trading-probability-ev-interview.html" },
    { label: "techinterview.org: Belvedere interview guide", url: "https://www.techinterview.org/companies/belvedere-trading-interview-guide/?format=md" },
    { label: "1point3acres: Belvedere OA report", url: "https://www.1point3acres.com/interview/thread/1101580" },
    { label: "1point3acres: another Belvedere OA report", url: "https://www.1point3acres.com/interview/thread/1150448" },
    { label: "Glassdoor: Belvedere review (OA, 2024)", url: "https://www.glassdoor.com/Interview/Belvedere-Trading-Interview-E250716-RVW91887340.htm" },
    { label: "Glassdoor: Belvedere review (first round, 2025)", url: "https://www.glassdoor.com/Interview/Belvedere-Trading-Interview-E250716-RVW99614528.htm" },
    { label: "Glassdoor: Belvedere review (Super Day)", url: "https://www.glassdoor.com/Interview/Belvedere-Trading-Interview-E250716-RVW98133180.htm" },
  ],
  checked: "2026-12",
};

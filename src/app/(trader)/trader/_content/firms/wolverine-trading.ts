import type { FirmGuide } from "./types.ts";

export const wolverineTrading: FirmGuide = {
  slug: "wolverine-trading",
  name: "Wolverine Trading",
  short: "WT",
  kind: "Options market maker (prop)",
  hq: "Chicago (the Loop)",
  offices: ["Chicago", "New York"],
  about:
    "Wolverine has been an options market maker since 1994 and quotes on most US options exchanges, on the floor and electronically; the wider group adds a brokerage, an asset manager and its own data centre. Its engineers write C++. Interns are taught options in house (an options course and a mock-trading class), so it hires for code, data skills and clear reasoning, not for what you already know about trading.",
  roles: [
    "Trading Intern",
    "Quantitative Trading Analyst (entry level)",
    "Junior Trader",
    "Proprietary Trading Intern (New York)",
    "Quantitative Researcher (intern and full time)",
    "Data Science Intern",
    "C++ Software Engineer (intern and new grad)",
  ],
  timeline:
    "Later and more rolling than the biggest firms. Summer internships are expected to post around August-September (a projection from past cycles), with most offers before December, though intern postings have appeared as late as February. New-grad C++ roles posted late October to mid-November; the Quantitative Trading Analyst role is reposted through the year. When nothing is open the careers site only offers 'register your interest' (the case in December 2026). The process takes about 15 days on average and about 21 for quant trader roles, with an offer 1-2 weeks after the Chicago onsite.",
  process: [
    {
      stage: "Application",
      what: "Apply on careers.wolve.com. The Quantitative Trading Analyst role wants a bachelor's in statistics, economics, math, CS or similar plus programming experience; internships want juniors or seniors in quantitative fields.",
      format: "Quantitative Trading Analyst (Chicago): $100k-150k base plus bonus. Internships about 10-12 weeks in summer.",
      tips: ["Most roles are in Chicago; the proprietary trading intern seat is in New York."],
    },
    {
      stage: "Technical online assessment",
      what: "An emailed, timed test that depends on the role. Traders and quant analysts get some mix of Python, SQL, Excel formulas and probability multiple choice; some got a coding task on monitoring pairs of stocks instead. Engineers get one stateful C++ class on Coderbyte graded by hidden tests.",
      format: "Junior Trader: three separately timed sets (SQL, Python, Excel). Quant Trading Analyst: one Python problem plus probability multiple choice. TraderMath counts about 5 items in all. The timer cannot be paused. TraderMath reports no mental-math speed test; Extern says trading candidates get one.",
      tips: [
        "Many candidates hear nothing after the test; follow up politely after a week or two.",
        "Engineers: write your own edge-case tests (first update, duplicates, a value exactly at the threshold, a big random input) in main() before submitting, and type everything yourself; tab focus and pasting are tracked.",
      ],
    },
    {
      stage: "Data take-home (some candidates)",
      what: "Three CSV files (exchange market data, the firm's own trades, and a product-id to ticker map) to join in pandas, then report the firm's market share and order imbalance. Sometimes asked as an online SQL or pandas question instead.",
      tips: ["The trap is the joins: check the row count after every merge so a duplicate key cannot silently inflate the market share."],
    },
    {
      stage: "Recruiter screen",
      what: "A 15-20 minute call on background, motivation and why Wolverine. It sometimes comes before the test. Some candidates are also sent a personality ranking with no pass mark.",
      tips: ["Engineers may be asked to rate their C++ from 1 to 10; pick a number you can defend."],
    },
    {
      stage: "Technical and trader interviews",
      what: "One to three video rounds of 30-60 minutes. For traders they lean on options: how rates, vol and time move prices, the Greeks across moneyness, pricing a spread from leg quotes, plus probability, EV and your resume. Quant research candidates go back over their test answers.",
      format: "Usually 1-2 rounds of 30-60 minutes; one 2026 candidate had three, including the head of trading.",
    },
    {
      stage: "Behavioural round",
      what: "Teamwork, communication, taking feedback, why trading and why Wolverine.",
      format: "45-60 minutes.",
    },
    {
      stage: "Onsite final (Chicago)",
      what: "A half day at the Chicago office with senior traders and possible teammates; for traders it is mostly behavioural per TraderMath, though one guide mentions market-making simulations. Engineers may get a virtual superday of 2 coding interviews (interns: 1 behavioural and 2 technical, object-oriented design and a medium algorithm).",
      format: "Half day. Offer usually 1-2 weeks later.",
    },
  ],
  tests: [
    {
      name: "Trader and analyst technical assessment",
      official: "Wolverine technical assessment",
      when: "Emailed after you apply, sometimes after the recruiter call.",
      format:
        "Varies by role: three separately timed sets of SQL, Python and Excel (Junior Trader), or one Python problem plus harder probability multiple choice (Quant Trading Analyst). TraderMath counts about 5 items in all; no time limits or scoring are published, the timer cannot be paused, and code is typed, Excel answers are typed formulas, probability is multiple choice. No simulator here: the plan links the probability focus drills.",
      covers: [
        "Python data tasks: VWAP, parsing, best run of days",
        "SQL: GROUP BY, window functions, ranking",
        "Excel: SUMIFS, INDEX/MATCH, XLOOKUP",
        "EV of dice and stopping games",
        "options pricing basics (some versions)",
      ],
      samples: [
        {
          q: "Roll a 12-sided die. You may keep it, or roll a 20-sided die once and keep that instead. Best strategy and expected payout?",
          a: "Keep 11 or 12, otherwise switch; EV = 32/3 ≈ 10.67",
          how: "The d20 is worth 10.5, so keep only results above 10.5. EV = (10/12)(10.5) + (11 + 12)/12 = 8.75 + 1.92.",
        },
        {
          q: "What is the largest sum of P&L over consecutive days in 2, −4, 3, −1, 4, −7, 5? And in −3, −1, −2, where every day lost money?",
          a: "6 (days 3-5); −1 for the all-negative list",
          how: "Kadane in one pass: best-ending-here = max(x, previous + x), and a running best. Start both at the first element, not 0, or the all-negative case wrongly returns 0.",
        },
        {
          q: "Trades: 100 at 10.00, 300 at 10.20, 100 at 10.10. What is the VWAP, and the VWAP of the last two trades?",
          a: "10.14; 10.175",
          how: "Sum of price × size over total size: 5070/500 and 4070/400. The plain average of prices (10.10) is the trap. For a rolling window keep running sums and subtract what leaves.",
        },
        {
          q: "SQL: a trades table has day, symbol and qty columns. List each day's highest-volume symbol.",
          a: "Total by day and symbol, rank within each day, keep the top rank",
          how: "WITH v AS (SELECT day, symbol, SUM(qty) AS vol FROM trades GROUP BY day, symbol) SELECT day, symbol FROM (SELECT v.*, RANK() OVER (PARTITION BY day ORDER BY vol DESC) AS rk FROM v) x WHERE rk = 1. RANK returns every symbol tied for first; ROW_NUMBER would keep just one.",
        },
        {
          q: "Excel: tickers are in column A, dates in B and sizes in C. Total the size of MSFT trades dated before the date in H2.",
          a: "=SUMIFS(C:C, A:A, \"MSFT\", B:B, \"<\"&H2)",
          how: "In SUMIFS the range being summed comes first (in SUMIF it comes last). A criterion with an operator is text, so join the operator to the cell with &; writing \"<H2\" would compare against the letters H2.",
        },
      ],
      traps: [
        "Kadane started at 0, which is wrong when every day is negative",
        "A merge on a non-unique key that multiplies rows and overstates market share",
        "Ranking queries that mishandle ties or NULL volumes",
        "VWAP divided by the number of trades, or a window one trade too long",
        "Preparing only mental math and arriving cold on SQL and Excel",
        "Tabbing away or pausing: the clock keeps running",
      ],
      strategy: [
        "Read the invite closely to see which version you have (which languages, how many timed sets) and prepare exactly those; do not start the timer until you are ready.",
        "Be able to write GROUP BY plus window-function queries and SUMIFS or INDEX/MATCH from memory, without autocomplete; that is where unprepared candidates lose the most.",
        "Before writing any code, list the edge cases (empty input, all negative, ties, zero volume, duplicates) and handle each.",
        "Do the probability multiple choice with EV and backward induction: 'switching is worth X, keep anything above X'. These are the fastest points.",
        "In any join, check the row count before and after; if it grew, a key is duplicated.",
        "Passing the visible tests is not the bar. Hidden tests decide it, so test your own boundary cases before submitting.",
      ],
      target:
        "No cutoff is published, and silence after the test is common. Speed is not what fails people here; aim to have every item fully correct, edge cases included.",
    },
  ],
  interviews: [
    {
      round: "Trader interviews (first and second)",
      format: "Conversational video rounds with traders, leaning on options.",
      topics: ["how rates move option prices", "Greeks across moneyness and time", "pricing a spread from leg quotes", "dice probability and EV", "a proof from your coursework"],
      examples: [
        {
          q: "If rates rise and nothing else changes, which way do calls and puts move?",
          a: "Calls gain and puts lose: a higher rate lifts the forward price and makes the strike, paid at expiry, cheaper in today's money.",
        },
        {
          q: "The 50 call is 3.10 bid, 3.30 offered; the 55 call is 1.20 bid, 1.35 offered. What is your market in the 50-55 call spread?",
          a: "1.75 @ 2.10. Selling the spread gets 3.10 − 1.35; buying it costs 3.30 − 1.20, because you cross both legs.",
        },
        {
          q: "Where is gamma highest, and how do an at-the-money option's Greeks change near expiry?",
          a: "Gamma peaks at the money and grows as expiry nears, and so does theta; vega shrinks. Far from the strike, gamma fades and delta settles near 0 or 1.",
        },
        {
          q: "What is a die roll worth if you may reroll once?",
          a: "4.25: reroll 1-3 (worth 3.5), keep 4-6 (average 5), so 0.5 × 5 + 0.5 × 3.5.",
        },
      ],
    },
    {
      round: "Behavioural round",
      format: "45-60 minutes.",
      topics: ["why trading, why Wolverine", "teamwork", "taking feedback", "owning a mistake"],
      examples: [
        {
          q: "Why Wolverine?",
          a: "A Chicago options market maker since 1994 that trains traders in house with an options course and mock trading; add evidence you have followed markets or built something relevant.",
        },
      ],
    },
    {
      round: "Onsite final (traders)",
      format: "Half day in Chicago with senior traders, mostly behavioural; can include time with the trading team.",
      topics: ["motivation for options market making", "handling mistakes under pressure", "fit with a flat team"],
      examples: [
        { q: "When were you wrong at a moment that mattered, and what did you do?", a: "A specific situation, what you did in the moment, and what you changed afterwards." },
        { q: "Walk us through a proof you did in a class.", a: "Pick one you can present start to finish in five minutes, such as infinitely many primes, and explain each step plainly." },
      ],
    },
    {
      round: "Quant research and data rounds",
      format: "A technical interview that goes back over your test answers, then behavioural.",
      topics: ["defending your own solutions", "joins and aggregation", "probability"],
      examples: [
        { q: "Your merged take-home table has more rows than the trades file. Explain.", a: "Show the row count after each merge, name the duplicated key (often one product id mapped to two tickers), and say how you fixed and rechecked it." },
      ],
    },
  ],
  screensFor: [
    "Code that works and data handled cleanly (Python, SQL, Excel), ahead of mental-math speed",
    "Care with edge cases: the hidden tests aim at first updates, duplicates and boundaries",
    "Options intuition you can state plainly: rates, Greeks, spreads priced from leg quotes",
    "Expected value and working backward through games",
    "Walking someone through a technical argument, such as a proof",
    "Coachability: the firm teaches options in house, so it hires people it can teach",
  ],
  plan: [
    "SQL first: about 15 problems built on window functions (RANK, ROW_NUMBER and LAG with PARTITION BY), plus GROUP BY with HAVING, typed in a plain editor with no autocomplete.",
    "Excel: build a small sheet of trades and answer 10 questions on it with SUMIFS, COUNTIFS, INDEX/MATCH and XLOOKUP, typed without the formula helper.",
    "Python: a rolling VWAP kept with a deque, Kadane and its variants (return the indices, max drawdown, best single buy-then-sell), and a parser that splits order strings such as 'SELL 250 MSFT @ 411.20' into fields and refuses malformed ones.",
    "pandas: join three files (exchange prints, your own fills, an id-to-ticker map), assert the row count after every merge, then compute market share and buy-versus-sell imbalance.",
    "Probability and EV: /trader/learn/prob, then focus-prob.ev, focus-prob.cond and focus-prob.count to 85%; solve reroll and stop-or-continue games by backward induction in under 2 minutes.",
    "Options intuition: how rates, dividends and vol move calls and puts; delta, gamma, theta and vega across moneyness and time; pricing verticals, straddles and butterflies from bid and ask (Natenberg's Option Volatility and Pricing is the standard text).",
    "Market making, in case the onsite has a simulation: /trader/learn/mm, then the market games mm-dice and mm-cards to 70%.",
    "Pick one proof from a class and rehearse presenting it aloud in five minutes.",
    "Behavioural: a why-Wolverine answer and one story about owning a mistake.",
    "Engineers: write five small C++ classes that hold state (a constructor, an update and a query) using unordered_map and set; give each a hand-written edge-case harness and a large random stress test, then build a pairs-divergence monitor as a dry run.",
  ],
  disagreements: [
    "Market-making games and mental math: Extern says trading candidates get a timed mental-math test and market-making simulations onsite; TraderMath says neither, and the Glassdoor reports we could see mention EV, options and coding but no game. Extern's page is partly projected and generic, so we lean toward 'options-heavy, no standard game', but practise quoting anyway.",
    "Order of test and recruiter call: the careers page puts the test first; some candidates had the call first. Both happen.",
    "Number of interviews: two plus an onsite (careers page), three Zoom rounds (a 2026 Glassdoor review), or 1-2 technical plus 1 behavioural plus onsite (Extern). Expect 3-4 conversations in all.",
    "Test content: SQL, Python and Excel sets (Junior Trader), probability plus Python (Quant Trading Analyst, per TraderMath), or mental math, probability and options (Extern). It likely varies by desk; read your invite.",
    "Pay: the analyst posting says $100-150k base plus bonus; TraderMath's $150-200k figure is for quant trader and researcher roles. The $63/hour intern figure Extern gives is engineering pay; trader-intern pay is unconfirmed.",
  ],
  sources: [
    { label: "TraderMath: Wolverine practice page", url: "https://www.tradermath.org/practice/firms/wolverine-trading" },
    { label: "TraderMath: Wolverine interview guide", url: "https://www.tradermath.org/articles/wolverine-trading-interview-guide" },
    { label: "TraderMath: dicey decisions", url: "https://www.tradermath.org/brainteasers/dicey-decisions" },
    { label: "TraderMath: max sum subarray", url: "https://www.tradermath.org/coding/problems/max-sum-subarray" },
    { label: "TraderMath: pair divergence monitor", url: "https://www.tradermath.org/coding/problems/pair-divergence-monitor" },
    { label: "Wolverine: careers", url: "https://www.wolve.com/careers" },
    { label: "Wolverine: about", url: "https://www.wolve.com/about" },
    { label: "Wolverine: job board", url: "https://careers.wolve.com/" },
    { label: "Built In: Quantitative Trading Analyst posting", url: "https://builtin.com/job/quantitative-trading-analyst/10352275" },
    { label: "Built In Chicago: Wolverine jobs", url: "https://www.builtinchicago.org/company/wolverine-trading/jobs" },
    { label: "Extern: Wolverine internship guide", url: "https://www.extern.com/post/wolverine-trading-internship-guide" },
    { label: "Glassdoor: Wolverine interview review (test formats)", url: "https://www.glassdoor.com/Interview/Wolverine-Trading-Interview-E269559-RVW104421901.htm" },
    { label: "Glassdoor: Wolverine interview review (coding task)", url: "https://www.glassdoor.com/Interview/Wolverine-Trading-Interview-E269559-RVW104257850.htm" },
    { label: "Glassdoor: Wolverine interview review (rounds)", url: "https://www.glassdoor.com/Interview/Wolverine-Trading-Interview-E269559-RVW102406936.htm" },
  ],
  checked: "2026-12",
};

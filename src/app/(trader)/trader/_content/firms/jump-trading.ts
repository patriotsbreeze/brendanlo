import type { FirmGuide } from "./types.ts";

/* Jump Trading: tradermath's guide and tagged problems, checked against
 * Jump's own students page and postings, QuantVault, Glassdoor and
 * eFinancialCareers. Campus trading and research roles have no online test,
 * so `tests` is empty; the coding tests other tracks get are in the process.
 * Every example answer was recomputed. */
export const jumpTrading: FirmGuide = {
  slug: "jump-trading",
  name: "Jump Trading",
  short: "JT",
  kind: "HFT prop firm",
  hq: "Chicago",
  offices: ["Chicago", "New York"],
  about:
    "Jump was founded in Chicago in 1999 by two former CME futures pit traders and trades only its own money across futures, options, equities and crypto (through Jump Crypto). It is known for speed, down to its own microwave and laser links between Chicago and New York, and is organised as independent, research-heavy trading teams. Its headquarters, and most US superdays, are in Chicago.",
  roles: [
    "Quantitative Trader (10-week intern and graduate)",
    "Quantitative Researcher (incl. PhD)",
    "Core Developer / Software Engineer (C++)",
    "Jump Crypto Quantitative Trader",
  ],
  timeline:
    "2027 cycle: the US (Chicago and New York) campus QT intern posting went up on 8 July 2026 and has closed; London and Amsterdam opened 13 July, Singapore 3 August, Hong Kong and Shanghai 24 August. US first rounds began in early September. About 3–4 weeks from first interview to decision, though some July applicants heard nothing for two months, and silence is not a rejection. An off-cycle Fall 2026 Chicago QT intern listing also appeared.",
  process: [
    {
      stage: "Application",
      what: "CV and a short form, in one region only (Jump's own rule). The form asks for your graduation date, visa needs, competing offers and deadlines, and which other Jump offices you would accept.",
      format: "No online maths test for trading or research. Posted base for the US QT intern: $300k annualized ($144.23 an hour).",
      tips: ["Apply in the first days of posting and fill in the competing-offers section honestly: Jump asks for it."],
    },
    {
      stage: "Recruiter call",
      what: "Background, motivation, location and visa, and which team and track you are being considered for. Some 2027 trading candidates skipped it and went straight to a technical round.",
      format: "About 30–45 minutes; not technical.",
      tips: ["Have a Jump-specific reason (CME pit roots, futures and HFT, independent teams, Jump Crypto), and pin down your track early: every later stage depends on it."],
    },
    {
      stage: "Coding tests (other tracks only)",
      what: "SWE and core dev take a Codility test in C++; Jump Crypto QT gets a separate coding test; QR and quant dev may get a multi-hour data task. Standard campus QT gets none of these.",
      format: "Codility: 3–4 problems, about 80 minutes or more by track. Jump Crypto QT: about 1.5 hours.",
    },
    {
      stage: "First technical round",
      what: "A video interview by track. Trader: probability and EV brainteasers with harder and harder follow-ups, some market reasoning, then experience and motivation. QR: adds OLS, linear algebra, a ridge-regression variant and coding. Core dev: C++ data structures and algorithms.",
      format: "One round, sometimes a second video round before the final; one 2023 QT candidate had four phone screens.",
      tips: [
        "Treat this as your OA: with no test to filter on, fluency out loud matters from the first call.",
        "Know the one-line why behind every classic answer (symmetry, martingale, linearity, Wald), because the follow-ups change the setup.",
      ],
    },
    {
      stage: "Superday",
      what: "Back-to-back interviews, usually in person in Chicago: two pen-and-paper maths rounds, one coding round (Python with pandas and NumPy for QT and QR, C++ for engineers) and one fit round. Trader candidates add a markets round on futures microstructure, options, HFT strategy and backtesting.",
      format: "4 interviews of 45–60 minutes (tradermath); a Chicago QR intern in Oct 2025 had 5 of about 30 minutes plus a behavioural.",
      tips: ["Futures knowledge is a real differentiator at a firm built by CME pit traders."],
    },
    {
      stage: "Decision",
      what: "Decisions come quickly after the onsite.",
      format: "About 3–4 weeks from first interview; Glassdoor's average is about 24 days.",
    },
  ],
  tests: [],
  interviews: [
    {
      round: "Recruiter call",
      format: "A short call on background, motivation and track.",
      topics: ["Why trading", "Why Jump", "Which team and track", "Location and visa"],
      examples: [
        { q: "Why Jump rather than another prop shop?", a: "Firm-specific: futures and HFT roots at the CME, research-heavy independent teams, speed infrastructure. Link one to something you have actually done." },
      ],
    },
    {
      round: "First technical: trader track",
      format: "Video with a trader or researcher; probability with escalating follow-ups, then experience and motivation.",
      topics: ["Expected value", "Conditional probability", "Random walks and stopping", "Card and coin games", "Stationary distributions"],
      examples: [
        { q: "A dealer flips cards from a shuffled deck one at a time. You may call stop before any card and win if that card is red. Best strategy?", a: "No strategy beats 1/2. The fraction of reds still in the deck is a martingale, so at whatever point you stop its expected value is 1/2; put another way, the next card is distributed just like the deck's last card." },
        { q: "Flip a fair coin until HTH or HHT appears. Which is likelier to come first?", a: "HHT, with chance 2/3: once HH appears, HHT is certain to come first, while HTH can still be reset." },
        { q: "Draw uniform(0, 1) numbers until the total passes 1. Expected number of draws?", a: "e ≈ 2.718: P(the first n sum to under 1) = 1/n!, and summing over n ≥ 0 gives e." },
        { q: "A bee moves one step away from its hive with chance 0.2, stays with 0.5, steps toward it with 0.3, and cannot pass the hive. What share of the time is it home?", a: "1/3: balance gives π(k + 1)/π(k) = 0.2/0.3 = 2/3, a geometric distribution, so π(0) = 1 − 2/3. Say the wall assumption aloud." },
      ],
    },
    {
      round: "First technical: researcher track",
      format: "Video: probability and statistics plus linear algebra and a coding problem.",
      topics: ["OLS and ridge", "Linear algebra", "Maximum likelihood", "Python from scratch"],
      examples: [
        { q: "Derive OLS and its ridge version. What does the penalty do?", a: "β = (XᵀX)⁻¹Xᵀy; ridge β = (XᵀX + λI)⁻¹Xᵀy. λ shrinks coefficients toward 0, adding bias and cutting variance." },
        { q: "n variables all share pairwise correlation c. Which c are possible?", a: "−1/(n − 1) ≤ c ≤ 1: the correlation matrix must be positive semidefinite, which needs 1 + (n − 1)c ≥ 0." },
      ],
    },
    {
      round: "Superday: maths rounds",
      format: "Two pen-and-paper rounds of 45–60 minutes.",
      topics: ["Counting", "Random walks", "Normal distributions", "Expected maxima"],
      examples: [
        { q: "How many squares of any size on a 6 × 6 board? How many rectangles?", a: "91 squares (1² + … + 6²) and 441 rectangles (choose 2 of 7 lines each way: 21²)." },
        { q: "A walk steps +1 with chance 0.7 and −1 with 0.3. Expected steps to first reach +8?", a: "20: distance over drift, 8/(0.7 − 0.3), by Wald's identity." },
        { q: "X and Y are independent standard normals. P(3X < 4Y)? Then give X a mean of 1.", a: "1/2, since 4Y − 3X is normal with mean 0. With E[X] = 1 it has mean −3 and SD 5, so Φ(−0.6) ≈ 0.27." },
        { q: "Expected maximum of three rolls of a four-sided die?", a: "55/16 ≈ 3.44, from Σ P(max ≥ k) = Σ (1 − ((k − 1)/4)³) = 4 − 36/64." },
      ],
    },
    {
      round: "Superday: markets round (trader track)",
      format: "Discussion of futures, options and HFT; no formal market-making game reported since 2024.",
      topics: ["Futures microstructure", "Cost of carry and basis", "Options and Greeks", "HFT strategy", "Backtesting"],
      examples: [
        { q: "What changes when you trade the S&P 500 through E-mini futures instead of an ETF?", a:"Leverage and margin, a basis set by carry (rates minus dividends), near-24-hour trading, tick size and queue dynamics, expiry and roll, no fund fees or creation and redemption." },
        { q: "Quick-price an at-the-money straddle and say how its Greeks behave into expiry.", a: "About 0.8 × σ × S × √T. Into expiry gamma and theta grow sharply at the money, and the delta swings fast around zero." },
        { q: "How would you backtest a simple signal honestly?", a: "Use only data available at each decision time (no look-ahead), include fees, spread and slippage, keep an out-of-sample period, and do not tune on it." },
      ],
    },
    {
      round: "Superday: coding",
      format: "Python with pandas and NumPy for QT and QR; C++ for engineers.",
      topics: ["pandas groupby and rolling windows", "OLS from scratch", "Simple algorithms"],
      examples: [
        { q: "Keep a rolling mean over a window with O(1) work per update.", a: "A running sum and a fixed-size queue: add the new value, subtract the one leaving, divide by the window." },
        { q: "Total length covered by a union of intervals.", a: "Sort by start, merge overlaps, sum the merged lengths. O(n log n)." },
      ],
    },
  ],
  screensFor: [
    "Deep technical ability over polish",
    "Probability and expected-value fundamentals on every track",
    "Structured reasoning aloud that survives escalating follow-ups",
    "Futures and market-microstructure awareness",
    "Options intuition: Greeks, hedging, volatility",
    "Firm-specific motivation and stamina across four or more back-to-back rounds",
  ],
  plan: [
    "Apply the day the US posting opens (early July), in one region only.",
    "Probability aloud every day: /trader/learn/prob, then /trader/drills/focus-prob.ev, focus-prob.cond, focus-prob.markov and focus-prob.geom to 11 of 12. For each answer, say the one-line reason it holds.",
    "Follow-up drill: for each solved problem, invent two variants (change a probability, add a cost, change the deck) and solve those too.",
    "Learn the Jump staples above: the red-card stopping game, the bee and hive, uniforms summing past 1, gambler's ruin, cover time of a cycle (n(n − 1)/2), HTH vs HHT, the equicorrelation bound, birthday collisions (15 people ≈ 25%).",
    "Books: Zhou's A Practical Guide to Quantitative Finance Interviews chapters 4 and 5 (probability, random walks, martingales); Natenberg's Option Volatility and Pricing for the options round.",
    "Futures homework: CME contract specs, margin, expiry and roll, cost of carry and basis for ES, ZN and CL, and DV01 hedging.",
    "Options and microstructure: Greeks into expiry, delta-hedging P&L, what a variance swap pays; order types, queue position, adverse selection, look-ahead bias and costs in backtests.",
    "Coding: pandas and NumPy fluency (load, clean, groupby, rolling, OLS from scratch) and a few easy-to-medium algorithm tasks.",
    "Keep quoting and arithmetic sharp a few times a week with /trader/drills/mm-dice, mm-cards and mm-mixed and /trader/drills/focus-math.big; they matter less here than at Optiver or SIG.",
    "Final week: a mock superday of 4–6 back-to-back interviews (two maths, one coding, one markets, one fit).",
  ],
  disagreements: [
    "Online test for traders: tradermath and QuantVault say campus QT and QR have none; aced.io describes a 90–120 minute trader test and techinterview.org HackerRank coding tests. The last two are generic and SWE-weighted, so we say no maths OA for campus QT, with coding tests for SWE and Jump Crypto QT.",
    "Superday shape: tradermath says 4 interviews of 45–60 minutes, mostly in Chicago; a Chicago QR report (Oct 2025) had 5 of about 30 minutes plus a behavioural; a 2023 QT report had a 6-hour virtual onsite. It is team-dependent: ask your recruiter.",
    "Market-making game: QuantVault says reports differ. The intern program includes mock trading and poker training, but no 2024–26 trader report seen describes a formal game in the interviews. Prepare markets discussion first.",
    "Timeline: 3–4 weeks once started (tradermath; Glassdoor about 24 days), but reports range from 2 weeks to over 2 months.",
    "Pay: the posting shows $144.23 an hour and $300k a year; these agree (300k ÷ 2,080 hours). Older Levels.fyi figures of $90–95 an hour are from 2021–22.",
  ],
  sources: [
    { label: "tradermath: Jump Trading practice", url: "https://www.tradermath.org/practice/firms/jump-trading" },
    { label: "tradermath: Jump Trading interview guide", url: "https://www.tradermath.org/articles/jump-trading-interview-guide" },
    { label: "tradermath: Jump Trading brainteasers", url: "https://www.tradermath.org/brainteasers?firm=Jump%20Trading" },
    { label: "tradermath: squares of a chessboard", url: "https://www.tradermath.org/brainteasers/squares-of-a-chessboard" },
    { label: "tradermath: Jump Trading firm page", url: "https://www.tradermath.org/firms/jump-trading" },
    { label: "tradermath: Jump Trading knowledge base", url: "https://www.tradermath.org/knowledge-base/jump-trading-interview-guide" },
    { label: "Jump Trading: students and new grads", url: "https://www.jumptrading.com/hr/students-new-grads" },
    { label: "Jump Trading: careers", url: "https://www.jumptrading.com/careers/" },
    { label: "Simplify: Jump Quantitative Trader Intern", url: "https://simplify.jobs/p/45cb500e-6cea-48a1-941e-f33226a37036/Quantitative-Trader-Intern" },
    { label: "QuantVault: Jump interview process", url: "https://quantvault.org/jump-trading-interview-process.html" },
    { label: "QuantVault: Jump interview guide", url: "https://quantvault.org/jump-trading-interview-guide.html" },
    { label: "QuantVault: Jump interview questions", url: "https://quantvault.org/jump-trading-interview-questions.html" },
    { label: "QuantVault: 2027 OA census", url: "https://quantvault.org/quant-oa-census-2027.html" },
    { label: "eFinancialCareers: electronic trading interviews", url: "https://www.efinancialcareers.com/news/electronic-trading-interviews" },
    { label: "Glassdoor: Jump Trading interview (Chicago QR, 2025)", url: "https://www.glassdoor.co.uk/Interview/Jump-Trading-Interview-E251744-RVW100934079.htm" },
    { label: "Glassdoor: Jump Trading interview (QT)", url: "https://www.glassdoor.co.uk/Interview/Jump-Trading-Interview-E251744-RVW94048212.htm" },
  ],
  checked: "2026-12",
};

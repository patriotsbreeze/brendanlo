import type { FirmGuide } from "./types.ts";

/* Citadel Securities (the market maker, not the Citadel hedge fund):
 * tradermath's guide and practice test, checked against the firm's own
 * process page, QuantVault, 1point3acres, Glassdoor and eFinancialCareers.
 * Every sample answer was recomputed. */
export const citadelSecurities: FirmGuide = {
  slug: "citadel-securities",
  name: "Citadel Securities",
  short: "CS",
  kind: "Market maker",
  hq: "Miami",
  offices: ["New York", "Miami"],
  about:
    "Citadel Securities is one of the largest market makers in the world, quoting equities, options, Treasuries, FX and ETFs off its own balance sheet. Ken Griffin founded it in 2002; it is a separate company from the Citadel hedge fund, and it moved its headquarters from Chicago to Miami in 2022. The US quant trading internship is in New York and Miami.",
  roles: ["Quantitative Trader (intern and full time)", "Quantitative Researcher", "Software Engineer / Quant Developer"],
  timeline:
    "The US QT intern posting opens in July (July 2026 for summer 2027). OAs and first rounds ran from mid-July to the end of September 2026, in batches, with 1 to 3+ weeks between steps; superdays follow in the autumn in New York or Miami. Europe's 11-week QT internship was posted in mid-October 2026. Apply in the first days of July.",
  process: [
    {
      stage: "Application",
      what: "Resume and an online form. Apply to Citadel Securities, the market maker, not Citadel, the hedge fund: the job titles look the same and many guides mix the two firms up.",
      format: "Candidates move in batches, so weeks of silence between steps are normal.",
      tips: [
        "QR has its own process, heavier on statistics, ML and coding. SWE and quant dev get a HackerRank of 2 problems (one medium, one hard) in about 70 minutes.",
      ],
    },
    {
      stage: "Online assessment",
      what: "A timed probability and statistics test with typed exact answers; covered below. Most candidates report one, though the firm's own process page does not list it and some go straight to a phone screen.",
      format: "About 15 questions in 30 minutes, no calculator (2019–20: 10 questions in four timed sections, 23 or 30 minutes in all).",
    },
    {
      stage: "Phone screen 1",
      what: "A Zoom call with a trader: a short background chat, then probability, maths and statistics solved aloud, with one condition changed after each answer, a Fermi estimate, and often a short market-making game.",
      format: "About 45 minutes; pen and paper.",
      tips: ["The firm says to expect problems you cannot answer from memory: show the method and take the hints."],
    },
    {
      stage: "Phone screen 2",
      what: "Trading decisions plus research skills: betting and game-pricing questions, a discussion of your projects, and sometimes a short coding problem with a quantitative core, announced in advance.",
      format: "45–60 minutes; Python (CoderPad reported) when there is code.",
      tips: ["A research follow-up can ask you to simulate a signal in numpy and fit a regression from scratch."],
    },
    {
      stage: "Superday",
      what: "In person in New York or Miami: office tour, desk shadowing, a group card-based trading game, three one-on-one interviews (one of them live market making) and a candidate dinner.",
      format: "Three individual interviews plus the group game (official). Older, virtual-era reports describe 5 interviews in about 4 hours.",
      tips: [
        "Trading terms are explained on the day; no finance knowledge is assumed.",
        "The market-making interview is judged on how you quote and manage the position, not on the true value.",
      ],
    },
  ],
  tests: [
    {
      name: "Trading assessment",
      official: "Quantitative Trading online assessment (probability and statistics)",
      drill: "citadel-trading",
      when: "First step after the resume screen for most US candidates.",
      format:
        "About 15 typed exact answers (integers or fully reduced fractions; one or two rounded decimals) on one 30-minute clock, about 2 minutes each; no calculator, pen and paper only; no negative marking reported; the practice version moves on after each answer with no going back, while our simulator lets a skipped question come back at the end. 2019–20 invites: 10 questions in four separately timed sections, 23 or 30 minutes in all.",
      covers: ["Counting: rows and circles", "Bayes in odds form", "Linearity of expectation", "Order statistics of uniforms", "Waiting times", "A t-statistic"],
      samples: [
        { q: "A box holds 6 red and 4 blue balls. You take out 8 at random. Chance the 2 left are the same colour?", a: "7/15", how: "Look at the 2 left, a random pair of 10: (C(6,2) + C(4,2)) / C(10,2) = (15 + 6)/45. Always work on the smaller side of a split." },
        { q: "W, X, Y, Z are independent and uniform on [0, 2]. Chance that W + X, W + Y and W + Z are all below 2?", a: "1/4", how: "Scale to [0, 1] with bound 1. Given W = w, the other three must each be under 1 − w: (1 − w)³. ∫₀¹ (1 − w)³ dw = 1/4." },
        { q: "5 people each pick one of 5 doors at random. Chance every door is picked?", a: "24/625", how: "5!/5⁵ = 120/3125. Know n!/nⁿ for small n: 1/2, 2/9, 3/32, 24/625." },
        { q: "A purse holds 4 fair coins and 1 two-headed coin. You draw one and flip it 3 times: three heads. Chance it is the two-headed coin?", a: "2/3", how: "Odds form: prior 1 : 4, likelihood 2³ : 1, so posterior 8 : 4." },
        { q: "25 observations have mean 53 and sample SD 10. t-statistic for a true mean of 50, to 1 decimal?", a: "1.5", how: "t = (53 − 50) / (10/√25) = 3/2." },
      ],
      traps: [
        "Questions are re-skinned with new numbers each attempt: recompute, never type a remembered answer",
        "Unreduced fractions (120/3125 for 24/625) may be marked wrong",
        "Solving for the items taken when the question asks about those left",
        "Rows vs circles: n! in a line, (n − 1)! around a table",
        "A fraction on one question, a 1-decimal answer on the next: read the last line",
        "A probability outside [0, 1] means an arithmetic slip",
      ],
      strategy: [
        "Budget 2 minutes a question. If the method is not clear in 30 s, enter a best guess and move on: one clock for 15 questions punishes getting stuck, and no penalty is reported.",
        "Memorise a results sheet: E[max of n uniforms] = n/(n + 1) and E[min] = 1/(n + 1); flips to HH = 6, HT = 4, two equal in a row = 3, three equal = 7; n points on a circle lie in a semicircle with chance n/2ⁿ⁻¹; n!/nⁿ; Bayes in odds form; t = (x̄ − μ)/(s/√n).",
        "For 'expected number of …' go straight to indicators and linearity (fixed points, mutual pairs, local peaks), never the full distribution.",
        "For conditions on several uniforms, condition on the shared variable and integrate a polynomial; do not draw 3-D volumes.",
        "Work in fractions, reduce at the end, check the range, then type.",
        "Sit the full 15 in 30 at least twice, then push to finishing in 25 so the real clock feels loose.",
      ],
      target: "No cutoff is published. Aim for 12+ of 15: a 2024 reviewer called the questions basic, so speed and accuracy likely decide it.",
    },
  ],
  interviews: [
    {
      round: "Phone screen 1",
      format: "About 45 minutes with a trader; problems solved aloud, one condition changed after each answer; often a short market at the end.",
      topics: ["Card, dice and coin probability", "Waiting times", "Turn-based games", "Geometric probability", "Fermi estimates", "Quoting a market"],
      examples: [
        { q: "In a shuffled deck, chance a given card comes before four other named cards?", a: "1/5: by symmetry each of the five is equally likely to come first." },
        { q: "Expected fair-coin flips until three flips in a row match?", a: "7: after the first flip you need two matches in a row, each with chance 1/2, which takes 6 more on average (the same wait as for HH)." },
        { q: "Two players take turns rolling a die; the first to roll a 6 wins. Chance the first player wins?", a: "6/11: (1/6) / (1 − 25/36)." },
        { q: "Four random points on a circle: chance they all lie in some semicircle?", a: "1/2, from n/2ⁿ⁻¹: each point is the clockwise start of a semicircle holding the other three with chance (1/2)³, and at most one point can be." },
      ],
    },
    {
      round: "Phone screen 2",
      format: "45–60 minutes: trading decisions, your research, sometimes short coding.",
      topics: ["Pricing a game", "Choosing between two bets", "Optimal stopping", "Regression in numpy", "Project deep-dive"],
      examples: [
        { q: "A die pays its face value and you may reroll up to twice, keeping the last roll. Fair price?", a: "14/3 ≈ 4.67. With one reroll left the game is worth 4.25 (reroll 1–3), so on the first roll keep only a 5 or 6: (5 + 6)/6 + (4/6)(4.25)." },
        { q: "Two even teams play a best-of-five. Expected number of games?", a: "Lengths 3, 4, 5 have chances 1/4, 3/8, 3/8, so 33/8 ≈ 4.13." },
        { q: "Merging two files costs their combined size. Cheapest order to merge many?", a: "Always merge the two smallest (a min-heap, as in Huffman coding)." },
        { q: "You have only a coin of unknown bias. Make a fair 50/50 call.", a: "Flip twice: HT is one answer, TH the other, HH or TT start again. Both have chance p(1 − p)." },
      ],
    },
    {
      round: "Superday: one-on-ones and live market making",
      format: "Three interviews in New York or Miami; open-ended, with information added mid-question; one is a market the interviewer trades against.",
      topics: ["Quant reasoning", "Statistics and data", "Market-making intuition", "Decisions under uncertainty", "Your background"],
      examples: [
        { q: "Make a market on the product of two dice, then requote as the dice are revealed.", a: "Fair 12.25 (3.5²), but it runs from 1 to 36 with an SD near 9, so open wide, around 9 / 15. After each fill say your position and shift away from the side that was hit; once one die shows, fair is that die × 3.5." },
        { q: "Make a market on the number of games in the longest pro tennis match.", a: "It was 183 (Isner v Mahut, 2010), but they grade the process: reason from five sets and an untied final set, quote wide, then move as they trade." },
        { q: "100 prisoners visit a room with one light switch, one at a time in random order, again and again. How can someone be sure all have visited?", a: "One counter. Everyone else turns the light on the first time they find it off, and never again; only the counter turns it off. After 99 switch-offs the counter says so." },
      ],
    },
    {
      round: "Superday: group trading game",
      format: "A card-based market-making game with other candidates; rules explained on the day.",
      topics: ["The objective", "Using only the information that matters", "Reading other players' trades"],
      examples: [
        { q: "Make markets on the sum of hidden cards as they are revealed, trading with other candidates.", a: "Fair value = cards shown + the average card × cards hidden. Tighten as cards show, and treat a player who keeps buying as someone who may know something." },
      ],
    },
  ],
  screensFor: [
    "Exact probability under heavy time pressure, with no choices to eliminate",
    "Instant recognition of standard setups: symmetry, complements, indicators, conditioning",
    "Clear reasoning aloud and updating when given new information",
    "EV judgement: which game to play, what to pay, what a reroll or free bet is worth",
    "Market-making discipline: quote from EV, widen with uncertainty, track and manage inventory",
    "Real interest in markets and stamina across a long superday",
  ],
  plan: [
    "Build the results sheet above (with the methods at /trader/learn/prob) and recite it daily for a week.",
    "Daily: /trader/drills/citadel-trading under exam conditions (pen, paper, no calculator), logging each miss by topic. Reach 12+ of 15 three times running, then do it in 25 minutes.",
    "Patch topics with focus drills to 11 of 12: /trader/drills/focus-prob.comb (counting), focus-prob.cond (Bayes), focus-prob.ev (indicators), focus-prob.markov (waiting times).",
    "Re-skin drill: after each solved problem, change one number and solve it again from scratch, so you never answer from memory.",
    "Books: Zhou's A Practical Guide to Quantitative Finance Interviews chapters 4 (probability) and 5 (Markov chains, martingales); Fifty Challenging Problems in Probability for harder expectation.",
    "Statistics for phone screen 2: one-sample t, confidence intervals, OLS by hand and in numpy.",
    "Phone screens: solve aloud to a friend, naming the method before computing, and have them change one condition after each answer.",
    "Markets: /trader/learn/mm, then /trader/drills/mm-dice, mm-cards and mm-mixed. Quote from EV, set width from uncertainty, skew after fills, say your position aloud.",
    "Ten Fermi estimates a week, each with a 90% range; /trader/drills/focus-est.fermi helps.",
    "Final week: a mock superday of three back-to-back interviews plus a market-making game.",
  ],
  disagreements: [
    "Is there an OA? The firm's own process page and Road to Offer (Dec 2026) list none: two Zoom screens, then the superday. QuantVault, tradermath, TradingInterview, 1point3acres and Glassdoor all describe the probability test. Both are probably right: it is common but not sent to everyone.",
    "OA size: 2025–26 sources (a July 2025 candidate, a 2025 1point3acres thread, Glassdoor, tradermath) say about 15 in 30 minutes; 2019–20 reports say 10 in four timed sections. We simulate 15 in 30.",
    "Some generic sites describe a mixed coding-and-probability HackerRank or an 'FCAT' finance test for QT interns. No candidate report or firm page backs this; the 2-problem HackerRank is the SWE test.",
    "Superday size: the official page says three interviews plus the group game; some Glassdoor reviews describe 5 interviews or a 5-hour Zoom day, probably from 2020–22 or full-time loops.",
    "Phone screen length: the firm says about 45 minutes, techinterview.org 60. We go with the firm.",
    "Chicago: QuantVault lists a Chicago office, others mention Chicago only as the pre-2022 HQ. Either way the intern superday is in New York or Miami.",
  ],
  sources: [
    { label: "tradermath: Citadel Securities practice", url: "https://www.tradermath.org/practice/firms/citadel-securities" },
    { label: "tradermath: Citadel Securities probability test", url: "https://www.tradermath.org/online-assessments/citadel-securities/probability-test/lobby" },
    { label: "tradermath: Citadel Securities interview guide", url: "https://www.tradermath.org/articles/citadel-securities-interview-guide" },
    { label: "tradermath: Citadel Securities brainteasers", url: "https://www.tradermath.org/brainteasers?firm=Citadel%20Securities" },
    { label: "tradermath: clock hands and random chords", url: "https://www.tradermath.org/brainteasers/clock-hands-and-random-chords" },
    { label: "tradermath: Citadel Securities firm page", url: "https://www.tradermath.org/firms/citadel-securities" },
    { label: "Citadel Securities: quantitative trading interview process", url: "https://www.citadelsecurities.com/careers/career-perspectives/quantitative-trading-interview-process/" },
    { label: "Citadel Securities: quantitative research interview process", url: "https://www.citadelsecurities.com/careers/career-perspectives/our-quantitative-research-interview-process" },
    { label: "QuantVault: Citadel interview guide", url: "https://quantvault.org/citadel-interview-guide.html" },
    { label: "QuantVault: Citadel interview process", url: "https://quantvault.org/citadel-interview-process.html" },
    { label: "QuantVault: 2027 OA census", url: "https://quantvault.org/quant-oa-census-2027.html" },
    { label: "Road to Offer: Citadel online assessment", url: "https://www.roadtooffer.com/blog/citadel-online-assessment-guide" },
    { label: "TradingInterview: Citadel Securities OA", url: "https://www.tradinginterview.com/courses/company-preparations-course/lessons/citadel-securities/topic/citadel-securities-online-assessment/" },
    { label: "1point3acres: Citadel Securities OA thread", url: "https://www.1point3acres.com/interview/thread/1136471" },
    { label: "eFinancialCareers: electronic trading interviews", url: "https://www.efinancialcareers.com/news/electronic-trading-interviews" },
    { label: "Glassdoor: Citadel Securities interview", url: "https://www.glassdoor.ca/Interview/Citadel-Securities-Interview-E1443495-RVW99753397.htm" },
  ],
  checked: "2026-12",
};

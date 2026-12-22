import type { FirmGuide } from "./types.ts";

/* Flow Traders. The numerical tests are the big cut; the later rounds are
 * about ETFs. Every sample answer was checked by script. */
export const flowTraders: FirmGuide = {
  slug: "flow-traders",
  name: "Flow Traders",
  short: "FT",
  kind: "ETF market maker (listed)",
  hq: "Amsterdam",
  offices: ["New York", "Amsterdam", "Hong Kong"],
  about:
    "Flow Traders was founded in Amsterdam in 2004 and is listed there. It is one of the largest market makers in exchange-traded products and also trades fixed income, FX, commodities and digital assets, with about 600 people. Its careers pages list no Chicago desk: the US intern and graduate seats are in New York, and graduate traders first train for about three months in Amsterdam.",
  roles: [
    "Quantitative Trading Intern (New York, Summer 2027, 9 weeks, $150k a year base pro rata)",
    "Graduate Quantitative Trader (New York; posted base $175k)",
    "Graduate Trader (Amsterdam, Hong Kong)",
    "Junior / PhD Quantitative Researcher (New York)",
    "Technology roles",
  ],
  process: [
    {
      stage: "Application",
      what: "Apply on Flow's careers site with a CV and a cover letter. The New York internship wants a US bachelor's student in a quantitative field, prefers the class graduating the year after (class of 2028 for Summer 2027), and does not sponsor visas.",
      format: "CV + cover letter. Rolling; the posting closes when seats fill.",
      tips: [
        "Read about ETFs before you apply. They come up in every round after the tests.",
        "Students at European or Asian universities are pointed to the Amsterdam and Hong Kong programmes.",
      ],
    },
    {
      stage: "Numerical tests",
      what: "A mental-arithmetic test and a number-sequences test, usually in one sitting on an outside provider's site. This is the cut most candidates fail.",
      format:
        "Maths: 60 multiple-choice questions in 6 minutes (80 in 8 in New York and Hong Kong reports). Sequences: 26 in 25 minutes. Both +1 right, −1 wrong, 0 blank.",
      tips: ["Several candidates found the real test harder than the practice link HR sent. Overtrain."],
    },
    {
      stage: "Fast Fire HackerRank",
      what: "A rapid test of statistics, probability, linear algebra, machine learning and code reading, reported as new for quant traders in the 2026-27 cycle.",
      format: "About 20 questions in 15 minutes, mostly multiple choice, one sitting with cheat detection; 7 days to start it.",
      tips: [
        "Quant researchers sit a different pair instead: 25 multiple-choice questions plus 5 integrals in 15 minutes, then 6 probability questions and a Python Monte Carlo task in 30 minutes.",
      ],
    },
    {
      stage: "HR interview",
      what: "Motivation and fit, with a real check on what you know about ETFs and about Flow's business.",
      format: "About 30 minutes, phone or video.",
      tips: ["Generic answers about fast markets land badly. Talk about ETF pricing and hedging and where Flow is growing."],
    },
    {
      stage: "Technical interview",
      what: "Probability and expected value, ETF creation and redemption, leveraged ETFs, basic options and quoting, all with the arithmetic in your head.",
      format: "40-60 minutes on video. No pen, paper or calculator; some interviewers time your answers.",
    },
    {
      stage: "Final round: ETF case study",
      what: "Two senior traders give you an ETF scenario: price it against its basket, find the mispricing, hedge it with a future or another ETF, and move your market as new information arrives. Some candidates also play a market-making game the same day.",
      format:
        "An in-person superday for the New York internship; Flow pays travel. One report: 45 minutes to prepare, then about 2 hours with a head trader and a senior trader.",
      tips: [
        "Slow hedge-ratio arithmetic is the most cited reason for failing the case.",
        "How clearly you present your view counts as much as the analysis.",
      ],
    },
  ],
  tests: [
    {
      name: "Math test",
      official: "Flow Traders numerical test",
      drill: "flow-math",
      when: "First stage after the CV screen, in the same sitting as the sequences test.",
      format:
        "60 multiple-choice questions in 6 minutes (6 s each); New York and Hong Kong candidates report 80 in 8 at the same pace. 4 choices, +1 right, −1 wrong, 0 blank. One question at a time, no going back. No calculator.",
      covers: ["decimals", "missing operand", "fractions", "percentages", "powers of ten"],
      samples: [
        {
          q: "0.47 + ? = 0.83",
          a: "0.36",
          how: "Work in hundredths: 83 − 47 = 36. The decoys are usually 0.036 and 0.46-type slips.",
        },
        {
          q: "24.6 × 13.5",
          a: "332.1",
          how: "24.6 × 13 = 319.8, plus half of 24.6 = 12.3. When every option ends in the same digit, last-digit checks are useless; compute.",
        },
        {
          q: "0.6 × 4000 × 70",
          a: "168,000",
          how: "6 × 4 × 7 = 168, then count powers of ten apart: −1 + 3 + 1 = 3 zeros.",
        },
        {
          q: "? − 1/8 = 5/6",
          a: "23/24",
          how: "Common denominator 24: 20/24 + 3/24.",
        },
        {
          q: "96% of 350",
          a: "336",
          how: "Use the complement: 350 − 4% of 350 = 350 − 14.",
        },
      ],
      traps: [
        "decimal-place decoys (0.36 vs 0.036; 168,000 vs 16,800)",
        "borrow slips one ten off (265 vs 275)",
        "the sum offered for a subtraction",
        "options that all share the last digit",
      ],
      strategy: [
        "Never guess blind. With 4 choices and −1 a wrong, a blind guess is worth −0.5; with two options left it is worth 0. Answer when you have computed it, otherwise leave it blank.",
        "Skip long decimal products on sight unless the options differ in size. One takes 15 seconds, which is two or three easy questions; a blank costs 0 and about a second.",
        "Hold 6 seconds a question: question 20 by 2:00, 40 by 4:00, 60 by 6:00. If you are behind, skip harder; if ahead, stop skipping.",
        "Missing operands: turn a − ? = b into a − b, and count up for subtractions (547 to 600 is 53, to 812 is 212 more: 265).",
        "Percentages by complement or known fractions (96% = 100% − 4%, 12.5% = 1/8). Products with powers of ten: multiply the digits, count zeros separately.",
        "Know fraction-decimal pairs to twelfths and sixteenths cold so fraction questions are recall, not work.",
        "Train on the simulator here, which uses the same scoring and no-going-back rule, and log every error by type (decimal place, borrow, sign).",
      ],
      target:
        "No official cutoff. One candidate failed at 46% and believed about 60% was needed; a 2020 review cites 72 of 120; tradermath's practice version passes you at 55 and advises a steady 70, on its own scale rather than out of 60. On this simulator aim for a net 42 of 60 with no more than 2 wrong.",
    },
    {
      name: "Sequences test",
      official: "Flow Traders number sequences test",
      drill: "flow-sequences",
      when: "Same sitting as the math test.",
      format:
        "26 next-term questions in 25 minutes (about 58 s each). 5 choices, +1 right, −1 wrong, 0 blank. You can move between questions and change answers; our simulator locks each answer once given, and only a skipped question comes back at the end. Difficulty rises through the test. No calculator.",
      covers: ["differences", "recurrences", "primes", "interleaved", "fractions", "disguised terms"],
      samples: [
        {
          q: "7, 9, 12, 17, 24, 35, ?",
          a: "48",
          how: "Differences 2, 3, 5, 7, 11 are the primes; next 13.",
        },
        {
          q: "10, 21, 54, 153, ?",
          a: "450",
          how: "Differences 11, 33, 99 triple, so add 297. Same rule: each term is 3 × previous − 9.",
        },
        {
          q: "3, 7, 24, 79, ?",
          a: "261",
          how: "Each term is 3 × previous + the one before: 3 × 79 + 24. The decoy is 237 (3 × 79 alone).",
        },
        {
          q: "2/5, 5/8, 8/11, 11/17, 17/23, 23/35, ?",
          a: "35/47",
          how: "Each numerator is the last denominator. Denominators step +3, +3, +6, +6, +12, so +12 again. Split fractions into two sequences.",
        },
        {
          q: "1, 4/2, 6/3, 3, 12/4, 15/5, ?",
          a: "4",
          how: "Simplify first: 1, 2, 2, 3, 3, 3. Each n appears n times. Watch for options that are also disguised (8/2 and 20/10).",
        },
      ],
      traps: [
        "options packed within 1-2 of the answer, so a nearly right rule still picks a wrong one",
        "fractions with one part right and the other off by one",
        "unsimplified fractions hiding whole numbers",
        "rules that look geometric but add the term before",
      ],
      strategy: [
        "Run a fixed checklist: differences, second differences, ratios, primes/squares/cubes, sums of the previous two, odd and even positions apart, numerator and denominator apart, simplify every term.",
        "Check your rule against every given term before you click. Under −1 an unchecked rule is close to a coin flip.",
        "Two passes: take anything that cracks in about 40 seconds, skip the rest, then come back. Early questions are easier, so bank them fast.",
        "Leave blank anything you could not verify: a blind 5-way guess is worth −0.6, and even a 3-way guess is −1/3.",
        "Memorise primes to 100, squares to 30, cubes to 12, powers of 2 to 2¹², and Fibonacci and Lucas numbers to about 200.",
      ],
      target: "No cutoff reported. On this simulator aim for a net 19 of 26 with at most one wrong.",
    },
    {
      name: "Fast Fire",
      official: "HackerRank Quantitative Trading Fast Fire",
      when: "After the numerical tests; reported as new for quant traders in 2026-27.",
      format:
        "About 20 questions in 15 minutes (about 45 s each), mostly multiple choice, one sitting, cheat detection, 7 days to start. Scoring not reported. No simulator on this site.",
      covers: ["probability", "statistics", "linear algebra", "machine learning", "reading code"],
      samples: [
        {
          q: "Two assets with variances 4 and 9 and correlation 0.5, held half and half. Portfolio variance?",
          a: "4.75",
          how: "wᵀΣw = 0.25·4 + 0.25·9 + 2·0.25·0.5·2·3 = 1 + 2.25 + 1.5.",
        },
        {
          q: "X and Y are independent with variances 4 and 9. Variance of 2X − Y?",
          a: "25",
          how: "4·4 + 9. Signs do not matter for independent variances.",
        },
        {
          q: "Eigenvalues of [[2, 1], [1, 2]]?",
          a: "1 and 3",
          how: "Trace 4, determinant 3: the roots of t² − 4t + 3.",
        },
        {
          q: "Which penalty can set coefficients exactly to zero, ridge or lasso?",
          a: "Lasso",
          how: "The L1 constraint has corners on the axes; L2 only shrinks.",
        },
        {
          q: "def f(x, acc=[]): acc.append(x); return acc. What does f(1) then print(f(2)) show?",
          a: "[1, 2]",
          how: "A default list is created once and shared across calls.",
        },
      ],
      traps: ["spending more than 45 seconds deriving one result", "switching tabs or using outside tools: cheat detection can end the application"],
      strategy: [
        "Learn the standard results so you apply, not derive: variance of sums and wᵀΣw, Bayes, moments of common distributions, 2×2 eigenvalues from trace and determinant, bias-variance, ridge vs lasso, cross-validation.",
        "Read Python snippets fast: integer division, aliasing, mutable defaults, slicing.",
        "Start it only when you can sit 15 quiet minutes in one go; you have 7 days.",
        "Only one source reports it for traders, so check your own invite before you spend much time here.",
      ],
    },
  ],
  interviews: [
    {
      round: "HR interview",
      format: "About 30 minutes, phone or video.",
      topics: ["why Flow", "how ETFs are priced and hedged", "Flow's business", "strengths and weaknesses", "pressure and teamwork"],
      examples: [
        {
          q: "How does an ETF's price stay close to the value of its basket?",
          a: "Market makers create or redeem units against the basket. When the ETF is rich they sell it, buy the basket and create; when cheap they buy it, redeem and sell the basket, until the gap is inside costs.",
        },
        {
          q: "What is Flow's core business, and why here rather than an options market maker?",
          a: "Liquidity in exchange-traded products across asset classes, plus fixed income, FX and digital assets. Tie your answer to ETF arbitrage and hedging.",
        },
      ],
    },
    {
      round: "Technical interview",
      format: "40-60 minutes, no pen, paper or calculator.",
      topics: ["ETF arbitrage", "leveraged ETFs", "index arithmetic", "expected value", "quoting"],
      examples: [
        {
          q: "An ETF's basket is worth 80.00, creating or redeeming costs 0.03 a share, and the ETF is bid at 80.15. What do you do and what do you make?",
          a: "Sell the ETF at 80.15, buy the basket at 80.00, deliver it to create units: 0.12 a share before execution risk. The no-arbitrage band is the basket value ± costs.",
        },
        {
          q: "An index goes up 5% then down 5%. Where are the index and a daily 3x ETF on it?",
          a: "Index 100 → 105 → 99.75, down 0.25%. The 3x ETF goes 100 → 115 → 97.75, down 2.25%: daily rebalancing adds exposure after up days and cuts it after down days.",
        },
        {
          q: "An index is up 1.2% and a stock that is 25% of it is up 3%. How did the rest do?",
          a: "1.2 = 0.25 × 3 + 0.75 × x, so x = 0.6%.",
        },
        {
          q: "You are paid a die's face in dollars, with one optional re-roll. Fair price?",
          a: "Keep 4-6, re-roll 1-3: (4 + 5 + 6)/6 + (3/6)(3.5) = 4.25.",
        },
      ],
    },
    {
      round: "Final round: ETF case study",
      format: "With two senior traders; analysis, updates as news arrives, then your recommendation. Sometimes a market-making game too.",
      topics: ["fair value vs NAV", "hedging instruments", "basis and currency risk", "presenting a view"],
      examples: [
        {
          q: "A client sold you a European equity ETF, and the basket's markets are shut. How do you cover the risk until they open?",
          a: "Short the closest liquid proxy (an index future or a similar ETF), sized by beta. Say what is left: basis between ETF and proxy, and currency if the proxy is in another one. Unwind into the basket at the open.",
        },
        {
          q: "Mid-case, a stock that is 15% of the ETF jumps 4%. How does your quote move?",
          a: "Fair value rises about 0.6% (0.15 × 4%). Shift both sides up by that, and widen if the jump is on news or the stock is hard to hedge.",
        },
      ],
    },
  ],
  screensFor: [
    "Arithmetic and pattern speed that stays accurate under negative marking",
    "Real ETF understanding: creation and redemption, NAV, hedging, leveraged-ETF path dependence",
    "Fast recall of standard statistics, linear algebra and ML results",
    "Quick decisions with no pen and paper",
    "Presenting a trading view clearly",
    "Motivation specific to Flow and to ETFs",
  ],
  plan: [
    "Start with the focus drills 'decimals', 'missing operand (a ∘ ? = c)', 'fractions' and 'percentages' until each scores 11 of 12, then move to the math test simulator.",
    "Math test simulator daily: reach a net 42+ of 60 with 2 or fewer wrong, three days running, before you apply. If your invite says 80 in 8, also run the 80 in 8 simulator on the Optiver page; it takes 2 off a wrong answer and allows no blanks, so a net score that holds there holds here. Keep practising the leave-it-blank rule on the Flow simulator.",
    "Sequences: read /trader/learn/seq, run the focus drills 'recurrences (each term from the last two)', 'fraction sequences', 'two interleaved sequences' and 'squares, cubes, primes', then the sequences test simulator until you net 19+ of 26 with at most one wrong.",
    "Once a week sit both simulators back to back, maths first, as in the real sitting.",
    "Fast Fire: a one-page sheet of standard results; the Green Book (Zhou) chapters 3 and 4 for linear algebra and probability; ISLR chapters 5 and 6 for cross-validation, ridge and lasso. Drill 45-second questions.",
    "ETFs: The ETF Handbook (Abner), which Flow itself recommends. Be able to explain creation and redemption, NAV vs price, the arbitrage band, hedging with futures or correlated ETFs and leveraged-ETF decay in 60 seconds each. /trader/learn/arb covers the arbitrage logic.",
    "Index and hedge arithmetic: weights times moves in your head; the 'percentages' and 'estimating a calculation' focus drills keep it quick.",
    "Market making: the three dice and five cards games on the drills tab, for quoting and moving your market after trades.",
    "Make a 3-minute case template (fair value, mispricing, hedge, risks, recommendation) and present two practice cases aloud.",
    "Apply in the first week the New York posting appears (mid-July), with a 'why Flow' built on ETFs and the firm's growth areas.",
  ],
  timeline:
    "The New York Summer 2027 internship posting was live by about 17 July 2026 and gone from Greenhouse by mid-September; the Summer 2026 one came down on 27 August 2025. Apply in July. The posting quotes 5-10 weeks from application to offer. Graduate hiring is rolling with four intakes a year, for penultimate and final-year students. No insight programme is reported; Flow sponsors the UChicago Trading Competition, the easiest way to meet them as a first or second year.",
  disagreements: [
    "Math test size: older reviews and an older Flow page say 75 questions in 10 minutes; 2024-26 reports say 60 in 6 (Europe) or 80 in 8 (New York, Hong Kong). The newer figures are more likely current, and all run at about 6-8 seconds a question.",
    "Cutoff: '72 of 120' (2020 Glassdoor), 'about 60%' (a candidate who failed at 46%), tradermath's practice pass of 55. None is official; the safe reading is a clear majority right with very few wrong.",
    "Order of early rounds: Flow's own page puts the numerical test before the recruiter interview; QuantVault puts a recruiter screen first. We follow Flow's page.",
    "Case format: some reviewers solved alone and then discussed, one had 45 minutes of prep and about 2 hours with two traders, prep sites add a presentation and sometimes a market-making game. Expect ETF pricing and hedging either way.",
    "Length: the postings say 5-8 weeks (2026) and 5-10 weeks (2027); Glassdoor averages about 21 days. The postings are more relevant for the New York internship.",
    "Fast Fire for traders is reported only by tradermath; QuantVault reports only the researcher version. Treat it as likely but unconfirmed.",
    "Chicago: Extern lists a Chicago office, but Flow's own careers pages name only New York in the US and no Chicago desk was found. We treat New York as the US seat.",
  ],
  sources: [
    { label: "tradermath: navigating the Flow Traders interview", url: "https://www.tradermath.org/articles/navigating-the-flow-traders-interview" },
    { label: "tradermath: Flow Traders practice page", url: "https://www.tradermath.org/practice/firms/flow-traders" },
    { label: "tradermath: Flow math test", url: "https://www.tradermath.org/mental-math/flow-traders/math-test/realistic-test-mode/lobby" },
    { label: "tradermath: Flow sequences test", url: "https://www.tradermath.org/sequences/flow-traders/sequence-test/realistic-test-mode/lobby" },
    { label: "tradermath: ETF arbitrage brainteaser", url: "https://www.tradermath.org/brainteasers/etf-arbitrage-i" },
    { label: "Flow Traders: graduates", url: "https://flowtraders.com/careers/graduates/" },
    { label: "Flow Traders: careers", url: "https://www.flowtraders.com/careers" },
    { label: "Flow Traders: graduate QR posting (removed)", url: "https://flowtraders.com/careers/job-description/5749162" },
    { label: "OpenQuant: NY intern 2027 posting", url: "https://openquant.co/job/quantitative-trading-intern-summer-2027-flow-traders/3727" },
    { label: "Built In NYC: intern 2027 posting", url: "https://www.builtinnyc.com/job/quantitative-trading-intern-summer-2027/10104724" },
    { label: "Built In NYC: intern 2026 posting", url: "https://www.builtinnyc.com/job/trading-intern-summer-2026/6880940" },
    { label: "QuantVault: Flow online assessment", url: "https://quantvault.org/flow-traders-oa.html" },
    { label: "QuantVault: Flow interview guide", url: "https://quantvault.org/flow-traders-interview-guide.html" },
    { label: "QuantVault: ETF market-making interview", url: "https://quantvault.org/flow-traders-etf-market-making-interview.html" },
    { label: "TradingInterview: Flow Traders", url: "https://www.tradinginterview.com/firms/flow-traders/" },
    { label: "Extern: Flow internship guide", url: "https://www.extern.com/post/flow-traders-internship-guide" },
    { label: "WSO: Flow final round case study", url: "https://www.wallstreetoasis.com/forum/trading/flow-traders-final-round-case-study" },
    { label: "UChicago Trading Competition sponsors", url: "https://tradingcompetition.uchicago.edu/sponsors.html" },
    { label: "Glassdoor: Flow review (2025)", url: "https://www.glassdoor.com/Interview/Flow-Traders-Interview-E258344-RVW80972521.htm" },
    { label: "Glassdoor: Flow review (case study)", url: "https://www.glassdoor.com/Interview/Flow-Traders-Interview-E258344-RVW82578831.htm" },
    { label: "Glassdoor: Flow review (cutoff)", url: "https://www.glassdoor.com/Interview/Flow-Traders-Interview-E258344-RVW24765852.htm" },
  ],
  checked: "2026-12",
};

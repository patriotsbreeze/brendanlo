import type { FirmGuide } from "./types.ts";

/* All Options. A battery of short tests, a HackerRank for quant roles, then
 * options-heavy interviews. Every sample answer was checked by script. */
export const allOptions: FirmGuide = {
  slug: "all-options",
  name: "All Options",
  short: "AO",
  kind: "Options market maker (prop)",
  hq: "Amsterdam",
  offices: ["Austin", "Amsterdam"],
  about:
    "All Options is an Amsterdam proprietary trading firm, founded in 1998, that makes markets in equity options. It has about 100 people, nearly half of them traders, and its US office is in Austin, Texas. Since about 2019 it has moved toward quantitative trading, so its tests and interviews mix options theory with simulation, statistics and machine learning.",
  roles: [
    "Quantitative Intern (Austin, Summer 2027, 10 weeks)",
    "Graduate Quantitative Trader (Austin, February or August 2027 start; Amsterdam)",
    "Graduate Quantitative Researcher (Austin)",
    "Graduate Trader (Amsterdam, March or September 2027 start)",
    "Developer roles",
  ],
  process: [
    {
      stage: "Application",
      what: "Apply on All Options' own site with a CV and a cover letter. Apply to one graduate role only: several applications are merged into one, and a rejection blocks the same or a similar role for six months.",
      format:
        "CV + cover letter. US roles need current US work authorisation, with no visa sponsorship. The Austin intern posting wanted juniors or above graduating December 2027 to June 2028.",
      tips: [
        "Amsterdam postings ask the letter to add something the CV does not and to end with the sentence 'I want to become a trader because...', completed in your own words. Do exactly that.",
        "Know the firm before you write: options market making, about 100 people, the shift toward quant trading.",
      ],
    },
    {
      stage: "Online assessment battery",
      what: "Three to five short timed tests on All Options' own platform; your invite names yours. 2026 reports: sequences, multitasking and a reaction test, plus a maths test for some roles.",
      format: "Sequences 26 in about 25 min; multitasking about 6 min; reaction about 5 min at about 2.5 s a figure; maths 80 in 8 min.",
      tips: [
        "A 10-question probability test (3 minutes each, +1 / −1 / 0) appears only in older reports. Prepare it only if your invite names it.",
        "The Austin intern posting mentions only a CV and letter screen, and most test reports come from Amsterdam candidates. Expect the battery anyway.",
      ],
    },
    {
      stage: "HackerRank coding (quant roles)",
      what: "Sent after you pass the battery. Quant traders get two Monte Carlo simulation problems, then 15 multiple-choice questions on ML, statistics, option Greeks and Python.",
      format: "Coding 60 minutes (Python or C++), then multiple choice 30 minutes, on separate clocks.",
      tips: ["Other roles have had easy-to-medium algorithm problems here instead."],
    },
    {
      stage: "HR interview",
      what: "Motivation, fit and basic trading knowledge.",
      format: "30-45 minutes, phone or video.",
      tips: ["Expect 'what does a market maker do' and 'what are calls and puts', and be honest about other processes."],
    },
    {
      stage: "Technical interview",
      what: "Two traders: mental maths, brainteasers and probability, a market on an unknown value, and more options theory than most firms ask (breakevens, Greeks, hedging, implied vol, arbitrage).",
      format: "45-60 minutes, video or in person.",
      tips: ["They push back on purpose. Stay steady and keep reasoning aloud.", "Open with a crisp introduction and have questions ready for the traders."],
    },
    {
      stage: "Superday",
      what: "Senior staff re-test the technical and fit material with deeper options scenarios and open prompts, such as a strategy you find interesting.",
      format: "A full day on site, or a long video call if you are far away.",
      tips: ["Graduates who join do a six-month programme: four weeks of options theory and systems as a cohort, then the desk."],
    },
  ],
  tests: [
    {
      name: "Sequences test",
      official: "All Options number sequences test",
      drill: "allopts-sequences",
      when: "Online battery, first stage.",
      format:
        "26 next-term questions in about 25 minutes (about 58 s each). 5 choices, +1 right, −1 wrong, 0 blank. Come back to skipped ones if the platform allows. No calculator.",
      covers: ["differences", "recurrences", "interleaved", "fractions", "factorials"],
      samples: [
        { q: "4, 9, 20, 37, 60, ?", a: "89", how: "Differences 5, 11, 17, 23 rise by 6, so add 29." },
        { q: "1, 4, 6, 11, 18, ?", a: "30", how: "Each term is the sum of the two before plus 1: 11 + 18 + 1." },
        {
          q: "3/4, 10/7, 17/8, 24/11, 31/12, ?",
          a: "38/15",
          how: "Numerators +7. Denominators alternate +3, +1. Decoys keep one half right and shift the other by one.",
        },
        { q: "4, 7, 13, 25, 49, ?", a: "97", how: "Differences double: 3, 6, 12, 24, so add 48. Same as 2 × previous − 1." },
      ],
      traps: ["options within 1-2 of the answer", "fractions with one part off by one", "a doubling rule that is really 'double, then subtract 1'"],
      strategy: [
        "Answer only once the rule checks on every term. A blind 5-way guess is worth −0.6; leave it blank.",
        "Use a fixed checklist: differences, second differences, ratios, primes/squares/factorials, sums of the previous two, odd and even positions, numerator and denominator apart, simplify.",
        "First pass at about 40 seconds each, then return to the skipped ones with what is left.",
        "Flow Traders gives the same shape of test, so one routine covers both firms.",
      ],
      target: "No cutoff reported. On this simulator aim for a net 19 of 26 with at most one wrong.",
    },
    {
      name: "Math test",
      official: "All Options mental maths test (some roles)",
      drill: "allopts-math",
      when: "Online battery, only if your invite lists it.",
      format:
        "80 multiple-choice questions in 8 minutes (6 s each), 4 choices, no calculator and no scratch paper. Scoring not reported; this simulator takes nothing off for a wrong answer and makes you answer each one.",
      covers: ["decimals", "fractions", "percentages", "times tables", "missing operand"],
      samples: [
        { q: "3.6 × 25", a: "90", how: "×25 is ×100 then ÷4: 360 / 4." },
        { q: "5/8 of 96", a: "60", how: "96 / 8 = 12, × 5." },
        { q: "0.61 − 0.075", a: "0.535", how: "In thousandths: 610 − 75 = 535." },
        { q: "? + 0.38 = 0.91", a: "0.53", how: "91 − 38 in hundredths." },
        { q: "14% of 650", a: "91", how: "10% is 65, 4% is 26." },
      ],
      traps: ["decimal-place decoys", "borrow slips one ten off", "the sum offered for a difference"],
      strategy: [
        "Find out the scoring from the invite. If wrong answers cost nothing, answer every question; if they cost a point, practise on the Flow Traders math simulator instead, which takes 1 off and lets you leave blanks.",
        "No paper means fraction-decimal pairs and ×25, ×125, ×5 tricks must be recall, not work.",
        "Estimate the size first to throw out options a decimal place off, then compute.",
        "Hold 6 seconds a question: 20 done by 2:00, 40 by 4:00.",
      ],
      target: "No cutoff reported; older reviewers called it easy. On this simulator aim for 60+ of 80.",
    },
    {
      name: "Multitasking test",
      official: "All Options multitasking test",
      when: "Online battery; new in 2026 reports.",
      format:
        "About 6 minutes. Click both copies of each repeated number in lists of four-digit numbers (rows of 5, 0-2 pairs a row) while spoken questions arrive; answer them on a grid of 15 buttons that changes. About 1 in 5 questions must be answered at an exact clock time. Missed pairs, false clicks and clicking with no question open cost points; only your first click counts. Audio only. No simulator here.",
      covers: ["divided attention", "visual scanning", "listening", "lookups", "timing"],
      samples: [
        {
          q: "A row reads 3528, 3582, 7140, 3528, 7104. What do you click?",
          a: "Both 3528s, nothing else",
          how: "Shortlist by the first two digits, then confirm the last two. 3582 and 7104 are swapped near-copies, and a false click costs points.",
        },
        {
          q: "A voice says: when the clock shows 2:15, give the term after 5, 9, 13, 17.",
          a: "21, clicked during 2:15",
          how: "Solve at once, jot '2:15 → 21', go back to the lists, and click in the middle of that second. These come 30-55 seconds ahead.",
        },
        {
          q: "A voice asks which city a colleague works in.",
          a: "Open contacts, read it, answer, close",
          how: "The contacts and schedule overlays cover the lists and stop your main score while open.",
        },
      ],
      traps: ["near-copies that differ by one digit or a swap", "clicking an answer with no question open", "leaving an overlay open", "the button grid changing mid-run", "missing the exact second while deep in a list"],
      strategy: [
        "Keep the lists moving: they are your base score, and questions only interrupt them.",
        "Write each timed question's time and answer the moment you hear it.",
        "Scan rows with one fixed method (first two digits, then last two) instead of reading each number in full.",
        "Practise with audio and headphones in a quiet room; the real questions have no text.",
      ],
    },
    {
      name: "Reaction test",
      official: "All Options reaction test",
      when: "Online battery; new in 2026 reports.",
      format:
        "About 5 minutes, about 2.5 s a figure: four figures in a row and one below; press one key for 'it is one of the four' and another for 'it is not'. A time-out scores nothing; no feedback during the run. No simulator here.",
      covers: ["visual matching", "rotation", "mirror images", "speed"],
      samples: [
        {
          q: "The figure below is one of the four, turned a quarter turn.",
          a: "No match (under the exact-copy rule)",
          how: "In tradermath's model a match needs the same shape and the same turn. Read the rule on the first screen; see the disagreement below.",
        },
        {
          q: "The figure below is a mirror image of one of the four.",
          a: "No match",
          how: "A mirror is a different figure under every reported rule. Check which side the odd square or tail sits on.",
        },
        {
          q: "The figure below is the third figure, same shape and same turn.",
          a: "Match",
          how: "Anchor on one feature (where the long bar or the stray square points) and compare only that across the four.",
        },
      ],
      traps: ["turned copies that look familiar", "mirror copies", "line-figure versions where the turn is harder to read"],
      strategy: [
        "Decide on one feature, not a full comparison; that fits in 2.5 seconds.",
        "Never let a figure time out if a wrong answer costs no more than a blank.",
        "Practise both block (five-square) and line figures.",
      ],
    },
    {
      name: "Monte Carlo coding",
      official: "HackerRank, programming part of the quant trader test",
      when: "After the battery, quant roles only.",
      format:
        "2 problems in 60 minutes, Python or C++, judged on hidden test cases with time limits, so a slow but correct simulation fails the large case. No simulator here.",
      covers: ["Monte Carlo", "option pricing", "games of chance", "fast loops"],
      samples: [
        {
          q: "Price a 1-year at-the-money European call (spot 100, volatility 20%, zero rates) by simulating Euler-stepped price paths.",
          a: "About 7.97",
          how: "Average max(S_T − K, 0) and discount. The Black-Scholes value is 7.97; with 20,000 paths the standard error is about 0.1. Precompute σ√dt and the drift outside the loop, and keep a running sum instead of storing paths.",
        },
        { q: "By simulation, how many uniform(0, 1) draws does it take on average for the running sum to pass 1?", a: "e ≈ 2.718", how: "A tight loop with locals; check the standard error before trusting the digits." },
        {
          q: "Simulate doubling your bet on red after each loss at European roulette, with a bankroll cap. Average final bankroll?",
          a: "A little below the start",
          how: "Each spin loses 1/37 of the stake on average, and no betting pattern changes that. Stop a run early when the bankroll cannot cover the next bet.",
        },
      ],
      traps: ["correct code that times out on the last case", "relying on numpy where it is missing or not allowed"],
      strategy: [
        "Write plain loops fast: bind random functions to local names, avoid calls and appends in the inner loop. Vectorise with numpy when it is available.",
        "The statement gives every formula you need; read it twice.",
        "Run the small case first, then time the large one before submitting.",
      ],
    },
    {
      name: "Quant multiple choice",
      official: "HackerRank, multiple-choice part of the quant trader test",
      when: "Straight after the coding part, on its own clock.",
      format:
        "15 questions in 30 minutes, 4 choices, back-navigation allowed. Scoring not reported; no sign of negative marking. No simulator here.",
      covers: ["machine learning", "statistics", "Greeks", "Python output"],
      samples: [
        {
          q: "A boosted regression model (squared-error loss) adds one tree per round. What is the new tree trained on?",
          a: "What the current model still gets wrong: its residuals",
          how: "For squared error the negative gradient is the residual. An option about resampling with replacement describes bagging, not boosting.",
        },
        {
          q: "X is uniform on (−1, 1) and Y = X². Correlated? Independent?",
          a: "Uncorrelated, but not independent",
          how: "Cov = E[X³] − E[X]·E[X²] = 0 because X is symmetric about 0, yet knowing X fixes Y exactly.",
        },
        {
          q: "You are delta-neutral and long gamma; the stock drops 3%. What hedge trade do you do?",
          a: "Buy stock",
          how: "Long gamma means your delta falls as spot falls, so you are now short delta. Long gamma buys after falls and sells after rises.",
        },
        { q: "European put, far in the money, no dividends, expiring tomorrow. Delta?", a: "About −1", how: "It will almost surely be exercised, so it loses a dollar for each dollar the stock gains." },
        {
          q: "c = Counter('abracadabra'); print(c.most_common(1), c['z'])",
          a: "[('a', 5)] 0",
          how: "most_common returns a list of (item, count) tuples, and a missing key in a Counter gives 0, not an error.",
        },
      ],
      traps: ["zero correlation read as independence", "re-hedging in the wrong direction", "list of tuples vs a tuple in printed output", "boosting confused with bagging"],
      strategy: [
        "About 2 minutes each: answer every one, flag doubtful ones and come back, since you can.",
        "Know the Greeks by direction: how delta, gamma, vega and theta move with spot and with time to expiry (at-the-money gamma rises near expiry, vega falls).",
        "Run small snippets with sorted, zip, comprehensions, Counter, defaultdict and itertools until the output never surprises you.",
      ],
    },
  ],
  interviews: [
    {
      round: "HR interview",
      format: "30-45 minutes, phone or video.",
      topics: ["why All Options", "what a market maker does", "calls and puts", "following markets"],
      examples: [
        {
          q: "What does a market maker do and how does it earn money?",
          a: "It quotes a bid and an offer all day, earns the spread on trades that net out, and hedges the risk it is left with. Tie it to All Options' equity options and its quant shift.",
        },
        {
          q: "What is the difference between a call and a put?",
          a: "A call is the right to buy at the strike, a put the right to sell; the buyer pays a premium for the right.",
        },
      ],
    },
    {
      round: "Technical interview",
      format: "45-60 minutes with two traders.",
      topics: ["option payoffs and breakevens", "Greeks and hedging", "put-call parity", "probability", "making a market"],
      examples: [
        {
          q: "You buy a 50-strike straddle: call 2.40, put 1.90. Breakevens and maximum loss?",
          a: "Premium 4.30, so breakevens 45.70 and 54.30. Maximum loss 4.30 if the stock sits at 50 at expiry.",
        },
        {
          q: "You pay 1.80 for a 50/55 call spread. Breakeven, maximum profit, maximum loss?",
          a: "Breakeven 51.80; maximum profit 5 − 1.80 = 3.20 above 55; maximum loss 1.80 below 50.",
        },
        {
          q: "Stock 52, rates near zero, the 50-strike call is 3.40. Where should the 50 put be?",
          a: "C − P = S − K, so P = 3.40 − 2 = 1.40. Any other price is a conversion or reversal arbitrage.",
        },
        {
          q: "You deal 5 cards from 84 distinct numbered cards and get paid if they come out in strictly rising or falling order. Entry is $1. Fair payout?",
          a: "$60: only 2 of the 120 orders of any 5 cards win, so the chance is 1/60.",
        },
      ],
    },
    {
      round: "Superday",
      format: "A full day with several team members and senior staff.",
      topics: ["options strategy scenarios", "risk on large trades", "a strategy you like", "fit"],
      examples: [
        {
          q: "How would you make markets in options on a thinly traded stock?",
          a: "Wider spreads, a careful vol estimate, hedging costs built in, tight inventory limits and extra care with informed flow.",
        },
        {
          q: "A client wants a price on a very large option trade. What risks do you weigh?",
          a: "What the client knows, slippage hedging the underlying, concentrated gamma and vega, liquidity and pin risk. Quote wider and hedge in pieces.",
        },
      ],
    },
  ],
  screensFor: [
    "Speed and divided attention (multitasking and reaction tests)",
    "Accuracy under negative marking on sequences",
    "Options intuition: payoffs, Greeks, hedging, volatility",
    "Practical code: fast, correct Monte Carlo",
    "Statistics and ML literacy for the quant shift",
    "Composure when challenged, and real interest in the firm",
  ],
  plan: [
    "Options first, before you apply: payoffs and breakevens of straddles, strangles, spreads and butterflies, put-call parity, the Greeks and delta hedging. Natenberg's Option Volatility and Pricing (the payoff, Greeks, hedging and synthetics chapters) and the Green Book's chapter 6.",
    "Sequences: read /trader/learn/seq, run the focus drills 'recurrences (each term from the last two)', 'differences (arithmetic, 2nd order)' and 'fraction sequences', then the sequences test simulator until you net 19+ of 26 with at most one wrong.",
    "If your invite lists maths: the math test simulator until you score 60+ of 80, plus the focus drills 'decimals' and 'fractions'. Without paper, practise holding every intermediate number in your head.",
    "Multitasking: the focus drills 'task switching' and 'working memory', then an audio dual-task trainer (tradermath has one); track false clicks and missed seconds.",
    "Reaction: the 'perceptual speed' focus drill and a rotation/mirror matcher at 2.5 seconds a figure until turned copies stop catching you.",
    "Quant roles: write 5-10 timed Monte Carlo programs in plain Python (option pricing, betting systems, dice games), then speed up the inner loop until the large cases run fast.",
    "For the multiple choice: a Greeks direction sheet, ISLR chapter 8 (trees, bagging, boosting), and Python output prediction.",
    "Market making: read /trader/learn/mm, then the three dice, five cards and mixed markets games on the drills tab, saying your quotes aloud.",
    "Write the cover letter the way they ask, and apply to only one role.",
  ],
  timeline:
    "Graduate roles for 2027 starts (Austin February or August, Amsterdam March or September) were open in late 2026. The Austin Summer 2027 intern posting came down on 9 November 2026, so US intern hiring runs through the autumn before the summer. Candidates report 6-8 weeks from application to offer; no official dates. All Options sponsors the UChicago Trading Competition, a way to meet them early.",
  disagreements: [
    "Reaction test rule: tradermath's model of the test counts a turned copy as no match; another prep site's example counts turns as matches and only mirrors as different. Read the instructions on the first screen. We follow tradermath, which models the test in more detail.",
    "Number of stages: tradermath lists five (battery, HackerRank, HR, technical, superday); TradingInterview lists four with a coding assignment inside the first round. Both fit if coding belongs to the online stage for quant roles.",
    "Difficulty: around 2020, reviewers called the first test an easy maths test; 2026 reports describe a heavier battery with new multitasking and reaction tests. The newer one is more likely current.",
    "Maths test size (80 in 8) comes from one source; TradingInterview gives only about 8 minutes.",
    "The probability test (10 questions, 3 minutes each) shows up only in older reports.",
    "Length: Glassdoor reviewers report 6 and 8 weeks; Glassdoor's average is about 60 days on only four reports.",
    "US internship: the Austin posting describes only a CV and letter screen, while the test reports come mostly from Amsterdam. Not confirmed for Austin interns.",
  ],
  sources: [
    { label: "tradermath: All Options interview guide", url: "https://www.tradermath.org/articles/all-options-interview-guide" },
    { label: "tradermath: All Options practice page", url: "https://www.tradermath.org/practice/firms/all-options" },
    { label: "tradermath: All Options quant test", url: "https://www.tradermath.org/online-assessments/all-options-quant-test/lobby" },
    { label: "tradermath: All Options math test", url: "https://www.tradermath.org/mental-math/all-options/math-test/realistic-test-mode/lobby" },
    { label: "tradermath: multitasking trainer", url: "https://www.tradermath.org/multitasking/dashboard" },
    { label: "tradermath: shape match", url: "https://www.tradermath.org/shape-match/dashboard" },
    { label: "tradermath: 84 cards", url: "https://www.tradermath.org/brainteasers/84-cards" },
    { label: "All Options: careers", url: "https://www.alloptions-international.com/careers/" },
    { label: "All Options: graduate trader", url: "https://www.alloptions-international.com/vacancies/graduate-trader/" },
    { label: "All Options: graduate quantitative trader", url: "https://www.alloptions-international.com/vacancies/graduate-quantitative-trader/" },
    { label: "All Options: graduate quantitative trader (Austin)", url: "https://www.alloptions-international.com/vacancies/graduate-quantitative-trader-2/" },
    { label: "All Options: graduate quantitative researcher", url: "https://www.alloptions-international.com/vacancies/graduate-quantitative-researcher/" },
    { label: "Built In Austin: quantitative intern", url: "https://www.builtinaustin.com/job/quantitative-intern/10960163" },
    { label: "TradingInterview: All Options", url: "https://www.tradinginterview.com/firms/all-options/" },
    { label: "TradingInterview: All Options online assessment", url: "https://www.tradinginterview.com/courses/company-preparations-course/lessons/all-options/topic/round-1-online-assessment-ao/" },
    { label: "TradingInterview: All Options technical interview", url: "https://www.tradinginterview.com/courses/company-preparations-course/lessons/all-options/topic/round-3-technical-interview-ao/" },
    { label: "UChicago Trading Competition sponsors", url: "https://tradingcompetition.uchicago.edu/sponsors.html" },
    { label: "Glassdoor: All Options review", url: "https://www.glassdoor.com/Interview/AllOptions-Interview-E651185-RVW104515781.htm" },
    { label: "Glassdoor: All Options review (older)", url: "https://www.glassdoor.com/Interview/AllOptions-Interview-E651185-RVW14280512.htm" },
  ],
  checked: "2026-12",
};

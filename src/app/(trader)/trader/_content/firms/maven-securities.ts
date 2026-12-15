import type { FirmGuide } from "./types.ts";

/* Maven Securities. One numerical test with four sections (typed since the
 * 2027 cycle), games for some programmes, then card-game interviews. Every
 * sample answer was checked by script. */
export const mavenSecurities: FirmGuide = {
  slug: "maven-securities",
  name: "Maven Securities",
  short: "MV",
  kind: "Options market maker (employee-owned)",
  hq: "London",
  offices: ["Chicago", "London", "Amsterdam"],
  about:
    "Maven is a London market maker in listed derivatives, founded in 2011 and wholly owned by its staff. It is among the top liquidity providers in fixed-income options such as Bund, Euribor and SONIA options, and has added multi-strategy and systematic trading. Its Chicago office trades in the Cboe SPX options pit. It is much smaller than the firms it recruits against and weighs culture fit heavily.",
  roles: [
    "Trader Summer Internship (Chicago, 9 weeks from June 2027, $110k base pro rata plus $5,000 or housing)",
    "Graduate Floor Trader (Chicago, Cboe SPX pit, $150k-190k total)",
    "Trader Summer Internship (London, Amsterdam)",
    "Graduate Trader, Quantitative Researcher, Technology",
    "Women in Technology Spring Week (London, 12-16 April 2027)",
  ],
  process: [
    {
      stage: "Application",
      what: "Apply through Maven's Emerging Talent programme: spring weeks, summer internships and graduate roles in trading, quant research and technology.",
      format: "Online application. One Emerging Talent application per year across London, Amsterdam and Chicago, so pick the office first.",
      tips: [
        "The Chicago internship opened in early August 2026 and held finals in early October: one of the earliest Chicago trading internships to close. Be ready by August.",
        "Interns are considered for the Chicago graduate trader programme.",
      ],
    },
    {
      stage: "Arctic Shores games",
      what: "Short game-based tasks on attention, memory, reaction speed and risk taking, for some programmes, about a week before the numerical test.",
      format: "About 5 tasks, about 50 minutes in all (2025 cycle). Each area is scored out of 4; no answer key.",
      tips: ["Chicago graduate candidates reportedly skip them, though other US candidates have described reaction and memory games."],
    },
    {
      stage: "Numerical test",
      what: "One proctored sitting with four timed sections: probability, mental maths, sequences and estimation. A break screen between sections lets you start each when ready.",
      format:
        "Typed answers, no calculator, no paper, webcam on. Probability 20 in 10 min; maths 50 in 5 min; sequences 20 in 4 min; one 80% interval in 2 min with your reasoning spoken aloud. Older multiple-choice version: 50 maths in 5 min, 30 sequences in 6 min.",
      tips: [
        "The probability part varies: 2025 to early-2026 reports describe a separate 18-question multiple-choice test in 30 minutes with −1 a wrong answer, and a London September 2026 report had 15 in 40 minutes (details under the probability test).",
        "You accept a confidentiality agreement: no sharing questions, no AI or outside help.",
        "Quant researchers report an online coding test, then a first interview of about 45 minutes on Python, stochastic calculus and options.",
      ],
    },
    {
      stage: "HackerRank coding (some programmes)",
      what: "A coding test sent to some programmes after the numerical test.",
      format: "Invites came 4-5 business days after the numerical test in September 2026. Maven links a practice test.",
    },
    {
      stage: "Video interview",
      what: "Recorded answers with no live interviewer, mostly on motivation. One 2026 intern instead got quick maths, teasers and probability.",
      format: "On-demand video, about 15-20 minutes.",
      tips: ["Answering once with no feedback is its own skill. Record yourself beforehand."],
    },
    {
      stage: "HR and technical interview",
      what: "A live round with a trader: a short fit section, then mental maths with percentages, probability, brainteasers, and sometimes a first market-making game without paper, an interval estimate or a huge-number comparison.",
      format: "15-40 minutes.",
    },
    {
      stage: "Final round",
      what: "Senior traders: a brainteaser whose answer becomes the thing you make a market in (usually cards), expected-value games with cards, dice and coins, timed Fermi questions, sometimes a re-sit of the tests, then fit interviews on Maven's values.",
      format: "1-4 hours, in person or video, no pen and paper for the games.",
      tips: ["Specific, real interest in Maven counts for more here than at bigger firms: know employee ownership, the fixed-income options strength and the SPX pit."],
    },
  ],
  tests: [
    {
      name: "Mental maths",
      official: "Maven numerical test, maths section",
      drill: "maven-numerical",
      when: "Second section of the numerical test.",
      format:
        "50 typed answers in 5 minutes (6 s each), but the page makes you scroll and click into each box, which costs 1-3 s a question. No calculator, no paper. No negative marking reported. Older version: 50 multiple-choice with 5 options, a click moves you on.",
      covers: ["4-digit addition and subtraction", "decimals", "2-digit products", "percentages", "missing factor"],
      samples: [
        { q: "2847 − 6193", a: "−3346", how: "Subtract small from large (6193 − 2847) and put the minus sign back." },
        { q: "2468 + 573.4", a: "3041.4", how: "Add the whole numbers and carry the .4 across untouched." },
        { q: "42 × 3 = 7 × ?", a: "18", how: "Cancel, don't multiply out: 42 / 7 = 6, × 3." },
        { q: "35% of 1240", a: "434", how: "10% is 124; 30% is 372, 5% is 62." },
        { q: "34 × 36", a: "1224", how: "Around the midpoint: 35² − 1² = 1225 − 1." },
      ],
      traps: [
        "dropping the minus sign when the second number is bigger",
        "misaligning decimals when only one term has them",
        "multiplying out both sides of a missing-factor question",
        "a pace that works on a fast practice page but not on the slow real one",
      ],
      strategy: [
        "Aim for 3-4 seconds of thinking per question so the clicking still fits in 6.",
        "Practise the input itself (click, type, move on) until it costs no thought.",
        "Missing factors: cancel common factors across the equals sign.",
        "Products of close numbers: difference of squares around the midpoint; know squares to 50.",
        "In the older multiple-choice version, power comparisons appeared (4⁷ = 16,384 beats 5⁶ = 15,625): know powers of 2 to 2²⁰ and small powers of 3-7, and use last digit plus size to drop options.",
      ],
      target: "No cutoff reported. On this simulator aim for 40+ of 50, which leaves room for the slower real page.",
    },
    {
      name: "Sequences",
      official: "Maven numerical test, sequences section",
      drill: "maven-sequences",
      when: "Third section of the numerical test.",
      format:
        "20 typed answers in 4 minutes (12 s each): find the wrong term, the odd one out, the next letter or the next number. No calculator. Older version: 30 multiple-choice in 6 minutes. The simulator here asks only next numbers, so practise the other kinds on paper.",
      covers: ["wrong term", "odd one out", "letter steps", "word initials", "next term"],
      samples: [
        {
          q: "One term is wrong: 3, 4, 6, 10, 18, 32, 66",
          a: "32",
          how: "The gaps should double (1, 2, 4, 8, 16, 32), which needs 34. Fixing it makes 66 fit too, which confirms it.",
        },
        { q: "Odd one out: 37, 53, 61, 87, 71, 43", a: "87", how: "All primes except 87 = 3 × 29 (digit sum 15 is divisible by 3)." },
        { q: "Next: C, H, M, R, W, ?", a: "B", how: "+5 each step with wrap-around: W is 23, 23 + 5 = 28, which is 2." },
        { q: "Next: O, T, T, F, F, S, S, E, ?", a: "N", how: "First letters of One, Two, Three, ... Eight, Nine." },
        {
          q: "One term is wrong: 4, 6, 10, 16, 27, 42",
          a: "27",
          how: "Each term is the sum of the two before; 26 belongs there, and then 16 + 26 = 42 checks.",
        },
      ],
      traps: ["a surface property (all prime but one) that is not the rule", "assuming the wrong term is the last one", "forgetting the alphabet wraps"],
      strategy: [
        "Wrong-term questions: find the rule every term but one obeys, then check that fixing that one repairs the whole chain.",
        "Primality in one glance: digit sum for 3, then 7, 11, 13; know the primes below 100.",
        "Learn the word-initial families (numbers, ordinals, days, months, planets) so they are instant.",
        "12 seconds each: if no rule shows in about 15 seconds, type your best guess and move on; nothing is taken off.",
      ],
      target: "No cutoff reported. On this simulator aim for 14+ of 20.",
    },
    {
      name: "Probability",
      official: "Maven numerical test, probability section",
      drill: "maven-probability",
      when: "First section of the numerical test; some candidates get a separate, longer multiple-choice version instead.",
      format:
        "Inside the numerical test: 20 typed answers in 10 minutes (30 s each), fraction or decimal, no penalty reported. Separate version: 18 multiple-choice (5 options) in 30 minutes, −1 a wrong, 0 blank (London November 2025, Chicago graduate January 2026); a London September 2026 variant had 15 in 40 minutes with paper.",
      covers: ["complements", "Bayes", "waiting times", "coupon collector", "logic puzzles"],
      samples: [
        {
          q: "Roll a fair die until two 6s come up in a row. Expected number of rolls?",
          a: "42",
          how: "For two in a row of a face with chance 1/n, the wait is n + n² = 6 + 36. Maven's own sample uses an 8-sided die (answer 72); 64 is the decoy you get by ignoring overlap.",
        },
        { q: "Roll 3 dice. Chance of at least one six?", a: "91/216", how: "1 − (5/6)³ = 1 − 125/216." },
        {
          q: "5% of parts are faulty. A scanner flags 90% of faulty parts and 10% of good ones. Given a flag, chance the part is faulty?",
          a: "9/28 (about 0.32)",
          how: "Joint chances: 0.05 × 0.9 = 0.045 true flags, 0.95 × 0.1 = 0.095 false. 0.045 / 0.140.",
        },
        { q: "Each pack holds one of 4 equally likely stickers. Expected packs to get all 4?", a: "25/3 (about 8.33)", how: "4 × (1 + 1/2 + 1/3 + 1/4) = 4 × 25/12." },
        {
          q: "5 perfectly rational pirates split 100 coins; a plan passes with at least half the votes, the proposer's included. How many coins does the most senior keep?",
          a: "98",
          how: "Work back from 2 pirates. With ties passing, n pirates need n/2 rounded up votes, so the proposer buys 2 votes at one coin each from those who would get nothing next round.",
        },
      ],
      traps: ["whether a tie passes changes the pirate answer", "ignoring the base rate in screening questions", "computing 'at least one' directly", "treating overlapping runs as independent"],
      strategy: [
        "Ask or read which version you have. On the 30-second typed one, recognition is everything; on the 18-in-30 one, accuracy is.",
        "On the negatively marked version, a blind 5-way guess is worth −0.6. Answer only when you can drop at least three options.",
        "Memorise templates so each item is recall: n + n² for two in a row, n·H_n for coupons, 1/p for a first success, 1 − P(none), Bayes as two joint chances.",
        "Know H₂ to H₁₀ and small powers of 5/6.",
        "In Bayes items, look for a clean ratio between the two joint chances before dividing.",
      ],
      target: "No cutoff reported. On this simulator aim for 14+ of 20. For the negatively marked version, aim for 12+ net of 18 with few wrong.",
    },
    {
      name: "Estimation",
      official: "Maven numerical test, confidence interval section",
      drill: "maven-confidence",
      when: "Fourth section of the numerical test (2027 cycle; reported by Amsterdam and Chicago candidates).",
      format:
        "One question, 2 minutes: type a low and a high estimate for an 80% interval and explain your reasoning aloud to the camera. Scored on whether the interval holds the truth, how tight it is, and the reasoning. The simulator here asks three in a row, 2 minutes each.",
      covers: ["Fermi estimates", "calibration", "explaining aloud"],
      samples: [
        {
          q: "80% interval for the population of Illinois.",
          a: "For example 11-14.5 million (it is about 12.7 million)",
          how: "Build it from what you know: Chicago about 2.7 million, its metro area about 9.5 million, then a few million in the rest of the state. Widen only as far as your real doubt about that last part.",
        },
        {
          q: "80% interval for how many suburban houses with their lots would fit in Central Park.",
          a: "About 3,000-3,500 by this route; for example 2,000-8,000",
          how: "The park is about 840 acres; a house and lot is about a quarter acre. Widen more on the side you are least sure of (lot size).",
        },
        {
          q: "80% interval for the roof height of the Willis Tower in metres.",
          a: "It is about 442 m; for example 350-550",
          how: "About 108 floors at about 4 m each gives about 430 m.",
        },
      ],
      traps: ["intervals too narrow for 80%", "intervals so wide they show no thinking", "running out of the 2 minutes mid-explanation"],
      strategy: [
        "Speak in a fixed order: anchor, breakdown, point estimate, why the bounds sit where they do.",
        "Set the width by how you got the number: a Fermi chain of rough guesses needs bounds about a factor of 2-3 either side of the point estimate; a fact you half-remember needs far less. Skew toward the side you know least.",
        "Calibrate: across 10 practice intervals, about 8 should hold the truth. Widen if fewer, tighten if all 10 do.",
      ],
      target: "No cutoff reported. On this simulator aim for 1.5+ points of 3 (50%), from intervals that hold the truth and are tight enough to show reasoning.",
    },
    {
      name: "Arctic Shores games",
      official: "Arctic Shores game-based assessment",
      when: "Some programmes, about a week before the numerical test.",
      format:
        "About 5 games, about 50 minutes in all: arrows (answer the middle one with P and Q while outer arrows may disagree), balloon pumping, a dial lock, balance scales and figure ordering, sometimes faces. Each area scored out of 4. No simulator here.",
      covers: ["attention", "reaction", "risk taking", "reasoning", "memory"],
      samples: [
        { q: "Arrows: ← ← → ← ←. Which way do you answer?", a: "Right", how: "Only the middle arrow counts; accept being a little slower when the outer ones disagree." },
        { q: "A circle balances two squares, and a square balances three triangles. How many triangles balance a circle?", a: "6", how: "Substitute: 2 × 3. The balance and ordering games have right answers, so go slow at first." },
        {
          q: "Red balloons have burst at 6 and 8 pumps, blue at 18, 22 and 25. How do you play the next red one?",
          a: "Cash in at about 5",
          how: "Each colour has its own burst range. Stop a little below the lowest burst you have seen for that colour, and update as you go.",
        },
      ],
      traps: ["guessing fast on the arrows", "one fixed pump count for every colour"],
      strategy: [
        "Play each practice game once or twice (Maven links one) so you don't spend the first real minute learning the controls.",
        "Sit it rested, in one quiet session, with breaks between games.",
      ],
      target: "One candidate who passed scored 4 of 4 in almost every area.",
    },
  ],
  interviews: [
    {
      round: "Video interview",
      format: "On-demand, about 15-20 minutes, no live interviewer.",
      topics: ["why trading", "why Maven", "competitiveness", "self-description"],
      examples: [
        {
          q: "Why do you want to be a trader, and what would make you nervous on a desk?",
          a: "Tie the first to options market making and decisions under uncertainty. For the second, name a real situation and what you do about it.",
        },
        { q: "What makes you stand out from other applicants?", a: "One concrete thing with a number in it, not a list of adjectives." },
      ],
    },
    {
      round: "HR and technical interview",
      format: "15-40 minutes with a trader; a short fit section, then about 15 minutes or more of questions.",
      topics: ["probability", "mental maths", "brainteasers", "huge-number comparisons", "first market-making game"],
      examples: [
        {
          q: "A rod of length L is cut at two points, one uniform on each half. Chance the middle piece is longer than L/3?",
          a: "7/9. Measure each cut's distance from the midpoint, each uniform on [0, L/2]; the middle piece fails only when the two sum to less than L/3, a triangle of area (L/3)²/2 in an (L/2)² square, which is 2/9.",
        },
        {
          q: "A bag holds 31 fair coins and one two-headed coin. You draw one and flip it repeatedly. How many heads in a row before you are at least 90% sure it is the two-headed one?",
          a: "9. Each head doubles the odds, so they go from 1:31 to 2ⁿ:31 and must reach 9:1: 2ⁿ ≥ 279, and 2⁸ = 256 falls just short.",
        },
        {
          q: "Which is bigger, 10⁴⁰ or 40!?",
          a: "40!, which is about 8 × 10⁴⁷. Sum log₁₀ of 1 to 40, or use Stirling.",
        },
      ],
    },
    {
      round: "Final round with senior traders",
      format: "1-4 hours, in person or video; card games with no paper, Fermi questions, fit.",
      topics: ["brainteaser into market making", "expected value with cards and dice", "timed Fermi", "Maven's values"],
      examples: [
        {
          q: "Two cards are dealt face down from one suit (ace 1 to king 13); make a market on the higher of the two. You show 8.5 @ 10.5 and someone buys 3 from you. Then one card is turned over: a 4. Where is fair now, and what is your P&L?",
          a: "Fair starts at 28/3 ≈ 9.33. After the 4, the hidden card is one of the other 12: lower than 4 a quarter of the time (higher card 4), otherwise 5-13 averaging 9, so fair is 7.75. Short 3 at 10.5 marks at +8.25. Re-quote around 7.25 @ 8.75, centred a little above fair because you are short and want to buy back.",
        },
        {
          q: "Of 600 passive orders you sent, 342 filled. Give a 95% interval for the fill chance. Is 50% plausible?",
          a: "0.57 with standard error about 0.02, so about 0.53-0.61. 50% is about 3.5 standard errors below: very unlikely.",
        },
        {
          q: "Put-call parity, and what does a long at-the-money straddle have in delta and vega?",
          a: "C − P = S − K·e^(−rT). The straddle is roughly delta-neutral, long gamma and long vega.",
        },
      ],
    },
  ],
  screensFor: [
    "Arithmetic speed and accuracy despite a slow, click-heavy page",
    "Recognising standard probability setups in about 30 seconds",
    "Calibration: honest 80% intervals and clear spoken reasoning",
    "Attention control and risk behaviour (the games)",
    "Market-making instinct on cards with no paper",
    "Specific interest in Maven and fit with a small, staff-owned firm",
  ],
  plan: [
    "Pick your office first (one application a year), and if it is Chicago, have the tests ready by early August.",
    "Maths: the focus drills 'addition', 'subtraction', 'decimals', 'percentages' and 'missing operand (a ∘ ? = c)', then the numerical test simulator until you score 40+ of 50. Zetamac daily, as Maven itself suggests.",
    "Sequences: the sequences simulator until 14+ of 20, plus 20 wrong-term, odd-one-out and letter questions on paper a week, since the simulator only asks next terms. Know primes below 100, squares to 30, cubes to 10.",
    "Probability: read /trader/learn/prob, run the focus drills 'conditional probability and Bayes', 'waiting times (until the first ...)', 'expected value' and 'counting outcomes (dice, coins)', then the probability simulator until 14+ of 20. For the negatively marked version, practise on the Beat the Odds simulator on the Optiver page (+1 / −1, 5 choices).",
    "Estimation: the confidence interval simulator and the 'fermi estimates and facts' focus drill; one interval a day said aloud in under 2 minutes, logging whether it held the truth.",
    "Play each Arctic Shores practice game once or twice the week before, if your programme has them.",
    "Record answers to the standard video questions and re-record until each is under a minute.",
    "Card markets: read /trader/learn/mm, then the five cards and three dice games on the drills tab; then with a friend, solve a card brainteaser and make a market on its answer, no paper.",
    "Books: the Green Book (Zhou) chapter 4 and Heard on the Street for probability and brainteasers.",
  ],
  timeline:
    "The Chicago trader internship opened around 5 August 2026 and held finals in early October; the 2026 one closed on 17 October 2025. London opened on 7 September (deadline 21 October 2026) and Amsterdam on 1 September (deadline 20 October 2026). The Chicago graduate floor trader role starts with London training on 6 September 2027. Tests arrive within days of applying and Maven aims to reply within two weeks of each; candidates report 4 weeks to 3 months end to end. The Women in Technology Spring Week (London, April) is the early option.",
  disagreements: [
    "Probability test: most reports (London November 2025, Chicago graduate January 2026) say 18 multiple-choice in 30 minutes with −1 a wrong; a London September 2026 report says 15 in 40 minutes; a US August 2026 report and tradermath say 20 typed in 10 minutes inside the numerical test. Offices seem to get different versions in the same cycle; prepare for the fast typed one and keep the negative-marking discipline ready.",
    "Sequences: 30 in 6 minutes (older), 20 in 4 (tradermath, newer), about 5 minutes (a 2025 Chicago review). All are about 12 seconds a sequence.",
    "Games for Chicago: tradermath says Chicago graduate candidates skip them; another prep site says US candidates described reaction and memory games. Perhaps interns get them and graduates do not.",
    "Video interview: Maven took it off its published process around November 2025, but 2026 and 2027 candidates still report one, sometimes with maths instead of motivation questions.",
    "Chicago internship: tradermath lists trader internships only in London and Amsterdam, but Maven posted a 9-week Chicago internship for 2027 (and for 2026). It had closed by mid-December 2026.",
    "Final round length: Maven's graduate profile says about 4 hours, tradermath 1-4 hours, and a 2025 Chicago report describes a one-on-one plus a skills test before an in-person final.",
  ],
  sources: [
    { label: "tradermath: Maven interview guide", url: "https://www.tradermath.org/articles/maven-securities-interview-guide" },
    { label: "tradermath: Maven practice page", url: "https://www.tradermath.org/practice/firms/maven-securities" },
    { label: "tradermath: Maven firm page", url: "https://www.tradermath.org/firms/maven-securities" },
    { label: "tradermath: Maven maths test (new format)", url: "https://www.tradermath.org/mental-math/maven-securities/math-test/new-format/lobby" },
    { label: "tradermath: Maven maths test (classic)", url: "https://www.tradermath.org/mental-math/maven-securities/math-test/realistic-test-mode/lobby" },
    { label: "tradermath: Maven sequences (new format)", url: "https://www.tradermath.org/sequences/maven-securities/sequence-test/new-format/lobby" },
    { label: "tradermath: Maven probability (new format)", url: "https://www.tradermath.org/online-assessments/maven-securities/probability/new-format/lobby" },
    { label: "tradermath: Maven confidence interval", url: "https://www.tradermath.org/online-assessments/maven-securities/confidence-interval/lobby" },
    { label: "tradermath: Maven games", url: "https://www.tradermath.org/online-assessments/maven-securities/games" },
    { label: "tradermath: fish brainteaser", url: "https://www.tradermath.org/brainteasers/alex-s-fish" },
    { label: "tradermath: double-headed coin", url: "https://www.tradermath.org/brainteasers/double-headed-coin" },
    { label: "Maven: Emerging Talent", url: "https://www.mavensecurities.com/emerging-talent" },
    { label: "Maven: Chicago graduate floor trader posting", url: "https://job-boards.greenhouse.io/emergingtalent/jobs/8352764" },
    { label: "OpenQuant: Chicago trader internship 2027", url: "https://openquant.co/job/trader-summer-internship-chicago-2027-maven-securities/3796" },
    { label: "QuantVault: Maven online assessment", url: "https://quantvault.org/maven-securities-online-assessment.html" },
    { label: "QuantVault: Maven interview process", url: "https://quantvault.org/maven-securities-interview-process.html" },
    { label: "QuantVault: Maven HR and technical interview", url: "https://quantvault.org/maven-securities-hr-technical-interview.html" },
    { label: "QuantVault: Maven assessment day", url: "https://quantvault.org/maven-securities-assessment-day-senior-traders-interview.html" },
    { label: "TradingInterview: Maven online assessment", url: "https://www.tradinginterview.com/maven-securities-online-assessment/" },
    { label: "quantt: Maven interview", url: "https://www.quantt.co.uk/resources/maven-securities-interview" },
    { label: "WSO: Maven interviews", url: "https://www.wallstreetoasis.com/company/maven-securities/interview" },
    { label: "1point3acres: Maven quant reports", url: "https://www.1point3acres.com/interview/company/mavensecurities/quant" },
    { label: "Glassdoor: Maven review", url: "https://www.glassdoor.com/Interview/Maven-Securities-Interview-E716525-RVW97567651.htm" },
  ],
  checked: "2026-12",
};

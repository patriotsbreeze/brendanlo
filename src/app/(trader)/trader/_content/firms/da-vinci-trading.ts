import type { FirmGuide } from "./types.ts";

export const daVinciTrading: FirmGuide = {
  slug: "da-vinci-trading",
  name: "Da Vinci Trading",
  short: "DV",
  kind: "Prop options market maker",
  hq: "Amsterdam",
  offices: ["Amsterdam (HQ; all internships)", "Miami (graduate quant)", "Hong Kong", "Mumbai"],
  about:
    "Da Vinci (also called Da Vinci Derivatives) is a proprietary options market maker set up in Amsterdam in 2015 by former Optiver traders. Volatility trading is its main business, run on its own in-house trading system. It has no Chicago or New York desk, so a US student is looking at the Amsterdam internship or a graduate seat in Amsterdam or Miami.",
  roles: [
    "Quant Trading Intern (Amsterdam, 8 weeks)",
    "Graduate Trader",
    "Graduate Quant (trading, research or development focus)",
    "Software Engineer (C++)",
  ],
  process: [
    {
      stage: "Application",
      what: "Apply on Da Vinci's Greenhouse board. The quant trading internship is in Amsterdam only and is for students graduating the year after it (summer 2027 is for the class of 2028); the form asks whether you need a Dutch visa.",
      format: "Rolling batches. Summer 2027: first batch reviewed from 27 July 2026. Summer 2026: early-bird window 27 June to 29 August 2025, then a second round from 22 September.",
      tips: [
        "Apply in the first batch: technical-interview slots in September 2026 reportedly went within hours of the invites going out.",
        "Read the invitation email closely. It names the test you get: numerical quiz, AI trading challenge, programming challenge or Career Match.",
      ],
    },
    {
      stage: "Video introduction (interns)",
      what: "A recorded one-minute introduction: who you are, why options market making, why Da Vinci. New for the summer 2027 internship, where it replaced the quiz and the HR call.",
      format: "60 seconds, recorded on your own (Willo, per one prep site).",
      tips: [
        "Script three beats (background, why volatility trading, why Da Vinci: ex-Optiver founders, its own trading system, a flat structure) and re-record until it lands near 55 seconds.",
        "Graduate Quant videos have included a quick choice between two bets on one die roll or coin flip. Pick by expected value and say the numbers out loud.",
      ],
    },
    {
      stage: "AI trading challenge (interns)",
      what: "A long task on HackerRank. Per tradermath it is a notebook with prices and order books for two stocks, in which you write the most profitable market-making strategy you can; Da Vinci itself publishes only the name.",
      format: "About 195 minutes (two prep sites). Per tradermath: scored out of 100, and the one AI tool you may use is HackerRank's own assistant, to help write code.",
      tips: [
        "Guide below. An earlier version (the programming challenge) reportedly ran about 150 minutes: either benchmark a supplied algorithm on price data and then improve it, or code up a strategy described in words.",
      ],
    },
    {
      stage: "Numerical quiz (graduates)",
      what: "The first screen for Graduate Trader and Graduate Quant, and for interns up to the summer 2026 cycle. Graduate Quants also get a programming challenge after it.",
      format: "20 multiple-choice questions in 12 minutes (36 s each on average), no calculator, no going back; reportedly one attempt only.",
      tips: [
        "Guide below; this is the test with a simulator here.",
        "C++ software engineers skip it: a take-home coding challenge, an HR call, a technical with a lead engineer, then live coding plus HR.",
      ],
    },
    {
      stage: "HR call (graduates)",
      what: "Phone or video: motivation, your CV, a burst of mental maths, a brainteaser or two and sometimes a first simple market. Summer 2027 interns skip it; a few HR questions open their technical interview instead.",
      format: "Length not published; similar in shape to Optiver's HR round.",
      tips: [
        "Expect: are you competitive, your weaknesses, why Da Vinci over Optiver or IMC, where else you are applying. Be honest about other firms.",
        "Have a real question ready for the end; having none reads badly.",
      ],
    },
    {
      stage: "Technical interview",
      what: "A video call with a trader: brainteasers straight away, probability and expected value, options theory, a dice or card market-making game, and deep questions on any project on your CV.",
      format: "About 45 minutes.",
      tips: [
        "Markets can be asked for as 100%, 75% and 50% confidence ranges under a maximum width, sometimes on a topic from your own hobbies.",
        "Arithmetic is thrown in mid-game. Keep your position and P&L written down as you trade.",
      ],
    },
    {
      stage: "Final round",
      what: "Interns (2027 cycle): in-person finals at the Amsterdam office mixing technical problems, market-making games and questions on motivation and fit, where earlier material can be asked again. Graduates: further final interviews, one of them technical; older reports place these with the founders and the Head of Research.",
      format: "Summer 2027 intern finals were invited in early October 2026, once only about two days ahead.",
      tips: [
        "Card games whose rules change halfway: explain how your strategy and price move, not just the new number.",
        "Volatility trading comes up again here. Have a two-minute explanation of implied versus realised vol and gamma scalping.",
        "From the US the final may mean a short-notice trip to Amsterdam in autumn term; keep your passport valid.",
      ],
    },
  ],
  tests: [
    {
      name: "Numerical quiz",
      official: "Numerical Quiz",
      drill: "davinci-numerical",
      when: "First step for Graduate Trader and Graduate Quant; for interns only up to the summer 2026 cycle.",
      format:
        "20 multiple-choice questions in 12 minutes, about 36 seconds each (no source says whether each question has its own timer); picking an answer submits it and moves on, no going back; comparison items have 3 options; no calculator; recent reports say +1 right, −1 wrong, 0 blank; reportedly one attempt. Our simulator matches the count and 3 options and gives each question its own 36-second clock, which is at least as strict, and takes 1 off per wrong answer. Its questions are arithmetic (decimals, squares and roots, products, fractions, percentages), so practise the speed, log and probability comparisons below by hand.",
      covers: [
        "mental arithmetic and approximation",
        "comparing powers, roots and fractions",
        "log and exponent rules",
        "average speeds and rates",
        "quick probability",
        "binary and small equation systems",
      ],
      samples: [
        {
          q: "Three cyclists each ride 2 km, the first km at one speed and the second at another: A at 60 then 12 km/h, B at 40 then 20, C at 30 then 30. Rank their total times.",
          a: "A slowest (6 min), then B (4.5 min), C fastest (4 min)",
          how: "Add minutes per km, 60 divided by speed: A is 1 + 5, B is 1.5 + 3, C is 2 + 2. A has the highest average of its two speeds and is still slowest, because one slow leg dominates.",
        },
        {
          q: "log base 4 of (5 × 2⁶) equals which: log₄5 + 3, log₄5 + 6, or 6·log₄5?",
          a: "log₄5 + 3",
          how: "Split the product into a sum of logs; 2⁶ = 4³, so its log base 4 is 3. The other two keep the 6 or multiply instead of add.",
        },
        {
          q: "a = 0.7², b = √0.09, c = 0.02², d = √0.0003. Which holds: a > b and c < d; a < b and c < d; a > b and c > d?",
          a: "a > b and c < d",
          how: "a = 0.49 and b = 0.3. Below 1, squaring shrinks and rooting grows: c = 0.0004 while d is about 0.017.",
        },
        {
          q: "Which is larger, 2⁵⁰ or 3³¹?",
          a: "2⁵⁰",
          how: "Compare logs: 50 × 0.301 = 15.05 against 31 × 0.477 = 14.79, so about 1.1 × 10¹⁵ against 6 × 10¹⁴.",
        },
        {
          q: "Two fair dice are rolled. What is the chance the total is prime?",
          a: "5/12",
          how: "Totals 2, 3, 5, 7 and 11 come up 1 + 2 + 4 + 6 + 2 = 15 ways out of 36.",
        },
      ],
      traps: [
        "Averaging two speeds instead of adding the times: the rider with the highest average speed can be slowest",
        "log options that drop the power rule or add a stray term look right at a glance",
        "below 1 squares shrink and roots grow; count decimal places (0.02² is 0.0004, not 0.004)",
        "spending 50 s on one item: at 36 s a question on average, that time comes out of the questions after it",
      ],
      strategy: [
        "Read the scoring on the instruction screen before question 1. With −1 per wrong and 3 options, a blind guess costs a third of a mark on average, and a 50/50 after cutting one option only breaks even: answer when you know it or can cut to two and lean one way, otherwise leave it. If the screen shows no penalty, never leave a blank.",
        "Hold yourself to about 36 seconds a question whether or not the real quiz times each one; a hard item is worth no more than an easy one. Decide in the first 5 seconds whether to compute exactly or estimate to one significant figure; estimating settles most comparisons.",
        "Comparison toolkit: for x between 0 and 1, x² < x < √x; compare powers with log₁₀2 = 0.301 and log₁₀3 = 0.477; compare fractions by cross-multiplying; compare speeds by adding minutes per leg.",
        "Memorise before you sit it: 1/7 = 0.1429, 1/11 = 0.0909, 1/13 = 0.0769, 1/17 = 0.0588, 1/19 = 0.0526; squares to 30²; √2, √3, √5, √7 to two decimals; powers of 2 to 2²⁰; the log rules; binary to decimal (1011011 is 91).",
        "Treat it as one shot. Do at least five full simulator runs and score a net 17+ (right minus wrong) three times in a row before you open the real link; sit it rested, with scratch paper.",
        "There is no going back, so a bad question is over the moment you answer it. Reset and take the next one fresh.",
      ],
      target: "About 14 of 20 is the pass line prep sites report (not official). Aim for a net 17+ in the simulator (it already takes 1 off per wrong).",
    },
    {
      name: "Career Match",
      official: "Career Match",
      when: "Given instead of the quiz on some campus routes, mainly in India. A US applicant is unlikely to see it, but it shows the harder end of what Da Vinci asks.",
      format:
        "18 multiple-choice questions in 12 minutes (about 40 s each), no going back, no calculator; answers are often ranges (0.04–0.05) or X < Y / X = Y / X > Y; penalty not published; the count and time come from tradermath's mock and one other prep site. No simulator here.",
      covers: ["continuous probability", "dice and remainders", "combinatorics", "fraction identities", "game theory: dominance and backward induction"],
      samples: [
        {
          q: "Four independent uniforms on [0, 1] are added. Which range holds P(sum < 1): 0.02–0.03, 0.03–0.04, 0.04–0.05 or 0.05–0.06?",
          a: "0.04–0.05 (it is 1/24, about 0.042)",
          how: "The chance that n uniforms sum below 1 is 1/n!, the volume of a corner of the cube.",
        },
        {
          q: "A 6-sided, an 8-sided and a 12-sided die are rolled. What is the chance the total is divisible by 3?",
          a: "Exactly 1/3",
          how: "The d6 alone is uniform mod 3 and independent of the others, so the total is uniform mod 3 whatever they show.",
        },
        {
          q: "Compare X = 1/6 − 1/7 with Y = 1/(6² + 6).",
          a: "X = Y",
          how: "1/n − 1/(n+1) = 1/(n(n+1)) = 1/(n² + n); both are 1/42.",
        },
        {
          q: "21 counters; players take turns removing 1, 2 or 3, and whoever takes the last one wins. Do you go first, and what do you take?",
          a: "Go first and take 1",
          how: "Multiples of 4 are losing positions for the player to move. Leave 20, then always make each round's total 4.",
        },
      ],
      traps: [
        "Hunting the exact value when the answer is a range: find the bucket and stop",
        "Enumerating hundreds of dice outcomes instead of finding one die that is uniform for the divisor",
        "Skipping X = Y: the unequal options are there for people who estimate rather than simplify",
      ],
      strategy: [
        "Learn the closed forms: n uniforms sum below 1 with chance 1/n!; 1/n − 1/(n+1) = 1/(n(n+1)); one die whose size is a multiple of k makes the total uniform mod k; in a last-one-wins take-away game, the player to move loses when the pile is a multiple of (largest take + 1).",
        "Look for symmetry and invariants first and do arithmetic last.",
        "With 40 s and no back button, commit after one clean idea. If you have none by 25 s, cut what you can and move on.",
        "Drill counting (focus-prob.count), combinatorics (focus-prob.comb) and likelihood ranking (focus-rank.prob), then game theory from payoff tables: mark best replies, work back from the last mover.",
      ],
      target: "None published.",
    },
    {
      name: "AI trading challenge",
      official: "AI trading challenge, on HackerRank",
      when: "Second step for the Amsterdam quant trading internship (summer 2027 cycle), after the video.",
      format:
        "One long HackerRank task of about 195 minutes. tradermath's description: a Python notebook with prices, order books and a few plots for two stocks; you write a market-making strategy aiming for maximum profit, scored out of 100; HackerRank's own assistant is the only AI allowed, for code only, and you should assume the firm reads your prompts. No other source describes the content. No simulator here; the samples are warm-up calculations, not reported questions.",
      covers: ["pandas data loading", "quoting around a fair value", "inventory skew and position limits", "P&L, Sharpe and drawdown", "lead-lag between two stocks", "clean, explained code"],
      samples: [
        {
          q: "Your quotes fill: you buy 3 at 99.80 and sell 2 at 100.30. Mid is now 100.00. What is your P&L marked to mid?",
          a: "+1.20",
          how: "Cash is −299.40 + 200.60 = −98.80, and you hold 1 lot worth 100.00.",
        },
        {
          q: "Fair value 100.00, half-spread 0.10, skew 0.02 per lot of inventory, and you are long 5. Where do you quote?",
          a: "99.80 bid, 100.00 offer",
          how: "Move the centre down by 0.02 × 5 = 0.10 to 99.90, then go 0.10 either side. Long means lean to sell.",
        },
        {
          q: "Daily P&L averages 2 with a standard deviation of 10 over 252 trading days. What is the annualised Sharpe ratio?",
          a: "About 3.2",
          how: "Daily Sharpe 0.2, times √252 (about 15.9).",
        },
      ],
      traps: [
        "Using an outside AI tool: not allowed",
        "Tuning parameters on all of the data: the strategy should hold up, not fit the sample",
        "Quoting without inventory skew, which piles up a position on a trending stock",
        "An hour of plots before anything is scored",
      ],
      strategy: [
        "Read the whole brief and the scoring rule before writing code, and write down exactly what earns points.",
        "Get a working baseline scored within 45 minutes: quote around mid, skew by inventory, cap the position. Then change one thing at a time and log what each change did.",
        "Look for lead-lag between the two stocks: if one moves first, use it to shift the other's fair value.",
        "Keep the last part of the data back to check each change, and keep the parameters few and explainable.",
        "Before the day, build this loop yourself in Python under a 3-hour clock: load prices, simulate fills, compute P&L, Sharpe and maximum drawdown.",
      ],
      target: "Above 80 of 100 is a good result per tradermath; no cutoff is published.",
    },
  ],
  interviews: [
    {
      round: "HR call",
      format: "Phone or video with HR (graduates). Motivation, with mental maths and a simple market dropped in.",
      topics: ["why Da Vinci over competitors", "volatility trading explained", "surprise mental maths", "brainteasers", "a first two-sided quote"],
      examples: [
        { q: "Quick fire: 23 × 28, 85², 5/17.", a: "644 (23 × 30 − 46); 7225 (8 × 9 = 72, then 25); about 0.294 (5 × 0.0588)." },
        { q: "What is volatility trading, and why does a market maker care about implied versus realised volatility?", a: "You trade options for the vol priced in and hedge the delta. Long gamma earns if the market moves more than the price implied, short gamma if it moves less." },
        { q: "Why Da Vinci and not Optiver or IMC?", a: "Be specific: options and volatility focus, a small firm with ex-Optiver founders, its own system, and the internship's structure. Know where else you applied." },
      ],
    },
    {
      round: "Technical interview",
      format: "About 45 minutes with a trader: brainteasers first, then a market game, with arithmetic thrown in.",
      topics: ["logic and strategy puzzles", "expected value and stopping", "ranges at 100%, 75% and 50% under a width limit", "your CV projects in depth"],
      examples: [
        { q: "In how many ways can three boys and three girls line up so that no two neighbours are the same sex?", a: "72: pick which sex starts (2), then 3! for the boys and 3! for the girls." },
        { q: "Four face-down cards worth 10, 20, 30 and 40. You turn one and may keep it, or turn one more and must keep that one. Value?", a: "95/3, about 31.67. After seeing c, the next card averages (100 − c)/3, so keep 30 or 40 and switch on 10 or 20." },
        { q: "A bag has 2 red chips (+$1) and 2 blue (−$1). You draw without replacement and can stop any time. What is it worth?", a: "2/3. Work back from small bags. Draw once: on a red you are +1 and the bag left (1 red, 2 blue) is worth 0, so stop; on a blue carry on, since 2 red and 1 blue is worth 4/3. That is ½(1) + ½(−1 + 4/3)." },
        { q: "Make a market on the sum of three cards from a deck, ace = 1 to king = 13.", a: "The mean is 21. Quote around it, say 19 at 23, and re-centre as cards are shown or you get hit or lifted." },
      ],
    },
    {
      round: "Final round",
      format: "Onsite in Amsterdam for interns; senior traders, founders or the Head of Research. Technical depth, market games and fit.",
      topics: ["volatility trading in depth", "adapting when rules change", "options theory", "culture fit"],
      examples: [
        { q: "What happens to the delta of an at-the-money call as implied volatility becomes very large?", a: "It goes towards 1. With zero rates, d1 is about σ√T/2, which grows without limit, so N(d1) tends to 1." },
        { q: "When is it optimal to exercise an American call on a stock with no dividends early?", a: "Never: the call is worth at least S − K·e^(−rT), more than S − K, so selling it beats exercising. Dividends or puts change that." },
      ],
    },
  ],
  screensFor: [
    "A real grasp of volatility trading, which comes up in every round",
    "Quick, correct arithmetic and estimates when you cannot go back",
    "Quoting tight markets and confidence ranges without freezing",
    "Changing your strategy sensibly when the rules of a game change",
    "A competitive streak and a clear reason for wanting options market making",
    "For interns and quants: coding a working market-making strategy",
  ],
  plan: [
    "Pick your route. The internship (Amsterdam, the summer before your final year) runs video, AI trading challenge, technical, Amsterdam final; the graduate route starts with the numerical quiz.",
    "Read /trader/learn/math and /trader/learn/est, then do the focus drills for fractions (focus-math.frac), division (focus-math.div), squares and powers (focus-math.sq), decimals (focus-math.dec) and estimating a calculation (focus-est.calc). Move on from each at 11 of 12, or from estimating at 6.6 of 12 (its marks are for tight bounds).",
    "Run the numerical quiz simulator (davinci-numerical) until you score a net 17+ (right minus wrong) three runs in a row, and practise speed, log and power comparisons by hand alongside it, since the simulator asks arithmetic only. Do not open the real link before that: it is reportedly one attempt.",
    "Probability for the interviews: /trader/learn/prob, then focus-prob.count, focus-prob.comb, focus-prob.ev and focus-prob.cond to 11 of 12. Read the Green Book (Zhou) chapters 2 (brainteasers) and 4 (probability).",
    "Market making: /trader/learn/mm, then the three dice (mm-dice), five cards (mm-cards) and mixed markets (mm-mixed) games to 70%. With a friend, quote 100%, 75% and 50% ranges on questions about your own hobbies under a fixed maximum width.",
    "Options: Natenberg's Option Volatility and Pricing, the chapters on volatility, risk measurement (the Greeks), dynamic hedging and volatility spreads. Be able to explain implied versus realised vol, gamma scalping and how delta moves with vol in two minutes.",
    "Interns: build a small Python backtester on two correlated price series (quotes around mid, inventory skew, P&L, Sharpe, drawdown) and practise improving it inside 3 hours.",
    "Do quick-fire arithmetic aloud with a friend: two-digit products, squares like 85², reciprocals like 5/17.",
    "Re-record the one-minute video until it sounds natural; have answers ready for how competitive you are, your weaknesses and why Da Vinci rather than Optiver or IMC, plus a question for each interviewer.",
  ],
  timeline:
    "Internship postings open about a year ahead, in early summer: for summer 2027 the first batch was reviewed from 27 July 2026, technical interviews ran in September and final invites went out in early October. The internship is 8 weeks in Amsterdam (2 weeks theory, 2 simulated trading, 1 programming, 3 on projects) with flights and housing covered. No insight or discovery day turned up in our sources, so first and second years should target the internship the summer before their final year. Reported graduate pay: EUR 100k base plus a EUR 20k sign-on in Amsterdam; $160k base for the Miami graduate quant role, which does not sponsor visas.",
  disagreements: [
    "The intern route changed. Through summer 2026, interns took the numerical quiz, an intro call, a programming challenge, then online technical and final interviews. The summer 2027 posting has a video, the AI trading challenge, an online technical and onsite finals. Guides that still put the quiz first for interns are out of date; it still applies to graduates.",
    "Quiz format: 20 questions in 12 minutes with −1 per wrong (two recent prep sites) against 60 questions in 10 minutes (a 2022 Mumbai Glassdoor report) or 60 items with a 25% deduction (a forum). We go with 20 in 12. tradermath's mock mentions no penalty; our simulator takes 1 off per wrong answer, since a net score that is good under −1 is at least as good with no penalty.",
    "AI trading challenge: tradermath describes the task, a score out of 100 and HackerRank's assistant allowed for code; TradingInterview agrees on HackerRank and about 195 minutes but says the content is not public, and Da Vinci's posting gives only the name. Follow whatever the instructions page says about AI use.",
    "One prep site calls a poker-style game day the signature stage. Candidate reports describe one-to-one calls with dice and card market games, so we treat the poker day as unverified.",
    "One guide places Da Vinci's hiring in London. Every posting puts it in Amsterdam, Miami, Mumbai and Hong Kong.",
  ],
  sources: [
    { label: "tradermath: Da Vinci firm page", url: "https://www.tradermath.org/practice/firms/da-vinci-trading" },
    { label: "tradermath: acing the Da Vinci interview", url: "https://www.tradermath.org/articles/acing-the-davinci-trading-interview" },
    { label: "tradermath: Numerical Quiz mock", url: "https://www.tradermath.org/online-assessments/da-vinci-derivatives/numerical-quiz/lobby" },
    { label: "tradermath: Career Match mock", url: "https://www.tradermath.org/online-assessments/da-vinci-derivatives/career-match/lobby" },
    { label: "tradermath: boys and girls in a row", url: "https://www.tradermath.org/brainteasers/boys-and-girls-in-a-row" },
    { label: "tradermath: drawing chips game", url: "https://www.tradermath.org/brainteasers/drawing-chips-game" },
    { label: "Da Vinci: Quant Trading Intern posting (summer 2027)", url: "https://job-boards.eu.greenhouse.io/davinciderivatives/jobs/4196845101" },
    { label: "Da Vinci: Graduate Trader", url: "https://davincitrading.com/job_openings/graduate-trader/" },
    { label: "Built In: Quant Trading Intern (summer 2026)", url: "https://builtin.com/job/quant-trading-intern/7207727" },
    { label: "UTwente Abacus: Da Vinci partner page", url: "https://abacus.utwente.nl/partner/45-da-vinci.html" },
    { label: "QuantVault: Da Vinci online assessment", url: "https://quantvault.org/da-vinci-derivatives-online-assessment.html" },
    { label: "TradingInterview: video and AI trading challenge", url: "https://www.tradinginterview.com/courses/company-preparations-course/lessons/da-vinci/topic/da-vinci-internship-video-ai-trading-challenge/" },
    { label: "TradingInterview: Da Vinci online assessment", url: "https://www.tradinginterview.com/courses/company-preparations-course/lessons/da-vinci/topic/round-1-da-vinci-online-assessment/" },
    { label: "TradingInterview: Da Vinci technical interview", url: "https://www.tradinginterview.com/courses/company-preparations-course/lessons/da-vinci/topic/round-3-technical-interview-3/" },
    { label: "Glassdoor: Da Vinci Derivatives interviews (excerpts)", url: "https://www.glassdoor.com.hk/Interview/Da-Vinci-Derivatives-Interview-Questions-E2997120.htm" },
  ],
  checked: "2026-12",
};

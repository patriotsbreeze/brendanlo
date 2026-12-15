import type { FirmGuide } from "./types.ts";

export const wincent: FirmGuide = {
  slug: "wincent",
  name: "Wincent",
  short: "WI",
  kind: "Crypto high-frequency market maker",
  hq: "Bratislava, Slovakia (tradermath says Gibraltar)",
  offices: ["Bratislava (all internships)", "Prague", "London", "Zurich", "Gibraltar", "Hong Kong"],
  about:
    "Wincent, set up in 2017, makes markets in crypto at high frequency. It trades its own capital on spot and derivatives exchanges 24 hours a day using software it built itself, also deals OTC with banks and brokers, and claims roughly 1% of all crypto trading volume. It hires heavily from maths and programming olympiads. There is no US office: interns work on-site in Bratislava.",
  roles: [
    "Quantitative Research / Trading Intern (Bratislava, 7 weeks)",
    "Fresh Graduate, Quant Research / Trading",
    "Quantitative Trader",
    "Quantitative Researcher",
    "Engineering Incubator (final-year students and new graduates)",
    "Software Engineer (HFT, algo, OTC, data platform)",
  ],
  process: [
    {
      stage: "Application",
      what: "Apply to a specific posting. The internship is 7 weeks, full time and in the office in Bratislava: morning betting games, mock trading, manual trading with capped real positions, and a Python, pandas and SQL project with a mentor. Postings ask for a liking for games and betting and basic Python, not finance.",
      format: "Intern pay EUR 5,000 a month plus meals; travel, housing and visa help offered.",
      tips: [
        "Put olympiad results, competitive-programming ratings and hard maths courses at the top of the CV.",
        "Ask about work authorisation early: the posting offers visa help, but its firm travel and housing promises are written for Schengen and UK citizens.",
      ],
    },
    {
      stage: "Intro call (some routes)",
      what: "A short call on your background, why crypto market making, and logistics. Senior postings and one prep site list it; the intern posting goes straight to the test.",
      format: "Short; length not reported.",
    },
    {
      stage: "Online maths test",
      what: "The main filter: about 12 typed-answer problems in probability, expected value, counting and Markov chains.",
      format: "12 questions in 100 minutes, a simple calculator and paper allowed. One prep site: two sections (6 easier in 40 minutes, 6 medium in 60), webcam-proctored, skip allowed but no coming back.",
      tips: [
        "Guide below. Postings call it a take-home done in your own time. Candidates describe a fixed clock once you begin, so read that as choosing when to start, not as untimed.",
      ],
    },
    {
      stage: "Programming exam (some candidates)",
      what: "Some reports add an auto-graded coding exam in the first round, judged only on output; more likely on developer-leaning routes. Senior postings list a take-home coding challenge.",
      format: "Not reported.",
      tips: [
        "Quant-developer routes also get a live coding round on order-book machinery: sweeping the book, matching, cancels, partial fills.",
      ],
    },
    {
      stage: "Quant interview 1",
      what: "A video call with a quant who works through several medium probability and expected-value problems with you, watching how you set them up.",
      format: "45 minutes (official posting).",
      tips: ["Questions come in families with one parameter changed. Expect 'now flip the condition' follow-ups."],
    },
    {
      stage: "Quant interview 2",
      what: "A longer call that starts with your background and interests and moves on to medium and hard problems. Prep sites add market making: setting a bid and ask from scratch, informed traders, skewing for inventory, and Kelly sizing.",
      format: "90 minutes (official posting); one report describes it with a senior quant.",
    },
    {
      stage: "Onsite final: betting games",
      what: "In person in Bratislava: betting games that test quantitative reasoning and decisions under uncertainty. Full-time and senior routes add a soft-skills interview and a deep-dive with the CIO; some candidates met the co-founders.",
      format: "Wincent pays the travel; length not published.",
      tips: [
        "Say your reasoning aloud as you bet. The reasoning is scored, not just the result.",
        "Size bets by edge: on an even-money bet Kelly stakes the edge (60% to win means 20%); bet less when the edge is a guess.",
      ],
    },
    {
      stage: "Outcome",
      what: "Decisions are quick: about 2 weeks end to end in one report.",
      tips: [
        "Several candidates who did badly on the test were sent a 'research task' and then rejected without feedback. Treat that as a likely soft no.",
      ],
    },
  ],
  tests: [
    {
      name: "Quant test",
      official: "Online math test (quant assessment)",
      drill: "wincent-quant",
      when: "First screen for quant trading and research roles, interns included.",
      format:
        "12 typed answers (integers, simplified fractions, or decimals to a stated number of places) in 100 minutes; reported as two sections, Q1–6 in 40 minutes and Q7–12 in 60; a simple non-programmable calculator, pen and paper, no coding; cannot be paused; webcam-proctored and full-screen; you can skip but not come back; scoring not published. Our simulator uses one 100-minute clock and lets you return to skipped questions, so practise without returning.",
      covers: [
        "expected value and fair prices",
        "memoryless waiting times",
        "symmetry of orderings",
        "conditional probability",
        "Markov chains: deuce, pattern races",
        "optimal stopping",
        "branching processes",
        "dice, cards, divisors",
      ],
      samples: [
        {
          q: "One of 6 boxes hides 140 coins. You pay X for each box you open and keep opening until you find it. What X makes the game fair?",
          a: "40",
          how: "The prize is equally likely to be in any position, so you expect to open (n + 1)/2 = 3.5 boxes. X = 140/3.5, or 2V/(n + 1) in general.",
        },
        {
          q: "There is an 80% chance a taxi passes within 2 minutes, at a constant rate. What is the chance one passes within 1 minute? (4 decimal places)",
          a: "0.5528",
          how: "No taxi in 2 minutes is the square of no taxi in 1: q² = 0.2, q = 0.4472, so 1 − q.",
        },
        {
          q: "An archer shoots three arrows. The second ends up farther from the bullseye than the first. What is the probability the third also ends up farther out than the first? (fraction)",
          a: "2/3",
          how: "Three i.i.d. continuous distances make all 6 orders equally likely. Of the 3 with the second beyond the first, 2 put the third beyond the first too.",
        },
        {
          q: "You get up to three rolls of a die and are paid the last number you roll. What is the game worth?",
          a: "14/3",
          how: "One roll is worth 3.5; two rolls 4.25 (reroll 1–3). With three, keep only 5 or 6 on the first: (5 + 6)/6 + (4/6)(4.25).",
        },
        {
          q: "Flip a fair coin until either HTH or HHT shows up as a run. Which run tends to appear first, and how often?",
          a: "HHT, with chance 2/3",
          how: "Once HH appears, HHT must come first. First-step equations on the states H, HH and HT give 2/3.",
        },
      ],
      traps: [
        "Box game: dividing the prize by n (as if you always open every box) or by 1",
        "Constant-rate questions: scaling linearly (80% ÷ 2 = 40%) instead of taking a root",
        "Rounding to the wrong number of places, or answering in percent",
        "Ignoring the condition and answering 1/2 on the archer question",
        "Versions flip 'closer' and 'farther' and change numbers between attempts, so memorised answers fail",
      ],
      strategy: [
        "Budget each section: about 6–7 minutes per question in the first six and 10 in the last six. Check the clock at every question; with no plan after 3 minutes, decide right then whether to skip, because a skipped question is gone.",
        "No penalty is published for a wrong answer, so enter your best answer rather than skip whenever you have a reasonable setup.",
        "Spend spare minutes verifying, not restarting: try a small case, a symmetry argument, or a bound (a probability in [0, 1], a fair price below the prize).",
        "Know the templates on sight: one hidden prize in n boxes → (n + 1)/2 openings; 'p within T at a constant rate' → 1 − (1 − p)^(t/T); i.i.d. continuous comparisons → count equally likely orders; win by two → look at pairs of points; extinction → smallest root of s = f(s); stop or continue → work back from the last decision.",
        "Use the calculator for roots and logs, keep full precision, and round once at the end to exactly the places asked (0.5528, not 0.553 or 55.28%).",
        "Write the conditioning event down before computing anything conditional.",
        "Before starting, test the webcam, close browser extensions and stay full-screen; the proctoring flags all three.",
      ],
      target: "No official cutoff. One candidate heard a pass mark of 7 of 10 on a 90-minute version. Aim for 9+ of 12 in the simulator without returning to skipped questions.",
    },
    {
      name: "Programming exam",
      official: "Auto-graded programming exam (unbranded)",
      when: "Round one for some candidates, alongside the maths test; more likely on developer-leaning routes.",
      format: "Coding tasks graded only on whether the output is right; count, time and language not reported. No simulator here.",
      covers: ["order-book mechanics", "edge cases", "simple algorithms"],
      samples: [
        {
          q: "Asks: 300 at 100.10, 500 at 100.20, 400 at 100.35. A market buy of 1,000 arrives. Average price and what is left?",
          a: "Average 100.20; 200 left at 100.35",
          how: "Walk the levels from the best: 300 + 500 + 200. Cost 100,200 over 1,000 lots.",
        },
        {
          q: "Same book, market buy of 800. Average price?",
          a: "100.1625",
          how: "300 at 100.10 and 500 at 100.20: 80,130/800.",
        },
        {
          q: "Same book, market buy of 1,500. What do you return?",
          a: "1,200 filled at an average of 100.225, 300 unfilled, empty ask side",
          how: "The order is bigger than the book; report the leftover rather than crash or invent a price.",
        },
      ],
      traps: [
        "One unhandled edge case (empty book, order bigger than the book, zero size) fails a test outright: there is no credit for the idea",
        "Inconsistent rounding of float prices",
      ],
      strategy: [
        "Code an order book once before the test: add, cancel, and a market sweep with partial fills, in Python or C++.",
        "Write the edge cases first and test against them.",
        "Match the output format exactly; grading looks at nothing else.",
      ],
      target: "Not reported.",
    },
  ],
  interviews: [
    {
      round: "Quant interview 1",
      format: "45 minutes on video with a quant; medium probability and EV.",
      topics: ["conditional probability traps", "waiting times", "branching processes", "dice and cards"],
      examples: [
        { q: "A cell splits into two with probability 2/3 or dies with probability 1/3, and every descendant does the same. Chance the line dies out?", a: "1/2: the smaller root of p = 1/3 + (2/3)p²." },
        { q: "A couple has two children, and you learn at least one of them is a boy. How likely is it that both are?", a: "1/3: of BB, BG and GB, one is BB." },
        { q: "You roll a die until the first 3. Given no even number came up before it, what is the expected number of rolls?", a: "1.5, not 3. Conditioning on no evens means stopping at the first roll of 2, 3, 4 or 6 (a 4-in-6 chance each roll) and requiring it to be the 3." },
      ],
    },
    {
      round: "Quant interview 2",
      format: "90 minutes on video: background, then medium-to-hard problems and market making.",
      topics: ["win-by-two games", "quoting against informed traders", "inventory skew", "Kelly sizing"],
      examples: [
        { q: "You win a point on your own serve with 0.8 and on theirs with 0.3; serve alternates and you need two clear points from a tie. Chance you win?", a: "12/19, about 0.632. Look at pairs of points: win both 0.24, lose both 0.14, otherwise back to a tie, so 0.24/0.38." },
        { q: "A game to 11, win by two, and you win each point with 0.4. Chance you win?", a: "About 0.164: sum the chances of winning 11–k for k up to 9, plus reaching 10–10 times 0.16/(0.16 + 0.36)." },
        { q: "A coin-flip asset pays 0 or 100. A share a of the people you trade with know the outcome; everyone else buys or sells at random. Where do you put a bid and ask that break even?", a: "Ask 50 + 50a, bid 50 − 50a: each side is the expected value given that someone traded there. More informed flow, wider spread." },
        { q: "An even-money bet wins 60% of the time. How much do you stake?", a: "Full Kelly is 20% of the bankroll; half-Kelly, 10%, keeps about three-quarters of the growth with far less variance." },
      ],
    },
    {
      round: "Onsite betting games",
      format: "In person in Bratislava; play and price games aloud.",
      topics: ["optimal stopping", "pricing a game before playing", "bet sizing", "adapting to rule changes"],
      examples: [
        { q: "You get up to four rolls of a die and are paid the last number you roll. What would you pay to play?", a: "89/18, about 4.94. With three rolls left the game is worth 14/3, so on the first roll keep only 5 or 6." },
        { q: "A bag has 3 red chips (+$1) and 3 blue (−$1). You draw without replacement and may stop any time. Fair price?", a: "17/20 = 0.85, by working back from small bags: stop once what is left has no positive value to you." },
        { q: "Your quotes have left you holding a large long position. What do you do with your bid and ask?", a: "Lower both: buy less, sell more, and re-centre as the position comes down." },
      ],
    },
    {
      round: "Coding round (quant developer)",
      format: "Live coding; not on the intern trading posting.",
      topics: ["order-book sweep", "matching engine", "cancels and partial fills"],
      examples: [
        { q: "Implement a market order against a limit order book.", a: "Consume levels from the best price, handle partial fills and leftovers, return the average price; O(levels touched)." },
      ],
    },
  ],
  screensFor: [
    "Olympiad-level care: getting a hard probability question exactly right matters more than speed",
    "Reading every condition and the required answer format",
    "Being at ease with memoryless waiting times, symmetry arguments and conditioning",
    "Deciding and sizing bets when the outcome is uncertain, and saying why",
    "Trading seats: curiosity about how crypto markets are built and about risk that never sleeps",
    "Engineering seats: fast C++ and solid systems knowledge",
  ],
  plan: [
    "Read /trader/learn/prob, then the focus drills for expected value (focus-prob.ev), waiting times (focus-prob.geom), conditional probability (focus-prob.cond), states and recursion (focus-prob.markov), combinatorics (focus-prob.comb) and counting (focus-prob.count), each to 11 of 12.",
    "Learn the less common tools this firm's questions use: branching-process extinction, optimal stopping on dice, deuce and win-by-two games, pattern races (HTH against HHT), card-colour pairs, and divisor and digit-sum counting.",
    "Books: Fifty Challenging Problems in Probability (Mosteller) all the way through; Green Book (Zhou) chapters 4 (probability) and 5 (Markov chains and gambler's ruin).",
    "Run the quant test simulator (wincent-quant) the way the real one is reported to run: time the halves yourself (40 minutes for the first six, 60 for the rest, since the simulator has one clock), never go back to a skipped question, calculator and paper only. Apply once you get 9+ of 12 twice.",
    "After each mock, simulate every miss in a few lines of Python to find where your setup broke.",
    "For the interviews and the final: /trader/learn/mm, then the three dice (mm-dice), five cards (mm-cards) and mixed markets (mm-mixed) games to 70%. Learn zero-profit quotes against informed flow, inventory skew, and Kelly and half-Kelly.",
    "Play betting games aloud with a friend, saying your EV and your stake before every bet.",
    "Read up on crypto market structure (perpetual swaps and funding, spot-futures basis, fragmented venues, 24/7 risk) and have an answer to 'why crypto, why Wincent'.",
    "Developer-leaning roles: code an order book with sweeps, cancels and partial fills, and test the edge cases.",
  ],
  timeline:
    "Internship postings go up about a year ahead and appear to stay up until the places are filled: the summer 2027 listing came down on 9 December 2026 and the summer 2026 one on 8 June 2026. One report puts the whole process at about 2 weeks. The internship is 7 weeks in summer. No insight or discovery day turned up in our sources; the Engineering Incubator is for final-year students and new graduates.",
  disagreements: [
    "Test conditions: official postings call it a take-home done in your own time with no limit given; a prep site and Glassdoor reviewers describe a strictly timed, proctored 90–100 minute sitting. Both fit if 'take-home' means you choose when to start, so plan for timed and proctored.",
    "Skipping: the prep site says you can skip but never come back. Our simulator lets you return, which is easier, so practise without returning: a score that holds up with no returns holds up either way.",
    "Test content: one prep site says maths only; one Bratislava candidate sat a programming exam, marked automatically, alongside the probability one; senior postings mention a coding challenge. It probably varies with the role and the year.",
    "Platform: only one prep site names Testlify; nothing else confirms it.",
    "Pipeline: the intern posting gives test, 45-minute quant, 90-minute quant, onsite betting games; a prep site gives recruiter screen, test, quant interviews and an order-book coding round. We trust the posting for interns; the coding round likely belongs to developer hiring.",
    "Headquarters: tradermath says Gibraltar; Built In says Bratislava. Gibraltar may be the legal seat, but every intern role sits in Bratislava.",
    "Question age: one prep site dates its mapped questions to 2017 and 2023 while claiming a 2026 sitting, so some items may be stale.",
  ],
  sources: [
    { label: "tradermath: Wincent firm page", url: "https://www.tradermath.org/practice/firms/wincent" },
    { label: "tradermath: Wincent quant assessment mock", url: "https://www.tradermath.org/online-assessments/wincent/quant-assessment/lobby" },
    { label: "tradermath: Wincent brainteasers", url: "https://www.tradermath.org/brainteasers?firm=Wincent" },
    { label: "tradermath: three dice payouts", url: "https://www.tradermath.org/brainteasers/three-dice-payouts" },
    { label: "tradermath: 8-sided die", url: "https://www.tradermath.org/brainteasers/8-sided-die" },
    { label: "Built In: Wincent quant internship, summer 2027", url: "https://builtin.com/job/quantitative-research-internship-quant-research-trading-starting-summer-2027/9646042" },
    { label: "Built In: Wincent quant internship, summer 2026", url: "https://builtin.com/job/quantitative-research-internship-quant-research-trading-starting-summer-2026/7144518" },
    { label: "Built In: Wincent quantitative researcher", url: "https://builtin.com/job/quantitative-researcher/8624877" },
    { label: "relocate.me: Wincent senior quant posting", url: "https://relocate.me/slovakia/bratislava/wincent/experienced-quantitative-researcher-senior-quant-with-hft-background-10082" },
    { label: "QuantVault: Wincent online assessment", url: "https://quantvault.org/wincent-capital-management-online-assessment.html" },
    { label: "QuantVault: Wincent interview process", url: "https://quantvault.org/wincent-capital-management-interview-process.html" },
    { label: "QuantVault: Wincent quant interview", url: "https://quantvault.org/wincent-capital-management-quant-interview.html" },
    { label: "Glassdoor: Wincent interview reviews (excerpts)", url: "https://www.glassdoor.co.uk/Interview/Wincent-Capital-Management-Interview-Questions-E8216941.htm" },
  ],
  checked: "2026-12",
};

import type { FirmGuide } from "./types.ts";

export const virtuFinancial: FirmGuide = {
  slug: "virtu-financial",
  name: "Virtu Financial",
  short: "VF",
  kind: "Public electronic market maker and execution broker",
  hq: "New York",
  offices: ["Chicago", "New York (HQ)", "Austin", "Dublin", "Singapore"],
  about:
    "Virtu is a publicly listed electronic market maker quoting equities, ETFs, FX, fixed income, commodities and options on venues around the world, and it also runs an agency execution business for institutional clients. Its hiring is unusual for a market maker: nearly everyone, traders included, starts with a coding test, and interviewers press on every line of your resume.",
  roles: [
    "Quantitative Trading Intern (Chicago, New York, Austin)",
    "Quantitative Trader",
    "Quantitative Research Intern, undergraduate (New York)",
    "Quantitative Researcher / Strategist (PhD)",
    "Software Engineer",
    "Hardware / FPGA Engineer",
  ],
  process: [
    {
      stage: "Application and resume screen",
      what: "Apply to the posting; for some roles an automated tool scores resumes against the job's criteria. The US quant trading internship is one posting covering Chicago, New York and Austin, aimed at rising juniors (or students who can start full time between December 2027 and June 2028), with hard sciences preferred and some programming required.",
      format: "The 2027 posting went up around July 2026 and came down on 10 November 2026.",
      tips: [
        "Apply in July or August; the postings close early.",
        "Write languages and tools plainly (Python, C++, SQL) so the automated screen picks them up.",
        "Cut any skill you could not defend for 15 minutes of questions. It will be probed.",
      ],
    },
    {
      stage: "HackerRank coding test",
      what: "Emailed after the resume screen, to traders as well as developers: a handful of mostly easy algorithm problems.",
      format: "About 5 problems; one 2025 Austin report gives 75 minutes. Python or C++, hidden test cases. PhD strategists get 4 finance-flavoured problems, one in pandas, in 90 minutes.",
      tips: [
        "Guide below.",
        "Software engineers later get live coding too (an order-book matching simulation has come up) and questions such as how a hash map works. FPGA roles get a Verilog test.",
      ],
    },
    {
      stage: "Recruiter screen",
      what: "A call on your background, why market making, and how you communicate, usually with a quick brainteaser solved aloud.",
      format: "20–30 minutes.",
      tips: [
        "Missing an easy teaser here can end it. One candidate got every teaser right and was still turned down for lacking trading experience, so show real interest in markets as well.",
        "Be able to say in two sentences how Virtu makes money.",
      ],
    },
    {
      stage: "Technical interviews",
      what: "Calls with traders or researchers: mental maths aloud, probability and expected value, logic teasers, verbal market making, and deep questions on your resume.",
      format: "1 to 3 rounds of 30–60 minutes.",
      tips: [
        "Think out loud; they grade the path as well as the answer.",
        "At the edge of your knowledge say so. Interviewers keep digging until they find that edge, and bluffing is what gets punished.",
      ],
    },
    {
      stage: "Superday",
      what: "Starts with a written IQ-style test of figure patterns and logic. After it come longer probability problems built up in steps, talks about pricing, behavioural rounds, and a closing conversation with a desk head or other senior staff.",
      format: "Reported as about 4 hours when virtual, or a whole day in the office. Interviewers score you independently.",
      tips: [
        "Everyone gets pushed to a problem they cannot finish. Keep reasoning aloud and say what you would try next.",
        "Reset after a bad session; the next interviewer has not seen it.",
        "Bring 6–8 distinct stories so you do not repeat yourself across sessions.",
      ],
    },
  ],
  tests: [
    {
      name: "HackerRank coding test",
      official: "HackerRank online programming test",
      when: "First test for nearly every role, traders included, after the resume screen.",
      format:
        "About 5 algorithm problems (75 minutes in one 2025 report), typed code in Python or C++, hidden test cases with credit per case passed, free movement between problems. Mostly easy, one or two medium. No simulator here.",
      covers: ["arrays, strings and sorting", "greedy, hashing, sliding windows", "overflow and edge cases", "finance tasks: order slicing, bet sizing"],
      samples: [
        {
          q: "Split an order of 7 lots over three time buckets with volume weights 5, 3 and 2, in whole lots that add up to exactly 7.",
          a: "4, 2, 1",
          how: "Exact shares are 3.5, 2.1 and 1.4. Floor them to 3, 2, 1 (6 lots), then give the leftover lot to the largest remainder (0.5), breaking ties by index.",
        },
        {
          q: "How many substrings of 'aaabba' consist of one repeated letter?",
          a: "10",
          how: "Runs of length 3, 2 and 1; a run of length L gives L(L+1)/2, so 6 + 3 + 1. One pass, 64-bit counts.",
        },
        {
          q: "Apples weigh 5, 1, 9, 3 and 4, and a box holds 10. What is the most apples you can fit?",
          a: "3",
          how: "Sort ascending and add while it fits: 1 + 3 + 4 = 8, and adding 5 overflows.",
        },
        {
          q: "What is the fewest +1 or −1 steps to turn 30 into a Fibonacci number?",
          a: "4 (up to 34)",
          how: "Generate Fibonacci numbers until one passes n; 21 and 34 bracket 30.",
        },
        {
          q: "Rolling maximum with window 3 over [2, 1, 4, 3, 0, 5, 1].",
          a: "[4, 4, 4, 5, 5]",
          how: "Keep a deque of indices with falling values: pop smaller ones off the back, drop the front when it leaves the window. O(n).",
        },
      ],
      traps: [
        "Rounding each slice on its own: floors leave lots over, rounding can overshoot",
        "32-bit overflow in C++ on sums and products",
        "Sort order and tie-break rules the statement gives but the examples never test",
        "Empty input, a window longer than the array, total weight of zero",
      ],
      strategy: [
        "Read every problem first (2–3 minutes), then do them easiest first at about 14 minutes each, which fits 5 problems into 75 minutes.",
        "The pool is small and repeats. Practise the named ones (apples in a box, one-letter substrings, distance to a Fibonacci number, order slicing, rolling maximum, capped Kelly sizing) until each takes under 10 minutes.",
        "Hidden cases give credit one by one, so submit a correct simple version first, then speed it up only if the limits need it.",
        "Before each submit, run your own edge cases: empty, one element, all equal, ties, the largest sizes, zero and negative values.",
        "Use Python unless you are faster in C++; in C++ use long long by default.",
        "Reread the output format and tie-break rules before submitting. Most lost points are slips on the spec, not hard algorithms.",
      ],
      target: "No cutoff published. Aim to pass every hidden case on at least 4 of 5 problems; reports say people are cut for missed edge cases, not for hard algorithms.",
    },
    {
      name: "Superday logic test",
      official: "IQ-style logic test (no vendor named)",
      when: "Opens the quant trading superday (onsite for the internship).",
      format:
        "Abstract figure sequences and logical reasoning; number of questions, time and scoring not reported; reportedly no calculator. No simulator here; the samples show the kinds of reasoning in words, since the figure items are pictures.",
      covers: ["figure sequences and matrices", "number sequences", "logical deduction"],
      samples: [
        {
          q: "Cards show E, R, 2 and 9. Rule: a vowel on one side means an even number on the other. Which cards must you turn to test it?",
          a: "E and 9",
          how: "Only a vowel or an odd number can break the rule. R and 2 cannot, whatever is on the back.",
        },
        {
          q: "What comes next: 2, 6, 12, 20, 30, ?",
          a: "42",
          how: "Differences 4, 6, 8, 10, 12; the terms are n(n + 1).",
        },
        {
          q: "All bloops are razzles and some razzles are lazzles. Must some bloops be lazzles?",
          a: "No",
          how: "The lazzles among the razzles could all be outside the bloops. 'Some' tells you nothing about which ones.",
        },
      ],
      traps: [
        "Turning the card that matches the rule (the even number) instead of the one that could break it (the odd number)",
        "Reading 'some' as 'all' in syllogisms",
      ],
      strategy: [
        "Do a few timed abstract-reasoning sets beforehand so the format is not new on the day.",
        "For figure items check count, then rotation, then shading, then position; often two rules run at once.",
        "For number series take differences, then ratios, then split odd and even terms (focus-seq.arith, focus-seq.alt, focus-seq.inter).",
        "The time limit is not known, so keep a steady pace and do not sink minutes into one item.",
      ],
      target: "Not reported.",
    },
  ],
  interviews: [
    {
      round: "Recruiter screen",
      format: "20–30 minutes: motivation, resume, one or two quick teasers.",
      topics: ["why Virtu, why market making", "resume walk-through", "handling pressure", "a quick arithmetic question or teaser"],
      examples: [
        { q: "How does Virtu make money?", a: "It earns the bid-ask spread as a market maker across many instruments and venues, with tight risk limits, and it charges institutional clients for agency execution." },
        { q: "How many times a day do a clock's hour and minute hands overlap?", a: "22. They meet every 12/11 hours, which is 11 times in 12 hours." },
      ],
    },
    {
      round: "Technical interviews",
      format: "1 to 3 rounds of 30–60 minutes with traders or researchers, worked aloud.",
      topics: ["mental maths", "probability: urns, dice, coins, Bayes", "logic: clocks, pirates, weighings", "market making on an uncertain number", "resume depth"],
      examples: [
        { q: "How many digits does 100! have?", a: "158. The sum of log₁₀k for k = 1 to 100 is about 157.97; Stirling gets you there too." },
        { q: "After 5:00, when do the hands next overlap?", a: "At 27 3/11 minutes past, about 5:27:16. The minute hand closes a 150° gap at 5.5° a minute." },
        { q: "A jar holds 999 fair coins and 1 coin with heads on both sides. A random coin comes up heads 10 times in a row. How likely is it to be the two-headed one?", a: "1024/2023, about 0.506, by Bayes: 1 against 999/1024." },
        { q: "Your bid fills 3 times a minute and your offer 2 times a minute, independently and at random. Chance the next fill is a buy, and the expected wait?", a: "3/5; 12 seconds, since the combined rate is 5 a minute." },
      ],
    },
    {
      round: "Superday interviews",
      format: "Several interviews with senior traders and team leads after the logic test, plus behavioural rounds.",
      topics: ["multi-step probability", "pricing and adverse selection", "ETF versus basket", "resilience, collaboration, integrity"],
      examples: [
        { q: "Your market is 99.90 bid, 100.10 offered. Seconds after a negative headline drops fair value to 99.50, someone sells to you on your bid. Profit or loss?", a: "A 0.40 loss: you bought at 99.90 what is now worth 99.50. You get filled most when the market is moving against you (adverse selection), so pull back, widen or skew after news." },
        { q: "An ETF is priced above the value of the stocks it holds. How do you trade it, and what reduces the profit?", a: "Short the ETF and buy the underlying stocks (or use creation and redemption). You keep the premium less fees, trading costs and the risk while both sides get filled." },
        { q: "Is correlation transitive?", a: "No. With X and Y independent, X + Y is correlated about 0.71 with each, yet X and Y have zero correlation." },
        { q: "Expected flips of a fair coin to see two heads in a row?", a: "6. From the start E = 1 + ½(E after H) + ½E, and E after H = 1 + ½E." },
      ],
    },
  ],
  screensFor: [
    "Basic code that is clean and right, whether you want to trade or build",
    "Being straight about what you know: every resume line gets tested to its edge",
    "Fast, correct arithmetic and probability, said out loud",
    "Staying calm and taking hints once a problem is past you",
    "Market-making sense: fair value, adverse selection, inventory",
    "Energy and new stories that last through a long superday",
  ],
  plan: [
    "Audit your resume: remove or downgrade anything you cannot defend for 15 minutes of follow-ups, and prepare a deep explanation of every project.",
    "Coding: work 40–60 easy and medium problems in your strongest language, spread over arrays, strings, sorting, hashing, sliding windows and greedy choices, plus the finance ones (order slicing, Kelly sizing, rolling volatility); test edge cases before every submit. Then sit 3–4 timed mocks of 5 problems in 75 minutes.",
    "Mental maths, said aloud: /trader/learn/math, then focus-math.mul, focus-math.big, focus-math.div and focus-math.pct to 11 of 12.",
    "Probability: /trader/learn/prob, then focus-prob.cond, focus-prob.ev, focus-prob.geom and focus-prob.markov to 11 of 12. Green Book (Zhou) chapter 4 and Fifty Challenging Problems in Probability; ten problems a day, explained aloud.",
    "Brainteasers: clock hands, pirates and gold, balance-scale weighings, coin puzzles (Heard on the Street, Green Book chapter 2).",
    "Market making: /trader/learn/mm, then the three dice (mm-dice) and mixed markets (mm-mixed) games to 70%. Learn adverse selection, inventory skew, ETF creation and redemption, and Poisson fill rates well enough to explain them.",
    "Logic test: sequences focus drills (focus-seq.arith, focus-seq.alt, focus-seq.inter) plus a few timed figure-pattern sets.",
    "Write 6–8 behavioural stories (pressure, going beyond the brief, a mistake, teamwork) and one real question for each interviewer.",
  ],
  timeline:
    "For summer 2027 the US quant trading internship was posted around July 2026 and removed on 10 November 2026; the undergraduate QR internship was removed on 2 November. It lasts 10 weeks (7 June to 13 August 2027), includes a firm-wide training week in New York or Austin, and pays $5,000–5,800 a week before sign-on, housing and meals. Reports put the test-to-decision time anywhere from 2 weeks to 2 months, with waits between rounds. It targets rising juniors; no insight or discovery programme for first and second years turned up in our sources.",
  disagreements: [
    "Test vendor: Virtu's own 2026 and 2027 postings say HackerRank; reports from around 2021 (Dublin) say Codility; one prep site calls it CodeSignal-style. Expect HackerRank.",
    "Test content: tradermath describes coding only, EverythingQuant adds some numerical reasoning, and earlier cycles reportedly had mental maths and logic sections. The 2027 posting just calls it an online programming test. Be ready for a short maths section anyway.",
    "Market games: one prep site says Virtu has no trading game, tradermath mentions market simulations at the superday, and another guide describes market-making conversation. We expect verbal market making (quotes, inventory, being picked off), not a card-game market like Akuna's.",
    "Recruiter screen: one source says missing an easy teaser can end it; a candidate who solved them all was still turned down for lacking trading experience. Both fit: it checks teasers and also your interest in markets.",
    "Length: reports range from about 2 weeks to 2 months, and one prep site calls recruiting slow. Expect gaps.",
  ],
  sources: [
    { label: "tradermath: Virtu firm page", url: "https://www.tradermath.org/practice/firms/virtu-financial" },
    { label: "tradermath: Virtu interview guide", url: "https://www.tradermath.org/articles/virtu-financial-interview-guide" },
    { label: "tradermath: 100 factorial", url: "https://www.tradermath.org/brainteasers/100-factorial" },
    { label: "tradermath: clocks and hands", url: "https://www.tradermath.org/brainteasers/clocks-and-hands" },
    { label: "tradermath: order chunking schedule", url: "https://www.tradermath.org/coding/problems/order-chunking-schedule" },
    { label: "Built In Chicago: Virtu quant trading internship 2027", url: "https://www.builtinchicago.org/job/internship-quantitative-trading/10296492" },
    { label: "Built In NYC: Virtu undergrad quant research internship 2027", url: "https://www.builtinnyc.com/job/2027-internship-quant-research-undergrad/9963040" },
    { label: "Virtu careers", url: "https://www.virtu.com/careers/" },
    { label: "EverythingQuant: Virtu guide", url: "https://everythingquant.com/guides/virtu-financial/" },
    { label: "QuantVault: Virtu interview process", url: "https://quantvault.org/virtu-interview-process.html" },
    { label: "WSO: Virtu quant trader interviews", url: "https://www.wallstreetoasis.com/company/virtu-financial/interview/quant-trader" },
    { label: "WSO: Virtu software engineer interviews", url: "https://www.wallstreetoasis.com/company/virtu-financial/interview/software-engineer" },
    { label: "Glassdoor: Virtu interview reviews (excerpts)", url: "https://www.glassdoor.com/Interview/Virtu-Financial-Interview-E337434-RVW82829958.htm" },
  ],
  checked: "2026-12",
};

import type { FirmGuide } from "./types.ts";

export const peak6: FirmGuide = {
  slug: "peak6",
  name: "PEAK6",
  short: "P6",
  kind: "Options prop trading firm",
  hq: "Chicago (trading); group HQ in Austin since 2025",
  offices: ["Chicago", "Austin", "New York"],
  about:
    "PEAK6 Capital Management is the options trading arm of the PEAK6 group, founded in Chicago in 1997. The group moved its headquarters to Austin in January 2025, but trading and every student trading program stay in Chicago, at the Chicago Board of Trade building. Its traders hold options positions for days to years instead of competing on microseconds, and culture fit counts for a lot in hiring.",
  roles: [
    "Trading Bootcamp micro-internship (1 week, juniors)",
    "Trading Internship for Women+ (9 weeks, juniors)",
    "Trading Associate (18-month new-grad program)",
    "Software Engineering Intern",
  ],
  timeline:
    "The Women+ internship takes applications from July and interviews through the autumn. The Trading Bootcamp opens in August and interviews from January; the 2027 weeks are 24-28 May and 16-20 August. Trading Associate postings for an August 2027 start were live by about August 2026. The official sequence is test, one-hour Zoom, half-day final, and PEAK6 aims to decide within about 2 weeks of the final, though candidates report totals from a day to two months.",
  process: [
    {
      stage: "Pick the program and apply",
      what: "Three trading entry points, all in Chicago. The Bootcamp is a paid week at the CBOT building for juniors and can lead to full-time consideration. The Women+ internship runs 9 weeks, June to August, with options theory, a project for senior leadership and weekly poker run by traders. The Trading Associate program is 18 months for new grads, with the Series 57 in about 2 months and a move to Austin, Chicago or New York.",
      format: "Women+: $60-75 an hour, travel and housing paid. Bootcamp: $25-31.25 an hour, flights and housing paid. Trading Associate: $100-125k base plus bonus.",
      tips: ["First and second years: the Bootcamp and Women+ internship are aimed at juniors and open about a year ahead, so apply in the July (Women+) or August (Bootcamp) just before junior year starts."],
    },
    {
      stage: "Online aptitude test",
      what: "A short IQ-style multiple-choice test: picture matrices, number and letter series, and probability and expected value with a little finance.",
      format: "About 30 questions in about 30 minutes, in three blocks of roughly ten. About a week to complete it. Engineers instead get HackerRank: 2 problems in 60-90 minutes at LeetCode medium-hard.",
      tips: [
        "PEAK6 has reportedly told candidates there is no hard cutoff; the clock is the main obstacle.",
        "Engineers: drill merge-intervals and sweep-line problems, and return exactly the type asked for (an integer, not a float); the grader is strict.",
      ],
    },
    {
      stage: "Recruiter call",
      what: "A short call on your background and the process.",
      tips: ["Ask whether the final is on Zoom or in person in Chicago; it changes how you prepare for the games."],
    },
    {
      stage: "First interview (1 hour, Zoom)",
      what: "Usually two 30-minute halves with traders, one behavioural and one technical. The technical half often includes a surprise 4-minute oral mental-math sprint, alongside expected value, bet sizing, odds, dice games, Fermi estimates and logic.",
      format: "About 30 arithmetic questions read aloud in 4 minutes; EV and reasoning questions fill the rest of the half hour.",
      tips: ["Assume the math sprint is coming even if no one mentions it; several candidates were caught out."],
    },
    {
      stage: "Final round",
      what: "PEAK6's own page describes a half-day Zoom final with leaders and future colleagues. Intern candidates in 2024-25 instead went to a superday in Chicago, some after an evening networking event the night before: logic and trading games, lunch, and behavioural interviews.",
      format: "The most-reported game has you make a market on the total of six dice that are rolled one by one. Others: card betting games, a trading case, and (in 2019) an options trading game. Older full-time onsites were 5-8 interviews in a row. A decision usually follows within about 2 weeks.",
      tips: ["Fit and coachability are weighted heavily here; much of the day is conversation."],
    },
  ],
  tests: [
    {
      name: "Aptitude test",
      official: "PEAK6 trading aptitude test (unbranded)",
      when: "Right after you apply; you get about a week to sit it.",
      format:
        "About 30 multiple-choice questions in about 30 minutes (about 1 minute each), 4-5 choices, in three blocks: 3x3 picture matrices, number and letter series, probability and EV. +1 right, no penalty reported, no calculator; in TraderMath's replica an answer locks in as soon as you pick it, so assume no going back. No simulator here for the matrix block; the plan links focus drills for the other two.",
      covers: ["3x3 picture matrices", "number and letter series", "dice and card probability", "expected value, odds and simple stock moves"],
      samples: [
        {
          q: "A 3x3 grid: the top row is all circles, the middle row triangles, the bottom row squares, and across every row the count goes 1, 2, 3. The bottom-right panel is blank. What goes there?",
          a: "Three squares",
          how: "Find the rule along the rows (here, the count) and the rule down the columns (here, the shape), then take the one option that obeys both. Three triangles fits the count but not the row's shape; two squares fits the shape but not the count.",
        },
        {
          q: "Next term: 5, 35, 210, 1050, 4200, 12600, ?",
          a: "25200",
          how: "The ratios fall by one each step (×7, ×6, ×5, ×4, ×3), so the next is ×2. The options will sit a few units apart, so compute it exactly.",
        },
        {
          q: "Next term: 17, 29, 44, 62, 83, ?",
          a: "107",
          how: "The gaps are 12, 15, 18, 21, rising by 3, so add 24.",
        },
        {
          q: "A $100 stock goes up 25% with probability 0.2 or down 6.25% otherwise, each day independently. What is its expected price after three days?",
          a: "$100",
          how: "The expected daily multiplier is 0.2 × 1.25 + 0.8 × 0.9375 = 1, and independence lets you multiply expectations, so the expectation never moves.",
        },
        {
          q: "A team wins 30% of the time. You can bet $10 at 3-to-1. What is the bet's EV, and what win chance would make it break even?",
          a: "+$2; break-even at 1/4",
          how: "EV = 0.3 × 30 − 0.7 × 10 = 2. Break-even p solves 30p = 10(1 − p), so p = stake/(stake + win) = 10/40. Fair odds against are 7 to 3.",
        },
      ],
      traps: [
        "Series options one or two units away from the right answer, to catch a guessed rule",
        "Treating the 11 dice totals as equally likely (1/11 instead of the true count over 36)",
        "Stock EV distractors: the best case, a 50/50 average that ignores the weights, or a compounded 'average move'",
        "Matrix distractors built to satisfy one direction's rule and break the other's",
        "Losing time switching between the three block types",
      ],
      strategy: [
        "Budget the minute unevenly: series and probability items in under 30 seconds, which banks time for the matrices.",
        "Matrices: check the count, then the shape, shading, position and rotation, both across rows and down columns; drop any option that works in only one direction.",
        "Series: differences, then ratios, then alternating or interleaved terms, then second differences, then squares, cubes and factorials. Convert letters to numbers (A = 1).",
        "EV questions: find the expected one-step multiplier or payoff first; with independent steps, raise it to the number of steps.",
        "Odds questions: turn odds into a probability before anything else; break-even probability is stake divided by stake plus winnings.",
        "No penalty is reported and there is reportedly no hard cutoff: get each item right rather than racing, but never leave one blank.",
        "You have a week: do two or three timed 30-in-30 replicas first, then sit the real one in one quiet session.",
      ],
      target:
        "No pass mark is published and PEAK6 reportedly says there is no hard cutoff. Candidates rate it one of the easier trading OAs; the clock is the hard part. Aim for 85%+ on replicas (EverythingQuant's 'competitive' band) and answer every item.",
    },
    {
      name: "Oral mental-math sprint",
      official: "4-minute math round in the first interview",
      drill: "peak6-math",
      when: "Inside the technical half of the first Zoom interview, often without warning.",
      format:
        "About 30 questions read aloud, 4 minutes, as many as you can (about 8 s each including hearing it), answered aloud with no paper or calculator. You can ask for a repeat but it costs time. Our simulator gives 30 typed questions at the same pace and does not read them aloud, so add audio practice.",
      covers: ["2-3 digit addition and subtraction", "multiplying by near-round numbers", "clean division", "percentages of round numbers"],
      samples: [
        { q: "Heard: what is forty-five percent of fourteen hundred?", a: "630", how: "10% is 140, so 40% is 560, plus 5% (70)." },
        { q: "Heard: eight hundred ninety-four divided by six?", a: "149", how: "900/6 = 150, and 6/6 = 1 less." },
        { q: "Seven times ninety-eight?", a: "686", how: "7 × 100 − 7 × 2 = 700 − 14." },
        { q: "Forty-three times eleven?", a: "473", how: "Write the outer digits and put their sum in the middle: 4, 4 + 3, 3." },
        { q: "Eight hundred twelve minus sixty-seven?", a: "745", how: "812 − 70 = 742, then add back 3." },
      ],
      traps: [
        "Spoken numbers load working memory: 'eight hundred twelve' is harder to hold than 812 on a screen",
        "Requests to repeat a question: one reported candidate burned a large share of the 4 minutes on them",
        "Fifteen versus fifty, thirteen versus thirty",
        "Fast typed scores (Zetamac, 80 in 8) overstate how you will do when you only hear the numbers",
      ],
      strategy: [
        "Train by ear: have a friend, or a text-to-speech script you write, call out 30 random sums while a 4-minute timer runs, and reply out loud with your hands off the paper.",
        "Echo each number in your head once before you start on it; that single silent repeat stops it slipping away mid-sum.",
        "Use compensation: × 97, 98, 99 as × 100 minus a little; divide numbers near a round one by adjusting (894/6 = 150 − 1).",
        "Percentages of round numbers: build from 10% and 5% chunks; do a whole session on them because they come up a lot.",
        "If you lost a number, a quick best guess (or a clean pass) and moving on usually beats a repeat. The round is reported as a count of right answers; TraderMath's replica takes nothing off for a wrong one, but a live interviewer hears every miss, so do not guess wildly.",
        "Run the peak6-math simulator daily, then the same set aloud from audio, until the two scores match.",
      ],
      target:
        "No cutoff is published; you answer as many of about 30 as you can in 4 minutes. Aim for 23+ of 30 every time, typed and then aloud.",
    },
  ],
  interviews: [
    {
      round: "First interview: technical half",
      format: "30 minutes with a trader, including the 4-minute oral math round.",
      topics: ["oral mental math", "EV with a bankroll and odds", "bet sizing and risk tolerance", "dice games", "counting", "simple stock processes", "Fermi estimates"],
      examples: [
        {
          q: "Roll a die. A 6 pays $12 and you roll again; a second 6 in a row pays $72 more and you roll again; a third pays $432 more and the game ends. Any other roll ends it. Fair price?",
          a: "$6. Each tier adds exactly 2: (1/6)(12) + (1/36)(72) + (1/216)(432).",
        },
        {
          q: "An even-money bet wins 55% of the time. What share of your bankroll do you put on it?",
          a: "Kelly says edge over odds: p − q/b = 0.55 − 0.45 = 10% of the bankroll. Many traders bet a fraction of Kelly to cut variance; say what you would do and why.",
        },
        {
          q: "Eight runners race. In how many ways can gold, silver and bronze be awarded?",
          a: "8 × 7 × 6 = 336 (order matters, so it is not 8 choose 3).",
        },
        {
          q: "Each day a stock rises by a fraction u with probability p and otherwise falls by a fraction d. Starting from S₀, what is its expected price after z days?",
          a: "S₀ × (p(1 + u) + (1 − p)(1 − d))^z, because the daily moves are independent.",
        },
      ],
    },
    {
      round: "First interview: behavioural half",
      format: "30 minutes with a trader, sometimes HR.",
      topics: ["why this program, why PEAK6", "a failure or bad decision", "hardest class", "current markets"],
      examples: [
        { q: "Why PEAK6 and not one of the high-frequency shops?", a: "Options held over days to years, judgment over raw speed, and programs built around teaching; add one real reason it fits you." },
        { q: "Describe a call you made that turned out badly.", a: "A real loss you owned, how you had sized the risk, and what you changed; they are listening for coachability." },
      ],
    },
    {
      round: "Final: market-making and betting games",
      format: "Interviewers trade against you; you quote first and track position and P&L in your head, usually without paper.",
      topics: ["sum of six dice, requoted after each die", "sums of coin tosses", "group market game", "card betting from the remaining deck", "options trading game"],
      examples: [
        {
          q: "Six dice will be rolled one at a time. Give me a market on their total before the first one lands.",
          a: "Mean 21, SD about 4.2 (√(6 × 35/12)). Start around 19 @ 23, then after each die recentre on the shown total plus 3.5 per die left and tighten.",
        },
        {
          q: "Five dice, $1 a point. A 4 and a 1 are showing. You buy 4 at 15 and the next die is a 2. Where is fair, and what is your P&L?",
          a: "Before: 5 + 3 × 3.5 = 15.5, so the buy had $2 of edge. After: 7 + 2 × 3.5 = 14, so the long is marked at (14 − 15) × 4 = −$4. Good trades can still lose on the next die.",
        },
        {
          q: "Make a market on the number of heads in ten coin tosses.",
          a: "Fair 5, SD about 1.6, so something like 4 @ 6, then move by 0.5 per toss revealed relative to expectation.",
        },
      ],
    },
  ],
  screensFor: [
    "Fast arithmetic out loud, even when the sprint is sprung on you",
    "Expected value and bet sizing, with a risk tolerance you can explain",
    "Quoting, requoting and keeping position and P&L in your head",
    "Culture fit and coachability, which the firm and candidates both stress",
    "Options judgment over days and months, not microsecond speed",
  ],
  plan: [
    "Pick your program by year: Bootcamp or Women+ as a junior (apply in August or July the year before), Trading Associate as a senior.",
    "Oral math: the peak6-math simulator daily, plus the same pace read aloud to you; drill focus-math.add, focus-math.sub, focus-math.mul and focus-math.pct to 85% (/trader/learn/math).",
    "Aptitude test: focus-seq.arith, focus-seq.geom, focus-seq.alt and focus-seq.poly to 85% under 30 s each (/trader/learn/seq); a set of Raven-style matrix puzzles from any IQ practice site; then 2-3 full 30-in-30 replicas before you open the real link.",
    "Probability and EV: /trader/learn/prob, then focus-prob.count and focus-prob.ev to 85%; learn odds-to-probability conversion and Kelly sizing; Zhou's A Practical Guide to Quantitative Finance Interviews, chapter 4.",
    "Fermi: focus-est.fermi; give an assumption chain and a range, then sanity-check it.",
    "Market making: /trader/learn/mm, then the market games mm-dice, mm-cards and mm-mixed to 70%; then a friend runs the six-dice game on you with no paper while you track position and P&L aloud.",
    "Card betting: practise sizing bets from what is left in a deck (bet more only when the conditional EV is positive).",
    "Options basics for the options game: payoffs, put-call parity, delta and vega in plain words.",
    "Behavioural: a specific why-PEAK6, a failure story and a coachability story; follow current markets for the 'what is happening' question.",
  ],
  disagreements: [
    "Final format: the campus page has a half-day Zoom final, but 2024-25 interns went to Chicago in person and techinterview.org counts 5-8 onsite interviews. It probably differs by program and year; ask your recruiter, and prepare as if it is in person with dice and card games.",
    "OA length: the prep sites agree on roughly 30 questions in 30 minutes; one 2024 Glassdoor reviewer recalled about 20 pattern items, and old WSO threads describe an hour-long test of about 104 personality items and 10 math ones. We go with about 30 in 30 for 2024-26; the personality section looks dropped, or only used in some cycles.",
    "Where the 30-in-4 math sits: some summaries list it as part of the online assessment, but a first-hand 2023 WSO report and QuantVault place it live in the first interview, read aloud. We trust the first-hand report.",
    "A rumoured 12-minute Wonderlic-style PEAK6 math test is not confirmed by any candidate or by PEAK6; neither TraderMath nor our cross-check found one.",
    "Difficulty: one reviewer found the technical rounds easier than other firms'; others called the timed math tough. Both fit: the probability is moderate and the oral sprint is the hard part.",
    "Headquarters: older listings still say Chicago; the group moved its HQ to Austin on 1 January 2025 (press release), but trading and the student programs remain in Chicago.",
  ],
  sources: [
    { label: "TraderMath: PEAK6 practice page", url: "https://www.tradermath.org/practice/firms/peak6" },
    { label: "TraderMath: PEAK6 interview guide", url: "https://www.tradermath.org/articles/peak6-interview-guide" },
    { label: "TraderMath: aptitude test mock", url: "https://www.tradermath.org/online-assessments/aptitude-test/lobby" },
    { label: "TraderMath: quick math test mock", url: "https://www.tradermath.org/online-assessments/quick-math-test/lobby" },
    { label: "PEAK6: campus", url: "https://www.peak6.com/campus" },
    { label: "Built In Chicago: Trading Associate 2027", url: "https://www.builtinchicago.org/job/trading-associate-2027/10610837" },
    { label: "Built In Chicago: Trading Internship for Women+ 2027", url: "https://www.builtinchicago.org/job/trading-internship-women-summer-2027/10610839" },
    { label: "Built In Chicago: Trading Bootcamp 2027", url: "https://www.builtinchicago.org/job/trading-bootcamp-micro-internship-summer-2027/10610842" },
    { label: "PR Newswire: PEAK6 moves HQ to Austin", url: "https://prnewswire.com/news-releases/peak6-to-relocate-global-headquarters-to-austin-texas-302339437.html" },
    { label: "QuantVault: PEAK6 online assessment", url: "https://quantvault.org/peak6-online-assessment.html" },
    { label: "QuantVault: PEAK6 first interview", url: "https://quantvault.org/peak6-first-interview.html" },
    { label: "QuantVault: PEAK6 final interview", url: "https://quantvault.org/peak6-final-interview.html" },
    { label: "QuantVault: PEAK6 interview guide", url: "https://quantvault.org/peak6-interview-guide.html" },
    { label: "EverythingQuant: PEAK6 trading aptitude", url: "https://everythingquant.com/online-assessments/peak6-trading-aptitude/" },
    { label: "techinterview.org: PEAK6 interview guide", url: "https://www.techinterview.org/companies/peak6-interview-guide/?format=md" },
    { label: "Wall Street Oasis: PEAK6 assessment thread", url: "https://www.wallstreetoasis.com/forum/trading/peak6-assessment-test" },
    { label: "Wall Street Oasis: PEAK6 interviews", url: "https://www.wallstreetoasis.com/company/peak6-investments/interview" },
    { label: "Glassdoor: PEAK6 Capital Management review", url: "https://www.glassdoor.com/Interview/PEAK6-Capital-Management-Interview-E6179847-RVW80849897.htm" },
  ],
  checked: "2026-12",
};

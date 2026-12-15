import type { FirmGuide } from "./types.ts";

/* Mako. A fast aptitude test is the main filter; then a short task, a group
 * assessment day and a senior-trader panel. Every sample answer was checked
 * by script. */
export const makoTrading: FirmGuide = {
  slug: "mako-trading",
  name: "Mako Trading",
  short: "MK",
  kind: "Options market maker",
  hq: "London",
  offices: ["London", "Amsterdam", "Dublin", "Sydney", "Singapore"],
  about:
    "Mako is an options market maker founded in London, with trading offices in London, Dublin, Amsterdam, Singapore, Sydney, Brisbane and Chengdu. It has no US office, so a US student applies to London or another office and must have, or sort out, the right to work there. It is selective: in 2020, over 1,000 graduate applications led to 70 first interviews, 20 second interviews and 8 hires.",
  roles: [
    "Graduate Trader (18-month options market-making programme; London starts late September)",
    "Summer Intern, Trading (from July; four to six weeks depending on the year)",
    "Summer Intern, Technology",
    "Graduate Software Engineer (12 months)",
  ],
  process: [
    {
      stage: "Application",
      what: "Apply with a CV on Mako's site. When nothing is open, join the register-your-interest list and Mako emails you when the next intake opens.",
      format: "CV + form. A STEM degree (2:1 or equivalent for graduates), strong and fast maths, some programming (Python or VBA). Options theory is a plus, not a requirement.",
      tips: [
        "All contact is by email, and the test link comes soon after you apply. Check spam.",
        "The internship is for penultimate-year students (one listing also allowed second and final years). Check right-to-work and sponsorship with Mako before you apply from the US.",
      ],
    },
    {
      stage: "Aptitude test",
      what: "A speed test of mental arithmetic, logic, syllogisms, odd-one-out pairs, sequences, cube nets, integer equations and quick probability. The main filter.",
      format: "37 multiple-choice questions in 15 minutes (about 24 s each), no going back, no calculator. +1 right, nothing off for wrong or blank.",
      tips: ["Sit it soon after applying, in a quiet place, as Mako asks.", "One software applicant (Sydney, 2025) reported a longer version: 50 questions in 30 minutes with coding, verbal and spatial items."],
    },
    {
      stage: "Codility probability test (some candidates)",
      what: "A longer multiple-choice test, mostly probability, with some brainteasers, statistics and quick maths. Hosted on Codility but no code.",
      format: "28 questions in 30 minutes (about 64 s each), pen and paper, no calculator. +1 right, no penalty; you can move around and change answers until you submit.",
      tips: ["Mako's own process pages never mention it, so it is probably office- or cycle-specific."],
    },
    {
      stage: "Arctic Shores games (internships, reported)",
      what: "Short behavioural and reasoning games: flanker arrows, balloon pumping, a dial lock, balance scales and pattern completion.",
      format: "A few minutes per game. Only prep sites report it for Mako.",
    },
    {
      stage: "Short task",
      what: "An individual piece that shows who you are and why you want to trade, for example a short video.",
      format: "Submitted online; length not published.",
      tips: ["Treat it as an interview: why options market making, why Mako, one concrete thing you built or traded. Keep it short."],
    },
    {
      stage: "HR interview (some offices and cycles)",
      what: "Education, internships, competency questions and why trading; one 2025 report included mental maths.",
      format: "About 30 minutes on video with HR and the graduate recruitment team.",
      tips: ["Use STAR for competency questions, and bring questions of your own: Mako's HR asks for them."],
    },
    {
      stage: "Assessment day",
      what: "A mostly group day with other candidates while traders watch: making markets on cards, card and probability games, fast mental arithmetic and a sit-down maths paper, and a team exercise.",
      format: "A full day, in person or virtual. In 2024 the London ones were in March.",
      tips: ["Collaboration, quoting under pressure and arithmetic accuracy are all watched, all day."],
    },
    {
      stage: "Final panel",
      what: "Senior traders: introduction and motivation, then maths, probability, brainteasers and light options questions.",
      format: "Panel size and length not published. Offers go out only after every final is done.",
      tips: ["Bring one or two questions for each trader. They are also watching how you behave when stuck."],
    },
  ],
  tests: [
    {
      name: "Aptitude test",
      official: "Mako online aptitude test",
      drill: "mako-aptitude",
      when: "Straight after you apply; the first and main filter.",
      format:
        "37 multiple-choice questions in 15 minutes (about 24 s each). 5 options for arithmetic and cube nets, 4 for odd-one-out, yes/no for syllogisms. Each answer locks and moves on; no going back. +1 right, 0 wrong or blank. No calculator. The simulator here has only the arithmetic and number-pattern questions.",
      covers: ["mental arithmetic", "syllogisms", "word pairs", "cube nets", "sequences", "integer equations"],
      samples: [
        { q: "25 × 36 (options 875, 900, 925, 950, 850)", a: "900", how: "×25 is ×100 then ÷4: 3600 / 4. The options sit 25 apart, so estimate is not enough." },
        {
          q: "Weed doubles its area every day and covers a pond on day 24. On which day did it cover an eighth?",
          a: "Day 21",
          how: "Work back one halving per day: half on 23, a quarter on 22, an eighth on 21. The decoy 3 comes from thinking linearly.",
        },
        {
          q: "All blarns are trels. Some trels are vomps. Must some blarns be vomps?",
          a: "No",
          how: "Draw blarns inside trels and put the vomps in the part of trels outside blarns. A counter-example exists, so No.",
        },
        { q: "Odd pair out: hot/cold, buy/sell, pen/ink, win/lose", a: "pen/ink", how: "Name each pair's relation in one word: three are opposites, pen/ink go together." },
        {
          q: "Which positive whole numbers solve 4x + 7y = 50: (5, 4), (9, 2), (6, 3), (3, 5)?",
          a: "(9, 2)",
          how: "Plug in, don't solve: 36 + 14 = 50. The others give 48, 45, 47.",
        },
      ],
      traps: [
        "arithmetic options 25, 50 or 100 apart",
        "an off-by-one day in doubling problems",
        "'some' vs 'all' in syllogisms",
        "cube options showing two faces side by side that are opposite on the net",
      ],
      strategy: [
        "No penalty and no going back: answer every question. If one is not cracked in about 30 seconds, pick the likeliest option and move.",
        "Bank time on arithmetic, syllogisms and word pairs (10-15 seconds each) so cube nets and multi-step word problems can take 40.",
        "Syllogisms: a 2-second Venn sketch; answer No whenever you can draw a counter-example.",
        "Cube nets: in a straight run of three faces the outer two are opposite, so drop any cube showing them side by side first; then check which way the arrow face points.",
        "Know ×25, ×125 and ×5 tricks, squares to 30 and fraction-percent pairs, and train to under 15 seconds a sum so 24 feels easy.",
      ],
      target: "Prep sites cite a bar of about 24 of 37 (not from Mako). On this simulator, which leaves out the verbal and spatial items, aim for 26+ of 37.",
    },
    {
      name: "Codility probability test",
      official: "Second online test on Codility (multiple choice, no code)",
      drill: "mako-codility",
      when: "After the aptitude test, for some candidates only.",
      format:
        "28 single-answer multiple-choice questions in 30 minutes (about 64 s each), 3-4 options, numbers to 2 decimal places. Pen and paper, no calculator. +1 right, 0 wrong or blank. Move freely and change answers until you submit; our simulator locks each answer once given, and only a skipped question comes back at the end. It mixes probability with number sequences and quick maths; it has no gear, cipher or seating puzzles.",
      covers: ["binomial", "Bayes", "gambler's ruin", "parity puzzles", "expected value", "statistics"],
      samples: [
        {
          q: "5 customers each want the last items with chance 0.3, independently; 2 items are left. Chance everyone who wants one gets one (2 d.p.)?",
          a: "0.84",
          how: "P(at most 2 of Bin(5, 0.3)) = 0.168 + 0.360 + 0.309 ≈ 0.837. Compute the shorter tail when it has fewer terms.",
        },
        { q: "30 gears in a line, each meshing with the next; the first turns clockwise. The 30th?", a: "Anticlockwise", how: "Directions alternate, so even-numbered gears turn the other way. 'Can't tell' would only be right for a closed loop of odd length." },
        {
          q: "1% of transactions are fraud. A detector flags 99% of fraud and 4% of the rest. Given a flag, chance of fraud (2 d.p.)?",
          a: "0.20",
          how: "Per 10,000: 99 fraud flagged, 396 good flagged; 99 / 495. The decoys are 0.99 and 0.01.",
        },
        {
          q: "Each birthday you blow out as many candles as your age. After 465 candles in all, how old were you last birthday?",
          a: "30",
          how: "n(n + 1)/2 = 465, so n(n + 1) = 930 = 30 × 31.",
        },
        { q: "A fair ±1 game starts at 3 and stops at 0 or 10. Chance it reaches 10?", a: "0.30", how: "Fair gambler's ruin: start / target = 3/10." },
      ],
      traps: ["the complement listed next to the answer (0.84 and 0.16)", "the detector accuracy and the base rate offered as answers", "a 'can't tell' option on a simple line of gears"],
      strategy: [
        "First pass: answer everything quick (parity, gears, simple Bayes, arithmetic) and flag the long probability ones. Second pass: the flagged ones.",
        "Fill every blank with a best guess before the last minute; nothing is taken off.",
        "Bayes in counts out of 10,000, never in formulas.",
        "Know the classics at 10 seconds each: fair ruin i/N, coupon collector n·H_n, 2 flips to a first head, expected records H_n, P(Z > 2) ≈ 0.023, 68/95/99.7.",
        "With 64 seconds each, the usual failure is rushing: reread what event is asked (served or not, at least or exactly).",
      ],
      target: "Prep sites cite about 18 of 28 (source unstated). Aim for 20+ of 28.",
    },
    {
      name: "Arctic Shores games",
      official: "Arctic Shores game-based assessment",
      when: "Internship route, as reported by prep sites only.",
      format: "A handful of games of a few minutes each; behavioural profile, no public answer key, though the balance and pattern games have right answers. No simulator here.",
      covers: ["attention", "risk taking", "timing", "reasoning"],
      samples: [
        { q: "Arrows: → → ← → →. Which way do you answer?", a: "Left", how: "Only the middle arrow counts." },
        { q: "A square balances four triangles; two triangles balance a circle. How many circles balance a square?", a: "2", how: "4 triangles = 2 × (2 triangles)." },
        { q: "Green balloons have burst at 7 and 9 pumps. How far do you pump the next green one?", a: "About 6", how: "Stop a little below the lowest burst seen for that colour, and keep updating." },
      ],
      traps: ["guessing fast on conflicting arrows", "one pump count for every colour"],
      strategy: ["Play each practice game once or twice so the controls are familiar.", "Go slow and accurate on the first few balance and pattern rounds, then speed up."],
    },
  ],
  interviews: [
    {
      round: "HR interview",
      format: "About 30 minutes on video; some reports include mental maths.",
      topics: ["education and internships", "why trading, why Mako", "what a market maker does", "STAR answers"],
      examples: [
        { q: "18 × 22, then 247 / 13, in your head.", a: "396 (20² − 2²) and 19 (13 × 20 = 260 is 13 too many)." },
        {
          q: "How does an options market maker make money?",
          a: "It quotes both sides, earns the spread on flow that nets out, and hedges the delta (and manages the vega) it is left holding.",
        },
      ],
    },
    {
      round: "Assessment day",
      format: "Group activities with other candidates; traders observe all day.",
      topics: ["card market making", "expected value", "mental maths", "a written maths test", "teamwork"],
      examples: [
        {
          q: "Make a market on the sum of three cards from a standard deck (ace 1 to king 13). Then the first card is shown: a king.",
          a: "Start around 21 (3 × 7), for example 18 @ 24. After the king, the other two average 351/51 ≈ 6.9 each, so fair is about 26.8: move up and tighten.",
        },
        { q: "A group exercise where the team must reach a decision.", a: "Track progress aloud, bring quiet members in, and commit to an answer before time runs out." },
      ],
    },
    {
      round: "Final panel",
      format: "Senior traders; motivation, then maths, probability, brainteasers and light options.",
      topics: ["mental maths", "brainteasers", "game theory", "options basics", "market reaction to news"],
      examples: [
        {
          q: "Everyone picks a number from 0 to 100; the winner is closest to two-thirds of the average. What do you pick?",
          a: "Fully rational play goes to 0. Real groups tend to average somewhere around 20-35, so two-thirds of that is roughly 13-23. Say both levels of reasoning, then pick for the room.",
        },
        {
          q: "Three jars labelled apples, oranges and mixed are all labelled wrong. How few fruit must you draw to fix them?",
          a: "One, from the jar marked mixed: it holds only what you draw, and the other two labels then fall into place.",
        },
        {
          q: "Three switches outside a room, one bulb inside, one visit. Which switch is it?",
          a: "Turn on the first for a few minutes, off, then the second, and go in: lit is the second, warm and off is the first, cold and off is the third.",
        },
        { q: "Delta of an at-the-money call?", a: "About 0.5, rising toward 1 as it goes into the money." },
      ],
    },
  ],
  screensFor: [
    "Raw speed and accuracy at 24 seconds a question with no going back",
    "Clean probability under time (Bayes, binomial, expected value)",
    "Committing to an answer instead of stalling",
    "Options and market-making intuition",
    "Teamwork and communication in group games",
    "Composure and clear reasoning in front of senior traders",
  ],
  plan: [
    "Arithmetic first: the focus drills 'multiplication', 'multi-digit products', 'division' and 'percentages' until each is 11 of 12 at under 15 seconds a question.",
    "Aptitude test simulator until you score 26+ of 37, twice running. It has only arithmetic and patterns, so add 30 syllogisms, 30 word pairs and 20 cube nets a session on paper until each takes under 10 seconds (cube nets under 40).",
    "Probability: read /trader/learn/prob, run the focus drills 'conditional probability and Bayes', 'binomial and repeated trials', 'states and recursion (ruin, win by two)' and 'waiting times (until the first ...)', then the Codility simulator until 20+ of 28 using two passes.",
    "Play each Arctic Shores practice game once or twice if you apply for the internship.",
    "Options basics: payoffs, put-call parity, delta and vega (the Green Book's chapter 6, or the options pages Mako's HR blog points to on Investopedia).",
    "Market making: read /trader/learn/mm, then the five cards, three dice and mixed markets games on the drills tab; then practise card markets aloud with friends, in a group if you can.",
    "Script and record the short-task video twice, checking sound and light.",
    "Classic brainteasers aloud (jars, bulbs, two-thirds of the average), then more from Heard on the Street, narrating as you go.",
  ],
  timeline:
    "Internship listings for the next July went up on 2 October 2023 and 22 October 2025. London graduate trader postings went up on 2 January 2024 (assessment days in March) and 2 February 2026. London graduates start in late September, Sydney ones in February. The 2020 graduate process took about four months. Outside these windows, use the register-your-interest list.",
  disagreements: [
    "Process shape: Mako's 2022 blog describes a test, a 30-minute HR call and two 30-minute senior-trader interviews; the 2024 and 2026 London postings say test, short task, assessment day, final panel. A 2026 review (HR interview, then assessment day) is a mix. Trust the newer postings for London graduates; some offices may still use interviews only.",
    "Internship length: the careers page says one month from July, a 2025 London listing six weeks, a prep site four weeks, and the 2023 one was a six-week virtual programme. Check the live posting.",
    "Aptitude test size: prep sites say 37 in 15 minutes; one review says 50 in 30, but it came from a software applicant in Sydney. 37 in 15 is most likely the trader test.",
    "The Codility test appears only on prep sites; Mako's own pages never mention it. Probably not universal.",
    "Arctic Shores for interns: claimed by prep sites only; no posting or candidate review confirms it.",
    "Graduate programme length: one Mako page says both 18 months and a two-year path; postings consistently say 18 months.",
  ],
  sources: [
    { label: "tradermath: Mako interview guide", url: "https://www.tradermath.org/articles/mako-trading-interview-guide" },
    { label: "tradermath: Mako practice page", url: "https://www.tradermath.org/practice/firms/mako-trading" },
    { label: "tradermath: Mako aptitude test", url: "https://www.tradermath.org/online-assessments/mako-trading/lobby" },
    { label: "tradermath: Mako Codility test", url: "https://www.tradermath.org/online-assessments/mako-trading/codility/lobby" },
    { label: "tradermath: Mako games", url: "https://www.tradermath.org/online-assessments/mako-trading/games" },
    { label: "tradermath: age in triangles", url: "https://www.tradermath.org/brainteasers/age-in-triangles" },
    { label: "Mako: early careers", url: "https://mako.com/early-careers" },
    { label: "Mako: how to prepare for a graduate trader interview", url: "https://mako.com/blog/how-to-prepare-for-a-graduate-trader-interview" },
    { label: "Mako: graduate trader programme 2020", url: "https://mako.com/blog/graduate-trader-programme-2020" },
    { label: "OpenQuant: graduate trader posting", url: "https://openquant.co/job/graduate-trader-mako/3259" },
    { label: "OpenQuant: graduate trader London posting", url: "https://openquant.co/job/graduate-trader-london-mako/1796" },
    { label: "OpenQuant: summer internship posting", url: "https://openquant.co/job/mako-summer-internship-trading-technology-mako/3025" },
    { label: "Built In London: register interest", url: "https://builtinlondon.uk/job/register-your-interest-graduate-internship-programme-2026/7760438" },
    { label: "QuantVault: Mako online assessment", url: "https://quantvault.org/mako-trading-online-assessment.html" },
    { label: "TradingInterview: Mako", url: "https://www.tradinginterview.com/company/mako/" },
    { label: "TradingInterview: Mako online assessment", url: "https://www.tradinginterview.com/courses/company-preparations-course/lessons/mako/topic/round-1-online-assessment-mako/" },
    { label: "TradingInterview: Mako assessment day", url: "https://www.tradinginterview.com/courses/company-preparations-course/lessons/mako/topic/mako-assessment-day/" },
    { label: "Glassdoor: Mako review (2026)", url: "https://www.glassdoor.com/Interview/Mako-Trading-Group-Interview-E484377-RVW103778283.htm" },
    { label: "Glassdoor: Mako review (developer test)", url: "https://www.glassdoor.com/Interview/Mako-Trading-Group-Interview-E484377-RVW100568545.htm" },
  ],
  checked: "2026-12",
};

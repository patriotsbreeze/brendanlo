import type { FirmGuide } from "./types.ts";

/* Jane Street: tradermath's guide and tagged problems, checked against Jane
 * Street's own interviewing pages and Probability and Markets guide,
 * TradingInterview, QuantVault, WSO and Glassdoor. US trading has no online
 * test, so `tests` is empty; the occasional OA is described in the process.
 * Every example answer was recomputed. */
export const janeStreet: FirmGuide = {
  slug: "jane-street",
  name: "Jane Street",
  short: "JS",
  kind: "Prop market maker",
  hq: "New York",
  offices: ["New York", "London", "Hong Kong", "Singapore"],
  about:
    "Jane Street was founded in 1999 by former Susquehanna traders and is privately held, trading only its own capital. It made its name in ETFs, where it creates and redeems fund shares, and now trades equities, bonds, options and FX on hundreds of venues; its systems are written in OCaml. It has no Chicago office: US trading interns work in New York.",
  roles: [
    "Quantitative Trader (intern and full time)",
    "Quantitative Researcher",
    "Software Engineer",
    "Strategy & Product",
    "INSIGHT, FTTP and SEE (early programs for first and second years)",
  ],
  timeline:
    "NY trading internship postings open in early July (July 2026 for summer 2027); London and Hong Kong follow by early August. Review is rolling with no deadline, but interview slots have historically filled by late October, so apply in the first week. Replies take a few days to about 3 weeks, the 2–3 phone rounds span a few weeks, and the decision comes about a week after the final. INSIGHT tests went out in late June 2026 for an August program.",
  process: [
    {
      stage: "Early programs",
      what: "Short programs for first and second-year students with their own applications. INSIGHT sends a HackerRank test for each track; they are a common way into the internship pipeline and an early look at the interview style.",
      format: "INSIGHT 2026: tests sent in late June for an August program in New York. Test length not reported.",
      tips: ["Apply in your first or second year. The trading track's test content is not reported; the probability practice below is the best guess at it."],
    },
    {
      stage: "Application",
      what: "One online application, read by a person; recent accounts say there is no cover letter. Recruiters may suggest a different role (QT, QR, SWE, Strategy & Product) and tell you which ones you are being considered for.",
      format: "Rolling review; a reply in a few days to about 3 weeks. Posted base for the NY summer 2027 QT intern: $300k annualized.",
      tips: ["Apply the week postings open: there is no deadline, but slots run out by late October."],
    },
    {
      stage: "Online test (rare for trading)",
      what: "Jane Street's own description of the trading process starts with phone interviews, and most US QT candidates go straight there. Some London and Hong Kong cycles used a short probability test, and Strategy & Product sends a HackerRank on order books and basic probability.",
      format: "Where reported for trading: about 4 probability and EV questions in about 30 minutes, with written reasoning; no negative marking or cutoff reported. Strategy & Product: about 1 hour.",
      tips: [
        "If you get one, write a line of reasoning under every answer: graders reportedly read it.",
        "Style: a bag holds 3 fair coins and 1 double-tailed coin; you draw one and flip two tails. It is double-tailed with probability 4/7: prior odds 1 : 3, and each tail doubles them.",
      ],
    },
    {
      stage: "Phone rounds",
      what: "Two or three live rounds with traders: probability, expected value, counting and game theory, often as a chain of betting games where your chips carry from one game to the next. Each question starts simple and the interviewer then changes a rule.",
      format: "2–3 rounds of 30–60 minutes; pen and paper, no calculator; most 2026 reports had no coding or behavioural questions here.",
      tips: [
        "Think aloud: they score the route, give hints, and expect you to catch your own slips.",
        "Never bet so much early that one loss cripples you later, because chips carry over.",
        "When a rule changes, re-derive the answer rather than defending the old one.",
        "Speed is not the point: Jane Street says it will not mark you down for slow two-digit multiplication.",
      ],
    },
    {
      stage: "Final round",
      what: "A full day in the office, travel paid: a morning of games (market making on dice and cards, auctions, chip betting), an afternoon of coding or data analysis in any language, and a fit conversation.",
      format: "About 5 interviews of about an hour; in person only since late 2024; a decision within about a week, with a clear answer either way.",
      tips: [
        "Coding depends on office and interviewer; have one language in which you can write a clean simulation or sweep quickly.",
        "QR finalists get more coding and data work; SWE interviews are pure coding (OCaml not required).",
      ],
    },
    {
      stage: "Internship",
      what: "10–12 weeks (NY and HK May–August, London June–September) with classes, mock trading and mentored projects.",
      format: "After a rejection the norm is to wait about a year before reapplying.",
    },
  ],
  tests: [],
  interviews: [
    {
      round: "Phone rounds: chained betting games",
      format: "Three linked games with 1–2 traders; your chip count carries from one to the next.",
      topics: ["Odds to implied probability", "Kelly and fractional Kelly", "Risk of ruin", "Re-pricing after a rule change", "Modelling a field of players"],
      examples: [
        { q: "Sports book: you and 99 others start with 100 chips. Team A has won 40% of past games and a bet on it pays 2 to 1. What share of your stack do you bet?", a: "The edge is 0.4 × 2 − 0.6 = 0.2 per chip, and Kelly at b-to-1 is edge ÷ b = 10%. Bet less, say half that, because 40% is only an estimate and your chips carry into the next game." },
        { q: "Dice: you gain 3 chips on an even roll and lose 2 on an odd one. Do you roll? (Then the rules change.)", a: "Yes: +0.5 chips a roll, so keep rolling while one bad run cannot bust you. Re-price each rule change from scratch." },
        { q: "Castles: 100 players each spread 100 soldiers across 10 castles, and you are ranked against the field.", a:"Model the field: most spread evenly or pile onto the top castles. Beat the obvious numbers by one (11 rather than 10) on a subset and concede the rest." },
      ],
    },
    {
      round: "Phone rounds: probability",
      format: "Short problems worked aloud, each extended by follow-ups.",
      topics: ["Conditional probability", "Recursion and waiting times", "Turn-based games", "Counting", "Edge cases"],
      examples: [
        { q: "Four numbers have pairwise sums 6, 9, 11, 13, 15 and 18. Find them.", a: "Each number is in 3 pairs, so the four add to 72/3 = 24. Two sets work, 1, 5, 8, 10 and 2, 4, 7, 11, depending on whether 11 or 13 is the sum of the middle two. Finding both is the point." },
        { q: "A flips a coin with heads probability p, B a coin with heads probability 1/3; they alternate, A first, first head wins. What p makes it fair?", a: "P(A wins) = p / (1 − (1 − p)(2/3)) = 3p/(1 + 2p). Set it to 1/2: p = 1/4." },
        { q: "Each minute an amoeba either dies or splits into three, each with probability 1/2. Chance the line dies out?", a: "p = 1/2 + p³/2, i.e. (p − 1)(p² + p − 1) = 0. The smallest root is (√5 − 1)/2 ≈ 0.618." },
        { q: "Expected fair-coin flips to see four heads in a row?", a: "30. From the streak states: E(HHH) = 14, and each extra head doubles the wait and adds 2." },
      ],
    },
    {
      round: "Final: games",
      format: "Morning of market making, auctions and stopping games, played with chips; rules added as you go.",
      topics: ["Make a market and requote", "Adverse selection", "Winner's curse", "Backward induction", "Bet sizing"],
      examples: [
        { q: "A d20 begins showing 1. There are 100 rounds; in each you either reroll it or collect cash equal to the face showing, and the die keeps its face. When do you collect?", a: "With many rounds left, reroll until it shows 18, 19 or 20, then collect every round; the bar drops as the rounds run out. Backward induction values the game at about 1,773 from the start." },
        { q: "Make a market on the minimum of three dice. Then your offer is lifted.", a: "E[min] = Σ P(min ≥ k) = (6³ + 5³ + … + 1³)/216 = 441/216 ≈ 2.04, so about 1.8 / 2.3. After the lift, raise both sides: being lifted is information." },
        { q: "Make a market on the sum of five cards from a deck (ace 1 to king 13).", a: "Each card averages 7, so 35. The SD is about 8.0 (8.4 if you ignore that cards don't repeat), so open wide, tighten as cards show, and skew against your inventory." },
        { q: "Sealed-bid auction for a box whose value comes from coin flips, where others hold private information.", a: "Bid below your value given that you win: winning means the others' signals were lower than yours (winner's curse)." },
      ],
    },
    {
      round: "Final: coding and data",
      format: "Any language; sometimes a data-analysis task.",
      topics: ["Simulation", "Sweeps and intervals", "Data structures", "Exploratory analysis"],
      examples: [
        { q: "Each order has a start time, an end time and a size. Return the most total size live at any one moment.", a:"Sweep: +size and −size events sorted by time (removals first at ties if intervals are half-open), track the running max. O(n log n)." },
        { q: "Simulate a walk that stops at +a or −b; return the mean exit time and P(exit at +a).", a: "Vectorise many walks at once and check against the symmetric closed forms: time a·b, P(+a) = b/(a + b)." },
      ],
    },
    {
      round: "Final: fit",
      format: "A conversation, usually one slot of the day.",
      topics: ["Why trading", "Why Jane Street", "Your edge and a weakness", "How you work in a team"],
      examples: [
        { q: "Why Jane Street rather than another market maker?", a: "Name real things: the teaching culture, collaborative desks, the ETF business, OCaml; tie one to what you have done." },
      ],
    },
  ],
  screensFor: [
    "Clear thinking out loud: the reasoning is scored above the final number",
    "Expected-value instinct and sizing that survives to the next game",
    "Changing strategy when a rule changes instead of defending the first answer",
    "Number sense over raw arithmetic speed",
    "Composure and collaboration under pressure",
    "Practical coding and reasoning about data, for the final",
  ],
  plan: [
    "Read Jane Street's own Probability and Markets guide (janestreet.com/static/pdfs/trading-interview.pdf) and do every practice market in it; watch its mock trading interview and copy the habits: clarify, narrate, correct yourself aloud.",
    "Probability every day, aloud, pen and paper: /trader/learn/prob, then /trader/drills/focus-prob.cond, focus-prob.ev, focus-prob.markov and focus-prob.geom until each is 11 of 12.",
    "Books: Zhou's A Practical Guide to Quantitative Finance Interviews chapters 2 (brain teasers) and 4 (probability), Heard on the Street's quantitative questions, and Fifty Challenging Problems in Probability; Jane Street's monthly puzzles for range.",
    "Bet sizing: odds to implied probability, Kelly, why traders bet a fraction of it, risk of ruin. Play a multi-round bankroll game with a friend where the stack carries over.",
    "Stopping games: solve the d20 roll-or-take game by backward induction by hand, then code the DP to check the threshold.",
    "Game theory: Blotto and level-k thinking, dominant strategies, auctions and the winner's curse.",
    "Markets: /trader/learn/mm, then /trader/drills/mm-dice, mm-cards and mm-mixed until each is at its 70% target. After every fill ask what the contract is worth given that you were filled.",
    "Final-day coding: pick one language and write a simulation for each EV problem you solve, plus a few sweep-line and data-cleaning exercises.",
    "Apply the week NY postings open (early July). First and second years: apply to INSIGHT.",
  ],
  disagreements: [
    "Online test: Jane Street's trading interview page and Aced say there is none for traders; QuantVault and some Glassdoor reviewers describe a short probability OA. Most likely there is none for US QT in 2025–26, while some London and Hong Kong cycles and non-QT programs (Strategy & Product, INSIGHT) do test.",
    "Number of phone rounds: Extern says 3–4, TradingInterview's 2026 reports say 2–3, QuantVault 2 plus an optional third, and one London intern had just 1. We go with 2–3, the most recent and best sourced.",
    "Final round: QuantVault says office or video; TradingInterview and Jane Street's own page say in person, the video option having gone in 2024. We go with in person.",
    "Coding in the final: Jane Street lists it as possible; a US QT intern in Sept 2026 had a coding round and a Canadian candidate in Jan 2026 had none. It depends on the interviewer, so prepare a basic level.",
    "Mental math: some Glassdoor reviews mention quick math on the phone, but Jane Street's own guide says the interviews are not arithmetic drills. Speed helps only as a sanity check here.",
    "Cover letter: tradermath says to send a short one on why trading and why Jane Street; 2026 accounts of the online form say it has no cover-letter step. Have the two answers ready either way.",
    "Pay: a Reddit figure of $15–20k a month circulates; the official NY posting says $300k annualized for summer 2027 (up from $250k for 2025). The posting is the reliable figure.",
  ],
  sources: [
    { label: "tradermath: Jane Street practice", url: "https://www.tradermath.org/practice/firms/jane-street" },
    { label: "tradermath: Jane Street interview guide", url: "https://www.tradermath.org/articles/jane-street-interview-guide" },
    { label: "tradermath: Jane Street firm page", url: "https://www.tradermath.org/firms/jane-street" },
    { label: "tradermath: Jane Street brainteasers", url: "https://www.tradermath.org/brainteasers?firm=Jane%20Street" },
    { label: "tradermath: coin-flipping game", url: "https://www.tradermath.org/brainteasers/coin-flipping-game" },
    { label: "tradermath: random-walk stopping time", url: "https://www.tradermath.org/coding/problems/random-walk-stopping-time" },
    { label: "Jane Street: interviewing", url: "https://www.janestreet.com/join-jane-street/interviewing/" },
    { label: "Jane Street: trading interviews", url: "https://www.janestreet.com/trading-interviews/" },
    { label: "Jane Street: trading internships", url: "https://www.janestreet.com/join-jane-street/internships/trading" },
    { label: "Jane Street: Probability and Markets guide (PDF)", url: "https://www.janestreet.com/static/pdfs/trading-interview.pdf" },
    { label: "Jane Street: offices", url: "https://www.janestreet.com/culture/our-offices/" },
    { label: "TradingInterview: Jane Street process", url: "https://www.tradinginterview.com/jane-street-interview-process/" },
    { label: "QuantVault: Jane Street interview guide", url: "https://quantvault.org/jane-street-interview-guide.html" },
    { label: "QuantVault: Jane Street superday morning", url: "https://quantvault.org/jane-street-super-day-morning-interview.html" },
    { label: "Extern: Jane Street internship guide", url: "https://www.extern.com/post/jane-street-internship-guide" },
    { label: "WSO: Jane Street final round", url: "https://www.wallstreetoasis.com/forum/trading/jane-street-final-round-what-to-expect" },
    { label: "WSO: Jane Street trading interview process", url: "https://www.wallstreetoasis.com/forum/trading/jane-street-trading-interview-process" },
    { label: "Glassdoor: Jane Street interview", url: "https://www.glassdoor.com/Interview/Jane-Street-Interview-E255549-RVW100217523.htm" },
  ],
  checked: "2026-12",
};

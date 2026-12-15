import type { FirmGuide } from "./types.ts";

/* Tower Research Capital. Tower hires by team (pod), so formats vary; numbers
 * below are the ones sources agree on, and the rest is flagged in
 * disagreements. Every sample answer was checked by script. */
export const towerResearchCapital: FirmGuide = {
  slug: "tower-research-capital",
  name: "Tower Research Capital",
  short: "TRC",
  kind: "High-frequency prop trading firm",
  hq: "New York",
  offices: ["Chicago", "New York", "London"],
  about:
    "Tower is a New York high-frequency trading firm founded in 1998 by Mark Gorton. It runs as many semi-independent trading teams that each own their strategies, from microseconds to months, on one shared platform connected to more than 150 venues. Hiring has the same shape: the team you are matched to runs much of your process, so formats vary more than at most firms.",
  roles: [
    "Quantitative Trader/Researcher Intern (Summer 2027, New York and Chicago)",
    "Quantitative Trader/Researcher, full time (0-2 years)",
    "Quantitative Developer Intern (New York and Chicago)",
    "Software Engineer Intern (New York, low-latency C++)",
    "TACTIC summer programme (London, penultimate-year students)",
  ],
  process: [
    {
      stage: "Application",
      what: "Apply on Tower's careers site to one track: trader/researcher, quant developer or software engineer. The tracks split straight away, so pick before you apply.",
      format:
        "Résumé, rolling review, no deadline. Posted intern pay in New York and Chicago: $3,500-5,700 a week plus housing. Full-time QT/R base: $150k-250k plus bonus.",
      tips: [
        "The résumé screen is strict and intern classes are small. Lead with two or three projects that have numbers in them: what you built, what it measured, what changed.",
        "The Summer 2027 QT/R intern posting went up around 5-6 July 2026. Apply that week; seats go on a rolling basis.",
        "No finance background is needed. C++ and Python are the main languages.",
      ],
    },
    {
      stage: "Recruiter call and team routing",
      what: "A recruiter call that usually places you with one trading team, or you meet that team's members from the first technical round on. A quick mental-maths or probability warm-up can come up even here.",
      format: "One call.",
      tips: [
        "Ask which team you are interviewing with, whether it sits in Chicago or New York, and whether its screen has a coding part.",
        "Pay and day-to-day work differ by team, and the team is settled before the offer, so ask about the team as much as about Tower.",
      ],
    },
    {
      stage: "Online screen",
      what: "A timed test of probability and statistics for traders and researchers, often with mental arithmetic and a small coding or data task. Developers get a HackerRank algorithms test instead.",
      format:
        "Varies by team: about 13 typed questions in about 45 minutes, or a 90-120 minute HackerRank. London candidates sit a proctored 2-hour HackerRank in Tower's office.",
    },
    {
      stage: "Technical phone screens",
      what: "One-on-one calls: a probability brainteaser with follow-up variants, then statistics and regression, then a deep dive on a quantitative project from your résumé. Some teams add C++ basics even for traders.",
      format: "1-2 calls of 45-60 minutes, usually a week apart.",
      tips: [
        "Every question has a follow-up. The interviewer is grading how you reason and update, so talk the whole way through.",
        "Developers get live coding with a low-latency slant instead.",
      ],
    },
    {
      stage: "Team rounds (superday)",
      what: "Back-to-back interviews with the matched team, sometimes with two or three teams: harder multi-step probability, market microstructure, a light quoting exercise, ML basics and behavioural questions.",
      format: "5-6 interviews in one day per tradermath; New York or virtual.",
      tips: [
        "Microstructure is the topic candidates most often skip. Know queues, adverse selection and why a right forecast can still lose after costs.",
        "Bring a question for each interviewer; fit with more than one team helps.",
      ],
    },
    {
      stage: "Decision",
      what: "The team is already chosen, so the offer names it.",
      format: "Usually 1-2 weeks after the final round; about 3-5 weeks from application overall (estimates, Tower publishes none).",
    },
  ],
  tests: [
    {
      name: "QT/R probability and statistics screen",
      official: "Tower online assessment (HackerRank or in-house)",
      when: "After the résumé screen or recruiter call: the first technical filter for traders and researchers.",
      format:
        "Not published and varies by team: about 13 typed probability and statistics questions in about 45 minutes, or a 90-120 minute HackerRank with a short Python/pandas task. No negative marking reported; no calculator rules reported, so do the arithmetic by hand in practice. No simulator on this site.",
      covers: ["random walks", "conditional probability", "expectation", "regression", "mental arithmetic", "pandas"],
      samples: [
        {
          q: "A walk starts at 0 and steps +1 with probability 0.55 or −1 with probability 0.45. On average, how many steps until it first reaches +8?",
          a: "80",
          how: "Each step drifts 0.55 − 0.45 = 0.1 up. By Wald's identity the expected time is distance over drift: 8 / 0.1.",
        },
        {
          q: "Same walk. What is the chance it hits −4 before +8?",
          a: "About 0.39",
          how: "Gambler's ruin with r = q/p = 9/11. Start at 4 on a line from 0 to 12: P(top first) = (1 − r^4)/(1 − r^12) ≈ 0.61, so the bottom first is about 0.39.",
        },
        {
          q: "With only a fair coin, make an event that has probability exactly 1/3. How many flips does it take on average?",
          a: "2",
          how: "1/3 in binary is 0.010101... Treat flips as the binary digits of a uniform number and stop at the first flip that differs from 1/3's digit; the event happened if yours is the 0. Each flip differs with chance 1/2, so the wait averages 2.",
        },
        {
          q: "X and Y are independent uniforms on (0, 1). Find E[min/max], and E[X/Y].",
          a: "1/2; E[X/Y] is infinite",
          how: "P(min/max ≤ t) = t, so the ratio is itself uniform with mean 1/2. E[X/Y] = E[X]·E[1/Y], and the integral of 1/y from 0 to 1 diverges.",
        },
        {
          q: "You get a long table of (date, ticker, close). Make a date-by-ticker table of daily returns with no look-ahead.",
          a: "Pivot to wide, sort by date, percentage change down each column",
          how: "In pandas: pivot (index date, columns ticker, values close), sort_index, pct_change. Check for gaps before filling anything forward.",
        },
      ],
      traps: [
        "treating it as maths only: the coding or data part is on the same clock",
        "solving the base question and fumbling the follow-up variant (hitting time, then ruin probability)",
        "E[X/Y] is not E[X]/E[Y]",
        "correct but slow code: efficiency is graded",
      ],
      strategy: [
        "Ask the recruiter which version you will sit (short typed probability set, or the longer HackerRank with code) and prepare for both until you know.",
        "Bank the template questions first: hitting times, ruin, Bayes and coupon collector have one-line answers once you know the form. Spend what is left on the coding or data part.",
        "Know the templates cold: hitting time = distance / drift; from i, P(reach N before 0) = (1 − r^i)/(1 − r^N) with r = q/p, or i/N when fair; coupon collector n·H_n; at least one = 1 − none.",
        "For ratios, products and maxima of uniforms, find the CDF first (P(ratio ≤ t)) instead of integrating the ratio.",
        "Practise pandas reshaping (pivot, melt, groupby, rolling, merge) on a clock until you never open the docs.",
        "While studying, check each probability answer with a ten-line simulation; it catches a wrong template before the test does.",
      ],
      target: "No cutoff reported. Aim to clear each standard probability item in under 3 minutes with no slips, and the data task without looking anything up.",
    },
    {
      name: "London in-office HackerRank",
      official: "HackerRank, proctored at Tower's London office",
      when: "London trader/researcher and TACTIC candidates, in place of the online screen. Not reported for the US QT/R path.",
      format:
        "5 questions in about 2 hours on Tower's machines: Python basics, one medium algorithm, a pandas task, a multivariable calculus question and a probability question. Code and typed answers.",
      covers: ["Python", "algorithms", "pandas", "partial derivatives", "probability"],
      samples: [
        {
          q: "Count the contiguous subarrays of [1, 2, 3, −2, 2] that sum to 3.",
          a: "4",
          how: "Keep a running sum s and a count of prefix sums seen (0 seen once to start). At each element add count[s − 3], then record s. O(n), and it handles negatives where a sliding window fails.",
        },
        {
          q: "f(x, y) = x³y² + sin(xy). Find ∂f/∂x and ∂²f/∂x∂y.",
          a: "f_x = 3x²y² + y·cos(xy); f_xy = 6x²y + cos(xy) − xy·sin(xy)",
          how: "Hold y fixed for f_x, then differentiate f_x in y with the product rule on y·cos(xy).",
        },
        {
          q: "Keep a rolling VWAP over the last N trades from a stream of (price, volume).",
          a: "Running sums of price×volume and volume over a deque",
          how: "Add p·v and v as each trade arrives; when the deque passes N, pop the oldest and subtract it. VWAP = Σpv / Σv, O(1) per trade. Guard against zero volume.",
        },
      ],
      traps: ["sinking an hour into the algorithm and leaving the quick calculus and probability points", "rusty partial derivatives and chain rule"],
      strategy: [
        "Order: Python basics, calculus and probability first (fast, near-certain), then pandas, then the algorithm.",
        "Refresh partial derivatives, gradients, the multivariable chain rule and Lagrange multipliers the week before.",
        "Sit one full 5-question, 2-hour mock offline to rehearse the setting.",
      ],
    },
    {
      name: "Quant developer / SWE coding test",
      official: "HackerRank",
      when: "First test for the quant developer and software engineer tracks only.",
      format:
        "2-4 algorithm problems in 75-120 minutes (reports: 4 in 75, or 3 dynamic-programming problems in about 90). C++ preferred; hidden large tests time out slow solutions.",
      covers: ["algorithms", "dynamic programming", "complexity", "C++"],
      samples: [
        {
          q: "In how many ways can 6 seats around a table be marked black or white with no two blacks side by side?",
          a: "18",
          how: "Lucas number L(6) = F(5) + F(7) = 5 + 13. Solve the straight-row case with a Fibonacci recurrence, then fix the wrap-around by conditioning on the first seat.",
        },
        {
          q: "Write a throttle that allows at most N calls in any sliding window of T seconds.",
          a: "A deque of timestamps",
          how: "On each call pop timestamps older than now − T; allow and push if fewer than N remain. Amortised O(1).",
        },
        {
          q: "Find the k most frequent symbols in a stream of n.",
          a: "Count with a hash map, keep a min-heap of size k",
          how: "O(n log k). Bucket by count for O(n) when counts are bounded.",
        },
      ],
      traps: ["O(n²) answers that pass the small tests and time out on hidden large ones"],
      strategy: [
        "Timed medium and hard problems in C++, 2-3 per 90-minute block, stating the complexity before you code.",
        "Skip this test's prep if you only apply to the trader track.",
      ],
    },
  ],
  interviews: [
    {
      round: "Phone screens (trader/researcher)",
      format: "1-2 one-on-one calls of 45-60 minutes; a base problem, then variants.",
      topics: ["probability brainteasers", "regression", "your projects", "Fermi estimates", "C++ basics (some teams)"],
      examples: [
        {
          q: "You copy every row of a regression dataset and refit. What happens to the coefficients, standard errors and t-statistics?",
          a: "The coefficients are identical. Every standard error falls by a factor of about √2 and every t-stat rises by about √2, but nothing was learned: the copies are not independent observations, so the extra significance is an illusion.",
        },
        {
          q: "Why can R² from a regression without an intercept not be compared with the usual R²?",
          a: "It is measured against the sum of squares around zero, not around the mean. That total is usually much bigger, so R² looks higher.",
        },
        {
          q: "Estimate the surface area of a tennis ball.",
          a: "Diameter about 6.7 cm, so r ≈ 3.35 cm and 4πr² ≈ 140 cm². Say each assumption aloud.",
        },
        {
          q: "Why can a pointer into a std::vector stop being valid?",
          a: "A push_back past capacity reallocates and moves the elements, so old pointers and iterators dangle. Reserve ahead or keep indices.",
        },
      ],
    },
    {
      round: "Team rounds: probability, microstructure and quoting",
      format: "Several interviews with the matched team; harder layered problems and discussion.",
      topics: ["random walks", "order books and queues", "adverse selection", "quoting after order flow", "research judgment"],
      examples: [
        {
          q: "Up-ticks and down-ticks of the mid arrive as Poisson processes at rates λu and λd. Mean and variance of the mid's change over time t?",
          a: "Mean (λu − λd)·tick·t; variance (λu + λd)·tick²·t. Then say how the imbalance should move your quotes.",
        },
        {
          q: "You quote 0.10 wide around fair. A fifth of the people who trade with you know the price is about to move 0.30 their way. Average P&L per fill, and the break-even width?",
          a: "0.8 × 0.05 − 0.2 × (0.30 − 0.05) = −0.01 a fill. Break-even half-spread h solves 0.8h = 0.2(0.30 − h), so h = 0.06: quote 0.12 wide.",
        },
        {
          q: "A signal makes 1.5 bp a trade before costs and costs 2 bp to trade. What do you do?",
          a: "It loses 0.5 bp a trade, so not as it stands. Cut costs (passive fills, less turnover) or combine it with other signals, and check the gross number for leakage first.",
        },
        {
          q: "Why does a market maker widen before a scheduled news release?",
          a: "A jump is more likely and the next trade is more likely to be informed, so adverse selection costs more; a wider spread or smaller size pays for it.",
        },
      ],
    },
    {
      round: "Team rounds: coding and systems (developers)",
      format: "FAANG-level coding with a push on performance trade-offs.",
      topics: ["data structures", "C++ memory model", "order book design", "paging and copy-on-write"],
      examples: [
        {
          q: "Design a limit order book with fast access to the best price and O(1) cancels.",
          a: "Price levels each holding a FIFO queue, the best bid and ask tracked directly, and a hash map from order id to its queue node so a cancel unlinks in O(1).",
        },
        {
          q: "After fork() with copy-on-write, when does a page get copied?",
          a: "Only when one process writes to a shared page; until then both map the same frame and its reference count is 2.",
        },
      ],
    },
    {
      round: "Research ML exercise (some research teams)",
      format: "About 30 minutes in PyTorch; data loading and evaluation code given.",
      topics: ["LSTM by hand", "training loop", "explaining the gates"],
      examples: [
        {
          q: "Write an LSTM without nn.LSTM and train it to label headlines positive or negative.",
          a: "One linear layer on [x_t, h_{t−1}] gives four blocks: input, forget and output gates (sigmoid) and a candidate (tanh). c_t = f·c_{t−1} + i·g, h_t = o·tanh(c_t). Feed the last h to a linear layer and train with binary cross-entropy. Reset h and c per batch.",
        },
        {
          q: "What does the forget gate do?",
          a: "It sets, between 0 and 1, how much of the old cell state carries forward.",
        },
      ],
    },
    {
      round: "Behavioural",
      format: "Structured questions plus motivation, usually inside the team rounds.",
      topics: ["disagreement with evidence", "why Tower", "why this team", "shipping mindset"],
      examples: [
        {
          q: "Tell me about a time you disagreed with someone more senior.",
          a: "Pick a real trade-off where you brought evidence and the outcome was mixed, not a story where you were simply right.",
        },
        {
          q: "Why Tower, and why this team?",
          a: "Name the pod model: a small team owning a strategy end to end on shared infrastructure. Then say what about this team's problems interests you.",
        },
      ],
    },
  ],
  screensFor: [
    "Probability and statistics that hold up through layered follow-ups",
    "A clear train of thought, said aloud",
    "Practical code: correct, efficient Python and pandas for research; fast C++ for engineering",
    "Market microstructure intuition, which candidates often neglect",
    "Fit with a specific team and curiosity about its problems",
    "Direct, evidence-based disagreement and a bias toward shipping",
  ],
  plan: [
    "Before July: tighten the résumé around two or three quantitative projects with results. Review is rolling from early July.",
    "Probability first (2-3 weeks): read /trader/learn/prob, then run the focus drills 'states and recursion (ruin, win by two)', 'waiting times (until the first ...)', 'conditional probability and Bayes' and 'expected value' until each scores 11 of 12 or better twice running.",
    "Work the Green Book (Zhou, A Practical Guide to Quantitative Finance Interviews) chapter 4 and the random-walk part of chapter 5, then Fifty Challenging Problems in Probability. Solve each aloud, then invent and solve two follow-up variants.",
    "Mental maths three times a week: the focus drills 'multiplication', 'decimals' and 'percentages', and the 80 in 8 simulator on the Optiver page for speed under a clock.",
    "Statistics: regression assumptions, standard errors, R², overfitting and out-of-sample tests. Answer the duplicated-data and no-intercept questions in one breath.",
    "pandas: 20 timed reshaping tasks (pivot, melt, groupby, rolling, merge, missing data), 10 minutes each.",
    "Microstructure and quoting: read /trader/learn/mm, then play the market-making games on the drills tab (three dice, five cards, then mixed markets) until each reaches its 70% target. They train the re-quote-after-flow exercise some teams use.",
    "Estimation: the 'fermi estimates and facts' focus drill weekly, assumptions said aloud.",
    "C++ basics for every track (const, static, virtual, mutable, vector reallocation). Developers add timed C++ algorithm practice.",
    "London or TACTIC only: refresh multivariable calculus and do one full 2-hour, 5-question mock.",
    "Last week: a mock day of 5-6 interviews in a row, a disagreement story, a failure story, and a 'why Tower, why this team' answer.",
  ],
  timeline:
    "The Summer 2027 QT/R intern posting (New York and Chicago) went up around 5-6 July 2026 with rolling review and no deadline. Interviews have been reported from October to December, about a week per stage, with a decision 1-2 weeks after the final round (3-5 weeks end to end; estimates). TACTIC in London is the early option for penultimate-year students.",
  disagreements: [
    "Whether US traders get a set online test: tradermath describes a 90-120 minute probability and statistics HackerRank; QuantVault's 2027 census says about 13 questions in about 45 minutes; EverythingQuant and a September 2026 report describe probability, mental maths and coding; QuantVault's track page and quantt say no standard trader test is published. We think most QT/R candidates get some probability screen whose form depends on the team, and the shorter 13-question version is the more specific and recent report.",
    "Extern lists a 90-minute test of 11 CS multiple-choice questions, SQL and 2 coding problems. That matches the India campus software test, not the US trader track; do not prepare for it as a trader.",
    "Phone screen length: 45 minutes (QuantVault), 60 (tradermath), 30-60 (techinterview). Plan for 60.",
    "Superday size: tradermath says 5-6 interviews across 2-3 teams; QuantVault describes team rounds with no fixed count. Under the pod model both happen; ask the recruiter what is left.",
    "Intern pay: the 2027 postings say $3,500-5,700 a week; Extern's $3,000-5,000 is from an older posting. The 2027 figure is current.",
    "Trader rounds: EverythingQuant says you price an uncertain payoff and re-quote after order flow; tradermath frames them as microstructure discussion. Prepare both.",
  ],
  sources: [
    { label: "tradermath: Tower interview guide", url: "https://www.tradermath.org/articles/tower-research-capital-interview-guide" },
    { label: "tradermath: Tower practice page", url: "https://www.tradermath.org/practice/firms/tower-research-capital" },
    { label: "tradermath: Tower firm page", url: "https://www.tradermath.org/firms/tower-research-capital" },
    { label: "tradermath: online assessments", url: "https://www.tradermath.org/online-assessments" },
    { label: "Tower: internships", url: "https://tower-research.com/internship/" },
    { label: "QuantBlueprint: QT/R intern 2027 posting", url: "https://www.quantblueprint.com/jobs/tower-research-quantitative-trader-researcher-intern-summer-2027" },
    { label: "OpenQuant: QT intern 2027 posting", url: "https://openquant.co/job/quantitative-trader-intern-summer-2027-tower-research-capital/3779" },
    { label: "Finbound: Tower internship guide", url: "https://www.finbound.org/blog/tower-research-summer-internship-application-guide" },
    { label: "QuantVault: Tower interview guide", url: "https://quantvault.org/tower-research-interview-guide.html" },
    { label: "QuantVault: Tower interview process", url: "https://quantvault.org/tower-research-interview-process.html" },
    { label: "QuantVault: 2027 OA census", url: "https://quantvault.org/quant-oa-census-2027.html" },
    { label: "quantt: Tower interview", url: "https://www.quantt.co.uk/resources/tower-research-interview" },
    { label: "EverythingQuant: Tower guide", url: "https://everythingquant.com/guides/tower-research-capital/" },
    { label: "techinterview: Tower guide", url: "https://www.techinterview.org/companies/tower-research-capital-interview-guide/?format=md" },
    { label: "Extern: Tower internship guide", url: "https://www.extern.com/post/tower-research-capital-internship-guide" },
    { label: "Candidate write-up (India campus OA)", url: "https://reckadon.github.io/trc-interview-experience" },
    { label: "1point3acres: Tower reports", url: "https://www.1point3acres.com/interview/company/tower-research" },
    { label: "Glassdoor: Tower review", url: "https://www.glassdoor.ca/Interview/Tower-Research-Capital-Interview-E143628-RVW88810806.htm" },
  ],
  checked: "2026-12",
};

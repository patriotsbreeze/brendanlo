import type { FirmGuide } from "./types.ts";

export const xtxMarkets: FirmGuide = {
  slug: "xtx-markets",
  name: "XTX Markets",
  short: "XTX",
  kind: "Machine-learning algorithmic market maker",
  hq: "London",
  offices: ["London (HQ)", "New York", "Singapore", "Paris", "Mumbai"],
  about:
    "XTX Markets is a London-based market maker that prices tens of thousands of instruments from machine-learning forecasts and is one of the largest liquidity providers in FX, with only a few hundred staff. It hires researchers and engineers into specific roles rather than a trader class, and its trading seats supervise automated strategies rather than quote by hand. There is no Chicago office: a US student would apply to New York or London.",
  roles: [
    "Quantitative Researcher",
    "Software Engineer (low-latency C++, some Rust)",
    "Research / data engineering",
    "Trading Analyst (New York)",
    "London summer interns: core software, data platform, risk and finance",
    "AI Research Intern, PhD (XTY Labs, New York; posting taken down in September 2026)",
  ],
  process: [
    {
      stage: "Application",
      what: "Apply to a specific role on XTX's Greenhouse board. tradermath says one application covers all London summer internships. XTX runs no graduate programme: new grads are hired into ordinary roles one at a time, and an internship does not guarantee a return offer.",
      format: "In mid-December 2026 the board showed 8 openings and no internships.",
      tips: [
        "Competition results (Putnam, ICPC, Codeforces, Kaggle) are a real way in from any school; put them first.",
        "Choose the track before applying (research, software, or trading analyst); each gets a different test.",
        "PhD AI Research Intern (XTY Labs, New York): a recruiter talk on your research, a take-home dataset modelling task, a talk with a Research Director, then a one-hour interview with a quant researcher on maths, ML, data and programming.",
      ],
    },
    {
      stage: "Online assessment",
      what: "Role-specific and among the hardest screens in the industry; most applicants are cut here.",
      format: "Research: about 20 questions on ML, statistics and probability in 60–120 minutes, no going back, sometimes a small data task. Software: 2–3 hard algorithm problems in 60–120 minutes. Trading analyst: Python and reasoning, or a home assignment.",
      tips: ["Guides below. The research format is not reliably documented, so ask the recruiter how long you get and what tools are allowed."],
    },
    {
      stage: "Recruiter call and technical screen",
      what: "A short recruiter chat about your background and fit, then a technical call run by a researcher or engineer who does the job.",
      format: "Recruiter about 30 minutes; technical about 60 (some say up to 90).",
      tips: [
        "Research: reports mention neural nets (RNNs, transformers) and time-series questions first, then linear algebra and calculus.",
        "Software: live coding with attention on efficiency and edge cases.",
        "Expect challenges to answers that are right: they want to see you hold your ground and sharpen the argument.",
      ],
    },
    {
      stage: "Take-home (research roles)",
      what: "An open-ended modelling task: build a predictive model on a dataset, validate it, and say whether the edge survives costs. Some engineers get a longer coding exercise in its place.",
      format: "24–48 hours (one guide); several hours (another).",
      tips: [
        "Log each attempt and the reason for it: a later interview goes through the work in detail.",
        "Split by time before anything else, and write down every modelling choice.",
      ],
    },
    {
      stage: "Final rounds",
      what: "A run of interviews with researchers and engineers: live coding, a deep-dive on a project, probability and statistics, systems design for engineers, and a behavioural round about being wrong.",
      format: "4–6 interviews of 45–90 minutes in one day, onsite in London or virtual. Research mix about ML 40%, probability and statistics 25%, coding 25%, behavioural 10%; software about coding 50%, systems 30%, C++ 10%, behavioural 10% (tradermath).",
      tips: [
        "Stamina is part of it; pace yourself.",
        "In a data round, never loop over rows in Python: vectorise.",
      ],
    },
    {
      stage: "Decision",
      what: "A calibration meeting after the final, then an offer or a rejection.",
      format: "1–3 weeks after the final; 4–8 weeks end to end.",
    },
  ],
  tests: [
    {
      name: "Research online assessment",
      official: "Quant researcher online test (vendor unconfirmed; one site says TestGorilla)",
      when: "First screen for quant researcher roles.",
      format:
        "About 20 questions in roughly 60–120 minutes (about 3–6 minutes each), mixing probability, statistics, ML theory, linear algebra and calculus, sometimes with a small data-analysis part; no going back once you move on. Vendor, scoring and calculator rules not reliably reported. No simulator here.",
      covers: ["Gaussian conditioning", "estimators and their bias", "regression and regularisation", "time-series validation and leakage", "effective sample size", "backtest statistics"],
      samples: [
        {
          q: "X and Y are i.i.d. N(0, 1) and you are told their sum is z. What is the expected value of X?",
          a: "z/2",
          how: "X and Y play identical roles, so each has the same conditional mean, and the two means must add to z. As a regression: Cov(X, X + Y)/Var(X + Y) = 1/2.",
        },
        {
          q: "You and a friend alternate rolls of one die, you first, and whoever throws the first 6 wins. What is your chance?",
          a: "6/11",
          how: "p = 1/6 + (5/6)²p, since after two misses the game restarts. So p = (1/6)/(11/36).",
        },
        {
          q: "An AR(1) series with lag-one autocorrelation 0.5 gives you 1,200 data points. Roughly how many independent points are they worth for estimating the mean?",
          a: "About 400",
          how: "Effective sample size n(1 − ρ)/(1 + ρ) = 1,200 × 0.5/1.5.",
        },
        {
          q: "A strategy averages 4 bp a day with 100 bp daily volatility over 750 days, and it was the best of 10 variants tried. Is there an edge?",
          a: "Not shown: t is about 1.1",
          how: "t = (mean/sd)·√n = 0.04 × 27.4. Annualised Sharpe is only about 0.63, and picking the best of 10 makes it weaker still.",
        },
        {
          q: "Ridge regression with no intercept on x = −3, −1, 1, 3 and y = −2, 0, 1, 4, penalty 10β². Find β. Do you trade the forecast at x = 2 if costs are 1.5 bp?",
          a: "β = 19/30 ≈ 0.63; no",
          how: "β = Σxy/(Σx² + λ) = 19/(20 + 10). The forecast is about 1.27 bp, below the 1.5 bp cost.",
        },
      ],
      traps: [
        "Naming a method instead of deriving it",
        "Validation that lets the future leak into training",
        "Treating highly autocorrelated rows as independent",
        "Ignoring how many variants were tried before the best one",
      ],
      strategy: [
        "No going back: give each question a time box (about 4 minutes) and decide in the first 30 seconds whether you know the method. If not, write your best answer and move on.",
        "Be able to write out, without notes: the OLS normal equations, the ridge solution, the reason L1 sets weights to exactly zero, bias-variance, the Bernoulli and normal MLEs, Gaussian conditioning, and the n − 1 in the sample variance.",
        "Know the time-series checks cold: shuffled K-fold leaks the future, so use walk-forward splits with a gap and purge overlapping labels; shrink n to the effective sample size; t-stat = annual Sharpe·√(years); discount for how many variants were tried.",
        "In a data part, split by time first, fit a naive baseline, then model, and write down each choice.",
        "Probability still appears: first-step recursions and symmetry, as in the dice question (focus-prob.markov, focus-prob.cond).",
      ],
      target: "No cutoff published. Pass rates of 5–10% circulate with no named source.",
    },
    {
      name: "Software engineering online assessment",
      official: "Timed coding test, HackerRank-style (vendor not named)",
      when: "First screen for software roles and the London engineering internships.",
      format:
        "2–3 hard algorithm problems in about 60–120 minutes, typed code, hidden tests graded on correctness, edge cases and complexity; brute force does not pass. No simulator here.",
      covers: ["hard LeetCode / Codeforces-level algorithms", "optimal complexity", "streaming and rolling computations", "numerical stability"],
      samples: [
        {
          q: "Return ln(e^999 + e^1000 + e^1001) in double precision. Calling exp directly overflows; what do you do, and what is the answer?",
          a: "About 1001.4076",
          how: "Factor out the largest term: 1001 + ln(e⁻² + e⁻¹ + 1). Works in one pass with O(1) extra memory.",
        },
        {
          q: "Build a class whose add(x) and std() both run in amortised O(1), where std() covers only the N most recent values.",
          a: "A ring buffer of size N with running totals of x and x²",
          how: "When a value falls out of the window, take it off both totals, then add the new one; variance = Σx²/n − (Σx/n)². Say that the totals drift in floating point and that Welford-style updates or an occasional full recompute fix it.",
        },
        {
          q: "On one date, A = 5, B = 7, C = 7 and D is missing. Dense-rank by value within the date, largest = 1, ties shared, missing left out.",
          a: "B 1, C 1, A 2, D unranked",
          how: "Bucket rows by date first, then rank each bucket's distinct values. Ranking the whole table at once leaks other days in.",
        },
        {
          q: "Add two non-negative integers given as decimal strings, '999' and '1'.",
          a: "'1000'",
          how: "Digit by digit from the right with a carry, then add a final carry if one is left. O(n).",
        },
      ],
      traps: [
        "Brute force that passes small tests and times out on hidden large ones",
        "Naive exp() overflow and running-sum drift",
        "Dense versus gapped ranking",
        "Ranking across all dates at once",
      ],
      strategy: [
        "Train on LeetCode hard or Codeforces Div 2 C–D with a 40-minute cap per problem, close to the real pace of 2–3 problems in 60–120 minutes.",
        "State the target complexity from the input limits before writing any code.",
        "Write edge-case tests (empty, one element, ties, all equal, the largest input) before you submit.",
        "Know the rolling patterns by heart: monotonic deque for a window max, two heaps for a window median, running sums for a window mean and variance.",
      ],
      target: "No cutoff published; expect to need optimal solutions to every problem.",
    },
    {
      name: "Trading analyst screen",
      official: "Trading desk screen (unbranded)",
      when: "First stage for Trading Analyst (New York) and trading desk roles.",
      format:
        "One guide describes two stages: live Python, puzzles and a look at trading data first, then a round on handling incidents such as a stale feed, unexpected fills or a position over its limit. tradermath instead describes a home assignment on trading and Python. Timing not reported. No simulator here.",
      covers: ["Python and pandas", "trading data and market structure", "brainteasers", "incident handling and limits"],
      samples: [
        {
          q: "You are long 75,000 shares against a 60,000-share limit, and the price feed is 2 seconds old against a 500 ms freshness rule. What do you do?",
          a: "Treat it as a 15,000-share (25%) breach on possibly stale data",
          how: "Check the feed against an independent timestamp, follow the escalation procedure, and make no discretionary trades. Report impact, evidence, action, owner and next check.",
        },
        {
          q: "Trades print 10 at 100 and 30 at 101. What is the VWAP?",
          a: "100.75",
          how: "(10 × 100 + 30 × 101)/40 = 4,030/40.",
        },
        {
          q: "Expected flips of a fair coin until two heads in a row?",
          a: "6",
          how: "States: E = 1 + ½E_H + ½E and E_H = 1 + ½E, so E = 6. Show the recurrence, not the memorised number.",
        },
      ],
      traps: ["Sloppy code: researchers read it", "Treating it as a manual market-making seat: it supervises automated strategies"],
      strategy: [
        "Treat any written part like a research note: assumptions, clean pandas, sanity checks.",
        "For incidents, answer in a fixed order: size of the problem, evidence, action, who owns it, next check.",
        "Warm up the brainteasers with focus-prob.markov and focus-prob.ev.",
      ],
      target: "Not reported.",
    },
  ],
  interviews: [
    {
      round: "Technical screen",
      format: "About 60 minutes with a researcher or engineer.",
      topics: ["live coding: efficiency and edge cases", "depth on the ML you claim", "linear algebra and calculus"],
      examples: [
        { q: "Implement the rolling-window standard deviation class and discuss its complexity and numerical stability.", a: "Ring buffer with running sums, O(1) per update; drift from subtracting large sums is fixed by Welford-style updates or recomputing now and then." },
        { q: "Out of sample, your linear model's R² comes out below zero. What does that mean and what do you check?", a: "Its forecasts are worse than just predicting the average. Look for leakage, overfitting, a train/test split that is not cleanly by time, and a change of regime; then compare with a naive baseline." },
      ],
    },
    {
      round: "ML and research deep-dive",
      format: "45–60 minutes at a whiteboard, often on your own project or the take-home.",
      topics: ["regularisation: L1, L2, elastic net", "validation for time series", "turning forecasts into trades", "overfitting with few independent episodes"],
      examples: [
        { q: "Ridge regression has an explicit solution but lasso does not. Why?", a: "Adding λ‖β‖² leaves a smooth quadratic, so setting the gradient to zero gives β = (XᵀX + λI)⁻¹Xᵀy. The λ‖β‖₁ term is not differentiable at 0, so lasso is solved iteratively, for example by coordinate descent with soft-thresholding; that kink is also why lasso sets some weights to exactly 0." },
        { q: "Labels use prices from t+1 to t+5 and validation starts at t = 201. What is the latest safe training timestamp?", a: "195. A label at t needs t + 5 ≤ 200; later rows overlap the validation window and must be purged." },
        { q: "A backtest shows a Sharpe of 4. List what could be wrong.", a: "Look-ahead or leakage, survivorship, costs and slippage left out, overlapping labels inflating t, many variants tried, a regime that will not repeat." },
      ],
    },
    {
      round: "Probability and statistics",
      format: "Derivations rather than trick puzzles, sometimes framed as bets.",
      topics: ["Gaussian conditioning", "estimators and their variance", "regression theory", "first-step recursions"],
      examples: [
        { q: "Derive E[X | X + Y = z] for independent standard normals.", a: "z/2: (X, X + Y) is jointly normal, so E[X | S] = Cov(X, S)/Var(S)·S = S/2." },
        { q: "Why divide by n − 1 in the sample variance?", a: "Using the sample mean uses up one degree of freedom; dividing by n gives an expected value of (n − 1)/n·σ²." },
      ],
    },
    {
      round: "Coding and systems (software)",
      format: "Live coding plus a systems design discussion.",
      topics: ["C++ memory model and atomics", "lock-free structures", "cache effects and false sharing", "market-data to order path"],
      examples: [
        { q: "One thread writes messages and another reads them. Outline a queue between them with no locks, and say what false sharing is.", a: "A fixed ring buffer with an atomic write index and an atomic read index: the writer publishes with a release store and the reader picks it up with an acquire load. False sharing is two cores writing different variables on the same cache line, so pad the two indices onto separate lines." },
        { q: "A std::vector outgrows its capacity. What happens, and why does it matter in latency-critical code?", a: "It gets a larger block of memory, moves or copies every element across and leaves old pointers and iterators dangling. Call reserve() early so no allocation happens on the latency-critical path." },
      ],
    },
    {
      round: "Behavioural",
      format: "Light but real; usually about being wrong.",
      topics: ["post-mortem rigour", "why XTX", "updating under pushback"],
      examples: [
        { q: "Describe something you built, a model or a system, that did not work.", a: "Say what you expected, what went wrong, how you tracked down the cause and what you changed. Take ownership: they are looking for humility." },
      ],
    },
  ],
  screensFor: [
    "Knowing ML, statistics and coding well enough to derive a method rather than name it",
    "Careful research on market data: walk-forward validation, no leakage, honest sample sizes",
    "Strong algorithms and, for engineers, low-latency C++ and the memory model",
    "Staying calm when someone questions an answer that is right",
    "Curiosity about how markets work, beyond the ML",
    "Little weight on mental-math speed or make-a-market games",
  ],
  plan: [
    "Pick the track. For an undergraduate the realistic doors are the London software and data internships, a research role later, or the New York trading analyst seat; apply as soon as roles appear.",
    "Research track: derive OLS, ridge, lasso (soft-thresholding), logistic regression and bias-variance on paper. The Elements of Statistical Learning chapters 3 (linear methods) and 7 (model assessment); Advances in Financial Machine Learning chapter 7 (cross-validation in finance: purging and embargo).",
    "Probability: /trader/learn/prob, then focus-prob.cond, focus-prob.markov and focus-prob.ev to 11 of 12; Green Book (Zhou) chapters 4 and 5.",
    "Estimation sense for backtests: focus-est.prob and focus-est.calc, then practise t-stats and effective sample sizes in your head.",
    "Software track: two LeetCode hard or Codeforces Div 2 C–D problems a day under a 40-minute cap; rolling structures (window mean, std, max, median) until automatic.",
    "C++ for engineers: C++ Concurrency in Action, the chapters on the memory model and atomics and on lock-free data structures; practise an SPSC queue and cache-line padding.",
    "pandas fluency: groupby-rank, merge_asof, rolling windows, vectorising loops, adjusting for splits.",
    "Build one forecasting project on real market data and write it up as a short research note: the assumptions, how you validated it, and what did not work. It gives you material for the take-home and the behavioural round.",
    "Trading analyst only: /trader/learn/mm and the mixed markets game (mm-mixed) for market intuition, plus incident drills on limits and stale data.",
  ],
  timeline:
    "Not reliably documented. Roles go up one at a time on Greenhouse; in mid-December 2026 there were no internships listed. tradermath has London summer internships closing around late September of the year before; no other source confirms it. One guide gives take-homes 24–48 hours; offers are reported 1–3 weeks after the final, 4–8 weeks end to end. No insight days or early-career programmes for first and second years turned up; competitions are the early way to get noticed.",
  disagreements: [
    "Research test format: one prep site says about 20 questions in about 60 minutes (reportedly TestGorilla); one guide says a 90–120 minute ML and probability test; another says research roles get a 24–48 hour take-home instead. One prep site withdrew its timings on 13 December 2026 as unsupported. Honest answer: not reliably documented, so ask the recruiter.",
    "Final round: descriptions range from a London day of 5–6 interviews, to a virtual 4–6, to just two stages. The candidate reports we found describe just an HR call and one technical interview, which suggests the shorter versions are nearer the truth for many people.",
    "Graduate route: an XTX posting says there is no graduate programme while prep sites quote new-grad pay. Both fit: new grads join ordinary roles one at a time.",
    "Closing dates and reapplying: tradermath says London internships close in late September and you can reapply after 12 months; another guide removed both as unsupported. Treat them as unverified.",
    "'Trader' at XTX: no source describes Optiver- or SIG-style betting games for XTX. Its trading roles supervise automated strategies, so options market-maker game prep only partly transfers.",
    "Pay: self-reported new-grad figures range from about GBP 100–200k to about USD 250–400k for researchers; neither comes from XTX.",
  ],
  sources: [
    { label: "tradermath: XTX firm page", url: "https://www.tradermath.org/practice/firms/xtx-markets" },
    { label: "tradermath: XTX interview guide", url: "https://www.tradermath.org/articles/xtx-markets-interview-guide" },
    { label: "tradermath: XTX coding problems", url: "https://www.tradermath.org/coding?firms=XTX%20Markets" },
    { label: "tradermath: cross-sectional rank", url: "https://www.tradermath.org/coding/problems/cross-sectional-rank" },
    { label: "XTX careers", url: "https://www.xtxmarkets.com/careers/" },
    { label: "XTX job board posting (internship, removed)", url: "https://job-boards.greenhouse.io/xtxmarketstechnologies/jobs/6688991003" },
    { label: "EverythingQuant: XTX guide", url: "https://everythingquant.com/guides/xtx-markets/" },
    { label: "QuantVault: XTX online assessment", url: "https://quantvault.org/xtx-markets-online-assessment.html" },
    { label: "QuantVault: XTX interview guide", url: "https://quantvault.org/xtx-markets-interview-guide.html" },
    { label: "techinterview.org: XTX interview process", url: "https://www.techinterview.org/post/3233476791/xtx-markets-interview-process/" },
    { label: "techinterview.org: XTX interview guide", url: "https://www.techinterview.org/companies/xtx-markets-interview-guide/?format=md" },
    { label: "Quantt: XTX interview", url: "https://www.quantt.co.uk/resources/xtx-markets-interview" },
    { label: "Glassdoor: XTX interview reviews (excerpts)", url: "https://www.glassdoor.co.uk/Interview/XTX-Markets-Interview-E2384243-RVW98133902.htm" },
  ],
  checked: "2026-12",
};

import type { FirmGuide } from "./types.ts";

export const chicagoTradingCompany: FirmGuide = {
  slug: "chicago-trading-company",
  name: "Chicago Trading Company",
  short: "CTC",
  kind: "Options market maker (prop)",
  hq: "Chicago (the Loop)",
  offices: ["Chicago", "New York", "Austin", "London", "Amsterdam"],
  about:
    "CTC has made markets in options since it was founded in Chicago in 1995, and Chicago is still its largest office. Because options are the whole business, its interviews push harder than most on speed, options intuition and how you act when it is time to trade. Trading interns and Quant Trading Associates sit in Chicago; London hires separately.",
  roles: [
    "Quant Trading Intern (8 weeks, Chicago)",
    "Quant Trading Associate (full time)",
    "Software Engineering Intern",
    "Associate Engineer",
    "Systematic Quantitative Researcher (PhD)",
  ],
  timeline:
    "Next year's trading internships and QTA roles go up in mid-to-late July: the Summer 2027 posting appeared around 20 July 2026, and the London one closed on 27 October 2026. Applications are reviewed as they arrive, and the US trading roles had closed by early December 2026, so apply within the first few weeks. OA to decision is often 2-3 weeks. The internship is 8 weeks, mid-June to early August. A January Options Theory Intensive is a separate way into a QTA final round.",
  process: [
    {
      stage: "Application",
      what: "Resume and a short form for one posting; each application is judged against that role alone, and one application per role per cycle is allowed. No finance background is needed and all majors are welcome.",
      format:
        "Summer 2027 intern: 8 weeks in Chicago, $16,500 a month plus a signing bonus, free downtown housing and meals. QTA base about $200k (as reported by QuantVault).",
      tips: [
        "Apply in the first week or two after the July posting; seats fill on a rolling basis.",
        "Pick the trading posting you actually want: applying to several roles does not help, since each is assessed on its own.",
      ],
    },
    {
      stage: "Online assessment",
      what: "A timed cognitive aptitude test for trading and quant candidates, usually followed by an untimed personality questionnaire. Your resume is looked at again afterwards, so a top score does not guarantee an interview.",
      format:
        "50 multiple-choice questions in 15 minutes (about 18 s each), no calculator, no negative marking. Engineers instead get a ~30-minute cognitive test and then a Codility test of about 3 easy-to-medium array and stack problems.",
      tips: [
        "If CTC sends practice material, use it: the interface is part of what makes it hard.",
        "Engineers: practise on Codility itself and cover empty and single-element inputs; the hidden tests target them.",
      ],
    },
    {
      stage: "One-way video (some cycles)",
      what: "A behavioural question appears on screen, you get about 30 seconds to think, then you record with no retakes.",
      format: "Asynchronous, no interviewer. Typical prompts: why trading, why CTC, are you competitive, what sets you apart, walk through your resume.",
      tips: ["Answer conclusion first in 60-90 seconds; record yourself on the five standard prompts beforehand and rewatch."],
    },
    {
      stage: "Virtual first round",
      what: "One or two 30-45 minute interviews with traders, sometimes one technical and one behavioural. Rapid mental math, dice and coin probability, Bayes, expected value, brainteasers, Fermi estimates with a confidence range, and questions on your resume.",
      format: "30-45 minutes each, live, think out loud. Some cycles add a values screen built on CTC's five published values.",
      tips: [
        "Ask your recruiter for CTC's QTA interview prep guide; it lists the topics they test.",
        "Anything coding-related on your resume invites coding questions. Engineers get low-level C++ (move semantics, memory, concurrency, cache behaviour) instead.",
        "Have a two-minute story for each value: Team First, Trust via Candor, It's a Marathon, Standing Still Is Going Backwards, Ethical Excellence.",
      ],
    },
    {
      stage: "Final round (Chicago superday)",
      what: "An office tour, talks with leadership, a desk shadow, several one-on-ones and a mock trading session that every source calls the centrepiece. You quote two-way markets on dice, statistics or made-up payoffs against other candidates and interviewers and manage the position.",
      format: "About 4-6 one-on-ones plus 1-2 trading exercises; one recent (around 2025) account had 3 short technical, 2 behavioural and 2 short trading activities.",
      tips: [
        "Options questions come here: put-call parity, synthetics, Greeks as spot, vol and time move, implied versus realised vol, skew, spreads, pin risk.",
        "Freezing when it is time to trade sinks otherwise strong days. Quote tight, trade, and move your market after every fill.",
      ],
    },
    {
      stage: "Other way in: Options Theory Intensive",
      what: "A five-day program at the Chicago office, paid for by CTC (four days of teaching, one assessment day). Top performers go straight to a final round for the full-time QTA role.",
      format: "5 days in early January; travel, hotel and meals covered. The last posted cohort ran 5-9 January 2026.",
    },
  ],
  tests: [
    {
      name: "Cognitive aptitude test",
      official: "Criteria CCAT, as reported (CTC does not name it)",
      drill: "ctc-cognitive",
      when: "Emailed after the resume screen, before any interview.",
      format:
        "50 multiple-choice questions in 15 minutes (about 18 s each), 4-6 choices (usually 5), no calculator, +1 right and nothing off for wrong, no going back once you move on; verbal, math and spatial items mixed and getting harder. Our simulator matches the count, clock and scoring with number series, plain arithmetic (percentages, decimals, division, fractions) and code matching, but has no word problems, verbal or picture questions.",
      covers: [
        "word problems: rates, percentages, work",
        "number series",
        "analogies and sentence completion",
        "syllogisms",
        "odd one out and next figure",
        "attention to detail",
        "reading tables and charts",
      ],
      samples: [
        {
          q: "A $60 item is marked down 30%, and then a further 20% comes off the new price. What does it cost now?",
          a: "$33.60",
          how: "Multiply the factors: 0.7 × 0.8 = 0.56, so 44% off in total and 60 × 0.56 = 33.60. Adding the discounts (50% off, $30) is the planted wrong answer.",
        },
        {
          q: "Next term: 3, 8, 15, 24, 35, ?",
          a: "48",
          how: "The gaps are 5, 7, 9, 11, so the next gap is 13. Or see it at once as one less than the squares 4, 9, 16, 25, 36, 49.",
        },
        {
          q: "Four painters finish a job in 15 days. At the same rate, how long would six painters take?",
          a: "10 days",
          how: "The job is 4 × 15 = 60 painter-days, and 60 / 6 = 10. Never set it up as a proportion that grows with people.",
        },
        {
          q: "All brokers are licensed. Some licensed people are lawyers. Does it follow that some brokers are lawyers?",
          a: "No, it cannot be concluded",
          how: "Look for a counterexample: the licensed lawyers could all be people who are not brokers. 'Some' never carries across a link like this.",
        },
        {
          q: "SHIP is to FLEET as TREE is to: leaf, forest, wood, branch?",
          a: "forest",
          how: "Say the relation in a sentence first (a ship is one member of a fleet), then test each option. Leaf and branch are parts of a tree, the reversed relation the test likes to plant.",
        },
      ],
      traps: [
        "Chained percentages added instead of multiplied (+50% then +10% is +65%, not +60%)",
        "Analogies with the relation reversed (part of a whole versus a member of a group)",
        "Syllogisms whose conclusion sounds true but does not follow",
        "Address or code lists where one digit or suffix differs",
        "Figure puzzles where rotation is a decoy and the real rule is a count or a fill",
        "Sinking 40 seconds into one late, hard item that is worth the same point as an easy one",
      ],
      strategy: [
        "Pace at 18 s a question and give no item more than about 25 s. Almost nobody finishes 50, so the score is how many easy points you collect.",
        "Never leave a blank: there is no penalty, so a blind guess is worth about a fifth of a point (1/6 to 1/4, depending on the number of choices) and on a 5-choice item, ruling out two options first lifts a guess to a third of a point. In the last 20 seconds click an answer on everything left.",
        "In the first 3-5 seconds decide if an item is a fast type (analogy, one-step word problem, series) or a slow one (long chart, busy figure). Do fast ones fully; on slow ones eliminate two options and guess.",
        "Percentages: multiply factors. Work and rate problems: convert to person-days or units per hour. Know the fraction-to-decimal table to sixteenths cold.",
        "Series: check differences, then ratios, then alternating or interleaved terms, then squares and cubes, all within 10 seconds.",
        "Verbal: name the relation before reading options; in two-blank sentences fill the more constrained blank first to cut the list.",
        "Figures: test one attribute at a time (count, shape, shading, position, rotation).",
        "Answer with the number keys if the platform allows it; mouse travel costs a second an item.",
      ],
      target:
        "Criteria's published average is about 24 of 50. One prep site (QuantVault, unverified) says trading firms want the low-to-mid 40s; aim for 40+ of 50, both on this simulator and on full mocks that include verbal and spatial items. A high score alone does not guarantee an interview.",
    },
  ],
  interviews: [
    {
      round: "One-way recorded video",
      format: "About 30 seconds to think, then record; no retakes. Some cycles only.",
      topics: ["why trading", "why CTC", "competitiveness", "what sets you apart", "resume walk-through"],
      examples: [
        {
          q: "Why CTC and not one of the other options market makers?",
          a: "Options are CTC's whole business and interns take an options class and a multi-week mock-trading class; tie that to something you have actually done with options, games or markets. Conclusion first, 60-90 seconds.",
        },
        {
          q: "Would you call yourself competitive? Show me with an example.",
          a: "One short story with a measurable result and what you did when you were losing, not just when you won.",
        },
      ],
    },
    {
      round: "First round: technical (30-45 min)",
      format: "Live with a trader, rapid fire, thinking out loud.",
      topics: [
        "mental math: fractions to decimals, percentages, 2-digit products",
        "dice and coin probability, Bayes",
        "expected value and repricing",
        "brainteasers",
        "Fermi estimates with a confidence range",
      ],
      examples: [
        {
          q: "You are paid $1 for every head when ten coins are tossed: seven are fair and three are weighted to show heads 80% of the time. What is it worth, and what is it worth once one of the weighted coins has come up tails?",
          a: "7 × 0.5 + 3 × 0.8 = 5.90. The tail takes that coin's 0.80 out, leaving 7 × 0.5 + 2 × 0.8 = 5.10.",
        },
        {
          q: "40% of companies beat earnings. A signal flags 75% of beaters and 20% of the rest. Given a flag, what is a $10 contract on 'beat' worth?",
          a: "Per 100 firms: 30 flagged beaters, 12 flagged others, so P(beat) = 30/42 = 5/7, about $7.14.",
        },
        {
          q: "Roll two dice. What is the expected value of the larger one?",
          a: "P(max = k) = (2k − 1)/36, so the mean is 161/36, about 4.47.",
        },
        {
          q: "Quick: 11/16 as a decimal, and 18% of 340.",
          a: "0.6875 (half plus three sixteenths, 0.5 + 0.1875) and 61.2 (10% is 34, 8% is 27.2).",
        },
      ],
    },
    {
      round: "Superday: mock trading",
      format: "Trading floor simulation against other candidates and interviewers; you keep your own position.",
      topics: ["two-way markets on dice and payoffs", "updating after every fill", "position and risk", "actually trading"],
      examples: [
        {
          q: "You quote the total of three dice, and two buyers in a row take your offer. What do you do?",
          a: "Fair is 10.5 with a standard deviation near 3, so start around 9.5 @ 11.5. Two lifts mean you are short 2 and someone may know more: move both sides up (say 10 @ 12) and keep size small until you learn more.",
        },
        {
          q: "The 50-strike call is offered at 3.20 and the 55-strike call is bid at 3.40, same expiry. What do you do?",
          a: "Buy the 50 call and sell the 55 call: you collect 0.20 and own a spread that pays between 0 and 5. A lower-strike call can never be worth less than a higher-strike one.",
        },
      ],
    },
    {
      round: "Superday: options and technical one-on-ones",
      format: "About 4-6 interviews with traders, quants and engineers.",
      topics: ["put-call parity and synthetics", "Greeks as spot, vol and time move", "implied versus realised vol, skew", "spreads and pin risk", "multistep EV", "being wrong"],
      examples: [
        {
          q: "Make a position that behaves like owning the stock using only options, and explain what pins its price.",
          a: "Long a call and short a put at the same strike and expiry pays S − K at expiry, so it is worth S − K·e^(−rT) now (C − P = S − PV(K)). If not, trade it against the stock.",
        },
        {
          q: "You own a straddle. Over a week the stock swings hard and implied vol climbs. Where did your P&L come from?",
          a: "You gain from gamma (the realised move) and from vega (the vol rise), and you pay theta while you wait. Say which dominated and how your delta changed as the stock moved.",
        },
      ],
    },
  ],
  screensFor: [
    "Speed: a right answer given slowly is treated as a wrong one at every stage",
    "Options intuition well past textbook definitions",
    "Live trading behaviour: putting up prices, trading, and moving after fills",
    "Short, structured communication (30-second video prep, thinking aloud)",
    "Fit with the five published values",
  ],
  plan: [
    "Mental math base: the focus drills focus-math.pct, focus-math.frac, focus-math.dec and focus-math.div until each is at 85%+; learn the fraction-to-decimal table to sixteenths (/trader/learn/math).",
    "Series: focus-seq.arith, focus-seq.geom and focus-seq.alt to 85%, under 10 s an item (/trader/learn/seq).",
    "Attention to detail: focus-cog.speed until matching lookalike codes is automatic.",
    "Run the ctc-cognitive simulator every other day; log misses by type and drill the weakest. Start in the spring so that by the July posting you score 40+ of 50 every time: the test arrives soon after you apply, and applying late costs more than a few extra days of prep would gain.",
    "Fill the gap the simulator leaves: Criteria's free CCAT sample plus 2-3 full commercial CCAT mocks for the word problems, verbal and figure items (analogies, syllogisms, sentence completion, odd one out).",
    "Probability for the first round: /trader/learn/prob, then focus-prob.cond, focus-prob.ev and focus-prob.count to 85%; Zhou's A Practical Guide to Quantitative Finance Interviews, chapters 2 (brain teasers) and 4 (probability).",
    "Fermi: focus-est.fermi, and always finish with a 90% range, not a point.",
    "Market making: /trader/learn/mm, then the market games mm-dice, mm-cards and mm-mixed to 70%; then play live with a friend who trades against you, and force yourself to trade and requote after every fill.",
    "Options before the superday: parity, synthetics, vertical spread bounds, Greeks as spot, vol and time move, skew, pin risk (Natenberg's Option Volatility and Pricing is the standard text).",
    "Behavioural: record the five video prompts at 60-90 s each, and write one two-minute story per CTC value. Ask your recruiter for CTC's QTA prep guide.",
  ],
  disagreements: [
    "OA format: QuantVault, EverythingQuant and an August 2026 candidate all describe the CCAT (50 questions in 15 minutes). TraderMath instead has a cognitive test of about 30 minutes followed by an untimed personality survey; old Glassdoor reports range from 126 questions in 20 minutes (before 2015) to about 10 probability problems in 30 minutes (2016). We believe the CCAT is current; TraderMath's 'under 20 s a question' fits its 18 s pace, and the personality survey may still follow.",
    "First round: TraderMath and techinterview.org describe a one-way recorded video, while CTC's own posting says only 'virtual first-round interview'. Prepare for both.",
    "Number of stages: guides say anywhere from 4 to 6. The official outline (assessment, virtual interview, final) is the backbone; extra screens appear in some cycles.",
    "Internship length: an older posting said 10 weeks; the 2027 postings and CTC's FAQ say 8. Trust 8.",
    "Emphasis: one reviewer found the questions more about trading decisions than math; others report heavy mental math and textbook probability. Likely both: the first round leans math and the superday leans trading behaviour.",
  ],
  sources: [
    { label: "TraderMath: CTC practice page", url: "https://www.tradermath.org/practice/firms/chicago-trading-company" },
    { label: "TraderMath: CTC interview guide", url: "https://www.tradermath.org/articles/chicago-trading-company-interview-guide" },
    { label: "TraderMath: CTC aptitude mock", url: "https://www.tradermath.org/online-assessments/chicago-trading-company/lobby" },
    { label: "TraderMath: brainteasers tagged CTC", url: "https://www.tradermath.org/brainteasers?firm=Chicago%20Trading%20Company" },
    { label: "TraderMath: compounded price increases", url: "https://www.tradermath.org/brainteasers/compounded-price-increases" },
    { label: "CTC: early careers", url: "https://www.chicagotrading.com/early-careers-at-ctc" },
    { label: "CTC: FAQs", url: "https://www.chicagotrading.com/faqs" },
    { label: "CTC campus job board", url: "https://job-boards.greenhouse.io/ctccampusboard/jobs/4708188005" },
    { label: "OpenQuant: 2025 Quant Trading Associate posting", url: "https://openquant.co/job/2025-quant-trading-associate-chicago-trading/2304" },
    { label: "Simplify: Summer 2027 quant trading intern posting", url: "https://simplify.jobs/p/9ec52711-cf87-406e-83ad-c5bb73c1e65d" },
    { label: "QuantVault: CTC aptitude test", url: "https://quantvault.org/ctc-aptitude-test.html" },
    { label: "QuantVault: CTC interview guide", url: "https://quantvault.org/ctc-interview-guide.html" },
    { label: "EverythingQuant: CTC cognitive aptitude", url: "https://everythingquant.com/online-assessments/chicago-trading-company-cognitive-aptitude/" },
    { label: "EverythingQuant: CTC guide", url: "https://everythingquant.com/guides/chicago-trading-company/" },
    { label: "techinterview.org: CTC interview guide", url: "https://www.techinterview.org/companies/chicago-trading-company-interview-guide/?format=md" },
    { label: "Quantt: CTC interview", url: "https://www.quantt.co.uk/resources/chicago-trading-company-interview" },
    { label: "Glassdoor: CTC interview review (OA)", url: "https://www.glassdoor.com/Interview/Chicago-Trading-Company-Interview-E257151-RVW82933427.htm" },
    { label: "Glassdoor: CTC interview review (superday)", url: "https://www.glassdoor.ca/Interview/Chicago-Trading-Company-Interview-E257151-RVW69599576.htm" },
    { label: "Wall Street Oasis: CTC interviews", url: "https://www.wallstreetoasis.com/company/chicago-trading-company/interview" },
  ],
  checked: "2026-12",
};

/* Every project /exp shows, newest first: one row per stage or "everything
 * else" line, dated to the month of its first commit (or the resume's date
 * where there is no repo). Not rendered; a row nothing on the page reads is
 * deleted, not kept.
 *
 * `src` is not rendered. It says where each number in `line` comes from, so a
 * reviewer can re-check it: a repo path, a git log, or the 2026-12-17 resume.
 * Private repos get no link (it would 404 for everyone but me). */

export type Row = {
  when: string; // as shown, lowercase
  year: number;
  name: string;
  line: string;
  links?: { label: string; href: string }[];
  src: string;
};

export const ROWS: Row[] = [
  // 2026 ---------------------------------------------------------------
  {
    when: "dec 2026",
    year: 2026,
    name: "pip",
    line: "an iphone app that tells a friend group, calmly and once, when someone drifts away on a night out. started dec 16, 2026. nothing to download yet.",
    src: "patriotsbreeze/pip (private) docs/PLAN.md; first commit 2026-12-16",
  },
  {
    when: "dec 2026",
    year: 2026,
    name: "pile-0",
    line: "the draft site for uchicago pile-0, a club for people working on things nobody assigned them. you get into the members’ page by pulling the control rod out of the logo.",
    src: "patriotsbreeze/pile-0 (private) README; 5 commits on 2026-12-16",
  },
  {
    when: "dec 2026",
    year: 2026,
    name: "trader",
    line: "practice for trading-firm online tests. guides for 24 firms and 30 timed simulators set to each test’s reported format.",
    links: [{ label: "brendanlo.dev/trader", href: "/trader" }],
    src: "src/app/(trader) on this repo; README /trader section",
  },
  {
    when: "dec 2026",
    year: 2026,
    name: "displaypilot",
    line: "a free mac menu bar app for brightness, ddc monitor control, hidpi scaling and virtual screens. mit license.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/DisplayPilot" }],
    src: "patriotsbreeze/DisplayPilot README, LICENSE; 31 commits 2026-12-12..13",
  },
  {
    when: "nov 2026",
    year: 2026,
    name: "zetamath",
    line: "a two-minute arithmetic drill with accounts, a graph of every run, and 36 mental-math tricks. a script re-checks all 89,665 equations the tricks print.",
    links: [{ label: "brendanlo.dev/zetamath", href: "/zetamath" }],
    src: "src/app/(zetamath) on this repo; README /zetamath section",
  },
  {
    when: "nov 2026",
    year: 2026,
    name: "healthar",
    line: "a phone app that talks a bystander through cardiac arrest, listening and watching through gemini live. four of us. it’s a simulation demo. it can’t call 911 and isn’t clinically validated. the stage is a 3d manikin stand-in with the app’s screens rebuilt from its swiftui.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/HealthAR" }],
    src: "patriotsbreeze/HealthAR README, SAFETY.md; 197 commits by 4 people 2026-11-05..15; screens rebuilt from App/Views (MainScreen, CommandDeck, StepRows, Buttons, DesignSystem), App/Core/Debug/StagedVision.swift, clinical/phrases.v1.json (push_hard, rate_faster, rate_slower, keep_going, start_compressions) and adult_arrest.v1.json, TorsoMap.swift (alongTorso 0.22, radiusFraction 0.14, unvalidated), ClickGenerator.swift:9 (110 a minute), CompressionRate.swift:96 (100...120) at 9ec85ee; demo video youtube VWvoNlnVP4U, the link brendan gave",
  },
  {
    when: "nov 2026",
    year: 2026,
    name: "/experimental",
    line: "this site as 3d pin beds, in three.js. type “swag” on it.",
    links: [{ label: "brendanlo.dev/experimental", href: "/experimental" }],
    src: "src/app/(lab) on this repo",
  },
  {
    when: "aug 2026",
    year: 2026,
    name: "exitplan",
    line: "dell × nvidia gb10 hackathon. a local agent that checks bank vendor contracts against eu dora article 30. i made the pitch site, 6 of the team’s 57 commits.",
    links: [{ label: "repo", href: "https://github.com/ZHANGV25/gb10hack" }],
    src: "ZHANGV25/gb10hack git log (6 of 57 by patriotsbreeze), presentation/",
  },
  {
    when: "aug 2026",
    year: 2026,
    name: "sidewalk",
    line: "2nd at the nyc hackathon (shopify × base44), team of four. my part was street rules, the map of where and when food vendors are restricted.",
    links: [
      { label: "repo", href: "https://github.com/yogendrarau/Sidewalk" },
      { label: "more above", href: "#sidewalk" },
    ],
    src: "yogendrarau/Sidewalk a180159; resume (2nd place)",
  },
  {
    when: "jul 2026",
    year: 2026,
    name: "pickle-ai",
    line: "grades your pickleball form from a video of a game. 25 days from first commit to the app store. 100+ users so far.",
    links: [
      { label: "on the app store", href: "https://apps.apple.com/app/id6799509159" },
      { label: "pickle-ai.app", href: "https://pickle-ai.app" },
      { label: "more above", href: "#pickle-ai" },
    ],
    src: "patriotsbreeze/Pickleball-AI (private): init 2026-07-31, HANDOFF.md:74 released 2026-08-25; 100+ users: brendan, in chat, 2026-12-18",
  },
  {
    when: "2026",
    year: 2026,
    name: "proteus",
    line: "an icml 2026 workshop poster: predicts how post-translational modifications change a drug's binding. 88.9% direction accuracy on 17 drugs it hadn't seen.",
    links: [{ label: "openreview", href: "https://openreview.net/forum?id=wZVHPYvc65" }],
    src: "openreview abstract for wZVHPYvc65 (fm4ls, icml 2026), held as airas-org/airas-papers-db data/fm4ls/2026.json; the pdf was not read (openreview refused it from where this was built)",
  },
  {
    when: "jul 2026",
    year: 2026,
    name: "01 internship",
    // "01" is the firm's name, not a section number (the rulebook's 1.9 grep)
    line: "research intern at 01. i mined prop-firm payout pages and blockchains for a sourced list of 2,602 traders who passed a funded challenge. nobody was contacted.",
    links: [{ label: "o1.credit", href: "https://www.o1.credit/" }],
    src: "patriotsbreeze/o1 (private) outreach_master.csv (2,602 passed = yes)",
  },
  {
    when: "jun 2026",
    year: 2026,
    name: "vizweight",
    line: "a calorie tracker that measures your plate in 3d before and after you eat. free on the app store. first author on the paper, in submission.",
    links: [
      { label: "on the app store", href: "https://apps.apple.com/app/id6811005278" },
      { label: "the site", href: "https://patriotsbreeze.github.io/VizWeight/" },
      { label: "repo", href: "https://github.com/patriotsbreeze/VizWeight" },
      { label: "more above", href: "#vizweight" },
    ],
    src: "VizWeight docs/index.html; first commit 2026-06-09; resume publications",
  },
  {
    when: "may 2026",
    year: 2026,
    name: "dva-mcts",
    line: "tree search that only asks the verifier again when a lipschitz bound says a score could have moved. 21.48 verifier calls against the baseline’s 401 on a 30-node tree.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/Test-Time-Scaling" }],
    src: "patriotsbreeze/Test-Time-Scaling results/small_tree_exploitation.json",
  },
  {
    when: "may 2026",
    year: 2026,
    name: "rbac-hnsw",
    line: "vector search that checks a 64-bit permission mask before it computes a distance. my first post-filter baseline used the same filter as my method, which made the comparison meaningless, so i rewrote it.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/Similarity-RBAC" }],
    src: "commit 'Fix PostFilterBaseline (TRUE post-filter), paper trimmed to 4 pages'",
  },
  {
    when: "may 2026",
    year: 2026,
    name: "monops-eq",
    line: "a 51-page macro paper on employer wage-setting power and fractured trade networks. two days in i cut the hank model out of it.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/Monops-Eq" }],
    src: "patriotsbreeze/Monops-Eq paper/main.pdf (51 pp); commit 'Cut HANK; add toy model…'",
  },
  {
    when: "may 2026",
    year: 2026,
    name: "janusdiscover",
    line: "a browser app for virtual screening, docking and a short md check. its hybrid mode found nothing the other two modes hadn’t (hybrid_unique = 0).",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/JanusDiscover5" }],
    src: "JanusDiscover5 paper/results/figures/ABL1_hybrid; manuscript section 3.4",
  },

  // 2025 ---------------------------------------------------------------
  {
    when: "mar 2026",
    year: 2026,
    name: "resource",
    line: "hoohacks 2026. photograph leftover scrap and gemini drafts the listing for a map anyone at uva can claim from.",
    links: [
      { label: "repo", href: "https://github.com/patriotsbreeze/hoohacksv2" },
      { label: "more above", href: "#resource" },
    ],
    src: "patriotsbreeze/hoohacksv2 components/CameraCapture.tsx, AIConfirmation.tsx, MapBox.tsx, lib/ai.ts; the stage's screens are the app at 913e44b run locally with gemini and supabase stubbed; the map and claim screens are the same run with the deploy's public mapbox token in the local env file only (round 5), the 4 test posts placed at uva buildings typed into the draft's location field",
  },
  {
    when: "sep 2025",
    year: 2025,
    name: "satsaurus",
    line: "a gamified sat-prep web app in next.js and supabase. co-founder and software lead, five of us, reaching 1,000+ students. i wrote the accounts and database.",
    src: "resume (co-founder & software lead, team of five, 1,000+ students); fishnos/thesatauras-rex commit ad52076 'database and login'",
  },
  {
    when: "summer 2025",
    year: 2025,
    name: "kuhn & liu lab",
    line: "image and signal analysis of calcium in dividing heart cells, at weill cornell. co-author on the journal of cell biology paper.",
    links: [{ label: "doi", href: "https://doi.org/10.1083/jcb.202505134" }],
    src: "resume; JCB author list",
  },
  {
    when: "jun 2025",
    year: 2025,
    name: "famous rotisserie & grill",
    line: "an eight-page react site for a rotisserie chicken place in ny and md, with doordash links for each of its four locations. they paid me about $300 for it.",
    links: [
      { label: "the site", href: "https://www.famousrotisserie.com" },
      { label: "repo", href: "https://github.com/patriotsbreeze/famous-rotisserie" },
    ],
    src: "patriotsbreeze/famous-rotisserie package.json (react) and src/pages/*.js (8 pages); src/pages/Locations.js (3 in ny, 1 in md, a doordashUrl on each); the $300 is brendan, in chat, 2026-12-18",
  },
  {
    when: "mar 2025",
    year: 2025,
    name: "frc 2638 site",
    line: "four versions of my robotics team’s site in eight days, with news posts and an outreach page. the team made worlds that year.",
    links: [{ label: "gnsrobotics.com", href: "https://www.gnsrobotics.com/" }],
    src: "thereidfleish/2638-website versions 5.3.6..5.3.9 (2025-03-18..26); resume (World Championship 2025)",
  },

  // 2024 ---------------------------------------------------------------
  {
    when: "2024",
    year: 2024,
    name: "ml drug-discovery pipeline",
    line: "random forest screening and gromacs molecular dynamics for prc2 drug candidates. it grew into the three icml 2026 workshop posters.",
    src: "resume",
  },
  {
    when: "oct 2024",
    year: 2024,
    name: "web dev club",
    line: "co-founded my high school’s web dev club. 70+ members, 20+ sites for nonprofits, businesses and school groups.",
    src: "resume",
  },
  {
    when: "sep 2024",
    year: 2024,
    name: "frc 2638",
    line: "head webmaster and lead programmer. trajectory generation and robot code. the team made the frc world championship in 2025, and won the engineering inspiration award at worlds.",
    src: "resume (World Championship 2025; awards: Engineering Inspiration Award, FIRST Robotics World Championship, no year given)",
  },
  {
    when: "summer 2024",
    year: 2024,
    name: "long lab",
    line: "rna-seq analysis looking for jarid2 gene targets, at weill cornell.",
    src: "resume",
  },
  {
    when: "jan 2024",
    year: 2024,
    name: "kudos connect",
    line: "cto. a 15-person team on a site and newsletter that reached 7,000+ students.",
    src: "resume",
  },
  {
    when: "jan 2024",
    year: 2024,
    name: "programming club",
    line: "software & app lead. taught 20+ students python, java and applied ml, and led 10 students on a swift app for our school’s 1,300+ students.",
    src: "resume",
  },

  // 2022 ---------------------------------------------------------------
  {
    when: "2022",
    year: 2022,
    name: "force network",
    line: "co-founder and software lead since i was 14. a linux hosting hub for 100+ game servers, with docker tooling and bandwidth for 800+ users.",
    links: [{ label: "forcenetwork.cloud", href: "https://forcenetwork.cloud" }],
    src: "resume (co-founder & software lead, 2022 – present, 100+ game servers, 800+ users); brendan, in chat, 2026-12-18 (\"800 users\"); the stage is forcenetwork.cloud captured 2026-12-18 at 1440 and 390 with its cookie banner accepted",
  },

  // 2020 ---------------------------------------------------------------
  {
    when: "nov 2020",
    year: 2020,
    name: "patriots breeze’s blog",
    line: "one post, a how-to for a first discord.js bot. the readme says “Hi! I’m Patriots Breeze. I’m working on creating a blog.”",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/blog" }],
    src: "patriotsbreeze/blog README.md:3, index.html; 5 commits 2020-11-13",
  },
  {
    when: "sep 2020",
    year: 2020,
    name: "easyanswer",
    line: "a discord bot that answers ping with Pong. the oldest thing on my github, first commit sep 5, 2020.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/discord-easyanswer" }],
    src: "patriotsbreeze/discord-easyanswer git log (first commit 2020-09-05 20:53 -0400)",
  },
];

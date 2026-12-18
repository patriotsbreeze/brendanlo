import type { StaticImageData } from "next/image";
import { TRICKS } from "../../../(zetamath)/zetamath/_lib/tricks";
import blog2020 from "../_img/blog-2020.webp";
import blog2020top from "../_img/blog-2020-top.webp";
import cba3 from "../_img/cba3.webp";
import exitplanRegister from "../_img/exitplan-register.webp";
import figDva from "../_img/fig-dva.webp";
import figMonops from "../_img/fig-monops.webp";
import figRbac from "../_img/fig-rbac.webp";
import pkDrill1 from "../_img/pickle-drill-card-1024.webp";
import pkDrill2 from "../_img/pickle-drill-card-2048.webp";
import pkHome1 from "../_img/pickle-home-rating-1024.webp";
import pkHome2 from "../_img/pickle-home-rating-2048.webp";
import pkMeasure1 from "../_img/pickle-processing-1024.webp";
import pkMeasure2 from "../_img/pickle-processing-2048.webp";
import pkFix1 from "../_img/pickle-shot-section-1024.webp";
import pkFix2 from "../_img/pickle-shot-section-2048.webp";
import plumb1 from "../_img/plumb-01-rescue-start.webp";
import plumb2 from "../_img/plumb-02-rescue-push-harder.webp";
import plumb3 from "../_img/plumb-03-rescue-good.webp";
import plumb4 from "../_img/plumb-04-rescue-estimating.webp";
import plumb5 from "../_img/plumb-05-rescue-rate-only.webp";
import plumb6 from "../_img/plumb-06-rescue-paused-4s.webp";
import py142 from "../_img/py142.webp";
import vizAnswer1 from "../_img/vizweight-answer-1024.webp";
import vizAnswer2 from "../_img/vizweight-answer-2048.webp";
import vizConfirm1 from "../_img/vizweight-confirm-1024.webp";
import vizConfirm2 from "../_img/vizweight-confirm-2048.webp";
import vizWeigh1 from "../_img/vizweight-weigh-1024.webp";
import vizWeigh2 from "../_img/vizweight-weigh-2048.webp";
import { CAPTURED, PICKLE, RESOURCE_UPLOADS, TIER2, VIZ } from "./facts";
import { PUBLICATIONS } from "./resume";
import { ROWS } from "./work";
import sidewalk from "./sidewalk.json";

/* Every row and stage on /exp, in page order, and every visible string the
 * page.tsx renders for them. Numbers come from the other _data files (or a
 * capture named in facts.ts CAPTURED), never typed here.
 *
 * f is the project's field and i its ink. Each pair is sampled from that
 * project's own UI, named in the comment beside it (files under the redesign
 * asset folder the captures came from), except the blog's, which says why.
 * Every pair clears 4.5:1. */

export type Link = { label: string; href: string };

export type Clip = {
  src: string; // public path, without extension
  webm?: boolean;
  w: number;
  h: number;
  label: string; // aria-label
};

export type Step = { label: string; img: StaticImageData; alt: string };

/** One screen of a phone stage (Device.tsx, and the 3d phone over it). */
export type DeviceStep = {
  label: string;
  img: StaticImageData; // the 2048-tall capture: <Image> source, Lift full size, desktop texture
  small: StaticImageData; // the 1024-tall capture: phone texture
  alt: string;
  note?: string; // a line shown under the step labels while this step is checked
};

/** A label pinned to a point on a phone stage (Pins.tsx). */
export type Pin = {
  id: string;
  parts: (string | { fig: string })[]; // in order; a { fig } renders as <b> (Archivo 800, 30/32)
  steps: number[]; // step indexes it shows on
  gl?: boolean; // only when the 3d scene is live (it points at something only the scene draws)
};

export type Media =
  | { type: "device"; scene: "vizweight" | "pickle-ai"; steps: DeviceStep[]; start: number; pins: Pin[] }
  | { type: "stepper"; layout: "panel"; steps: Step[]; start?: number }
  | { type: "sidewalk" }
  | { type: "zeta" }
  | { type: "night" }
  | { type: "lift"; img: StaticImageData; alt: string; full?: StaticImageData }
  | { type: "clip"; clip: Clip; caption?: string }
  | { type: "facade"; img: StaticImageData; alt: string; live: string; chip: string }
  | { type: "jeopardy"; clip: Clip; live: string; chip: string };

export type Project = {
  id: string;
  tier: 1 | 2;
  year: number;
  name: string;
  label: string;
  when: string;
  f: string;
  i: string;
  /** The row's band when it differs from the stage. */
  band?: [bg: string, fg: string];
  /** "title": the line sits over the media as its title, links under it. */
  arrange?: "title";
  line: string;
  links: Link[];
  sources?: string;
  kind: Media;
};

const DAY = 86_400_000;
const md = (s: string) => {
  const [mon, d] = s.split(" ");
  const m = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(mon);
  return Date.UTC(2026, m, Number(d));
};
// jul 31 to aug 25
const pickleDays = Math.round((md(PICKLE.onStore) - md(PICKLE.firstCommit)) / DAY);
const ROWS_IN_PDF = sidewalk.source.counts.rows;

export const PROJECTS: Project[] = [
  {
    id: "vizweight",
    tier: 1,
    year: 2026,
    name: "vizweight",
    label: "scan your plate before and after you eat.",
    when: "jun 2026",
    f: "#f29900", // calorie-ring orange, sampled from vizweight/shot-answer-full.webp
    i: "#0f1e3d", // 7.33:1 on it
    line: `on ${VIZ.meals} meals weighed on a kitchen scale (our own test), cal ai was off ${VIZ.calAiOff} kcal a meal, vizweight ${VIZ.vizOff}. first author on the paper, in submission.`,
    links: [
      { label: "app store", href: "https://apps.apple.com/app/id6811005278" },
      { label: "the site", href: "https://patriotsbreeze.github.io/VizWeight/" },
      { label: "repo", href: "https://github.com/patriotsbreeze/VizWeight" },
    ],
    sources: `simulator renders from the repo, status bar as captured. ${CAPTURED.vizPlate} is the weigh screen’s plate. test numbers from technical.md. needs an iphone 12 pro or newer for lidar.`,
    kind: {
      type: "device",
      scene: "vizweight",
      start: 2,
      steps: [
        {
          label: "weigh",
          img: vizWeigh2,
          small: vizWeigh1,
          alt: `vizweight’s before-eating screen: the whole plate, food and all, weighed at ${CAPTURED.vizPlate} g`,
        },
        {
          label: "confirm",
          img: vizConfirm2,
          small: vizConfirm1,
          alt: "vizweight’s confirm screen: raw banana kept, and raw red apple picked over gemini’s first guess, pear",
        },
        {
          label: "answer",
          img: vizAnswer2,
          small: vizAnswer1,
          alt: `vizweight’s result: ${CAPTURED.vizKcal} calories eaten, 0.7 g protein, 27.5 g carbs, 0.3 g fat, 3.1 g fiber`,
        },
      ],
      pins: [
        // "plate before" + 359 g: VizWeight docs/index.html:97 pins the same words on this photo
        { id: "plate", parts: ["plate before, ", { fig: `${CAPTURED.vizPlate} g` }], steps: [0, 1, 2] },
        { id: "fix", parts: ["gemini guessed pear. fixed to apple."], steps: [1] },
        // VizWeight docs/index.html:107, "the blue dots on the fruit are drawn to show the idea", shortened
        { id: "dots", parts: ["the blue dots are drawn to show the idea."], steps: [1, 2] },
        { id: "kcal", parts: [{ fig: `${CAPTURED.vizKcal}` }, " kcal eaten"], steps: [2] },
      ],
    },
  },
  {
    id: "pickle-ai",
    tier: 1,
    year: 2026,
    name: "pickle-ai",
    label: "grades your pickleball form from a game video.",
    when: "jul 2026",
    f: "#2d6a4f", // the yes, scan the game button on pickle-ai's tap-yourself screen (a footage capture, not shown here); the same green fills the progress bar in processing.png
    i: "#ffffff", // 6.39:1
    line: `film a game, tap yourself once, and it grades your swings. ${pickleDays} days from first commit to the app store.`,
    links: [
      { label: "app store", href: "https://apps.apple.com/app/id6799509159" },
      { label: "pickle-ai.app", href: "https://pickle-ai.app" },
    ],
    sources: `app store captures, status bar as captured. it skips swings it can’t measure. one game’s report: ${CAPTURED.pickleDetected} detected, ${CAPTURED.pickleMeasured} measured, ${CAPTURED.pickleGraded} graded. the measuring screen is from another game.`,
    kind: {
      type: "device",
      scene: "pickle-ai",
      start: 1,
      // Only the screens with no game footage in them: the others show frames
      // of the sample game, with other players in frame and the near player
      // not yet confirmed as him (inventory.json, spec section 11 ask 2).
      // home is a test account’s (assets.json caption_rule); never caption it as his.
      steps: [
        { label: "measuring", img: pkMeasure2, small: pkMeasure1, alt: "measuring your swings, 6 of 16, 16 swings found" },
        {
          label: "one fix",
          img: pkFix2,
          small: pkFix1,
          alt: "the first fix, lower your contact point, and a recommended drill",
        },
        {
          label: "one drill",
          img: pkDrill2,
          small: pkDrill1,
          alt: "a recommended drill, low-to-high shadow drops, with a question about whether it matched what a coach said",
        },
        {
          label: "home",
          img: pkHome2,
          small: pkHome1,
          alt: "a test account’s home screen: a serve rating of 4.1, about 3.5 to 4.5 on the dupr scale, and its drill",
          note: "home is a test account.",
        },
      ],
      // "phone here, side-on" is pickle-ai.app's own court note (CourtDiagram.astro:59)
      pins: [{ id: "spot", parts: ["phone here, side-on."], steps: [0, 1, 2, 3], gl: true }],
    },
  },
  {
    id: "sidewalk",
    tier: 1,
    year: 2026,
    name: "sidewalk",
    label: "street rules for nyc food vendors.",
    when: "aug 2026",
    // #17241e is sampled from the code, not a capture: the selected-street
    // stroke in StreetRulesMap.jsx:190, which the map here uses as ground.
    f: "#17241e",
    i: "#e2ebe3", // the map's land color, same file :103. 13.17:1
    line: `2nd @ the nyc hackathon (shopify × base44), team of four. i turned the city’s ${ROWS_IN_PDF}-row pdf into this map.`,
    links: [
      { label: "team repo", href: "https://github.com/yogendrarau/Sidewalk" },
      {
        label: "the city’s pdf",
        href: "https://www.nyc.gov/assets/doh/downloads/pdf/permit/mfv_restricted_streets.pdf",
      },
    ],
    sources:
      "yogendra rautela, jiwon (izzie) lee and aiden jin built the marketplace and the rest of the app. every line is one row of the pdf, colored by the app’s own code.",
    kind: { type: "sidewalk" },
  },
  {
    id: "zetamath",
    tier: 1,
    year: 2026,
    name: "zetamath",
    label: `a mental-math drill with ${TRICKS.length} tricks.`,
    when: "nov 2026",
    f: "#b3202c", // the slowest-five ticks, sampled from zetamath/zetamath-results.png (zetamath.css --red)
    i: "#ffffff", // 6.65:1
    // (zetamath)/zetamath/_components/Play.tsx:100, minus "esc quits."
    line: "type the answer. it moves on by itself the moment you’re right, no enter.",
    links: [
      { label: "the full game", href: "/zetamath" },
      { label: `${TRICKS.length} tricks`, href: "/zetamath/tricks" },
    ],
    kind: { type: "zeta" },
  },
  {
    id: "resource",
    tier: 1,
    year: 2026,
    name: "resource",
    label: "a map for scrap and e-waste at uva.",
    when: "mar 2026",
    f: "#96616b", // --accent in hoohacksv2 app/globals.css @75eb145
    i: "#ffffff", // 4.98:1
    line: "hoohacks 2026. these are my laptop-camera test shots, by commit.",
    links: [
      // "watch the demo here" is rendered by the stage, as a facade
      { label: "devpost", href: "https://devpost.com/software/resource-i3nq1y" },
      { label: "live site", href: "https://hoohacksv2.vercel.app" },
      { label: "repo", href: "https://github.com/patriotsbreeze/hoohacksv2" },
    ],
    sources: `photos from public/uploads, placed at the commit that added them. two with other people in them are left out, one is cropped. ${RESOURCE_UPLOADS.sameFile} of the ${RESOURCE_UPLOADS.redBull} red bull shots are the same file.`,
    kind: { type: "night" },
  },

  // tier 2, 2026 ---------------------------------------------------------
  {
    id: "python-for-cs-142",
    tier: 2,
    year: 2026,
    name: "python for cs 142",
    label: "catch-up course for cmsc 14100.",
    when: "dec",
    f: "#8a1c1c", // the "start with lesson 1" button, sampled from python-for-cs142/course-desktop.png
    i: "#ffffff", // 9.28:1
    line: "python runs in the page and the exercises check themselves.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/python-for-cs142" }],
    kind: {
      type: "lift",
      img: py142,
      alt: "the course home: 22 lessons down the left, and a runnable count_vowels example with a run button",
    },
  },
  {
    id: "trader",
    tier: 2,
    year: 2026,
    name: "trader",
    label: "practice for trading-firm tests.",
    when: "dec",
    f: "#1d6b3a", // buy-price green, sampled from trader/drill-orderbooks.png
    i: "#ffffff", // 6.53:1
    line: `guides for ${TIER2.traderFirms} firms and ${TIER2.traderSims} timed simulators of their tests.`,
    links: [{ label: "brendanlo.dev/trader", href: "/trader" }],
    sources: "recorded with a script answering, so the speed isn’t mine.",
    kind: {
      type: "clip",
      clip: {
        src: "/exp/v/trader-80in8",
        w: 800,
        h: 440,
        label: "optiver’s 80 in 8 simulator answering arithmetic questions",
      },
      caption: "optiver 80 in 8",
    },
  },
  {
    id: "cba3-judge",
    tier: 2,
    year: 2026,
    name: "cba3 judge",
    label: "practice judge for cmsc 14100.",
    when: "dec",
    f: "#800000", // the header mark, sampled from cba3-judge/judge-desktop.png
    i: "#ffffff", // 10.95:1
    line: `${TIER2.cbaProblems} problems, ${TIER2.cbaTests} tests. a recursion problem solved with a loop gets rejected.`,
    links: [
      { label: "patriotsbreeze.github.io/cmsc", href: "https://patriotsbreeze.github.io/cmsc/" },
      { label: "repo", href: "https://github.com/patriotsbreeze/cmsc" },
    ],
    kind: {
      type: "facade",
      img: cba3,
      alt: "the judge: problem 1, cart total, with the class skeleton in the editor and two test cases",
      live: "https://patriotsbreeze.github.io/cmsc/",
      chip: "run it here (loads python)",
    },
  },
  {
    id: "kids-jeopardy",
    tier: 2,
    year: 2026,
    name: "kids jeopardy",
    label: "a one-file jeopardy game.",
    when: "nov",
    f: "#500bab", // the board, sampled from kids-jeopardy/board.png
    i: "#ffffff", // 10.62:1
    line: "the song round plays from a youtube player hidden off screen.",
    links: [
      { label: "open it", href: "https://patriotsbreeze.github.io/kids-jeopardy/" },
      { label: "repo", href: "https://github.com/patriotsbreeze/kids-jeopardy" },
      { label: "answer key", href: "https://github.com/patriotsbreeze/answers" },
    ],
    kind: {
      type: "jeopardy",
      clip: {
        src: "/exp/v/jeopardy",
        webm: true,
        w: 960,
        h: 600,
        label: "kids jeopardy: team setup, the board, then a sports clue with a 30 s countdown",
      },
      live: "https://patriotsbreeze.github.io/kids-jeopardy/",
      chip: "play it here",
    },
  },
  {
    id: "plumb",
    tier: 2,
    year: 2026,
    name: "plumb",
    label: "cpr trainer, design renders.",
    when: "nov",
    f: "#1b1d22", // the render ground around the ui panel, sampled from plumb/02-rescue-push-harder.png
    i: "#ffffff", // 16.86:1
    line: "lidar is meant to measure push depth. nothing has run on a phone yet.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/HealthAR/tree/main/Plumb" }],
    sources: "fixture sessions rendered by the ui package’s previews. the numbers are made-up test data.",
    kind: {
      type: "stepper",
      layout: "panel",
      // opens on "push harder": "start" has no bars yet
      start: 1,
      steps: [
        { label: "start", img: plumb1, alt: "push hard and fast, looking for hands, 0:00" },
        { label: "push harder", img: plumb2, alt: "push harder, bars short of the 5 cm line, 104 a minute" },
        { label: "good", img: plumb3, alt: "good, bars past 5 cm, 110 a minute" },
        { label: "estimating", img: plumb4, alt: "estimating depth, 109 a minute" },
        { label: "slower", img: plumb5, alt: "slower, rhythm only, 128 a minute" },
        { label: "push now", img: plumb6, alt: "push now, paused 4 s" },
      ],
    },
  },
  {
    id: "experimental",
    tier: 2,
    year: 2026,
    name: "/experimental",
    label: "this site in 3d pins.",
    when: "nov",
    f: "#e3e5e0", // the recording's own ground, sampled from experimental/experimental-hover.png
    i: "#121821", // 14.05:1
    line: "type “swag” on it.",
    links: [{ label: "brendanlo.dev/experimental", href: "/experimental" }],
    kind: {
      type: "clip",
      clip: {
        src: "/exp/v/experimental",
        w: 960,
        h: 600,
        label: "the 3d pin version of this site: hovering projects, then typing swag",
      },
    },
  },
  {
    id: "exitplan",
    tier: 2,
    year: 2026,
    name: "exitplan",
    label: "dell × nvidia gb10 hackathon.",
    when: "aug",
    f: "#a71812", // the "not compliant" chip, sampled from exitplan/register.png
    i: "#ffffff", // 7.55:1
    line: "the team’s agent checks bank contracts against eu dora. i made the pitch deck.",
    links: [
      { label: "the pitch deck", href: "https://exitplan-deck.vercel.app/#0" },
      { label: "repo", href: "https://github.com/ZHANGV25/gb10hack" },
    ],
    sources: `team app. my part was the pitch deck, ${TIER2.exitMine} of the team’s ${TIER2.exitTotal} commits.`,
    kind: {
      type: "lift",
      img: exitplanRegister,
      alt: "the team’s ict register for a fictional bank: 10 arrangements with gaps, 41 article 30 gaps",
    },
  },
  {
    id: "rbac-hnsw",
    tier: 2,
    arrange: "title",
    year: 2026,
    name: "rbac-hnsw",
    label: "permission-aware vector search.",
    when: "may",
    f: "#1565c0", // the figure's routing blue, sampled from rbac-hnsw/fig1_traversal_comparison.png
    i: "#ffffff", // 5.75:1
    line: `checks a ${TIER2.maskBits}-bit permission mask before computing a distance. with arnav pemmaraju.`,
    links: [
      { label: "repo", href: "https://github.com/patriotsbreeze/Similarity-RBAC" },
      {
        label: "paper (pdf)",
        href: "https://github.com/patriotsbreeze/Similarity-RBAC/blob/main/paper/rbac_hnsw_biodms2026.pdf",
      },
    ],
    kind: {
      type: "lift",
      img: figRbac,
      alt: "two graphs: post-filtering stuck in denied nodes, and rbac-hnsw routing through them to allowed ones",
    },
  },
  {
    id: "dva-mcts",
    tier: 2,
    arrange: "title",
    year: 2026,
    name: "dva-mcts",
    label: "fewer verifier calls in tree search.",
    when: "may",
    f: "#2166ac", // the DVA line, sampled from dva-mcts/fig2_verifier_calls.png
    i: "#ffffff", // 5.90:1
    line: "re-asks the verifier only when a lipschitz bound says a score could move.",
    links: [
      { label: "repo", href: "https://github.com/patriotsbreeze/Test-Time-Scaling" },
      { label: "paper (pdf)", href: "https://github.com/patriotsbreeze/Test-Time-Scaling/blob/main/paper/main.pdf" },
    ],
    sources: `on a ${TIER2.dvaNodes}-node tree it made ${TIER2.dvaCalls} verifier calls against the baseline’s ${TIER2.dvaBaseline}.`,
    kind: {
      type: "lift",
      img: figDva,
      alt: "verifier calls against search budget: dva-mcts flattens while uniform verification climbs",
    },
  },
  {
    id: "monops-eq",
    tier: 2,
    arrange: "title",
    year: 2026,
    name: "monops-eq",
    label: `a ${TIER2.monopsPages}-page macro paper.`,
    when: "may",
    f: "#27629d", // the western-bloc node, sampled from monops-eq/fig8_network_graph.png
    i: "#ffffff", // 6.32:1
    line: "wage-setting power and fractured trade networks. two days in i cut the hank model.",
    // no pdf link until its title and date are fixed
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/Monops-Eq" }],
    kind: { type: "lift", img: figMonops, alt: "the trade network, integrated, then fractured into two blocs" },
  },

  // tier 2, 2020 ---------------------------------------------------------
  {
    id: "blog",
    tier: 2,
    year: 2020,
    name: "patriots breeze’s blog",
    label: "my first website.",
    when: "nov",
    // Not sampled: the page is white, and a white stage on this white page
    // read as blank. The site's own ink instead, so the capture reads as an
    // object; it was already this row's band.
    f: "#121821",
    i: "#ffffff", // 17.82:1
    line: "one post, a how-to for a first discord.js bot.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/blog" }],
    kind: {
      type: "lift",
      // the title and the first two steps at 1:1; the lift shows the page
      img: blog2020top,
      full: blog2020,
      alt: "patriots breeze’s blog, 2020: how to code your first discord.js bot",
    },
  },
];

/* "everything else": one shortened line per thing, in the order shown. Each
 * `from` names the work.ts row it shortens (that row's `src` says where its
 * numbers come from); the icml row reads resume.ts. Text in backticks is
 * literal code and renders in the mono face. */

export type Tier3 = { name: string; line: string; links?: Link[]; from?: string };

const ordinal = (n: number) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
};
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0]);
const icml = PUBLICATIONS.filter((p) => p.venue.includes("ICML"));
const jcb = PUBLICATIONS.find((p) => p.venue === "Journal of Cell Biology")!;
const hild = icml.find((p) => p.href)!;

const repo = (name: string): Link => ({ label: "repo", href: `https://github.com/patriotsbreeze/${name}` });

export const TIER3: { year: number; items: Tier3[] }[] = [
  {
    year: 2026,
    items: [
      { name: "displaypilot", line: "a mac menu bar app for displays.", links: [repo("DisplayPilot")], from: "displaypilot" },
      { name: "healthai", line: "talks a bystander through cardiac arrest.", links: [repo("HealthAR")], from: "healthai" },
      { name: "pip", line: "keeps friend groups together on nights out.", from: "pip" },
      { name: "pile-0", line: "site for a uchicago club.", from: "pile-0" },
      { name: "sidewalk caseworker", line: "rules engine + evals, never shipped.", from: "sidewalk caseworker" },
      {
        name: "rlvr pass@k audit",
        line: "eval scripts, no gpu run yet.",
        links: [
          { label: "audit", href: "https://github.com/patriotsbreeze/RVLReasoning" },
          { label: "shapley split", href: "https://github.com/patriotsbreeze/SharpeningOrExpansion" },
        ],
        from: "rlvr pass@k audit",
      },
      // etrans-wm is left out: its repo is private and nothing from it ships here.
      { name: "pronounceai", line: "accent app, one day of work.", from: "pronounceai" },
      { name: "01 internship", line: "sourced 2,602 funded traders.", from: "01 internship" },
      { name: "benchmark half-life", line: "when benchmarks saturate.", from: "benchmark half-life" },
      { name: "epi", line: "daily inflation expectations from news.", from: "epi" },
      { name: "llm-survey", line: "llm’s as survey respondents.", from: "llm-survey" },
      { name: "viznutrition4", line: "a four-day vizweight prototype.", from: "viznutrition4" },
      { name: "clarification tax", line: "injections hidden in replies to coding agents.", from: "clarification tax" },
      {
        name: "janusdiscover",
        line: "drug screening in the browser. hybrid mode found nothing new.",
        links: [repo("JanusDiscover5")],
        from: "janusdiscover",
      },
      { name: "tcda", line: "causal hypergraphs from chaotic time series.", from: "tcda" },
      {
        name: "topoformer",
        line: "sheaf attention, no results yet.",
        links: [repo("Sheaf-Attention-Context")],
        from: "topoformer",
      },
      {
        name: "deep hedging gan",
        line: "rewards hit about -10^13 once.",
        links: [repo("Deep-Hedging-GAN")],
        from: "deep hedging gan",
      },
      { name: "physics2finance", line: "turbulence vit on order books.", from: "physics2finance" },
      { name: "janus discover, first try", line: "the heavy compute was `time.sleep`.", from: "janus discover, first try" },
      { name: "quality-data-load", line: "a clinical spreadsheet parser, mostly mocked.", from: "quality-data-load" },
      {
        name: "icml 2026 posters",
        line: `${list(
          icml
            .map((p) => p.me + 1)
            .sort((a, b) => a - b)
            .map(ordinal),
        )} of ${icml[0].authors.length}.`,
        links: [{ label: "hild poster", href: hild.href! }],
      },
    ],
  },
  {
    year: 2025,
    items: [
      { name: "sqylla", line: "chat agent for microscopy analysis.", from: "sqylla" },
      { name: "satsaurus", line: "sat prep, five of us.", from: "satsaurus" },
      {
        name: "kuhn & liu lab",
        line: `${ordinal(jcb.me + 1)} of ${jcb.authors.length} on the jcb paper.`,
        links: [{ label: "doi", href: jcb.href! }],
        from: "kuhn & liu lab",
      },
      {
        name: "famous rotisserie & grill",
        line: "v1 through v1.20 in one evening.",
        links: [{ label: "the site", href: "https://www.famousrotisserie.com" }, repo("famous-rotisserie")],
        from: "famous rotisserie & grill",
      },
      {
        name: "frc 2638 site",
        line: "four versions in eight days.",
        links: [{ label: "gnsrobotics.com", href: "https://www.gnsrobotics.com/" }],
        from: "frc 2638 site",
      },
    ],
  },
  {
    year: 2024,
    items: [
      { name: "ml drug-discovery pipeline", line: "grew into the icml posters.", from: "ml drug-discovery pipeline" },
      {
        name: "web dev club",
        line: "co-founded. 70+ members, 20+ sites.",
        links: [{ label: "projects", href: "https://gnswebdev.club/projects" }],
        from: "web dev club",
      },
      { name: "frc 2638", line: "head webmaster + lead programmer.", from: "frc 2638" },
      { name: "long lab", line: "rna-seq at weill cornell.", from: "long lab" },
      {
        name: "kudos connect",
        line: "cto, 15-person team.",
        links: [{ label: "mykudos.org", href: "https://www.mykudos.org" }],
        from: "kudos connect",
      },
      { name: "programming club", line: "taught python, java, some ml.", from: "programming club" },
    ],
  },
  {
    year: 2022,
    items: [
      {
        name: "force network",
        line: "game server hosting i’ve co-run since i was 14.",
        links: [{ label: "forcenetwork.cloud", href: "https://forcenetwork.cloud" }],
        from: "force network",
      },
    ],
  },
  {
    year: 2020,
    items: [
      // "Pong" keeps its capital: it is the bot's literal reply.
      {
        name: "easyanswer",
        line: "answers ping with Pong.",
        links: [repo("discord-easyanswer")],
        from: "easyanswer",
      },
    ],
  },
];

// Every shortened line must still point at a real work.ts row.
for (const g of TIER3)
  for (const t of g.items)
    if (t.from && !ROWS.some((r) => r.name === t.from)) throw new Error(`TIER3 ${t.name}: no work.ts row "${t.from}"`);

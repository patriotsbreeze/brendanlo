import type { StaticImageData } from "next/image";
import { TRICKS } from "../../../(zetamath)/zetamath/_lib/tricks";
import blog2020 from "../_img/blog-2020.webp";
import blog2020top from "../_img/blog-2020-top.webp";
import exitplanRegister from "../_img/exitplan-register.webp";
import figDva from "../_img/fig-dva.webp";
import figMonops from "../_img/fig-monops.webp";
import figRbac from "../_img/fig-rbac.webp";
import health1 from "../_img/healthar-01-ask.webp";
import health2 from "../_img/healthar-02-hands.webp";
import pkDrill1 from "../_img/pickle-drill-card-1024.webp";
import pkDrill2 from "../_img/pickle-drill-card-2048.webp";
import pkHome1 from "../_img/pickle-home-rating-1024.webp";
import pkHome2 from "../_img/pickle-home-rating-2048.webp";
import rsStart from "../_img/resource-01-start.webp";
import rsSnap from "../_img/resource-02-snap.webp";
import rsDraft from "../_img/resource-03-draft.webp";
import rsClaim from "../_img/resource-04-claim.webp";
import rsCredits from "../_img/resource-05-credits.webp";
import rsStartC from "../_img/resource-01-start-crop.webp";
import rsSnapC from "../_img/resource-02-snap-crop.webp";
import rsDraftC from "../_img/resource-03-draft-crop.webp";
import rsClaimC from "../_img/resource-04-claim-crop.webp";
import rsCreditsC from "../_img/resource-05-credits-crop.webp";
import pkConfirm1 from "../_img/pickle-confirm-1024.webp";
import pkConfirm2 from "../_img/pickle-confirm-2048.webp";
import pkTap1 from "../_img/pickle-tap-1024.webp";
import pkTap2 from "../_img/pickle-tap-2048.webp";
import pkMeasure1 from "../_img/pickle-processing-1024.webp";
import pkMeasure2 from "../_img/pickle-processing-2048.webp";
import pkFix1 from "../_img/pickle-shot-section-1024.webp";
import pkFix2 from "../_img/pickle-shot-section-2048.webp";
import vizAnswer1 from "../_img/vizweight-answer-1024.webp";
import vizAnswer2 from "../_img/vizweight-answer-2048.webp";
import vizConfirm1 from "../_img/vizweight-confirm-1024.webp";
import vizConfirm2 from "../_img/vizweight-confirm-2048.webp";
import vizWeigh1 from "../_img/vizweight-weigh-1024.webp";
import vizWeigh2 from "../_img/vizweight-weigh-2048.webp";
import { CAPTURED, PICKLE, RESOURCE_APP, TIER2, VIZ } from "./facts";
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
  src: string; // public path, without extension (an .mp4 and a .poster.webp)
  w: number;
  h: number;
  label: string; // aria-label
};

// crop: the part of a wide capture a phone shows instead, at its own size
export type Step = { label: string; img: StaticImageData; alt: string; crop?: StaticImageData };

/** One screen of a phone stage (Device.tsx, and the 3d phone over it). */
export type DeviceStep = {
  label: string;
  img: StaticImageData; // the 2048-tall capture: <Image> source, Lift full size, desktop texture
  small: StaticImageData; // the 1024-tall capture: phone texture
  alt: string;
  note?: string; // a line shown under the step labels while this step is checked
  /** The step's action, a button under the labels (pickle-ai: select the
   * player); done is what a screen reader hears once it has happened. */
  act?: { label: string; done: string };
};

/** A label pinned to a point on a phone stage (Pins.tsx). */
export type Pin = {
  id: string;
  parts: (string | { fig: string })[]; // in order; a { fig } renders as <b> (Archivo 800, 30/32)
  steps: number[]; // step indexes it shows on
  gl?: boolean; // only when the 3d scene is live (it points at something only the scene draws)
};

export type Media =
  | {
      type: "device";
      scene: "vizweight" | "pickle-ai";
      steps: DeviceStep[];
      start: number;
      pins: Pin[];
      /** pickle-ai: the app's "Is this you?" screen, which the 3d phone
       * shows after its tap step's selection (_gl/tap.ts) */
      confirm?: { img: StaticImageData; small: StaticImageData };
    }
  | {
      type: "stepper";
      /** "panel": the frame beside its labels (a tall render); "wide": a
       * desktop capture over its labels. */
      layout: "panel" | "wide";
      steps: Step[];
      start?: number;
      /** A video that "watch the demo here" swaps in over the frames. */
      video?: { href: string; embed: string; title: string; preconnect: string };
    }
  | { type: "sidewalk" }
  | { type: "zeta" }
  | { type: "lift"; img: StaticImageData; alt: string; full?: StaticImageData }
  | { type: "clip"; clip: Clip; caption?: string };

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
    sources: `app store captures; measuring is another game’s. tap yourself and is this you are the app’s layout on a 3d stand-in, with a sweep for show. one game’s report: ${CAPTURED.pickleDetected} detected, ${CAPTURED.pickleMeasured} measured, ${CAPTURED.pickleGraded} graded.`,
    kind: {
      type: "device",
      scene: "pickle-ai",
      // opens on tap yourself: the sweep, then a tap moves on to measuring
      start: 0,
      // Only the screens with no game footage in them: the others show frames
      // of the sample game, with other players in frame and the near player
      // not yet confirmed as him (inventory.json, spec section 11 ask 2).
      // tap yourself is game-scan/anchor.tsx laid out with its own copy, and
      // its video frame is the 3d court with a stand-in player (_gl/player.ts),
      // drawn by the 3d scene (round4/C still harness); nobody real is in it.
      // home is a test account’s (assets.json caption_rule); never caption it as his.
      steps: [
        {
          label: "tap yourself",
          img: pkTap2,
          small: pkTap1,
          alt: "the app’s tap yourself screen: a phone’s view of the court with a 3d stand-in player, pose dots on its joints",
          act: { label: "select the player", done: "player selected" },
        },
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
      pins: [
        { id: "spot", parts: ["phone here, side-on."], steps: [1, 2, 3, 4], gl: true },
        { id: "player", parts: ["tap the player."], steps: [0], gl: true },
      ],
      // anchor.tsx's seed preview screen laid out with its own copy (round4/D
      // still/confirm.html); its tile is drawn live by the scene
      confirm: { img: pkConfirm2, small: pkConfirm1 },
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
    line: "hoohacks 2026. photograph leftover scrap and gemini drafts the listing for a map anyone at uva can claim from.",
    links: [
      // "watch the demo here" is rendered by the stage, as a facade
      { label: "devpost", href: "https://devpost.com/software/resource-i3nq1y" },
      { label: "live site", href: "https://hoohacksv2.vercel.app" },
      { label: "repo", href: "https://github.com/patriotsbreeze/hoohacksv2" },
    ],
    sources:
      "run locally from the repo with my webcam test photos. gemini and the database are stubbed, so the listing text is a stand-in. with no mapbox key here, the map panel is blank.",
    kind: {
      type: "stepper",
      layout: "wide",
      // opens on gemini's draft, the screen the app is about
      start: 2,
      video: {
        href: "https://www.youtube.com/watch?v=wTmjsvxG6ok",
        embed: "https://www.youtube-nocookie.com/embed/wTmjsvxG6ok?autoplay=1",
        title: "resource, the hoohacks demo video",
        preconnect: "https://www.youtube-nocookie.com",
      },
      steps: [
        { label: "start", img: rsStart, crop: rsStartC, alt: "the front page: resource, an enter map and claim button, then snap a photo, get local routing and get rewarded" },
        { label: "snap", img: rsSnap, crop: rsSnapC, alt: "the camera, mirrored: brendan holds a tide to go pen up to it, center item in frame" },
        { label: "the draft", img: rsDraft, crop: rsDraftC, alt: `ai classification for the pen: tide to go stain pen, other, ${RESOURCE_APP.penValue} retail, rice hall at uva as the place, with post to community map and dispose at rose center buttons` },
        { label: "claim", img: rsClaim, crop: rsClaimC, alt: "the list of nearby treasures beside an open listing, a sus it sustainability sticker, with a claim for free button" },
        { label: "credits", img: rsCredits, crop: rsCreditsC, alt: `the dashboard: ${RESOURCE_APP.credits} eco credits, ${RESOURCE_APP.diverted} items diverted, and reward raffles at ${RESOURCE_APP.raffles[0]}, ${RESOURCE_APP.raffles[1]} and ${RESOURCE_APP.raffles[2]} credits` },
      ],
    },
  },

  // tier 2, 2026 ---------------------------------------------------------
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
    id: "healthar",
    tier: 2,
    year: 2026,
    name: "healthar",
    label: "talks a bystander through cardiac arrest.",
    when: "nov",
    f: "#151517", // DS.Hex.surface, HealthAR App/Views/DesignSystem.swift
    i: "#ffffff", // 18.24:1
    line: "a phone app that listens and watches through gemini live. four of us. it’s a simulation demo. it can’t call 911 and isn’t clinically validated.",
    links: [{ label: "repo", href: "https://github.com/patriotsbreeze/HealthAR" }],
    sources: "two arrest screens, rebuilt in html from the app’s swiftui code and its debug stand-in camera, since it only runs on an iphone. the words and buttons are the app’s.",
    kind: {
      type: "stepper",
      layout: "panel",
      // opens on the hands: the one with the camera's marks on it
      start: 1,
      steps: [
        { label: "are they responding?", img: health1, alt: "tap their shoulders and shout. are they responding? with start cpr, yes, no, not sure, and a hold for child, infant, drowning, or pregnant" },
        { label: "hands", img: health2, alt: "step 2 of 2: heel of one hand on the center of the chest, other hand on top, with a cyan ring on the chest of an outlined patient, start cpr and done, next" },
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

const icml = PUBLICATIONS.filter((p) => p.venue.includes("ICML"));
const jcb = PUBLICATIONS.find((p) => p.venue === "Journal of Cell Biology")!;
const hild = icml.find((p) => p.href)!;
const count = (n: number) => ["no", "one", "two", "three", "four", "five", "six"][n] ?? `${n}`;

const repo = (name: string): Link => ({ label: "repo", href: `https://github.com/patriotsbreeze/${name}` });

export const TIER3: { year: number; items: Tier3[] }[] = [
  {
    year: 2026,
    items: [
      { name: "displaypilot", line: "a mac menu bar app for displays.", links: [repo("DisplayPilot")], from: "displaypilot" },
      { name: "pip", line: "keeps friend groups together on nights out.", from: "pip" },
      { name: "pile-0", line: "site for a uchicago club.", from: "pile-0" },
      // etrans-wm is left out: its repo is private and nothing from it ships here.
      {
        name: "01 internship",
        line: "sourced 2,602 funded traders.",
        links: [{ label: "o1.credit", href: "https://www.o1.credit/" }],
        from: "01 internship",
      },
      {
        name: "janusdiscover",
        line: "drug screening in the browser. hybrid mode found nothing new.",
        links: [repo("JanusDiscover5")],
        from: "janusdiscover",
      },
      {
        name: "international conference on machine learning (icml) 2026",
        line: `${count(icml.length)} co-authored workshop posters.`,
        links: [{ label: "hild poster", href: hild.href! }],
      },
    ],
  },
  {
    year: 2025,
    items: [
      { name: "satsaurus", line: "co-founder + software lead on a gamified sat-prep app. five of us, 1,000+ students.", from: "satsaurus" },
      {
        name: "kuhn & liu lab",
        line: "co-author on the journal of cell biology paper.",
        links: [{ label: "doi", href: jcb.href! }],
        from: "kuhn & liu lab",
      },
      {
        name: "famous rotisserie & grill",
        line: "an eight-page react site for a rotisserie place in ny and md, with doordash links for each of its four spots. paid about $300.",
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
      { name: "ml drug-discovery pipeline", line: "grew into the posters at the international conference on machine learning.", from: "ml drug-discovery pipeline" },
      {
        name: "web dev club",
        line: "co-founded. 70+ members, 20+ sites.",
        links: [{ label: "projects", href: "https://gnswebdev.club/projects" }],
        from: "web dev club",
      },
      {
        name: "frc 2638",
        line: "head webmaster + lead programmer. the team made the world championship in 2025. engineering inspiration award at worlds.",
        from: "frc 2638",
      },
      { name: "long lab", line: "rna-seq at weill cornell.", from: "long lab" },
      {
        name: "kudos connect",
        line: "cto. a 15-person team on a site and newsletter reaching 7,000+ students.",
        links: [{ label: "mykudos.org", href: "https://www.mykudos.org" }],
        from: "kudos connect",
      },
      {
        name: "programming club",
        line: "software & app lead. taught 20+ students and led 10 on a swift app for 1,300+ students.",
        from: "programming club",
      },
    ],
  },
  {
    year: 2022,
    items: [
      {
        name: "force network",
        line: "co-founder + software lead since i was 14. linux hosting for 100+ game servers and 800+ users.",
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

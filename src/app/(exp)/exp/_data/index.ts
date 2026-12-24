import type { StaticImageData } from "next/image";
import { OP_SIGN, show } from "../../../(zetamath)/zetamath/_lib/problems";
import { exampleProblem, TRICKS } from "../../../(zetamath)/zetamath/_lib/tricks";
import blog2020 from "../_img/blog-2020.webp";
import blog2020top from "../_img/blog-2020-top.webp";
import exitplanRegister from "../_img/exitplan-register.webp";
import fcDesigned from "../_img/force-designed.webp";
import fcDesignedC from "../_img/force-designed-crop.webp";
import fcHome from "../_img/force-home.webp";
import fcHomeC from "../_img/force-home-crop.webp";
import figDva from "../_img/fig-dva.webp";
import figMonops from "../_img/fig-monops.webp";
import figRbac from "../_img/fig-rbac.webp";
import harAsk1 from "../_img/healthar-ask-1024.webp";
import harAsk2 from "../_img/healthar-ask-2048.webp";
import harHands1 from "../_img/healthar-hands-1024.webp";
import harHands2 from "../_img/healthar-hands-2048.webp";
import harPush1 from "../_img/healthar-push-1024.webp";
import harPush2 from "../_img/healthar-push-2048.webp";
import pkDrill1 from "../_img/pickle-drill-card-1024.webp";
import pkDrill2 from "../_img/pickle-drill-card-2048.webp";
import pkHome1 from "../_img/pickle-home-rating-1024.webp";
import pkHome2 from "../_img/pickle-home-rating-2048.webp";
import rsStart from "../_img/resource-01-start.webp";
import rsSnap from "../_img/resource-02-snap.webp";
import rsDraft from "../_img/resource-03-draft.webp";
import rsClaim from "../_img/resource-04-claim.webp";
import rsMap from "../_img/resource-map.webp";
import rsCredits from "../_img/resource-05-credits.webp";
import rsStartC from "../_img/resource-01-start-crop.webp";
import rsSnapC from "../_img/resource-02-snap-crop.webp";
import rsDraftC from "../_img/resource-03-draft-crop.webp";
import rsClaimC from "../_img/resource-04-claim-crop.webp";
import rsMapC from "../_img/resource-map-crop.webp";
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
import vizHud1 from "../_img/vizweight-scan-hud-1024.webp";
import vizHud2 from "../_img/vizweight-scan-hud-1536.webp";
import vizScan1 from "../_img/vizweight-scan-1024.webp";
import vizScan2 from "../_img/vizweight-scan-2048.webp";
import vizConfirm2 from "../_img/vizweight-confirm-2048.webp";
import vizWeigh1 from "../_img/vizweight-weigh-1024.webp";
import vizWeigh2 from "../_img/vizweight-weigh-2048.webp";
import { CAPTURED, FORCE, HEALTHAR, PICKLE, PROTEUS, RESOURCE_APP, SIDEWALK, TIER2, VIZ } from "./facts";
import { PUBLICATIONS } from "./resume";
import type { VersusData } from "../_components/Versus";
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
   * player); done is what a screen reader hears once it has happened. then:
   * a second action on the same step (vizweight's scan: the top view, then
   * 45 degrees), its label and what is said once it has happened. */
  act?: { label: string; done: string; then?: { label: string; done: string } };
  /** healthar's push step: a push button and the rate it reads back (PushPad) */
  push?: true;
};

/** One of zetamath's trick cards, as strings: the trick's own example on
 * the face, its title and its own worked steps on the back. Computed here,
 * on the server, from (zetamath)/zetamath/_lib/tricks.ts, so the client
 * ships strings and never the tricks code. */
export type DeckCard = { id: string; sign: string; problem: string; answer: number; title: string; steps: string[] };

/** A video that "watch the demo here" swaps in over the stage (Facade.tsx). */
export type Video = { href: string; embed: string; title: string; preconnect: string };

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
      scene: "vizweight" | "pickle-ai" | "healthar";
      steps: DeviceStep[];
      start: number;
      pins: Pin[];
      /** pickle-ai: the app's "Is this you?" screen, which the 3d phone
       * shows after its tap step's selection (_gl/tap.ts) */
      confirm?: { img: StaticImageData; small: StaticImageData };
      /** vizweight: the scan step's chrome, five states in one atlas
       * (_gl/scan.ts), rebuilt from ScanView.swift; img for the high tier */
      hud?: { img: StaticImageData; small: StaticImageData };
      /** healthar: its demo, swapped in for the whole box */
      video?: Video;
    }
  | {
      type: "stepper";
      /** "wide": a desktop capture over its labels. */
      layout: "wide";
      steps: Step[];
      start?: number;
      /** A video that "watch the demo here" swaps in over the frames. */
      video?: Video;
    }
  | {
      type: "sidewalk";
      /** A video that "watch the demo here" swaps in over the map. */
      video?: Video;
    }
  /** zetamath: its trick cards as a deck (Deck.tsx), and "play a round"
   * swaps in the real round (ZetaRound.tsx) */
  | { type: "deck"; cards: DeckCard[] }
  /** a paper row with no figure to show yet: the line is the stage's title */
  | { type: "paper" }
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
  /** The scan line a switch to this stage draws (spec-final 3.4), the app's
   * own scan color; without one, the stage's ink. */
  sc?: string;
  /** "title": the line sits over the media as its title, links under it. */
  arrange?: "title";
  line: string;
  /** Two flat bars over the line (vizweight against cal ai, Versus.tsx). */
  vs?: VersusData;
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
    sc: "#0a6cff", // the site's scan line, VizWeight docs/css/site.css:34 (--scan), viz.ts SCAN
    // TECHNICAL.md:5, "the scan only decides how that mass splits among the foods"
    line: "a lidar scan splits the weighed plate among its foods. first author on the paper.",
    // the headline numbers only (NOTES-brendan 3); the rest stay in facts.ts VIZ
    vs: {
      label: "kcal off a meal",
      rows: [
        { name: "cal ai", v: VIZ.calAiOff },
        { name: "vizweight", v: VIZ.vizOff },
      ],
      note: `our own test, ${VIZ.meals} meals, paper in submission.`,
    },
    links: [
      { label: "app store", href: "https://apps.apple.com/app/id6811005278" },
      { label: "the site", href: "https://patriotsbreeze.github.io/VizWeight/" },
      { label: "repo", href: "https://github.com/patriotsbreeze/VizWeight" },
    ],
    sources: `simulator renders from the repo. scan is its scan screen rebuilt from code on a 3d plate, depth counting the drawn dots. ${CAPTURED.vizPlate} g from the weigh screen, tests from technical.md.`,
    kind: {
      type: "device",
      scene: "vizweight",
      // the app's own order (ConsumedFlowView.swift:41-104): scan, confirm
      // the names, weigh; it opens on the scan
      start: 0,
      steps: [
        {
          label: "scan",
          // rendered once from the 3d scene: the phone's camera over the plate
          // at the top view, under the scan screen rebuilt from ScanView.swift
          img: vizScan2,
          small: vizScan1,
          alt: "vizweight’s scan screen, its camera over the test plate from above, the drawn blue dots on the apple and banana, and its capture top view button",
          act: {
            label: "capture the top view",
            done: "top view captured",
            then: { label: "capture at 45°", done: "scan finished" },
          },
        },
        {
          label: "confirm",
          img: vizConfirm2,
          small: vizConfirm1,
          alt: "vizweight’s confirm screen: raw banana kept, and raw red apple picked over gemini’s first guess, pear",
        },
        {
          label: "weigh",
          img: vizWeigh2,
          small: vizWeigh1,
          alt: `vizweight’s before-eating screen: the whole plate, food and all, weighed at ${CAPTURED.vizPlate} g`,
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
        { id: "plate", parts: ["plate before, ", { fig: `${CAPTURED.vizPlate} g` }], steps: [0, 1, 2, 3] },
        // on the scan screen's capture button (its camera.viewfinder mark):
        // the two taps of the app's Photo + Weight scan (ScanView.swift)
        { id: "capture", parts: ["tap capture, then again at 45°."], steps: [0], gl: true },
        { id: "fix", parts: ["gemini guessed pear. fixed to apple."], steps: [1] },
        // VizWeight docs/index.html:107, "the blue dots on the fruit are drawn to show the idea", shortened
        { id: "dots", parts: ["the blue dots are drawn to show the idea."], steps: [1, 2, 3] },
        { id: "kcal", parts: [{ fig: `${CAPTURED.vizKcal}` }, " kcal eaten"], steps: [3] },
      ],
      hud: { img: vizHud2, small: vizHud1 },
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
    sc: "#ffffff", // the skeleton the app burns in, lib/pose/skeleton.ts burnSkeleton (tap.ts's bones)
    // users: facts.ts PICKLE (brendan, in chat)
    line: `film a game, tap yourself once, and it grades your swings. ${pickleDays} days from first commit to the app store. ${PICKLE.users} users so far.`,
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
    sc: "#fffefa", // the ring front's paper line, Sidewalk src/marketplace.css:9 (--mp-paper)
    line: `2nd @ the nyc hackathon (shopify × base44), team of four. i turned the city’s ${ROWS_IN_PDF}-row pdf into this map.`,
    links: [
      // "watch the demo here" is rendered by the stage, as a facade
      { label: "team repo", href: "https://github.com/yogendrarau/Sidewalk" },
      {
        label: "the city’s pdf",
        href: "https://www.nyc.gov/assets/doh/downloads/pdf/permit/mfv_restricted_streets.pdf",
      },
    ],
    // the check: query.js (his, a180159) looks within NEARBY_METERS (facts.ts
    // SIDEWALK); the carts: sample-vendors.json meta.note, "Fictional
    // demonstration vendors ... Names, locations, goods, and prices are
    // invented"
    sources: `yogendra rautela, jiwon (izzie) lee and aiden jin built the rest. each line is a pdf row. a spot’s answer is my ${SIDEWALK.nearbyM} m check, in the app’s words; the carts are its made-up samples.`,
    kind: {
      type: "sidewalk",
      // the link brendan gave (OVERRIDES 1: shipped as a click-to-load facade)
      video: {
        href: "https://www.youtube.com/watch?v=Xn_rjapDa1g",
        embed: "https://www.youtube-nocookie.com/embed/Xn_rjapDa1g?autoplay=1",
        // youtube.com isn't reachable from where this was built, so not its own title
        title: "sidewalk, the demo video",
        preconnect: "https://www.youtube-nocookie.com",
      },
    },
  },
  {
    id: "healthar",
    tier: 1,
    year: 2026,
    name: "healthar",
    label: "talks a bystander through cardiac arrest.",
    when: "nov 2026",
    f: "#3a3a3c", // StagedBackdrop.swift:8, the debug build's stand-in camera (0x3A3A3C); white on it 11.35:1
    i: "#ffffff",
    sc: "#3cd3fe", // the chest ring's target color, HealthAR App/Views/DesignSystem.swift:52
    // README ("the model reports, the engine decides") and its banner; the
    // engine and safety gate (Packages/RescueCore) are in his commits before
    // 2026-11-14 in the private history, the screens' restyle the team's
    line: "a phone app that watches and listens through gemini live. four of us, and i built the engine that picks each step. it’s a simulation demo that can’t call 911 and isn’t clinically validated.",
    links: [
      // "watch the demo here" is rendered by the stage, as a facade
      { label: "repo", href: "https://github.com/patriotsbreeze/HealthAR" },
    ],
    // TorsoMap.swift:20-22, "UNVALIDATED DEMO ESTIMATE"
    sources:
      "screens rebuilt in html from the app’s swiftui. the manikin is a 3d stand-in and the sweep is for show. the ring is the app’s own chest estimate, unvalidated.",
    kind: {
      type: "device",
      scene: "healthar",
      // opens on the hands: the one with the camera's marks on it
      start: 1,
      // The app's screens rebuilt from its swiftui (round5 har/screens), each
      // over a still of the 3d scene from the phone's camera at rest: a
      // manikin stand-in, nobody real. The strings are the app's
      // (clinical/phrases.v1.json, adult_arrest.v1.json).
      steps: [
        {
          label: "are they responding?",
          img: harAsk2,
          small: harAsk1,
          alt: "the app’s first question over its camera view of a manikin: tap their shoulders and shout. are they responding? with start cpr, yes, no, not sure, and a hold for child, infant, drowning, or pregnant",
        },
        {
          label: "hands",
          img: harHands2,
          small: harHands1,
          alt: "step 2 of 2: heel of one hand on the center of the chest, other hand on top. blue dots on the manikin’s shoulders and hips and a cyan ring on its chest, an ai calling 911 pill marked simulated, start cpr and done, next",
          // TorsoMap.swift alongTorso = 0.22
          note: `the ring sits ${Math.round(HEALTHAR.along * 100)}% of the way from shoulders to hips, the app’s own estimate. it isn’t validated.`,
          act: { label: "place your hands", done: "hands placed" },
        },
        {
          label: "push",
          img: harPush2,
          small: harPush1,
          alt: "push hard and fast, in time with the beat. do not stop. a cyan beat dot, the form panel waiting for a rate, and a two-second hold to stop cpr when ems is here",
          push: true,
        },
      ],
      pins: [
        // README: gemini live sees and hears; RescueCore's engine decides
        { id: "live", parts: ["gemini live watches and listens. the engine picks the step."], steps: [0], gl: true },
        { id: "chest", parts: ["tap the chest."], steps: [1], gl: true },
        // ClickGenerator.swift:9, beatsPerMinute = 110
        { id: "beat", parts: [{ fig: `${HEALTHAR.beat}` }, " a minute, the app’s beat."], steps: [2], gl: true },
      ],
      video: {
        href: "https://www.youtube.com/watch?v=VWvoNlnVP4U",
        embed: "https://www.youtube-nocookie.com/embed/VWvoNlnVP4U?autoplay=1",
        // youtube.com isn't reachable from where this was built, so not its own title
        title: "healthar, the demo video",
        preconnect: "https://www.youtube-nocookie.com",
      },
    },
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
    // the map: the same local run with the deploy's public map token (round5
    // OVERRIDES 4), so the basemap is mapbox's own and too small to read its
    // attribution at stage size, hence the credit here
    sources:
      "run locally from the repo with my webcam test photos. gemini and the database are stubbed, so the listing text is a stand-in. map © mapbox, © openstreetmap.",
    kind: {
      type: "stepper",
      layout: "wide",
      // opens on the map, with the run's test posts pinned on it
      start: 3,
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
        // the map and claim frames: round5 build/b5 mapflow.mjs, the same
        // flow and photos with the map token; each test post's place typed
        // into the draft's location field (public uva buildings)
        {
          label: "map",
          img: rsMap,
          crop: rsMapC,
          alt: `the map view: the list of nearby treasures beside mapbox’s map of uva, ${RESOURCE_APP.pins} green pins for the test posts`,
        },
        { label: "claim", img: rsClaim, crop: rsClaimC, alt: "an open listing over the map, a sus it sustainability sticker at thornton hall, with a claim for free button" },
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
    id: "zetamath",
    tier: 2,
    year: 2026,
    name: "zetamath",
    label: `a mental-math drill with ${TRICKS.length} tricks.`,
    when: "nov",
    f: "#b3202c", // the slowest-five ticks, sampled from zetamath/zetamath-results.png (zetamath.css --red)
    i: "#ffffff", // 6.65:1
    // (zetamath)/zetamath/_components/Play.tsx:100, minus "esc quits."
    line: "type the answer. it moves on by itself the moment you’re right, no enter.",
    links: [
      { label: "the full game", href: "/zetamath" },
      { label: `${TRICKS.length} tricks`, href: "/zetamath/tricks" },
    ],
    // all 36 of /zetamath/tricks' cards, in that page's order
    kind: {
      type: "deck",
      cards: TRICKS.map((t) => {
        const p = exampleProblem(t);
        return { id: t.id, sign: OP_SIGN[t.op], problem: show(p), answer: p.answer, title: t.title, steps: t.work(p).steps };
      }),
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
    // the 2026 poster row (round5 OVERRIDES 3): proteus, because its numbers
    // are the only ones held verbatim (facts.ts PROTEUS). No author position,
    // no code link (none is named in held text), no figure until the poster
    // pdf is in hand. Placed by icml 2026's july; when is left blank because
    // no held source dates the poster session.
    id: "proteus",
    tier: 2,
    year: 2026,
    name: "proteus",
    label: "an icml 2026 workshop poster.",
    when: "",
    // No field of its own until the poster is in hand (round-5 review R1/R6:
    // a tinted dark ground with nothing on it read as a placeholder slab).
    // The stage is the page's own paper and ink (exp.css --paper, --ink,
    // 17.82:1) and the line sits at body size; the row's band is the page's
    // ink so the active row still shows.
    f: "#ffffff",
    i: "#121821",
    band: ["#121821", "#ffffff"],
    line: `predicts how post-translational modifications change how tightly a drug binds. on ${PROTEUS.newDrugs} drugs it hadn’t seen, it called the direction of the change ${PROTEUS.direction} of the time.`,
    links: [{ label: "openreview", href: "https://openreview.net/forum?id=wZVHPYvc65" }],
    sources: `fm4ls workshop at icml 2026, co-authored with bryan cheng and four others. numbers from the openreview abstract. its benchmark holds ${PROTEUS.triples} protein, modification and drug triples.`,
    kind: { type: "paper" },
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
        href: "https://github.com/patriotsbreeze/Similarity-RBAC/blob/master/paper/rbac_hnsw_biodms2026.pdf",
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

  // tier 2, 2022 ---------------------------------------------------------
  {
    id: "force-network",
    tier: 2,
    year: 2022,
    name: "force network",
    label: "a hosting hub for game servers.",
    // the year heading already says 2022; no month is on record
    when: "",
    f: "#0b0d2a", // the logo tile and nav pill, sampled from round5 build/b5 force shots/full-d.png
    i: "#ffffff", // the hero title's white on the same capture; 19.00:1
    // OVERRIDES 6, numbers from facts.ts FORCE
    line: `co-founder + software lead since i was ${FORCE.age}. linux hosting for ${FORCE.servers} game servers and ${FORCE.users} users.`,
    // forcemc.co (the site's own forcemc link) isn't linked: it couldn't be
    // loaded from where this was built
    links: [{ label: "forcenetwork.cloud", href: "https://forcenetwork.cloud" }],
    sources: "captures of forcenetwork.cloud, dec 2026, cookie banner accepted. the scenery is minecraft.",
    kind: {
      type: "stepper",
      layout: "wide",
      // forcenetwork.cloud at 1440x900 and 390x844 (round5 build/b5 force
      // shoot.mjs); the phone crops are the 390 captures
      steps: [
        { label: "home", img: fcHome, crop: fcHomeC, alt: "force network’s home page: introducing v6, its name and its tagline over a minecraft night scene with an aurora" },
        { label: "designed for you", img: fcDesigned, crop: fcDesignedC, alt: "a lit minecraft build beside designed for you: secure nodes, unlimited bandwidth, fast support" },
      ],
    },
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

/** ping: typing "ping" on the page lights this item for a beat
 * (Index.tsx), the bot's own reply. */
export type Tier3 = { name: string; line: string; links?: Link[]; from?: string; ping?: true };

const icml = PUBLICATIONS.filter((p) => p.venue.includes("ICML"));
const jcb = PUBLICATIONS.find((p) => p.venue === "Journal of Cell Biology")!;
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
        // each poster's openreview page (resume.ts); proteus also has its row
        links: icml.map((p) => ({ label: p.short!, href: p.href! })),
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
    year: 2020,
    items: [
      // "Pong" keeps its capital: it is the bot's literal reply.
      {
        name: "easyanswer",
        line: "answers ping with Pong.",
        links: [repo("discord-easyanswer")],
        from: "easyanswer",
        ping: true,
      },
    ],
  },
];

// Every shortened line must still point at a real work.ts row.
for (const g of TIER3)
  for (const t of g.items)
    if (t.from && !ROWS.some((r) => r.name === t.from)) throw new Error(`TIER3 ${t.name}: no work.ts row "${t.from}"`);

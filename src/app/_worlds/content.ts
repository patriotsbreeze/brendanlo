import type { StaticImageData } from "next/image";
import { HOME, type Point } from "../_owner/site";
import harAsk from "../(exp)/exp/_img/healthar-ask-1024.webp";
import harAsk2 from "../(exp)/exp/_img/healthar-ask-2048.webp";
import harHands from "../(exp)/exp/_img/healthar-hands-1024.webp";
import harHands2 from "../(exp)/exp/_img/healthar-hands-2048.webp";
import harPush from "../(exp)/exp/_img/healthar-push-1024.webp";
import harPush2 from "../(exp)/exp/_img/healthar-push-2048.webp";
import pkDrill from "../(exp)/exp/_img/pickle-drill-card-1024.webp";
import pkDrill2 from "../(exp)/exp/_img/pickle-drill-card-2048.webp";
import pkFix from "../(exp)/exp/_img/pickle-shot-section-1024.webp";
import pkFix2 from "../(exp)/exp/_img/pickle-shot-section-2048.webp";
import pkMeasure from "../(exp)/exp/_img/pickle-processing-1024.webp";
import pkMeasure2 from "../(exp)/exp/_img/pickle-processing-2048.webp";
import pkTap from "../(exp)/exp/_img/pickle-tap-1024.webp";
import pkTap2 from "../(exp)/exp/_img/pickle-tap-2048.webp";
import rsClaim from "../(exp)/exp/_img/resource-04-claim.webp";
import rsDraft from "../(exp)/exp/_img/resource-03-draft.webp";
import rsMap from "../(exp)/exp/_img/resource-map.webp";
import rsStart from "../(exp)/exp/_img/resource-01-start.webp";
import vizAnswer from "../(exp)/exp/_img/vizweight-answer-1024.webp";
import vizAnswer2 from "../(exp)/exp/_img/vizweight-answer-2048.webp";
import vizConfirm from "../(exp)/exp/_img/vizweight-confirm-1024.webp";
import vizConfirm2 from "../(exp)/exp/_img/vizweight-confirm-2048.webp";
import vizScan from "../(exp)/exp/_img/vizweight-scan-1024.webp";
import vizScan2 from "../(exp)/exp/_img/vizweight-scan-2048.webp";
import vizWeigh from "../(exp)/exp/_img/vizweight-weigh-1024.webp";
import vizWeigh2 from "../(exp)/exp/_img/vizweight-weigh-2048.webp";
import blog from "../(exp)/exp/_img/blog-2020-top.webp";
import exitplan from "../(exp)/exp/_img/exitplan-register.webp";
import figDva from "../(exp)/exp/_img/fig-dva.webp";
import figMonops from "../(exp)/exp/_img/fig-monops.webp";
import figRbac from "../(exp)/exp/_img/fig-rbac.webp";
import force from "../(exp)/exp/_img/force-home.webp";
import zeta from "../(exp)/exp/_img/zeta-mid.webp";
import type { StoryId } from "./ids";

/* The words, links and pictures every 3D version from /exp3 on shows, once.
 * Server only: it carries every picture's address, so a client component or a
 * scene gets just what it needs as props. Facts are /exp's (exp/_data). */

export type Link = { label: string; href: string };
/** A screen of the real app. small is for a texture, img for reading. */
export type Shot = { img: StaticImageData; small: StaticImageData; alt: string; label: string };

export type Story = {
  id: StoryId;
  name: string;
  /** What it is, in one line. */
  line: string;
  /** Paragraphs, in order. */
  text: string[];
  links: Link[];
  video?: { href: string; embed: string; title: string };
  /** phone: tall screens. wide: a website's. Sidewalk has none: draw its app. */
  shape: "phone" | "wide" | "drawn";
  shots: Shot[];
  /** The app's own two colors: ground and ink on it (4.5:1 or better). */
  color: string;
  ink: string;
};

export const ME = {
  name: "Brendan Lo",
  intro:
    "I’m 18 and I study computer science and math at the University of Chicago. I’ve co-authored three workshop posters at ICML and a paper in the Journal of Cell Biology. I also went to Y Combinator Startup School 2026, made Eagle Scout, and came second at a New York hackathon.",
  links: [
    { label: "GitHub", href: "https://github.com/patriotsbreeze" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/brendan-lo-8b0b80247/" },
    { label: "brendanlo [at] uchicago [dot] edu", href: "mailto:brendanlo@uchicago.edu" },
  ] satisfies Link[],
};

const shot = (img: StaticImageData, small: StaticImageData, label: string, alt: string): Shot => ({ img, small, label, alt });

export const STORIES: Story[] = [
  {
    id: "vizweight",
    name: "VizWeight",
    line: "Counts what you ate by scanning and weighing it.",
    text: [
      "Calorie apps look at one photo and guess how much food is there. VizWeight scans the plate with the iPhone’s lidar and has you weigh it, before you eat and again after, so it counts only what you ate.",
      "In our own test of 34 meals it was off by 99 calories a meal on average. Cal AI was off by 198. I’m first author on the paper, which is in submission.",
    ],
    links: [
      { label: "App Store", href: "https://apps.apple.com/app/id6811005278" },
      { label: "Site", href: "https://patriotsbreeze.github.io/VizWeight/" },
      { label: "Code", href: "https://github.com/patriotsbreeze/VizWeight" },
    ],
    shape: "phone",
    shots: [
      shot(vizScan2, vizScan, "Scan", "VizWeight’s scan screen: its camera over a plate with an apple and a banana, blue dots on the fruit"),
      shot(vizConfirm2, vizConfirm, "Check", "The app asks if the foods are right: raw banana kept, raw red apple picked over the first guess, pear"),
      shot(vizWeigh2, vizWeigh, "Weigh", "The whole plate, food and all, weighed at 359 g"),
      shot(vizAnswer2, vizAnswer, "Answer", "The result: 116 calories eaten, with protein, carbs, fat and fiber"),
    ],
    color: "#f29900",
    ink: "#0f1e3d",
  },
  {
    id: "sidewalk",
    name: "Sidewalk",
    line: "Online stores for New York’s street vendors.",
    text: [
      "A lot of New York’s street vendors work without a license, and most of them aren’t on any app or map. With Sidewalk, a vendor takes a photo of their menu and gets a Shopify store from it. Customers find the cart on a map, read the menu, and order ahead to pick up.",
      "It also helps vendors get approved by the city: the application, tickets, and which streets are restricted.",
      "Four of us made it at the NYC hackathon (Shopify × Base44) and came second. I did the street-rules map, the sample vendors and the demo orders. It’s a prototype, so the vendors are made up and the Shopify side isn’t finished end to end.",
    ],
    links: [
      { label: "Demo video", href: "https://www.youtube.com/watch?v=Xn_rjapDa1g" },
      { label: "Code", href: "https://github.com/yogendrarau/Sidewalk" },
    ],
    video: {
      href: "https://www.youtube.com/watch?v=Xn_rjapDa1g",
      embed: "https://www.youtube-nocookie.com/embed/Xn_rjapDa1g?autoplay=1",
      title: "Sidewalk, the demo video",
    },
    shape: "drawn",
    shots: [],
    color: "#17241e",
    ink: "#e2ebe3",
  },
  {
    id: "healthar",
    name: "HealthAR",
    line: "Talks a bystander through CPR.",
    text: [
      "Somebody collapses and you’ve never done CPR. HealthAR watches and listens through your phone and tells you what to do, one step at a time.",
      "Gemini Live does the watching and listening. It doesn’t get to decide anything: a rule engine picks each step. Four of us built the app and I wrote the engine.",
      "It’s a simulation demo. It can’t call 911 and it isn’t clinically validated.",
    ],
    links: [
      { label: "Demo video", href: "https://www.youtube.com/watch?v=VWvoNlnVP4U" },
      { label: "Code", href: "https://github.com/patriotsbreeze/HealthAR" },
    ],
    video: {
      href: "https://www.youtube.com/watch?v=VWvoNlnVP4U",
      embed: "https://www.youtube-nocookie.com/embed/VWvoNlnVP4U?autoplay=1",
      title: "HealthAR, the demo video",
    },
    shape: "phone",
    shots: [
      shot(harAsk2, harAsk, "Ask", "The app’s first question over its camera view: tap their shoulders and shout. Are they responding?"),
      shot(harHands2, harHands, "Hands", "Where the hands go: a cyan ring on the center of the chest"),
      shot(harPush2, harPush, "Push", "Push hard and fast, in time with the beat"),
    ],
    color: "#3a3a3c",
    ink: "#ffffff",
  },
  {
    id: "pickle-ai",
    name: "Pickle AI",
    line: "Finds the one thing to fix in your pickleball swing.",
    text: [
      "You film a game from the side and tap yourself once. Pickle AI finds your swings, measures the ones it can see clearly, and tells you the one thing to fix, with a drill for it.",
      "It’s on the App Store and has 100+ users.",
    ],
    links: [
      { label: "App Store", href: "https://apps.apple.com/app/id6799509159" },
      { label: "pickle-ai.app", href: "https://pickle-ai.app" },
    ],
    shape: "phone",
    shots: [
      shot(pkTap2, pkTap, "Tap yourself", "The tap yourself screen: a court from the side, with dots on the player’s joints"),
      shot(pkMeasure2, pkMeasure, "Measure", "Measuring your swings, 16 swings found"),
      shot(pkFix2, pkFix, "The fix", "The one fix: lower your contact point"),
      shot(pkDrill2, pkDrill, "The drill", "A drill for it: low-to-high shadow drops"),
    ],
    color: "#2d6a4f",
    ink: "#ffffff",
  },
  {
    id: "resource",
    name: "ReSource",
    line: "A map of leftover parts, free to whoever wants them.",
    text: [
      "You photograph something you’d otherwise throw out: a dead hard drive, half a spool of filament. Gemini writes the listing, it goes on a map, and anyone at the University of Virginia can claim it.",
      "Made at HooHacks 2026.",
    ],
    links: [
      { label: "Demo video", href: "https://www.youtube.com/watch?v=wTmjsvxG6ok" },
      { label: "Live site", href: "https://hoohacksv2.vercel.app" },
      { label: "Devpost", href: "https://devpost.com/software/resource-i3nq1y" },
      { label: "Code", href: "https://github.com/patriotsbreeze/hoohacksv2" },
    ],
    video: {
      href: "https://www.youtube.com/watch?v=wTmjsvxG6ok",
      embed: "https://www.youtube-nocookie.com/embed/wTmjsvxG6ok?autoplay=1",
      title: "ReSource, the HooHacks demo video",
    },
    shape: "wide",
    shots: [
      shot(rsStart, rsStart, "Start", "The front page: ReSource, with an enter map and claim button"),
      shot(rsDraft, rsDraft, "Draft", "The listing Gemini drafts from a photo, ready to post to the map"),
      shot(rsMap, rsMap, "Map", "The map view: things nearby in a list beside a map of UVA with green pins"),
      shot(rsClaim, rsClaim, "Claim", "An open listing over the map, with a claim for free button"),
    ],
    color: "#96616b",
    ink: "#ffffff",
  },
  {
    id: "proteus",
    name: "PROTEUS",
    line: "Predicts how a tag on a protein changes a drug’s grip.",
    text: [
      "Cells tag proteins with small chemical groups after making them, and a tag can change how tightly a drug holds on. PROTEUS predicts the change in binding, and how sure it is, from the protein’s sequence, its 3D contacts, where the tag sits, and the drug’s own structure.",
      "Tested on proteins it hadn’t seen, it beat every baseline. On ten changes measured in a lab, it got the direction right all ten times. It’s a poster at the FM4LS workshop, ICML 2026, with five co-authors.",
    ],
    links: [{ label: "Read it on OpenReview", href: "https://openreview.net/forum?id=wZVHPYvc65" }],
    shape: "drawn",
    shots: [],
    color: "#4a3fb5",
    ink: "#ffffff",
  },
  {
    id: "trading",
    name: "Zetamath and Trader",
    line: "Two practice sites for trading interviews.",
    text: [
      "Zetamath is timed mental arithmetic, with 36 tricks for doing it faster. Trader has guides to 24 firms’ tests and timed copies to practice on.",
    ],
    links: [
      { label: "Zetamath", href: "/zetamath" },
      { label: "The tricks", href: "/zetamath/tricks" },
      { label: "Trader", href: "/trader" },
    ],
    shape: "wide",
    shots: [shot(zeta, zeta, "Zetamath", "A round of Zetamath, one problem on the screen")],
    color: "#b3202c",
    ink: "#ffffff",
  },
];

export type Small = {
  name: string;
  text: string;
  links: Link[];
  pic?: { src: string; w: number; h: number; alt: string };
};
const pic = (i: StaticImageData, alt: string) => ({ src: i.src, w: i.width, h: i.height, alt });

export const SMALLER: Small[] = [
  {
    name: "Web Dev Club",
    text: "I co-founded my high school’s web development club. It builds and looks after sites for nonprofits, local businesses and school groups, and its own site shows all of them.",
    links: [
      { label: "gnswebdev.club", href: "https://gnswebdev.club" },
      { label: "All its projects", href: "https://gnswebdev.club/projects" },
    ],
  },
  {
    name: "Force Network",
    text: "Linux hosting for game servers, with 800 users. I co-founded it at 14 and still run the software side.",
    links: [{ label: "forcenetwork.cloud", href: "https://forcenetwork.cloud" }],
    pic: pic(force, "Force Network’s home page"),
  },
  {
    name: "ExitPlan",
    text: "An agent that reads a bank’s vendor contracts and checks them against the EU’s DORA rules. A team project at the Dell × NVIDIA GB10 hackathon; I made the pitch deck.",
    links: [
      { label: "The deck", href: "https://exitplan-deck.vercel.app/#0" },
      { label: "Code", href: "https://github.com/ZHANGV25/gb10hack" },
    ],
    pic: pic(exitplan, "ExitPlan’s list of a made-up bank’s vendors"),
  },
  {
    name: "/experimental",
    text: "This site as a bed of 3D pins that rise and fall into pictures. Type “swag” on it.",
    links: [{ label: "Open it", href: "/experimental" }],
    pic: { src: "/exp/v/experimental.poster.webp", w: 960, h: 600, alt: "/experimental: this site as a bed of 3D pins" },
  },
  {
    name: "RBAC-HNSW",
    text: "Vector search that skips what you’re not allowed to see, by checking permissions before it computes a distance.",
    links: [
      { label: "Paper", href: "https://github.com/patriotsbreeze/Similarity-RBAC/blob/master/paper/rbac_hnsw_biodms2026.pdf" },
      { label: "Code", href: "https://github.com/patriotsbreeze/Similarity-RBAC" },
    ],
    pic: pic(figRbac, "From the paper: a search passing through points it may not return to reach ones it may"),
  },
  {
    name: "DVA-MCTS",
    text: "Tree search that asks its verifier again only when the score could have changed, so it asks far less often.",
    links: [
      { label: "Paper", href: "https://github.com/patriotsbreeze/Test-Time-Scaling/blob/main/paper/main.pdf" },
      { label: "Code", href: "https://github.com/patriotsbreeze/Test-Time-Scaling" },
    ],
    pic: pic(figDva, "From the paper: verifier calls against search budget"),
  },
  {
    name: "Monops-Eq",
    text: "A macroeconomics paper on employers’ power over wages, and what happens to it when trade networks split into blocs.",
    links: [{ label: "Code", href: "https://github.com/patriotsbreeze/Monops-Eq" }],
    pic: pic(figMonops, "From the paper: a trade network whole, then split into two blocs"),
  },
  {
    name: "Patriots Breeze’s Blog",
    text: "My first website, from 2020. One post: how to make your first Discord bot.",
    links: [{ label: "Code", href: "https://github.com/patriotsbreeze/blog" }],
    pic: pic(blog, "The top of the blog in 2020"),
  },
];

/** One line each. */
export const ALSO: Small[] = [
  {
    name: "Two more ICML 2026 posters",
    text: "One on scaling laws for biological forecasting, one on predicting when old viruses in our DNA switch back on.",
    links: [
      { label: "Scaling", href: "https://openreview.net/forum?id=1ZFyQRalEc" },
      { label: "ERVNet", href: "https://openreview.net/forum?id=kbn0sqjGFv" },
    ],
  },
  {
    name: "Kuhn & Liu Lab",
    text: "Co-author on its Journal of Cell Biology paper.",
    links: [{ label: "Paper", href: "https://doi.org/10.1083/jcb.202505134" }],
  },
  { name: "Long Lab", text: "RNA sequencing at Weill Cornell.", links: [] },
  { name: "SATsaurus", text: "A gamified SAT prep app. Co-founder and software lead.", links: [] },
  { name: "Kudos Connect", text: "A site and newsletter for students. I was its CTO.", links: [{ label: "mykudos.org", href: "https://www.mykudos.org" }] },
  {
    name: "FRC 2638",
    text: "Lead programmer and webmaster of my school’s robotics team, which made the world championship in 2025.",
    links: [{ label: "gnsrobotics.com", href: "https://www.gnsrobotics.com/" }],
  },
  {
    name: "Famous Rotisserie & Grill",
    text: "A paid site for a restaurant with four locations.",
    links: [{ label: "famousrotisserie.com", href: "https://www.famousrotisserie.com" }],
  },
  { name: "DisplayPilot", text: "A Mac menu bar app for managing displays.", links: [{ label: "Code", href: "https://github.com/patriotsbreeze/DisplayPilot" }] },
];

/** The home page's own takes, word for word. Never add one here. */
export const TAKES: { text: string; why: string[] }[] = (HOME.sections.find((s) => s.title === "my takes")?.points ?? []).map((p: Point) =>
  typeof p === "string" ? { text: p, why: [] } : { text: p.text, why: p.points },
);

/** Every version of the site. Plain <a>: each is its own root layout. */
export const VERSIONS = [
  { href: "/", label: "brendanlo.dev", what: "the plain one" },
  { href: "/experimental", label: "/experimental", what: "3D pins" },
  { href: "/exp", label: "/exp", what: "the apps, running" },
  { href: "/exp1", label: "/exp1", what: "from a plate to Manhattan" },
  { href: "/exp2", label: "/exp2", what: "everything on one board" },
  { href: "/exp3", label: "/exp3", what: "the block" },
  { href: "/exp4", label: "/exp4", what: "the TV wall" },
  { href: "/exp5", label: "/exp5", what: "the marble run" },
  { href: "/exp6", label: "/exp6", what: "the ribbon" },
  { href: "/exp7", label: "/exp7", what: "mini golf" },
];

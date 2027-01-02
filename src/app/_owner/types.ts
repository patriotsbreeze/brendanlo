/* The shapes of the private lists /opportunities shows, as
 * scripts/build-opportunities.mts writes them (normalized from what the
 * research agents found: .data/opportunities/BRIEF.md has the raw schemas). */

export type University = "uchicago" | "stanford" | "cmu" | "mit" | "columbia";
/** In the order the research tab ranks them. */
export const UNIVERSITIES: { id: University; name: string }[] = [
  { id: "uchicago", name: "UChicago" },
  { id: "stanford", name: "Stanford" },
  { id: "cmu", name: "CMU" },
  { id: "mit", name: "MIT" },
  { id: "columbia", name: "Columbia" },
];
export const FIELDS = ["ai", "ml", "cs", "math", "stats"] as const;

export type Professor = {
  id: string;
  /** The day it was first listed here. On every kind of row. */
  added?: string | null;
  name: string;
  university: University;
  department: string;
  title: string;
  fields: string[];
  areas: string[];
  summary: string;
  details: string;
  citations: number | null;
  hIndex: number | null;
  citationSource: string | null;
  lab: { name: string; url: string | null } | null;
  homepage: string | null;
  scholar: string | null;
  email: string | null;
  undergrads: string | null;
  sources: string[];
};

export type Qualified = "yes" | "maybe" | "no";
export type Pay = { min: number | null; max: number | null; unit: string | null; text: string | null };

/** What it pays, in the page's words if there are any. */
export function payText(pay: Pay | null, hourly: number | null): string | null {
  if (pay?.text) return pay.text;
  if (pay && (pay.min !== null || pay.max !== null)) {
    const n = (x: number) => `$${x.toLocaleString("en-US")}`;
    const range = pay.min !== null && pay.max !== null && pay.min !== pay.max ? `${n(pay.min)}–${n(pay.max)}` : n((pay.max ?? pay.min) as number);
    return pay.unit ? `${range}/${pay.unit}` : range;
  }
  return hourly !== null ? `$${Math.round(hourly)}/hr` : null;
}

export type Requirements = {
  resume: boolean | null;
  coverLetter: boolean | null;
  transcript: boolean | null;
  portfolio: boolean | null;
  oa: boolean | null;
  interview: string | null;
  other: string[];
};

export type Job = {
  id: string;
  added?: string | null;
  company: string;
  title: string;
  category: string;
  url: string | null;
  companyUrl: string | null;
  pay: Pay | null;
  /** Dollars an hour, from pay, for sorting. */
  hourly: number | null;
  locations: string[];
  remote: string;
  term: string | null;
  dates: string | null;
  deadline: string | null;
  deadlineText: string | null;
  gradYears: string | null;
  qualified: Qualified;
  qualifiedReason: string | null;
  requirements: Requirements;
  notes: string | null;
  status: string;
  posted: string | null;
  /** The day that was, for sorting: posted is often words, "~6 months before ...". */
  postedOn: string | null;
  batch: string | null;
  companyInfo: string | null;
  /** A draft, where one is asked for. */
  coverLetter?: string | null;
  /** What to confirm, add or attach before sending it. */
  letterChecks?: string[];
  sources: string[];
};

/** A research or internship program, a fellowship, or a NASA / national-lab
 * opportunity: a Job with a little more. */
export type Program = Job & {
  programType: string;
  host: string | null;
  housing: string | null;
  travel: string | null;
  citizenship: string | null;
  topics: string[];
};

export type HandshakeJob = Job & {
  handshakeId: string | null;
  documentsRequired: string[];
  description: string | null;
  /** The day Handshake says he applied, if he already has. */
  applied: string | null;
};

export type Startup = {
  id: string;
  added?: string | null;
  company: string;
  url: string | null;
  oneLiner: string;
  stage: string;
  batch: string | null;
  location: string | null;
  teamSize: string | null;
  route: string;
  applyUrl: string | null;
  contact: { name: string | null; role: string | null; email: string | null; linkedin: string | null; twitter: string | null };
  whyFit: string;
  buildIdea: { title: string; pitch: string; stack: string | null; proof: string | null };
  coldEmail: { subject: string; body: string };
  theme: string;
  sources: string[];
};

export type Event = {
  id: string;
  added?: string | null;
  name: string;
  kind: string;
  organizer: string | null;
  url: string | null;
  applyUrl: string | null;
  prestige: number | null;
  tier: string | null;
  prestigeReason: string | null;
  start: string | null;
  end: string | null;
  dates: string | null;
  deadline: string | null;
  deadlineText: string | null;
  location: string | null;
  format: string;
  travel: { reimbursed: string; text: string | null };
  prizes: string | null;
  eligibility: string | null;
  qualified: Qualified;
  qualifiedReason: string | null;
  requirements: {
    application: boolean | null;
    resume: boolean | null;
    essays: boolean | null;
    team: string | null;
    portfolio: boolean | null;
    github: boolean | null;
    other: string[];
  };
  status: string;
  notes: string | null;
  sources: string[];
};

/** Money, awards and programs at UChicago (or that its students can use): a
 * Program, plus how it works there and what to do with it. */
export type Money = Program & {
  kind: string;
  amount: string | null;
  amountMax: number | null;
  /** When it opens and closes each year. */
  cycle: string | null;
  effort: string | null;
  play: string | null;
  stacks: string | null;
  careerValue: string | null;
  firstYear: string | null;
};

export type Club = {
  id: string;
  added?: string | null;
  name: string;
  kind: string;
  url: string | null;
  blueprint: string | null;
  instagram: string | null;
  links: { name: string; url: string }[];
  what: string;
  whyYou: string;
  /** 1 to 10: how much it is worth the owner's time. */
  fit: number | null;
  entry: "open" | "application" | "tryout" | "invite" | "unknown";
  process: string | null;
  /** When it took people before, newest first. */
  timeline: { quarter: "fall" | "winter" | "spring" | "summer"; year: number | null; what: string; source: string | null }[];
  nextOpen: string | null;
  opensInWinter: "yes" | "no" | "maybe";
  accepts: string | null;
  firstYears: "yes" | "no" | "unknown";
  acceptance: string | null;
  commitment: string | null;
  dues: string | null;
  perks: string | null;
  howToGetIn: string | null;
  active: "active" | "quiet" | "unknown";
  lastSeen: string | null;
  contact: string | null;
  notes: string | null;
  sources: string[];
};

/** A list the owner or one of their agents made (_owner/edits.ts). */
export type MadeList = { slug: string; title: string; lede: string | null };

/** A row of one. */
export type ListItem = {
  id: string;
  added?: string | null;
  title: string;
  org: string | null;
  url: string | null;
  amount: string | null;
  deadline: string | null;
  deadlineText: string | null;
  status: string;
  tags: string[];
  summary: string;
  details: string | null;
  sources: string[];
};

/** The private files, by tab. */
export const DOCS = {
  uchicago: "uchicago.json",
  clubs: "clubs.json",
  professors: "professors.json",
  handshake: "handshake.json",
  internships: "internships.json",
  quant: "quant.json",
  yc: "yc.json",
  startups: "startups.json",
  events: "events.json",
  programs: "programs.json",
  nasa: "nasa.json",
} as const;

export type Tab = keyof typeof DOCS;
export const isTab = (tab: string): tab is Tab => Object.hasOwn(DOCS, tab);

/** What each tab is called, where it is, in the order the overview has them. */
export const TABS: { tab: Tab; name: string; href: string }[] = [
  { tab: "uchicago", name: "uchicago money", href: "/opportunities/uchicago" },
  { tab: "clubs", name: "clubs", href: "/opportunities/clubs" },
  { tab: "internships", name: "internships", href: "/opportunities/internships" },
  { tab: "handshake", name: "handshake", href: "/opportunities/handshake" },
  { tab: "quant", name: "quant", href: "/opportunities/quant" },
  { tab: "programs", name: "programs", href: "/opportunities/programs" },
  { tab: "events", name: "hackathons & comps", href: "/opportunities/events" },
  { tab: "yc", name: "yc jobs", href: "/opportunities/yc" },
  { tab: "startups", name: "startups", href: "/opportunities/startups" },
  { tab: "professors", name: "professors", href: "/opportunities/research" },
  { tab: "nasa", name: "NASA & labs", href: "/opportunities/research?view=nasa" },
];

// ----------------------------------------------------------------- helpers

/** Dollars an hour from a stated pay: a year is 2080 hours, a month 173, a week 40. */
export function hourlyOf(pay: Pay | null): number | null {
  if (!pay) return null;
  const v = pay.max ?? pay.min;
  if (v === null || !Number.isFinite(v) || v <= 0) return null;
  switch (pay.unit) {
    case "hour":
      return v;
    case "week":
      return v / 40;
    case "month":
      return v / 173;
    case "year":
      return v / 2080;
    default:
      return null;
  }
}

/** Kept, since making one is slow and sorting by deadline asks for thousands. */
const CHICAGO = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" });

/** Whole days from today (in Chicago) to an ISO date; negative once past. */
export function daysUntil(iso: string | null, today?: Date): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const here = today ? CHICAGO.format(today) : dayNow();
  const a = Date.parse(`${here}T00:00:00Z`);
  const b = Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(b) ? Math.round((b - a) / 86_400_000) : null;
}

let last = { minute: NaN, day: "" };

/** What day it is for deadlines. Worked out once a minute, as a list asks for every
 * row: the day there only ever changes on the minute. */
export function dayNow(): string {
  const now = Date.now();
  const minute = Math.floor(now / 60_000);
  if (minute !== last.minute) last = { minute, day: CHICAGO.format(now) };
  return last.day;
}

/** Which rows of a list are new: first listed this week, and after the rest of
 * it was. A list's first rows are all as old as each other, so none of those. */
export function newIn(rows: readonly { added?: string | null }[]): (t: { added?: string | null }) => boolean {
  const days = rows.flatMap((t) => (t.added ? [t.added] : []));
  const first = days.reduce((a, b) => (b < a ? b : a), days[0] ?? "");
  return (t) => !!t.added && t.added > first && (daysUntil(t.added) ?? -99) > -7;
}

/** Every tab has "interested": it is what a note saved on its own is marked. */
export const MARKS = {
  default: ["interested", "applying", "applied", "oa", "interview", "offer", "rejected", "skip"],
  handshake: ["interested", "approved", "applying", "applied", "oa", "interview", "offer", "rejected", "skip"],
  professors: ["interested", "emailed", "replied", "meeting", "joined", "skip"],
  startups: ["interested", "building", "emailed", "replied", "interview", "offer", "skip"],
  events: ["interested", "applied", "accepted", "going", "rejected", "skip"],
  uchicago: ["interested", "applying", "applied", "interview", "won", "rejected", "skip"],
  clubs: ["interested", "went", "applying", "applied", "interview", "joined", "rejected", "skip"],
} as const;

export const markOptions = (tab: string): readonly string[] =>
  (Object.hasOwn(MARKS, tab) ? (MARKS as Record<string, readonly string[]>)[tab] : MARKS.default);

/** Marks that mean it has been sent in, or won't be: nothing left to be due. */
export const DONE: ReadonlySet<string> = new Set(["skip", "applied", "oa", "interview", "offer", "rejected", "accepted", "going", "won", "joined"]);

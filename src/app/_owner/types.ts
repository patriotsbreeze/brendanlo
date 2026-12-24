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
export type Requirements = {
  resume: boolean | null;
  coverLetter: boolean | null;
  transcript: boolean | null;
  portfolio: boolean | null;
  oa: boolean | null;
  interview: string | null;
  other: string[];
};

/** What applying takes, read off the form itself. "unknown" is a form nobody
 * could open (a login, a CAPTCHA), not one that asks for nothing; "extras" is a transcript,
 * test scores or a cover letter, with nothing to write on the form. */
export const FORMS = ["resume", "extras", "short", "essay", "account", "unknown", "not-open", "closed"] as const;
/** Whether an online assessment follows: the firm says so, candidates say so,
 * there isn't one, or nobody could tell. */
export const OAS = ["yes", "reported", "no", "unknown"] as const;
export type ApplySteps = {
  form: (typeof FORMS)[number];
  /** Everything past the resume and the basic fields. */
  todo: string[];
  oa: { status: (typeof OAS)[number]; what: string | null; source: string | null };
  /** The day this was read. */
  checked: string | null;
};

export type Job = {
  id: string;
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
  apply?: ApplySteps;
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

/** The private files, by tab. */
export const DOCS = {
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
export function daysUntil(iso: string | null, today = new Date()): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const here = CHICAGO.format(today);
  const a = Date.parse(`${here}T00:00:00Z`);
  const b = Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(b) ? Math.round((b - a) / 86_400_000) : null;
}

/** Every tab has "interested": it is what a note saved on its own is marked. */
export const MARKS = {
  default: ["interested", "applying", "applied", "oa", "interview", "offer", "rejected", "skip"],
  handshake: ["interested", "approved", "applying", "applied", "oa", "interview", "offer", "rejected", "skip"],
  professors: ["interested", "emailed", "replied", "meeting", "joined", "skip"],
  startups: ["interested", "building", "emailed", "replied", "interview", "offer", "skip"],
  events: ["interested", "applied", "accepted", "going", "rejected", "skip"],
} as const;

export const markOptions = (tab: string): readonly string[] =>
  (MARKS as Record<string, readonly string[]>)[tab] ?? MARKS.default;

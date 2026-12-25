import {
  hourlyOf,
  type Club,
  type Event,
  type HandshakeJob,
  type Job,
  type ListItem,
  type Money,
  type Professor,
  type Program,
  type Startup,
} from "./types.ts";

/* Turns whatever a research agent wrote, in a file (scripts/build-opportunities.mts)
 * or over MCP (_owner/agent/tools.ts), into the shapes in types.ts. Every field is
 * checked and coerced, so a list an agent got slightly wrong still works; what
 * can't be read becomes null. A link is http(s) or nothing.
 *
 * Reading what has been read already changes nothing: edits.ts counts on that. */

export type R = Record<string, unknown>;

// ------------------------------------------------------------------ coercion

export const str = (v: unknown): string | null => {
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s && !/^(null|n\/a|none|unknown|tbd)$/i.test(s) ? s : null;
};
export const text = (v: unknown) => str(v) ?? "";
export const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const m = v.replace(/[,$\s]/g, "").match(/^-?\d+(\.\d+)?(k)?$/i);
    if (m) return Number.parseFloat(m[0]) * (m[2] ? 1000 : 1);
  }
  return null;
};
export const bool = (v: unknown): boolean | null => (typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : null);
export const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(str).filter((x): x is string => x !== null) : str(v) ? [str(v) as string] : [];
export const obj = (v: unknown): R => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as R) : {});
export const url = (v: unknown): string | null => {
  const s = str(v);
  if (!s) return null;
  const u = /^https?:\/\//i.test(s) ? s : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(s) ? `https://${s}` : null;
  try {
    return u ? new URL(u).toString() : null;
  } catch {
    return null;
  }
};
const urls = (v: unknown) => list(v).map(url).filter((x): x is string => x !== null);
const iso = (v: unknown): string | null => {
  const s = str(v);
  const day = /^\d{4}-\d{2}-\d{2}/.exec(s ?? "")?.[0];
  if (!day) return null;
  // Not the 31st of June, which would be neither due nor past.
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day ? day : null;
};
/** Handshake closes many roles just after midnight ("Apply by December 22, 2026 at
 * 12:59 AM", which is 11:59 PM in Chicago). The last day to apply is the one before,
 * unless that is the day given already. */
const lastDay = (day: string | null, words: string | null): string | null => {
  const named = /^apply by ([a-z]+ \d{1,2}, \d{4}) at 0?(?:12|[1-4]):\d\d\s*am\b/i.exec(words ?? "")?.[1];
  const d = new Date(`${named} 12:00 UTC`);
  if (!day || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== day) return day;
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};
const email = (v: unknown): string | null => {
  const s = str(v)?.replace(/^mailto:/i, "");
  // Only plain ones: "?" or "&" in one would add to the mail its link opens.
  return s && /^[a-z0-9._+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(s) ? s.toLowerCase() : null;
};
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => {
  const s = str(v)?.toLowerCase();
  return (options as readonly string[]).includes(s ?? "") ? (s as T) : fallback;
};
export const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);

// --------------------------------------------------------------------- types

export const STATUS = ["open", "closed", "not-yet-open", "unknown"] as const;

function requirements(v: unknown): Job["requirements"] {
  const r = obj(v);
  return {
    resume: bool(r.resume),
    coverLetter: bool(r.coverLetter),
    transcript: bool(r.transcript),
    portfolio: bool(r.portfolio),
    oa: bool(r.oa),
    interview: str(r.interview),
    other: list(r.other),
  };
}

/** The day something was posted. YC only says how long ago, which the notes keep
 * as "~about 2 months before 2026-12-21". */
function postedOn(posted: string | null): string | null {
  const day = iso(posted);
  if (day) return day;
  const m = /^~?\s*(?:about |over |almost )?(\d+) (day|week|month|year)s? before (\d{4}-\d\d-\d\d)/.exec(posted ?? "");
  if (!m) return null;
  const n = Number(m[1]);
  const d = new Date(`${m[3]}T00:00:00Z`);
  if (m[2] === "day" || m[2] === "week") d.setUTCDate(d.getUTCDate() - n * (m[2] === "week" ? 7 : 1));
  else d.setUTCMonth(d.getUTCMonth() - n * (m[2] === "year" ? 12 : 1));
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

export function job(v: unknown): Job | null {
  const r = obj(v);
  const company = str(r.company) ?? str(r.employer) ?? str(r.host);
  const title = str(r.title) ?? str(r.name);
  if (!company || !title) return null;
  const p = r.pay === null ? null : obj(r.pay);
  const pay = p ? { min: num(p.min), max: num(p.max), unit: str(p.unit), text: str(p.text) } : null;
  const remote = oneOf(r.remote, ["remote", "hybrid", "onsite", "unknown"], "unknown");
  return {
    id: str(r.id) ?? slug(`${company}-${title}`),
    company,
    title,
    category: str(r.category)?.toLowerCase() ?? "other",
    url: url(r.url) ?? url(r.applyUrl),
    companyUrl: url(r.companyUrl),
    pay: pay && (pay.min !== null || pay.max !== null || pay.text) ? pay : null,
    hourly: hourlyOf(pay),
    locations: list(r.locations).slice(0, 20),
    remote,
    term: str(r.term),
    dates: str(r.dates),
    deadline: lastDay(iso(r.deadline), str(r.deadlineText)),
    deadlineText: str(r.deadlineText),
    gradYears: str(r.gradYears),
    qualified: oneOf(r.qualified, ["yes", "maybe", "no"], "maybe"),
    qualifiedReason: str(r.qualifiedReason),
    requirements: requirements(r.requirements),
    notes: str(r.notes),
    status: oneOf(r.status, STATUS, "unknown"),
    posted: str(r.posted),
    postedOn: postedOn(str(r.posted)),
    batch: str(r.batch),
    companyInfo: str(r.companyInfo),
    coverLetter: str(r.coverLetter),
    sources: urls(r.sources),
  };
}

export function program(v: unknown, fallbackType: string): Program | null {
  const j = job(v);
  if (!j) return null;
  const r = obj(v);
  return {
    ...j,
    programType: str(r.programType)?.toLowerCase() ?? fallbackType,
    host: str(r.host),
    housing: str(r.housing),
    travel: typeof r.travel === "string" ? str(r.travel) : str(obj(r.travel).text),
    citizenship: str(r.citizenship),
    topics: list(r.topics).slice(0, 12),
  };
}

export function handshake(v: unknown): HandshakeJob | null {
  const j = job(v);
  if (!j) return null;
  const r = obj(v);
  const docs = list(r.documentsRequired);
  const requirements = { ...j.requirements };
  if (docs.some((d) => /cover/i.test(d))) requirements.coverLetter = true;
  if (docs.some((d) => /transcript/i.test(d))) requirements.transcript = true;
  if (docs.some((d) => /resume/i.test(d))) requirements.resume = true;
  // Handshake says "Applied on December 17, 2026" on a posting he has applied to.
  const on = /applied on ([a-z]+ \d{1,2}, \d{4})/i.exec(str(r.notes) ?? "")?.[1];
  const day = on ? new Date(`${on} UTC`) : null;
  return {
    ...j,
    // "status" is the draft's here; the posting's own is beside it.
    status: oneOf(r.postingStatus ?? r.status, STATUS, "unknown"),
    requirements,
    applied: day && !Number.isNaN(day.getTime()) ? day.toISOString().slice(0, 10) : null,
    handshakeId: str(r.handshakeId),
    documentsRequired: docs,
    description: str(r.description),
  };
}

const UNIS = ["uchicago", "stanford", "cmu", "mit", "columbia"] as const;
const FIELDS = ["ai", "ml", "cs", "math", "stats"];

export function professor(v: unknown): Professor | null {
  const r = obj(v);
  const name = str(r.name);
  const uni = str(r.university)?.toLowerCase().replace(/[^a-z]/g, "");
  const university = UNIS.find((u) => u === uni || (u === "uchicago" && /chicago|ttic/.test(uni ?? "")) || (u === "cmu" && /carnegie/.test(uni ?? "")));
  if (!name || !university) return null;
  const lab = obj(r.lab);
  const scholar = url(r.scholar);
  const citations = num(r.citations);
  return {
    id: str(r.id) ?? slug(`${university}-${name}`),
    name,
    university,
    department: text(r.department),
    title: text(r.title),
    fields: list(r.fields)
      .map((f) => f.toLowerCase())
      .filter((f) => FIELDS.includes(f)),
    areas: list(r.areas).slice(0, 14),
    summary: text(r.summary),
    details: text(r.details),
    citations: citations !== null && citations >= 0 ? Math.round(citations) : null,
    hIndex: num(r.hIndex),
    citationSource: citations === null ? null : str(r.citationSource),
    lab: str(lab.name) || url(lab.url) ? { name: str(lab.name) ?? "lab", url: url(lab.url) } : null,
    homepage: url(r.homepage),
    // Only a real profile: a search link is no better than the button the page makes.
    scholar: scholar && /scholar\.google\.[a-z.]+\/citations\?.*user=/.test(scholar) ? scholar : null,
    email: email(r.email),
    undergrads: str(r.undergrads),
    sources: urls(r.sources),
  };
}

/** "Series A+ (Wikipedia: ...)" is series-a; what it doesn't know is unknown. */
function stage(v: unknown): string {
  const s = str(v)?.toLowerCase().replace(/\s+/g, "-") ?? "";
  return /^(pre-seed|seed|series-[abc]|early)/.exec(s)?.[0] ?? (/^(growth|late-stage)/.test(s) ? "growth" : "unknown");
}

/** A YC batch, "W25" or "Spring 2025". Some notes put other awards here. */
function batch(v: unknown): string | null {
  const s = str(v)?.replace(/^yc\s*/i, "") ?? "";
  return /\b[WSFPX]\d{2}\b|\b(winter|spring|summer|fall) 20\d\d\b/i.test(s) ? s : null;
}

export function startup(v: unknown, theme: string): Startup | null {
  const r = obj(v);
  const company = str(r.company);
  if (!company) return null;
  const c = obj(r.contact);
  const b = obj(r.buildIdea);
  const e = obj(r.coldEmail);
  if (!str(e.body)) return null;
  return {
    id: str(r.id) ?? slug(company),
    company,
    url: url(r.url),
    oneLiner: text(r.oneLiner),
    stage: stage(r.stage),
    batch: batch(r.batch),
    location: str(r.location),
    teamSize: str(r.teamSize),
    route: oneOf(r.route, ["apply", "cold-email", "both"], "cold-email"),
    applyUrl: url(r.applyUrl),
    contact: { name: str(c.name), role: str(c.role), email: email(c.email), linkedin: url(c.linkedin), twitter: url(c.twitter) },
    whyFit: text(r.whyFit),
    buildIdea: { title: text(b.title) || "build idea", pitch: text(b.pitch), stack: str(b.stack), proof: str(b.proof) },
    coldEmail: { subject: text(e.subject), body: text(e.body) },
    theme,
    sources: urls(r.sources),
  };
}

export function event(v: unknown): Event | null {
  const r = obj(v);
  const name = str(r.name);
  if (!name) return null;
  const t = obj(r.travel);
  const q = obj(r.requirements);
  const prestige = num(r.prestige);
  const p = prestige === null ? null : Math.max(1, Math.min(10, Math.round(prestige)));
  return {
    id: str(r.id) ?? slug(name),
    name,
    kind: oneOf(r.kind, ["hackathon", "trading-competition", "datathon"], "hackathon"),
    organizer: str(r.organizer),
    url: url(r.url),
    applyUrl: url(r.applyUrl),
    prestige: p,
    tier: str(r.tier)?.toUpperCase() ?? (p === null ? null : p >= 9 ? "S" : p >= 7 ? "A" : p >= 5 ? "B" : "C"),
    prestigeReason: str(r.prestigeReason),
    start: iso(r.start),
    end: iso(r.end),
    dates: str(r.dates),
    deadline: iso(r.deadline),
    deadlineText: str(r.deadlineText),
    location: str(r.location),
    format: oneOf(r.format, ["in-person", "virtual", "hybrid"], "in-person"),
    travel: { reimbursed: oneOf(t.reimbursed, ["yes", "partial", "no", "unknown"], "unknown"), text: str(t.text) },
    prizes: str(r.prizes),
    eligibility: str(r.eligibility),
    qualified: oneOf(r.qualified, ["yes", "maybe", "no"], "maybe"),
    qualifiedReason: str(r.qualifiedReason),
    requirements: {
      application: bool(q.application),
      resume: bool(q.resume),
      essays: bool(q.essays),
      team: str(q.team),
      portfolio: bool(q.portfolio),
      github: bool(q.github),
      other: list(q.other),
    },
    status: oneOf(r.status, STATUS, "unknown"),
    notes: str(r.notes),
    sources: urls(r.sources),
  };
}

/** UChicago money: a Program, and how to use it. */
export function money(v: unknown): Money | null {
  const p = program(v, "other");
  if (!p) return null;
  const r = obj(v);
  return {
    ...p,
    kind: str(r.kind)?.toLowerCase() ?? "other",
    amount: str(r.amount) ?? p.pay?.text ?? null,
    amountMax: num(r.amountMax),
    cycle: str(r.cycle),
    effort: str(r.effort),
    play: str(r.play),
    stacks: str(r.stacks),
    careerValue: str(r.careerValue),
    firstYear: str(r.firstYear),
  };
}

export const QUARTERS = ["fall", "winter", "spring", "summer"] as const;

export function club(v: unknown): Club | null {
  const r = obj(v);
  const name = str(r.name);
  if (!name) return null;
  const fit = num(r.fit);
  return {
    id: str(r.id) ?? slug(name),
    name,
    kind: str(r.kind)?.toLowerCase() ?? "other",
    url: url(r.url),
    blueprint: url(r.blueprint),
    instagram: url(r.instagram),
    links: (Array.isArray(r.links) ? r.links : []).flatMap((l) => {
      const to = url(obj(l).url);
      return to ? [{ name: str(obj(l).name) ?? "link", url: to }] : [];
    }),
    what: text(r.what),
    whyYou: text(r.whyYou),
    fit: fit === null ? null : Math.max(1, Math.min(10, Math.round(fit))),
    entry: oneOf(r.entry, ["open", "application", "tryout", "invite", "unknown"], "unknown"),
    process: str(r.process),
    timeline: (Array.isArray(r.timeline) ? r.timeline : [])
      .flatMap((x) => {
        const t = obj(x);
        const what = str(t.what);
        const quarter = QUARTERS.find((q) => q === str(t.quarter)?.toLowerCase());
        return what && quarter ? [{ quarter, year: num(t.year), what, source: url(t.source) }] : [];
      })
      .sort((a, b) => (b.year ?? 0) - (a.year ?? 0)),
    nextOpen: str(r.nextOpen),
    opensInWinter: oneOf(r.opensInWinter, ["yes", "no", "maybe"], "maybe"),
    accepts: str(r.accepts),
    firstYears: oneOf(r.firstYears, ["yes", "no", "unknown"], "unknown"),
    acceptance: str(r.acceptance),
    commitment: str(r.commitment),
    dues: str(r.dues),
    perks: str(r.perks),
    howToGetIn: Array.isArray(r.howToGetIn) ? list(r.howToGetIn).join(" ") || null : str(r.howToGetIn),
    active: oneOf(r.active, ["active", "quiet", "unknown"], "unknown"),
    lastSeen: str(r.lastSeen),
    contact: email(r.contact),
    notes: str(r.notes),
    sources: urls(r.sources),
  };
}

/** A row of a list the owner or an agent made up themselves. */
export function listItem(v: unknown): ListItem | null {
  const r = obj(v);
  const title = str(r.title) ?? str(r.name);
  if (!title) return null;
  return {
    id: str(r.id) ?? slug([str(r.org), title].filter(Boolean).join(" ")),
    title,
    org: str(r.org) ?? str(r.company),
    url: url(r.url),
    amount: str(r.amount),
    deadline: iso(r.deadline),
    deadlineText: str(r.deadlineText),
    status: oneOf(r.status, STATUS, "unknown"),
    tags: list(r.tags).slice(0, 12),
    summary: text(r.summary),
    details: str(r.details),
    sources: urls(r.sources),
  };
}

/* Builds the private lists /opportunities shows from what the research agents
 * wrote:
 *   node scripts/build-opportunities.mts
 * reads  .data/opportunities/raw/<tab>/*.json   (schemas: .data/opportunities/BRIEF.md)
 * writes .data/opportunities/dist/<tab>.json    (shapes: src/app/_owner/types.ts)
 * and copies the resume and transcript beside them. Nothing here is in the repo:
 * .data/ is gitignored, and scripts/upload-opportunities.mts puts dist/ in the
 * database. Every field is checked and coerced, so a list an agent got slightly
 * wrong still builds; what can't be read becomes null.
 *
 * Marks are kept by id, so an id that has been published has to stay: the build
 * takes the ones already in dist/ as published. Don't delete dist/ between builds.
 * .data/opportunities/aliases.json, if there is one, says which ids are the same
 * thing under another title: {"<duplicate id>": "<id to keep>"}.
 *
 * .data/opportunities/apply.json, if there is one, says what applying to a job
 * takes, by published id: {"<id>": {"form", "todo", "oa", "checked"}} (ApplySteps
 * in types.ts), and optionally "deadline" and "deadlineText" for a job whose own
 * notes have none. */

import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { FORMS, hourlyOf, OAS, type ApplySteps, type Event, type HandshakeJob, type Job, type Professor, type Program, type Startup } from "../src/app/_owner/types.ts";
import { toYou } from "./you.ts";

const ROOT = path.join(process.cwd(), ".data", "opportunities");
const RAW = path.join(ROOT, "raw");
const DIST = path.join(ROOT, "dist");

type R = Record<string, unknown>;

// ------------------------------------------------------------------ coercion

const str = (v: unknown): string | null => {
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s && !/^(null|n\/a|none|unknown|tbd)$/i.test(s) ? s : null;
};
const text = (v: unknown) => str(v) ?? "";
const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const m = v.replace(/[,$\s]/g, "").match(/^-?\d+(\.\d+)?(k)?$/i);
    if (m) return Number.parseFloat(m[0]) * (m[2] ? 1000 : 1);
  }
  return null;
};
const bool = (v: unknown): boolean | null => (typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : null);
const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(str).filter((x): x is string => x !== null) : str(v) ? [str(v) as string] : [];
const obj = (v: unknown): R => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as R) : {});
const url = (v: unknown): string | null => {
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
  return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
};
/** Handshake closes many roles just after midnight ("Apply by December 22, 2026 at
 * 12:59 AM", which is 11:59 PM in Chicago). The last day to apply is the one before. */
const lastDay = (day: string | null, words: string | null): string | null => {
  const early = /^apply by .* at 0?(12|[1-4]):\d\d\s*am\b/i.test(words ?? "");
  if (!day || !early) return day;
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};
const email = (v: unknown): string | null => {
  const s = str(v)?.replace(/^mailto:/i, "");
  return s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s.toLowerCase() : null;
};
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => {
  const s = str(v)?.toLowerCase();
  return (options as readonly string[]).includes(s ?? "") ? (s as T) : fallback;
};
const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);

// --------------------------------------------------------------------- types

const STATUS = ["open", "closed", "not-yet-open", "unknown"] as const;

function requirements(v: unknown): Job["requirements"] {
  const r = obj(v);
  return {
    resume: bool(r.resume),
    coverLetter: bool(r.coverLetter),
    transcript: bool(r.transcript),
    portfolio: bool(r.portfolio),
    oa: bool(r.oa),
    interview: str(r.interview),
    other: list(r.other).map((x) => toYou(x)),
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

function job(v: unknown): Job | null {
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
    deadlineText: toYou(str(r.deadlineText)),
    gradYears: str(r.gradYears),
    qualified: oneOf(r.qualified, ["yes", "maybe", "no"], "maybe"),
    qualifiedReason: toYou(str(r.qualifiedReason)),
    requirements: requirements(r.requirements),
    notes: toYou(str(r.notes)),
    status: oneOf(r.status, STATUS, "unknown"),
    posted: str(r.posted),
    postedOn: postedOn(str(r.posted)),
    batch: str(r.batch),
    companyInfo: str(r.companyInfo),
    coverLetter: str(r.coverLetter),
    sources: urls(r.sources),
  };
}

function program(v: unknown, fallbackType: string): Program | null {
  const j = job(v);
  if (!j) return null;
  const r = obj(v);
  return {
    ...j,
    programType: str(r.programType)?.toLowerCase() ?? fallbackType,
    host: str(r.host),
    housing: toYou(str(r.housing)),
    travel: typeof r.travel === "string" ? str(r.travel) : str(obj(r.travel).text),
    citizenship: str(r.citizenship),
    topics: list(r.topics).slice(0, 12),
  };
}

function handshake(v: unknown): HandshakeJob | null {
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

function professor(v: unknown): Professor | null {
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

function startup(v: unknown, theme: string): Startup | null {
  const r = obj(v);
  const company = str(r.company);
  if (!company) return null;
  const c = obj(r.contact);
  const b = obj(r.buildIdea);
  const e = obj(r.coldEmail);
  if (!str(e.body)) return null;
  const others = (str(c.name) ?? "").match(/[A-Z][\p{L}'-]{2,}/gu) ?? [];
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
    whyFit: toYou(text(r.whyFit), others),
    buildIdea: { title: toYou(text(b.title), others) || "build idea", pitch: toYou(text(b.pitch), others), stack: str(b.stack), proof: toYou(str(b.proof), others) },
    coldEmail: { subject: text(e.subject), body: text(e.body) },
    theme,
    sources: urls(r.sources),
  };
}

function event(v: unknown): Event | null {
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
    prestigeReason: toYou(str(r.prestigeReason)),
    start: iso(r.start),
    end: iso(r.end),
    dates: str(r.dates),
    deadline: iso(r.deadline),
    deadlineText: toYou(str(r.deadlineText)),
    location: str(r.location),
    format: oneOf(r.format, ["in-person", "virtual", "hybrid"], "in-person"),
    travel: { reimbursed: oneOf(t.reimbursed, ["yes", "partial", "no", "unknown"], "unknown"), text: toYou(str(t.text)) },
    prizes: str(r.prizes),
    eligibility: str(r.eligibility),
    qualified: oneOf(r.qualified, ["yes", "maybe", "no"], "maybe"),
    qualifiedReason: toYou(str(r.qualifiedReason)),
    requirements: {
      application: bool(q.application),
      resume: bool(q.resume),
      essays: bool(q.essays),
      team: str(q.team),
      portfolio: bool(q.portfolio),
      github: bool(q.github),
      other: list(q.other).map((x) => toYou(x)),
    },
    status: oneOf(r.status, STATUS, "unknown"),
    notes: toYou(str(r.notes)),
    sources: urls(r.sources),
  };
}

// ----------------------------------------------------------------- reading

async function files(tab: string): Promise<string[]> {
  try {
    return (await readdir(path.join(RAW, tab))).filter((f) => f.endsWith(".json")).sort().map((f) => path.join(RAW, tab, f));
  } catch {
    return [];
  }
}

async function rows(file: string): Promise<unknown[]> {
  try {
    const v: unknown = JSON.parse(await readFile(file, "utf8"));
    if (Array.isArray(v)) return v;
    // Some agents wrap the list.
    const inner = Object.values(obj(v)).find(Array.isArray);
    return Array.isArray(inner) ? inner : [];
  } catch (e) {
    console.warn(`skipped ${path.relative(ROOT, file)}: ${(e as Error).message}`);
    return [];
  }
}

/** A JSON file, or null if there isn't one. A broken one stops the build. */
async function json(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

// -------------------------------------------------------------- duplicates

/** How much a record says, to start from the fuller of two duplicates. */
const weight = (v: unknown) => JSON.stringify(v).replace(/null|""|\[\]|false/g, "").length;

const blank = (v: unknown) =>
  v === null || v === undefined || v === "" || v === "unknown" || (Array.isArray(v) && v.length === 0);

/** Fields that only mean something beside another, and so come from the same
 * record as it: one source's deadline next to another's "not announced" is wrong. */
const WITH: Record<string, string[]> = {
  deadline: ["deadlineText"],
  start: ["end", "dates"],
  pay: ["hourly"],
  posted: ["postedOn"],
  qualified: ["qualifiedReason"],
  prestige: ["tier", "prestigeReason"],
  citations: ["hIndex", "citationSource"],
};
const LEAD = new Map(Object.entries(WITH).flatMap(([lead, rest]) => rest.map((f) => [f, lead] as const)));

/** One record from several about the same thing: the fullest, with what it
 * doesn't say filled in from the others. */
function merge<T extends { id: string }>(group: T[], id: string): T {
  const [fullest, ...others] = [...group].sort((a, b) => weight(b) - weight(a));
  const out: R = { ...fullest, id };
  for (const other of others as R[]) {
    for (const [lead, rest] of Object.entries(WITH)) {
      if (!blank(out[lead]) || blank(other[lead])) continue;
      for (const f of [lead, ...rest]) if (f in other) out[f] = other[f];
    }
    for (const f of Object.keys(other)) {
      const lead = LEAD.get(f);
      if (lead && JSON.stringify(out[lead]) !== JSON.stringify(other[lead])) continue;
      if (blank(out[f])) out[f] = other[f];
    }
  }
  // Sources that differ on whether you can apply: the more careful one.
  const care = ["no", "maybe", "yes"];
  const strictest = (group as R[]).filter((g) => care.includes(g.qualified as string)).sort((a, b) => care.indexOf(a.qualified as string) - care.indexOf(b.qualified as string))[0];
  if (strictest && strictest.qualified !== out.qualified) Object.assign(out, { qualified: strictest.qualified, qualifiedReason: strictest.qualifiedReason });
  return out as T;
}

/** One per id, and one per key: (org, title) once lowercased, say. The id is the
 * one aliases.json keeps, else one already published, else the first seen. */
function dedupe<T extends { id: string }>(items: T[], key: (t: T) => string, published: Set<string>, aliases: Map<string, string>): T[] {
  // Another tab's alias is no reason to rename anything in this one.
  const here = new Set([...published, ...items.map((t) => t.id)]);
  const kept = new Set<string>();
  const groups = new Set<T[]>();
  const byId = new Map<string, T[]>();
  const byKey = new Map<string, T[]>();
  for (const item of items) {
    const to = aliases.get(item.id);
    const t = to && here.has(to) ? { ...item, id: to } : item;
    if (t !== item) kept.add(t.id);
    const a = byId.get(t.id);
    const b = byKey.get(key(t));
    const group = a ?? b ?? [];
    group.push(t);
    if (a && b && a !== b) {
      // The same id as one and the same title as another: all three are one.
      group.push(...b);
      groups.delete(b);
    }
    groups.add(group);
    for (const g of group) {
      byId.set(g.id, group);
      byKey.set(key(g), group);
    }
  }
  return [...groups].map((group) => {
    const ids = group.map((t) => t.id);
    return merge(group, ids.find((id) => kept.has(id)) ?? ids.find((id) => published.has(id)) ?? ids[0]);
  });
}

const jobKey = (j: Job) => `${j.company}|${j.title}`.toLowerCase().replace(/[^a-z0-9|]/g, "");

async function jobsOf(tab: string, skip: (f: string) => boolean = () => false): Promise<Job[]> {
  const out: Job[] = [];
  for (const f of await files(tab)) if (!skip(f)) for (const r of await rows(f)) out.push(...[job(r)].filter((x) => x !== null));
  return out;
}

const LETTERS = /letters-[^/]*$/;

type Letter = { body: string | null; checks: string[] };

/** Every cover letter written and what to check before sending it, by the id it
 * is for: letters/*.json, and letters-*.json among the Handshake notes. */
async function lettersById(): Promise<Map<string, Letter>> {
  const letters = new Map<string, Letter>();
  for (const f of [...(await files("letters")), ...(await files("handshake")).filter((f) => LETTERS.test(f))]) {
    for (const r of await rows(f)) {
      const o = obj(r);
      const id = str(o.id);
      if (!id) continue;
      const known = letters.get(id) ?? { body: null, checks: [] };
      letters.set(id, { body: str(o.coverLetter) ?? known.body, checks: [...known.checks, ...list(o.checks).map((x) => toYou(x))] });
    }
  }
  return letters;
}

type Applying = { apply: ApplySteps; deadline: string | null; deadlineText: string | null };

/** apply.json: what applying takes, by published id. */
async function applyingById(): Promise<Map<string, Applying>> {
  const out = new Map<string, Applying>();
  for (const [id, v] of Object.entries(obj(await json(path.join(ROOT, "apply.json"))))) {
    const o = obj(v);
    const oa = obj(o.oa);
    out.set(id, {
      apply: {
        form: FORMS.find((f) => f === o.form) ?? "unknown",
        todo: list(o.todo),
        oa: { status: OAS.find((x) => x === oa.status) ?? "unknown", what: str(oa.what), source: str(oa.source) },
        checked: iso(o.checked),
      },
      deadline: iso(o.deadline),
      deadlineText: str(o.deadlineText),
    });
  }
  return out;
}

async function main() {
  await mkdir(DIST, { recursive: true });
  const written: Record<string, number> = {};
  const aliases = new Map(
    Object.entries(obj(await json(path.join(ROOT, "aliases.json")))).flatMap(([from, to]) => (str(to) ? [[from, str(to) as string]] : [])),
  );
  const write = async <T extends { id: string }>(name: string, items: T[], key: (t: T) => string, finish: (t: T) => T = (t) => t) => {
    const file = path.join(DIST, name);
    const before = await json(file);
    const published = new Set((Array.isArray(before) ? before : []).map((t) => text(obj(t).id)));
    const out = dedupe(items, key, published, aliases).map(finish);
    await writeFile(file, JSON.stringify(out));
    written[name] = out.length;

    const ids = new Set(out.map((t) => t.id));
    const gone = [...published].filter((id) => !ids.has(id));
    if (gone.length > 0) console.warn(`${name}: published before and gone now (a mark on one has to be moved by hand): ${gone.join(", ")}`);
    const sharing = new Map<string, string[]>();
    for (const t of out) {
      // An NSF program is often filed under its own site once and its listing
      // the next time, so that listing counts wherever it is cited.
      const nsf = JSON.stringify(t).match(/etap\.nsf\.gov\/award\/\d+\/opportunity\/\d+/g) ?? [];
      for (const u of new Set([str((t as R).url), ...nsf])) {
        if (u) sharing.set(u, [...(sharing.get(u) ?? []), t.id]);
      }
    }
    // More than a few on one URL is a page that lists them all.
    for (const [u, same] of sharing) {
      if (same.length > 1 && same.length <= 4) console.warn(`${name}: one posting, or an alias to add? ${same.join(", ")} (${u})`);
    }
  };

  const letters = await lettersById();
  const applying = await applyingById();
  const unused = new Set(applying.keys());
  const steps = <T extends Job>(t: T): T => {
    const a = applying.get(t.id);
    if (!a) return t;
    unused.delete(t.id);
    const later = !t.deadline && a.deadline ? { deadline: a.deadline, deadlineText: a.deadlineText ?? t.deadlineText } : {};
    return { ...t, ...later, apply: a.apply };
  };
  const writeJobs = <T extends Job>(name: string, items: T[], key: (t: T) => string) =>
    write(name, items.map((t) => ({ ...t, coverLetter: letters.get(t.id)?.body ?? t.coverLetter, letterChecks: letters.get(t.id)?.checks ?? [] })), key, steps);

  // Professors: every enriched record, then anyone a roster has and enrichment
  // missed. "current": false is someone who has left, retired or only teaches:
  // they go, and so does the roster's row for them.
  const profKey = (p: Professor) => `${p.university}|${p.name.toLowerCase().replace(/[^a-z]/g, "")}`;
  const profs: Professor[] = [];
  const rostered: Professor[] = [];
  const left = new Set<string>();
  for (const f of await files("professors")) {
    const target = f.endsWith(".roster.json") ? rostered : profs;
    for (const r of await rows(f)) {
      const p = professor(r);
      if (!p) continue;
      if (bool(obj(r).current) === false) left.add(p.id).add(profKey(p));
      else target.push(p);
    }
  }
  await write("professors.json", [...profs, ...rostered.filter((p) => !left.has(p.id) && !left.has(profKey(p)))], profKey);

  // Research programs found by the internships sweep belong with the programs.
  const isProgramsFile = (f: string) => /research-programs\.json$/.test(f);
  await writeJobs("internships.json", await jobsOf("internships", isProgramsFile), jobKey);
  await writeJobs("quant.json", await jobsOf("quant"), jobKey);
  await writeJobs("yc.json", await jobsOf("yc"), jobKey);

  const programs: Program[] = [];
  for (const f of [...(await files("programs")), ...(await files("internships")).filter(isProgramsFile)]) {
    for (const r of await rows(f)) {
      const p = program(r, /reu/.test(f) ? "reu" : /fellowship|early/.test(f) ? "early-internship" : "research-program");
      if (p) programs.push(p);
    }
  }
  await writeJobs("programs.json", programs, jobKey);

  const nasa: Program[] = [];
  for (const f of await files("nasa")) for (const r of await rows(f)) {
    const p = program(r, /national-labs/.test(f) ? "national-lab" : "nasa");
    if (p) nasa.push(p);
  }
  await writeJobs("nasa.json", nasa, jobKey);

  // Handshake: collected roles.
  const hs: HandshakeJob[] = [];
  for (const f of await files("handshake")) {
    if (LETTERS.test(f)) continue;
    for (const r of await rows(f)) hs.push(...[handshake(r)].filter((x) => x !== null));
  }
  await writeJobs("handshake.json", hs, (h) => h.handshakeId ?? jobKey(h));

  const startups: Startup[] = [];
  for (const f of await files("startups")) {
    const theme = path.basename(f, ".json");
    for (const r of await rows(f)) {
      const s = startup(r, theme);
      if (s) startups.push(s);
    }
  }
  await write("startups.json", startups, (s) => s.company.toLowerCase().replace(/[^a-z0-9]/g, ""));

  const events: Event[] = [];
  for (const f of await files("events")) for (const r of await rows(f)) {
    const e = event(r);
    if (e) events.push(e);
  }
  await write("events.json", events, (e) => e.name.toLowerCase().replace(/[^a-z0-9]/g, ""));

  for (const pdf of ["resume.pdf", "transcript.pdf"]) {
    try {
      await copyFile(path.join(ROOT, pdf), path.join(DIST, pdf));
      written[pdf] = 1;
    } catch {
      console.warn(`no ${pdf} in .data/opportunities`);
    }
  }
  if (unused.size > 0) console.warn(`apply.json: no job has these ids: ${[...unused].join(", ")}`);
  console.table(written);
}

await main();

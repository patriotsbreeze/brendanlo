/* Builds the private lists /opportunities shows from what the research agents
 * wrote:
 *   node scripts/build-opportunities.mts
 * reads  .data/opportunities/raw/<tab>/*.json   (schemas: .data/opportunities/BRIEF.md)
 * writes .data/opportunities/dist/<tab>.json    (shapes: src/app/_owner/types.ts)
 * and copies the resume and transcript beside them. Nothing here is in the repo:
 * .data/ is gitignored, and scripts/upload-opportunities.mts puts dist/ in the
 * database. Every field is checked and coerced, so a list an agent got slightly
 * wrong still builds; what can't be read becomes null. */

import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { hourlyOf, type Event, type HandshakeJob, type Job, type Professor, type Program, type Startup } from "../src/app/_owner/types.ts";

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
    deadline: iso(r.deadline),
    deadlineText: str(r.deadlineText),
    gradYears: str(r.gradYears),
    qualified: oneOf(r.qualified, ["yes", "maybe", "no"], "maybe"),
    qualifiedReason: str(r.qualifiedReason),
    requirements: requirements(r.requirements),
    notes: str(r.notes),
    status: oneOf(r.status, ["open", "closed", "not-yet-open", "unknown"], "unknown"),
    posted: str(r.posted),
    batch: str(r.batch),
    companyInfo: str(r.companyInfo),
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
    housing: str(r.housing),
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
  return {
    ...j,
    requirements,
    handshakeId: str(r.handshakeId),
    documentsRequired: docs,
    description: str(r.description),
    coverLetter: str(r.coverLetter),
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

function startup(v: unknown, theme: string): Startup | null {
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
    stage: str(r.stage)?.toLowerCase().replace(/\s+/g, "-") ?? "unknown",
    batch: str(r.batch)?.replace(/^yc\s*/i, "") ?? null,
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
    status: oneOf(r.status, ["open", "closed", "not-yet-open", "unknown"], "unknown"),
    notes: str(r.notes),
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

/** How much a record says, to keep the fuller of two duplicates. */
const weight = (v: unknown) => JSON.stringify(v).replace(/null|""|\[\]|false/g, "").length;

/** One per id, and one per (org, title) once lowercased, keeping the fullest. */
function dedupe<T extends { id: string }>(items: T[], key: (t: T) => string): T[] {
  const byKey = new Map<string, T>();
  const ids = new Map<string, string>();
  for (const t of items) {
    const k = key(t);
    const known = ids.get(t.id) ?? k;
    const had = byKey.get(known);
    if (!had || weight(t) > weight(had)) byKey.set(known, t);
    ids.set(t.id, known);
  }
  // Ids must be unique for marks; suffix the rare clash.
  const seen = new Set<string>();
  return [...byKey.values()].map((t) => {
    let id = t.id;
    for (let i = 2; seen.has(id); i++) id = `${t.id}-${i}`;
    seen.add(id);
    return id === t.id ? t : { ...t, id };
  });
}

const jobKey = (j: Job) => `${j.company}|${j.title}`.toLowerCase().replace(/[^a-z0-9|]/g, "");

async function jobsOf(tab: string, skip: (f: string) => boolean = () => false): Promise<Job[]> {
  const out: Job[] = [];
  for (const f of await files(tab)) if (!skip(f)) for (const r of await rows(f)) out.push(...[job(r)].filter((x) => x !== null));
  return dedupe(out, jobKey);
}

async function main() {
  await mkdir(DIST, { recursive: true });
  const written: Record<string, number> = {};
  const write = async (name: string, items: unknown[]) => {
    await writeFile(path.join(DIST, name), JSON.stringify(items));
    written[name] = items.length;
  };

  // Professors: every enriched record, then anyone a roster has and enrichment missed.
  const profs: Professor[] = [];
  const rostered: Professor[] = [];
  for (const f of await files("professors")) {
    const target = f.endsWith(".roster.json") ? rostered : profs;
    for (const r of await rows(f)) {
      const p = professor(r);
      if (p) target.push(p);
    }
  }
  const have = new Set(profs.map((p) => p.id));
  const allProfs = dedupe([...profs, ...rostered.filter((p) => !have.has(p.id))], (p) => `${p.university}|${p.name.toLowerCase().replace(/[^a-z]/g, "")}`);
  await write("professors.json", allProfs);

  // Research programs found by the internships sweep belong with the programs.
  const isProgramsFile = (f: string) => /research-programs\.json$/.test(f);
  await write("internships.json", await jobsOf("internships", isProgramsFile));
  await write("quant.json", await jobsOf("quant"));
  await write("yc.json", await jobsOf("yc"));

  const programs: Program[] = [];
  for (const f of [...(await files("programs")), ...(await files("internships")).filter(isProgramsFile)]) {
    for (const r of await rows(f)) {
      const p = program(r, /reu/.test(f) ? "reu" : /fellowship|early/.test(f) ? "early-internship" : "research-program");
      if (p) programs.push(p);
    }
  }
  await write("programs.json", dedupe(programs, jobKey));

  const nasa: Program[] = [];
  for (const f of await files("nasa")) for (const r of await rows(f)) {
    const p = program(r, /national-labs/.test(f) ? "national-lab" : "nasa");
    if (p) nasa.push(p);
  }
  await write("nasa.json", dedupe(nasa, jobKey));

  // Handshake: collected roles, with the letters written for them.
  const hs: HandshakeJob[] = [];
  const letters = new Map<string, string>();
  for (const f of await files("handshake")) {
    for (const r of await rows(f)) {
      if (/letters-/.test(f)) {
        const o = obj(r);
        const id = str(o.id);
        const body = str(o.coverLetter);
        if (id && body) letters.set(id, body);
      } else {
        const h = handshake(r);
        if (h) hs.push(h);
      }
    }
  }
  await write(
    "handshake.json",
    dedupe(hs, (h) => h.handshakeId ?? jobKey(h)).map((h) => ({ ...h, coverLetter: letters.get(h.id) ?? h.coverLetter })),
  );

  const startups: Startup[] = [];
  for (const f of await files("startups")) {
    const theme = path.basename(f, ".json");
    for (const r of await rows(f)) {
      const s = startup(r, theme);
      if (s) startups.push(s);
    }
  }
  await write("startups.json", dedupe(startups, (s) => s.company.toLowerCase().replace(/[^a-z0-9]/g, "")));

  const events: Event[] = [];
  for (const f of await files("events")) for (const r of await rows(f)) {
    const e = event(r);
    if (e) events.push(e);
  }
  await write("events.json", dedupe(events, (e) => e.name.toLowerCase().replace(/[^a-z0-9]/g, "")));

  for (const pdf of ["resume.pdf", "transcript.pdf"]) {
    try {
      await copyFile(path.join(ROOT, pdf), path.join(DIST, pdf));
      written[pdf] = 1;
    } catch {
      console.warn(`no ${pdf} in .data/opportunities`);
    }
  }
  console.table(written);
}

await main();

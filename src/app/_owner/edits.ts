import { club, event, handshake, job, list, listItem, money, num, obj, professor, program, startup, str, type R } from "./coerce.ts";
import type { MadeList, Tab } from "./types.ts";

/* Changes made on the site rather than in the lists: by one of the owner's agents
 * over MCP, or undone on /admin. The lists are replaced whole by each upload, so a
 * change is kept apart (zetamath.owner_edits) and laid over them when they are read. */

export type Edit = { tab: string; item: string; patch: R; hidden: boolean; updated_at?: string };

/** The tab the lists people make up are kept under, one row a list. Its rows are
 * then under a tab of the list's own name. */
export const MADE = "tabs";
/** Names a made list can't have: other tabs, and words with a meaning here. */
const TAKEN = new Set(["tabs", "site", "list", "research", "opportunities", "admin", "api", "overview"]);

const READ: Record<Tab, (v: unknown) => { id: string } | null> = {
  professors: professor,
  handshake,
  internships: job,
  quant: job,
  yc: job,
  startups: (v) => startup(v, str(obj(v).theme)?.slice(0, 40) ?? "added"),
  events: event,
  programs: (v) => program(v, "other"),
  nasa: (v) => program(v, "nasa"),
  uchicago: money,
  clubs: club,
};

const isObject = (v: unknown): v is R => typeof v === "object" && v !== null && !Array.isArray(v);
const reader = (tab: string) => (Object.hasOwn(READ, tab) ? READ[tab as Tab] : listItem);

export const canMake = (slug: string) => /^[a-z]{3,20}$/.test(slug) && !TAKEN.has(slug) && !Object.hasOwn(READ, slug);

// ------------------------------------------------------------------- fields

const TEXT = "text";
const UNITS = ["hour", "week", "month", "year", "stipend"];
const DAY = "YYYY-MM-DD or null";
const STATUS = "open | closed | not-yet-open | unknown";
const JOB = {
  company: "who it is with (required)",
  title: "(required)",
  url: "link to the posting or application itself",
  companyUrl: "link",
  category: "swe | ml | ai | research | data | quant-trading | quant-research | quant-dev | hardware | product | other",
  pay: '{min, max, unit: "hour|week|month|year|stipend", text: "as stated. send it too when the numbers change"}',
  locations: '["Chicago, IL"]',
  remote: "remote | hybrid | onsite | unknown",
  term: "e.g. Summer 2027",
  dates: TEXT,
  deadline: DAY,
  deadlineText: "the deadline in the page's words, or rolling",
  gradYears: "what it says about class year",
  qualified: "yes | maybe | no: can the owner (UChicago first-year, class of 2030) apply",
  qualifiedReason: TEXT,
  requirements: '{resume, coverLetter, transcript, portfolio, oa: true|false|null, interview: text, other: ["essays"]}',
  notes: TEXT,
  status: STATUS,
  posted: "day it was posted",
  companyInfo: TEXT,
  coverLetter: "a drafted letter",
  letterChecks: '["what to check before sending the letter"]',
  sources: '["pages this came from"] (give at least one)',
};
const PROGRAM = {
  ...JOB,
  programType: "reu | surf | national-lab | nasa | early-internship | fellowship | insight | research-program | other",
  host: TEXT,
  housing: TEXT,
  travel: TEXT,
  citizenship: TEXT,
  topics: '["machine learning"]',
};

/** What a row of each tab can say, for an agent about to write one. */
export const FIELDS: Record<Tab, Record<string, string>> = {
  internships: JOB,
  quant: JOB,
  yc: { ...JOB, batch: "e.g. W26" },
  handshake: { ...JOB, handshakeId: "the number in its address", documentsRequired: '["Resume"]', description: TEXT },
  programs: PROGRAM,
  nasa: PROGRAM,
  uchicago: {
    ...PROGRAM,
    company: "the UChicago office or fund that runs it (required)",
    kind: "research-grant | travel-grant | internship-funding | scholarship | award | competition | startup-funding | career-program | paid-job | micro-internship | project-grant | club-funding | study-abroad | other",
    amount: "as stated, e.g. $5,000 stipend",
    amountMax: "number, the most it pays",
    cycle: "when it opens and closes each year",
    effort: "how much work applying is",
    play: "how the owner should use it",
    stacks: "what it can and can't be combined with, per the page",
    careerValue: TEXT,
    firstYear: "what the page says about first-years",
  },
  clubs: {
    name: "(required)",
    kind: "quant-finance | cs-ai | startup | consulting | research | robotics-hardware | math | design-product | policy-debate | publication | service | culture | arts | sports-social | other",
    url: "link",
    blueprint: "link",
    instagram: "link",
    links: '[{name, url}]',
    what: "what it really does",
    whyYou: "why it is worth the owner's time",
    fit: "1 to 10",
    entry: "open | application | tryout | invite | unknown",
    process: TEXT,
    timeline: '[{quarter: "fall|winter|spring|summer", year: 2026, what: "applications opened Oct 3", source: link}]',
    nextOpen: TEXT,
    opensInWinter: "yes | no | maybe",
    accepts: "who gets in",
    firstYears: "yes | no | unknown",
    acceptance: TEXT,
    commitment: TEXT,
    dues: TEXT,
    perks: TEXT,
    howToGetIn: TEXT,
    active: "active | quiet | unknown",
    lastSeen: TEXT,
    contact: "the club's published email",
    notes: TEXT,
    sources: '["links"]',
  },
  events: {
    name: "(required)",
    kind: "hackathon | trading-competition | datathon",
    organizer: TEXT,
    url: "link",
    applyUrl: "link",
    prestige: "1 to 10",
    tier: "S | A | B | C",
    prestigeReason: TEXT,
    start: DAY,
    end: DAY,
    dates: TEXT,
    deadline: DAY,
    deadlineText: TEXT,
    location: TEXT,
    format: "in-person | virtual | hybrid",
    travel: '{reimbursed: "yes|partial|no|unknown", text}',
    prizes: TEXT,
    eligibility: TEXT,
    qualified: "yes | maybe | no",
    qualifiedReason: TEXT,
    requirements: '{application, resume, essays, portfolio, github: true|false|null, team: text, other: []}',
    status: STATUS,
    notes: TEXT,
    sources: '["links"]',
  },
  startups: {
    company: "(required)",
    url: "link",
    oneLiner: TEXT,
    stage: "pre-seed | seed | series-a | series-b | series-c | growth | unknown",
    batch: "YC batch",
    location: TEXT,
    teamSize: TEXT,
    route: "apply | cold-email | both",
    applyUrl: "link",
    contact: "{name, role, email: only if published, linkedin, twitter}",
    whyFit: TEXT,
    buildIdea: "{title, pitch, stack, proof}",
    coldEmail: "{subject, body} (required)",
    theme: "a short group name",
    sources: '["links"]',
  },
  professors: {
    name: "(required)",
    university: "uchicago | stanford | cmu | mit | columbia (required)",
    department: TEXT,
    title: TEXT,
    fields: '["ai","ml","cs","math","stats"]',
    areas: '["computer vision"]',
    summary: TEXT,
    details: TEXT,
    citations: "number",
    hIndex: "number",
    citationSource: "google_scholar | openalex | semantic_scholar",
    lab: "{name, url}",
    homepage: "link",
    scholar: "google scholar profile link",
    email: TEXT,
    undergrads: "evidence they take undergrads",
    sources: '["links"]',
  },
};

/** The same for a list someone made. */
export const LIST_FIELDS: Record<string, string> = {
  title: "(required)",
  org: "who it is with",
  url: "link",
  amount: "money, if any, in words",
  deadline: DAY,
  deadlineText: TEXT,
  status: STATUS,
  tags: '["short", "labels"] to filter by',
  summary: "one or two sentences",
  details: TEXT,
  sources: '["links"]',
};

export const fieldsOf = (tab: string) => (Object.hasOwn(FIELDS, tab) ? FIELDS[tab as Tab] : LIST_FIELDS);

/** Fields worked out from another, to keep in step with it. */
const FROM: Record<string, readonly string[]> = {
  pay: ["hourly", "amount", "amountMax"],
  posted: ["postedOn"],
  prestige: ["tier"],
  notes: ["applied"],
  documentsRequired: ["requirements"],
};

// ------------------------------------------------------------------ changing

export type Checked = { ok: true; id: string; patch: R } | { ok: false; why: string };

/** What to lay over `before` (null for a new row) so it says what `set` does. Each
 * field is read the way the build reads it. One that doesn't come out saying what
 * went in is refused: it would be reported as saved, over what was there. */
export function checkEdit(tab: string, before: R | null, set: R, id?: string): Checked {
  const known = fieldsOf(tab);
  const keys = Object.keys(set).filter((k) => !(k === "id" && !before));
  const strange = keys.filter((k) => !Object.hasOwn(known, k));
  if (strange.length > 0) return { ok: false, why: `no such field: ${strange.join(", ")}. ${tab} has: ${Object.keys(known).join(", ")}` };
  if (keys.length === 0) return { ok: false, why: "nothing to change" };

  const whole: R = { ...before, ...set };
  for (const k of keys) if (before && isObject(before[k]) && isObject(set[k])) whole[k] = { ...before[k], ...set[k] };
  // Said in the pay's words, so it changes with them.
  if (before && "pay" in set && !("amount" in set) && before.amount === obj(before.pay).text) delete whole.amount;
  // Words for other numbers go, since the site shows the words over the numbers.
  const was = obj(before?.pay);
  const said = obj(set.pay);
  const other = (k: string) => typeof was[k] === "number" && num(said[k]) !== null && num(said[k]) !== was[k];
  const moved = other("min") || other("max");
  if (!("text" in said) && moved) obj(whole.pay).text = null;
  if (before && other("max") && !("amountMax" in set) && before.amountMax === was.max) whole.amountMax = num(said.max);
  if (id) whole.id = id;
  const read = readRow(tab, whole);
  if (!read) {
    const needs = Object.entries(known).filter(([, about]) => about.includes("(required)"));
    return { ok: false, why: `needs ${needs.map(([k]) => k).join(" and ")}` };
  }

  const wrong = keys.flatMap((k) => misread(k, known[k], set[k], read[k], (v) => readRow(tab, { ...whole, [k]: v })?.[k]));
  const unit = obj(read.pay).unit;
  if (unit && unit !== was.unit && !UNITS.includes(unit as string)) wrong.push(`pay.unit should be one of ${UNITS.join(" | ")}`);
  // Shown before the pay, and in words of its own, so it can't be worked out.
  if (moved && str(whole.amount) && !("amount" in set)) wrong.push(`amount would still say "${whole.amount}": send it too`);
  if (wrong.length > 0) return { ok: false, why: wrong.join("; ") };

  // Only what was said. The rest is filled in when a row stands alone, and isn't
  // there to blank a fuller one that turns up under the same id.
  const patch: R = {};
  for (const k of keys) {
    patch[k] = set[k] === null && k === "amount" ? null : (read[k] ?? null);
    for (const d of FROM[k] ?? []) {
      if (!(d in read) || d in set) continue;
      if (d === "tier") patch.tier = tierOf(read.prestige);
      else if (d === "amount") {
        if (!("amount" in whole)) patch.amount = read.amount;
        // New notes that don't mention applying don't mean it never happened.
      } else if (d !== "applied" || read.applied) patch[d] = read[d];
    }
  }
  if (!before) patch.added = today();
  return { ok: true, id: before ? (before.id as string) : read.id, patch };
}

/** What `got` lost of `given`, in words; [] if nothing. `alone` reads another value
 * for the same field. */
function misread(k: string, about: string, given: unknown, got: unknown, alone: (v: unknown) => unknown): string[] {
  if (given === null || given === undefined) return [];
  const no = (why = "") => [`couldn't read ${k}${why} (should be ${about})`];
  if (about.startsWith("{")) {
    if (!isObject(given)) return isWord(given) ? [] : no();
    if (Object.values(given).every((v) => empty(v) || isWord(v))) return [];
    if (!isObject(got)) return no();
    return Object.entries(given).flatMap(([i, v]) => {
      if (!Object.hasOwn(got, i)) return no(`.${i}`);
      const list = Array.isArray(v) && Array.isArray(got[i]) && v.filter((x) => !empty(x)).length > got[i].length;
      return !empty(v) && !isWord(v) && (list || empty(got[i]) || got[i] === "unknown") ? no(`.${i}`) : [];
    });
  }
  if (isWord(given) && !choice(about)) return [];
  if (empty(given)) return [];
  if (empty(got)) return no();
  if (about.startsWith("[")) {
    if (!Array.isArray(given) || !Array.isArray(got) || got.length >= given.filter((v) => !empty(v)).length) return [];
    const bad = given.filter((v) => !empty(v) && empty(alone([v])));
    return bad.length > 0 ? no(`: ${bad.slice(0, 5).map((v) => JSON.stringify(v).slice(0, 80)).join(", ")}`) : [`${k} takes at most ${got.length}, all different`];
  }
  const said = typeof given === "string" ? given.trim().toLowerCase() : given;
  if (choice(about) && got !== said) return [`${k} should be one of ${about}`];
  if (k === "stage" && got === "unknown") return [`${k} should be one of ${about}`];
  if (k === "tier" && !/^[SABC]$/.test(String(got))) return [`${k} should be one of ${about}`];
  if (/^1 to 10/.test(about) && !(Number(given) >= 1 && Number(given) <= 10)) return no();
  return [];
}

/** A row as the build would read it, with what only the site keeps beside it. */
function readRow(tab: string, v: R): (R & { id: string }) | null {
  const read = reader(tab)(v) as (R & { id: string }) | null;
  if (read && "letterChecks" in v && "letterChecks" in fieldsOf(tab)) read.letterChecks = list(v.letterChecks);
  return read;
}

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
const empty = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
/** Words that mean nothing is known, and so are meant to come out empty. */
const isWord = (v: unknown) => typeof v === "string" && /^\s*(null|n\/a|none|unknown|tbd)?\s*$/i.test(v);
/** Whether a field takes one of a few words, all of which READ insists on. */
const choice = (about: string) => /^(yes|open|remote|in-person|active|apply|hackathon) \|/.test(about);
const tierOf = (p: unknown) => (typeof p !== "number" ? null : p >= 9 ? "S" : p >= 7 ? "A" : p >= 5 ? "B" : "C");

// ------------------------------------------------------------------- reading

/** A list as the edits leave it: rows changed in place, hidden ones gone, new ones
 * first. An edit to a row the list no longer has shows only if it says enough to
 * stand alone. Read again here, since the database takes any object for one. */
export function overlay<T extends { id: string }>(tab: string, items: readonly T[], edits: readonly Edit[]): T[] {
  const mine = new Map(edits.filter((e) => e.tab === tab).map((e) => [e.item, e]));
  if (mine.size === 0) return [...items];
  const out: T[] = [];
  for (const t of items) {
    const e = mine.get(t.id);
    mine.delete(t.id);
    if (!e) out.push(t);
    else if (!e.hidden) out.push(laid(tab, t, e.patch));
  }
  const added: T[] = [];
  for (const [id, e] of mine) {
    if (e.hidden) continue;
    const whole = readRow(tab, { ...obj(e.patch), id });
    if (whole) added.unshift({ ...whole, added: str(e.patch.added) } as unknown as T);
  }
  return [...added, ...out];
}

/** One row with an edit over it, or as it was if they don't make a row. */
function laid<T extends { id: string }>(tab: string, t: T, patch: R): T {
  const read = readRow(tab, { ...t, ...patch, id: t.id });
  if (!read) return t;
  const out: R = { ...t };
  // When it was first listed is the list's to say.
  for (const k of Object.keys(patch)) if (k in read) out[k] = k === "amount" && patch[k] === null ? null : read[k];
  return { ...out, id: t.id } as T;
}

export function madeLists(edits: readonly Edit[]): MadeList[] {
  return edits
    .filter((e) => e.tab === MADE && !e.hidden && canMake(e.item))
    .map((e) => {
      const { title, lede } = obj(e.patch);
      return { slug: e.item, title: typeof title === "string" && title ? title : e.item, lede: typeof lede === "string" && lede ? lede : null };
    });
}

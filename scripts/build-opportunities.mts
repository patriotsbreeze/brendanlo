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
 * .data/opportunities/patches/*.json is what a later look at a listing found
 * changed: [{"tab", "id", "set": {field: value}, "why", "source"}]. Those go on
 * last, over whatever the raw files say, in the files' order. */

import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { bool, club, event, handshake, job, list, money, obj, professor, program, startup, str, text, type R } from "../src/app/_owner/coerce.ts";
import { checkEdit } from "../src/app/_owner/edits.ts";
import type { Club, Event, HandshakeJob, Job, Money, Professor, Program, Startup } from "../src/app/_owner/types.ts";
import { asYou, toYou } from "../src/app/_owner/you.ts";

const ROOT = path.join(process.cwd(), ".data", "opportunities");
const RAW = path.join(ROOT, "raw");
const DIST = path.join(ROOT, "dist");
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());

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

/** Worked out from the other fields, so a correction to one of those does it. */
const DERIVED = new Set(["hourly", "postedOn", "added"]);

/** Later corrections, by tab and id. */
async function patches(): Promise<Map<string, R[]>> {
  const out = new Map<string, R[]>();
  let names: string[] = [];
  try {
    names = (await readdir(path.join(ROOT, "patches"))).filter((f) => f.endsWith(".json")).sort();
  } catch {
    // None yet.
  }
  for (const name of names) {
    for (const r of await rows(path.join(ROOT, "patches", name))) {
      const { tab, id, set } = obj(r);
      const key = `${text(tab)}/${text(id)}`;
      const said = Object.fromEntries(Object.entries(obj(set)).filter(([k]) => !DERIVED.has(k)));
      if (Object.keys(said).length > 0) out.set(key, [...(out.get(key) ?? []), said]);
    }
  }
  return out;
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

const contactOf = (t: object) => str(obj((t as R).contact).name);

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

async function main() {
  await mkdir(DIST, { recursive: true });
  const written: Record<string, number> = {};
  const aliases = new Map(
    Object.entries(obj(await json(path.join(ROOT, "aliases.json")))).flatMap(([from, to]) => (str(to) ? [[from, str(to) as string]] : [])),
  );
  const later = await patches();
  const patched = <T extends { id: string }>(tab: string, t: T): T => {
    const key = `${tab}/${t.id}`;
    let out: R = t;
    for (const set of later.get(key) ?? []) {
      const edit = checkEdit(tab, out, set);
      if (edit.ok) out = { ...out, ...asYou(edit.patch, contactOf(out)) };
      else console.warn(`patch for ${key} left out: ${edit.why}`);
    }
    later.delete(key);
    return out as T;
  };
  // The day each was first listed, in whichever tab: moving one doesn't make it
  // new. Those from before this was kept: the first sweep.
  const added = new Map<string, string>();
  for (const f of (await readdir(DIST)).filter((f) => f.endsWith(".json"))) {
    for (const t of await rows(path.join(DIST, f))) added.set(text(obj(t).id), str(obj(t).added) ?? "2026-12-21");
  }
  const write = async <T extends { id: string }>(name: string, items: T[], key: (t: T) => string) => {
    const file = path.join(DIST, name);
    const before = await json(file);
    const rowsBefore = (Array.isArray(before) ? before : []).map(obj);
    const published = new Set(rowsBefore.map((t) => text(t.id)));
    const out = dedupe(items.map((t) => asYou(t, contactOf(t))), key, published, aliases)
      .map((t) => patched(path.basename(name, ".json"), t))
      .map((t) => ({ ...t, added: added.get(t.id) ?? TODAY }));
    await writeFile(file, JSON.stringify(out));
    written[name] = out.length;

    const ids = new Set(out.map((t) => t.id));
    const gone = [...published].filter((id) => !ids.has(id));
    if (gone.length > 0) console.warn(`${name}: published before and gone now (a mark or an edit on one, in owner_marks and owner_edits, has to be moved by hand): ${gone.join(", ")}`);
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
  const writeJobs = <T extends Job>(name: string, items: T[], key: (t: T) => string) =>
    write(name, items.map((t) => ({ ...t, coverLetter: letters.get(t.id)?.body ?? t.coverLetter, letterChecks: letters.get(t.id)?.checks ?? [] })), key);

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
  // UChicago money has a tab of its own, and what is there isn't in programs too.
  const funds: Money[] = [];
  for (const f of await files("uchicago")) for (const r of await rows(f)) {
    const m = money(r);
    if (m) funds.push(m);
  }
  const idOf = (r: { id: string }) => aliases.get(r.id) ?? r.id;
  const moved = new Set(funds.flatMap((m) => [idOf(m), jobKey(m)]));
  const isMoved = (p: Program) => moved.has(idOf(p)) || moved.has(jobKey(p));
  // Nor is anything else UChicago runs, whichever sweep found it.
  const isUChicago = (p: Program) => /^uchicago-/.test(idOf(p)) || /^(uchicago|university of chicago)\b/i.test(p.company);
  const KIND: Record<string, string> = { reu: "research-grant", "research-program": "research-grant", "early-internship": "internship-funding", fellowship: "internship-funding" };
  for (const p of programs) {
    if (!isUChicago(p) || isMoved(p)) continue;
    const m = money({ ...p, kind: KIND[p.programType] ?? "other", amount: p.pay?.text ?? null, firstYear: p.gradYears });
    if (m) funds.push(m);
  }
  await writeJobs("programs.json", programs.filter((p) => !isMoved(p) && !isUChicago(p)), jobKey);
  await writeJobs("uchicago.json", funds, jobKey);

  const clubs: Club[] = [];
  // The notes it was put together from are beside it, and say less.
  const clubFiles = await files("clubs");
  const whole = clubFiles.filter((f) => path.basename(f) === "clubs.json");
  for (const f of whole.length > 0 ? whole : clubFiles.filter((f) => path.basename(f) === "roster.json")) for (const r of await rows(f)) {
    const c = club(r);
    if (c) clubs.push(c);
  }
  await write("clubs.json", clubs, (c) => c.name.toLowerCase().replace(/[^a-z0-9]/g, ""));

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

  if (later.size > 0) console.warn(`patches for nothing listed: ${[...later.keys()].join(", ")}`);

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

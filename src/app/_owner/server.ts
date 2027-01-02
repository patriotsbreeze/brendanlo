import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { headers } from "next/headers";
import path from "node:path";
import { cache } from "react";
import type { Account } from "../(zetamath)/zetamath/_lib/accounts";
import { call, Refused } from "../(zetamath)/zetamath/_server/db";
import { token } from "../(zetamath)/zetamath/_server/session";
import { madeLists, overlay, type Edit } from "./edits";
import type { ListItem, MadeList } from "./types";

/* Who may see /admin and /opportunities: the owner, logged in with the same
 * account as zetamath and /trader. Everything they show comes from the database
 * (supabase/migrations/20261221000000_owner.sql), never from the repo, which is
 * public. `next dev` has an empty owner_docs table, so there it reads the files
 * scripts/build-opportunities.mts writes to .data/opportunities/dist instead,
 * still only for the owner. */

export type Who =
  | { state: "owner"; account: Account }
  | { state: "other"; account: Account }
  | { state: "nobody" }
  | { state: "down" };

/** Asked once a request, however many ask it. */
export const whoami = cache(async (): Promise<Who> => {
  // Outside the try: reading the cookie is what tells Next this page is per
  // request, and it says so by throwing, which must not be caught.
  const t = await token();
  try {
    const { account } = await call<{ account: Account | null }>("whoami", { p_token: t });
    if (!account) return { state: "nobody" };
    return account.owner ? { state: "owner", account } : { state: "other", account };
  } catch (e) {
    console.error("owner:", e);
    return { state: "down" };
  }
});

/** Throws when that can't be known: an empty page would say there is nothing here,
 * and the browser may keep it. */
export const isOwner = async () => {
  const { state } = await whoami();
  if (state === "down") throw new Error("owner: can't tell who this is");
  return state === "owner";
};

/** Something asked for alongside whoami() rather than after it. The database refuses
 * it to anyone else, and then nobody waits for it: that isn't an error. Whoever does
 * wait still gets the failure. */
export function quietly<T>(asked: Promise<T>): Promise<T> {
  asked.catch(() => {});
  return asked;
}

const DEV_DIST = path.join(process.cwd(), ".data", "opportunities", "dist");
const NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/;

/** `at` is when it was uploaded, as ownerDocs() says it too. */
type OwnerFile = { type: string; bytes: Buffer; at: string | null };

/** Files already read, for as long as this server runs. */
const files = new Map<string, OwnerFile>();

/** A private file's bytes, or null if there is none. Throws Refused("not_owner")
 * for anyone else. One read before is sent from memory, but only once the database
 * has told this same token that it is there and hasn't changed: that is the check
 * that it may be seen. */
export async function ownerFile(name: string): Promise<OwnerFile | null> {
  const t = await token();
  const old = process.env.NODE_ENV === "development" ? undefined : files.get(name);
  if (old) {
    const doc = (await docsFor(t)).find((d) => d.name === name);
    if (!doc) return null;
    if (doc.updated_at === old.at) return old;
  }
  const file = await fileFor(t, name);
  if (file?.at) files.set(name, file);
  return file;
}

/** The file itself, for whoever holds this token: the owner, or an agent of theirs. */
export async function fileFor(t: string | null, name: string): Promise<OwnerFile | null> {
  if (!NAME.test(name)) return null;
  try {
    const doc = await call<{ type: string; body: string; updated_at: string }>("owner_doc", { p_token: t, p_name: name });
    return { type: doc.type, bytes: Buffer.from(doc.body, "base64"), at: doc.updated_at };
  } catch (e) {
    if (!(e instanceof Refused) || e.code !== "missing") throw e;
  }
  if (process.env.NODE_ENV !== "development") return null;
  try {
    const bytes = await readFile(path.join(DEV_DIST, name));
    return { type: name.endsWith(".pdf") ? "application/pdf" : "application/json", bytes, at: null };
  } catch {
    return null;
  }
}

/** Every change made to the lists since, once a request. */
export const ownerEdits = cache(async (): Promise<Edit[]> => {
  return (await call<{ edits: Edit[] }>("owner_edits", { p_token: await token() })).edits;
});

/** Lists already read, by file, for as long as this server runs. They change only
 * when a new one is uploaded, which the database says each time it is asked. */
const kept = new Map<string, { at: string; rows: { id: string }[] }>();

/** The rows in a file, or none if there is no such file. */
function rowsIn(file: OwnerFile | null): { id: string }[] {
  const v: unknown = file ? JSON.parse(file.bytes.toString("utf8")) : [];
  return Array.isArray(v) ? (v as { id: string }[]) : [];
}

/** A list as uploaded, read again only once it has changed. `docs` must be what the
 * database just told this same token: that is the check that it may see the list,
 * and nothing kept is given out before it. With nothing kept yet, the list is asked
 * for straight away instead, with this same token, which is a check of its own. The
 * rows are shared between requests, so they are never changed in place. */
export async function rowsFor(t: string | null, name: string, docs: Promise<DocInfo[]>): Promise<{ id: string }[]> {
  if (process.env.NODE_ENV !== "development" && !kept.has(name)) {
    // Nobody waits for it on this path.
    quietly(docs);
    const file = await fileFor(t, name);
    const rows = rowsIn(file);
    // One that isn't there is kept too, as never uploaded, or it would be asked for
    // each time.
    kept.set(name, { at: file?.at ?? "", rows });
    return rows;
  }
  const doc = (await docs).find((d) => d.name === name);
  if (!doc && process.env.NODE_ENV !== "development") return [];
  const old = kept.get(name);
  if (doc && old?.at === doc.updated_at) return old.rows;
  const rows = rowsIn(await fileFor(t, name));
  if (doc) kept.set(name, { at: doc.updated_at, rows });
  return rows;
}

/** Changes whenever a list is uploaded or edited. */
export async function listsVersion(): Promise<string> {
  const [docs, edits] = await Promise.all([ownerDocs(), ownerEdits()]);
  return createHash("sha1").update(JSON.stringify([docs.map((d) => [d.name, d.updated_at]), edits])).digest("base64url");
}

/** A private JSON list with the edits laid over it, or [] if it has not been made yet. */
export async function ownerList<T extends { id: string }>(name: string): Promise<T[]> {
  const [rows, edits] = await Promise.all([rowsFor(await token(), name, ownerDocs()), ownerEdits()]);
  return overlay(name.replace(/\.json$/, ""), rows as T[], edits);
}

/** The lists the owner's agents have made, for the tabs. */
export async function ownerMade(): Promise<MadeList[]> {
  return madeLists(await ownerEdits());
}

/** One of those, or null if there is none by that name. */
export async function madeList(slug: string): Promise<{ list: MadeList; items: ListItem[] } | null> {
  const asked = quietly(ownerEdits());
  if (!(await isOwner())) return null;
  const edits = await asked;
  const list = madeLists(edits).find((l) => l.slug === slug);
  return list ? { list, items: overlay<ListItem>(slug, [], edits) } : null;
}

export type Mark = { tab: string; item: string; status: string; note: string; updated_at: string };

/** Throws if they can't be read. Shown as unmarked instead, the next status picked
 * would save over a note the page never had. */
export const ownerMarks = cache(async (): Promise<Mark[]> => {
  return (await call<{ marks: Mark[] }>("owner_marks", { p_token: await token() })).marks;
});

export async function setMark(tab: string, item: string, status: string, note: string): Promise<void> {
  await call("owner_mark", { p_token: await token(), p_tab: tab, p_item: item, p_status: status, p_note: note });
}

export type DocInfo = { name: string; type: string; bytes: number; updated_at: string };

/** What private files there are. In `next dev`, the built files on disk. */
export const ownerDocs = cache(async () => docsFor(await token()));

/** Throws if they can't be read: to an agent, no lists would look like empty ones to
 * fill in. */
export async function docsFor(t: string | null): Promise<DocInfo[]> {
  try {
    const { docs } = await call<{ docs: DocInfo[] }>("owner_docs", { p_token: t });
    if (docs.length > 0 || process.env.NODE_ENV !== "development") return docs;
  } catch (e) {
    if (e instanceof Refused || process.env.NODE_ENV !== "development") throw e;
    console.error("owner docs:", e);
  }
  try {
    const names = (await readdir(DEV_DIST)).filter((n) => NAME.test(n)).sort();
    return Promise.all(
      names.map(async (name) => {
        const s = await stat(path.join(DEV_DIST, name));
        return { name, type: "dev file", bytes: s.size, updated_at: s.mtime.toISOString() };
      }),
    );
  } catch {
    return [];
  }
}

export type Change = {
  id: number;
  at: string;
  who: string;
  kind: "edit" | "mark";
  tab: string;
  item: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  why: string;
};
export type Agent = { id: string; label: string; scopes: string[]; redirect: string; connected_at: string; used_at: string | null };

/** The AI agents let in at /connect. */
export async function ownerAgents(): Promise<Agent[]> {
  return (await call<{ agents: Agent[] }>("agents", { p_token: await token() })).agents;
}

/** Changes at a time on /admin. */
export const CHANGES = 40;

/** The last changes anyone made, or the ones after `before`; only `who`'s, if said. */
export async function ownerChanges(before: number | null = null, who: string | null = null): Promise<Change[]> {
  const args = { p_token: await token(), p_limit: CHANGES, p_before: before, p_who: who };
  return (await call<{ changes: Change[] }>("owner_history", args)).changes;
}

/** The bare site from here: on admin.brendanlo.dev or opp.localhost:3000, the
 * address without the short name, so links to other pages leave it. "" on the
 * site itself. */
export async function siteBase(): Promise<string> {
  const h = await headers();
  const host = (h.get("host") ?? "").toLowerCase();
  const m = /^(?:admin|opp|opps|opportunities)\.(.+)$/.exec(host);
  if (!m) return "";
  const proto = h.get("x-forwarded-proto") ?? (m[1].startsWith("localhost") ? "http" : "https");
  return `${proto}://${m[1]}`;
}

/** The owner's marks on one tab, by item, for a list's first render. */
export async function marksFor(tab: string): Promise<Record<string, { status: string; note: string }>> {
  if (!(await token())) return {};
  const asked = quietly(ownerMarks());
  if (!(await isOwner())) return {};
  const out: Record<string, { status: string; note: string }> = {};
  for (const m of await asked) if (m.tab === tab) out[m.item] = { status: m.status, note: m.note };
  return out;
}

/** A tab's list and marks, or nothing for anyone but the owner. */
export async function tabData<T extends { id: string }>(tab: string, name: string): Promise<{ items: T[]; marks: Record<string, { status: string; note: string }> }> {
  if (!(await token())) return { items: [], marks: {} };
  const asked = quietly(Promise.all([ownerList<T>(name), marksFor(tab)]));
  if (!(await isOwner())) return { items: [], marks: {} };
  const [items, marks] = await asked;
  return { items, marks };
}

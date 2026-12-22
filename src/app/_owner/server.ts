import { readdir, readFile, stat } from "node:fs/promises";
import { headers } from "next/headers";
import path from "node:path";
import type { Account } from "../(zetamath)/zetamath/_lib/accounts";
import { call, Refused } from "../(zetamath)/zetamath/_server/db";
import { token } from "../(zetamath)/zetamath/_server/session";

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

export async function whoami(): Promise<Who> {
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
}

export const isOwner = async () => (await whoami()).state === "owner";

const DEV_DIST = path.join(process.cwd(), ".data", "opportunities", "dist");
const NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/;

/** A private file's bytes, or null if there is none. Throws Refused("not_owner")
 * for anyone else. */
export async function ownerFile(name: string): Promise<{ type: string; bytes: Buffer } | null> {
  if (!NAME.test(name)) return null;
  const t = await token();
  try {
    const doc = await call<{ type: string; body: string }>("owner_doc", { p_token: t, p_name: name });
    return { type: doc.type, bytes: Buffer.from(doc.body, "base64") };
  } catch (e) {
    if (!(e instanceof Refused) || e.code !== "missing") throw e;
  }
  if (process.env.NODE_ENV !== "development") return null;
  try {
    const bytes = await readFile(path.join(DEV_DIST, name));
    return { type: name.endsWith(".pdf") ? "application/pdf" : "application/json", bytes };
  } catch {
    return null;
  }
}

/** A private JSON list, or [] if it has not been made yet. */
export async function ownerList<T>(name: string): Promise<T[]> {
  const file = await ownerFile(name);
  if (!file) return [];
  const v: unknown = JSON.parse(file.bytes.toString("utf8"));
  return Array.isArray(v) ? (v as T[]) : [];
}

export type Mark = { tab: string; item: string; status: string; note: string; updated_at: string };

/** Throws if they can't be read. Shown as unmarked instead, the next status picked
 * would save over a note the page never had. */
export async function ownerMarks(): Promise<Mark[]> {
  return (await call<{ marks: Mark[] }>("owner_marks", { p_token: await token() })).marks;
}

export async function setMark(tab: string, item: string, status: string, note: string): Promise<void> {
  await call("owner_mark", { p_token: await token(), p_tab: tab, p_item: item, p_status: status, p_note: note });
}

export type DocInfo = { name: string; type: string; bytes: number; updated_at: string };

/** What private files there are, for the admin page. In `next dev`, the built
 * files on disk. */
export async function ownerDocs(): Promise<DocInfo[]> {
  const t = await token();
  try {
    const { docs } = await call<{ docs: DocInfo[] }>("owner_docs", { p_token: t });
    if (docs.length > 0 || process.env.NODE_ENV !== "development") return docs;
  } catch (e) {
    console.error("owner docs:", e);
    if (process.env.NODE_ENV !== "development") return [];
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
  if (!(await isOwner())) return {};
  const out: Record<string, { status: string; note: string }> = {};
  for (const m of await ownerMarks()) if (m.tab === tab) out[m.item] = { status: m.status, note: m.note };
  return out;
}

/** A tab's list and marks, or nothing for anyone but the owner. */
export async function tabData<T>(tab: string, name: string): Promise<{ items: T[]; marks: Record<string, { status: string; note: string }> }> {
  if (!(await isOwner())) return { items: [], marks: {} };
  const [items, marks] = await Promise.all([ownerList<T>(name), marksFor(tab)]);
  return { items, marks };
}

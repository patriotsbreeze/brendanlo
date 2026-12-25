import { call } from "../../(zetamath)/zetamath/_server/db";
import type { R } from "../coerce";
import { madeLists, overlay, type Edit } from "../edits";
import { docsFor, fileFor, type Change, type Mark } from "../server";
import { DOCS, isTab, TABS, type MadeList, type Tab } from "../types";

/* The lists as one agent sees them, for one request. Every read asks the database
 * with the agent's own token, so what it may not see it never gets here. */

export type Row = R & { id: string };

/** Lists already read, by file. They change only when a new one is uploaded, which
 * the database says each time it is asked, and it is asked first. */
const kept = new Map<string, { at: string; rows: Row[] }>();

export class Lists {
  readonly #token: string;
  #edits: Promise<Edit[]> | null = null;
  #docs: ReturnType<typeof docsFor> | null = null;

  constructor(token: string) {
    this.#token = token;
  }

  edits(): Promise<Edit[]> {
    return (this.#edits ??= call<{ edits: Edit[] }>("owner_edits", { p_token: this.#token }).then((r) => r.edits));
  }

  async made(): Promise<MadeList[]> {
    return madeLists(await this.edits());
  }

  /** Every tab there is, the owner's and the ones made. */
  async tabs(): Promise<{ tab: string; name: string; href: string }[]> {
    return [...TABS, ...(await this.made()).map((l) => ({ tab: l.slug, name: l.title, href: `/opportunities/list/${l.slug}` }))];
  }

  async #file(tab: Tab): Promise<Row[]> {
    this.#docs ??= docsFor(this.#token);
    const doc = (await this.#docs).find((d) => d.name === DOCS[tab]);
    if (!doc) return [];
    const old = kept.get(doc.name);
    if (old?.at === doc.updated_at) return old.rows;
    const file = await fileFor(this.#token, doc.name);
    const read: unknown = file ? JSON.parse(file.bytes.toString("utf8")) : [];
    const rows = Array.isArray(read) ? (read as Row[]) : [];
    kept.set(doc.name, { at: doc.updated_at, rows });
    return rows;
  }

  /** A tab's rows as the site shows them, or null if there is no such tab. */
  async rows(tab: string): Promise<Row[] | null> {
    const edits = await this.edits();
    if (isTab(tab)) return overlay(tab, await this.#file(tab), edits);
    return (await this.made()).some((l) => l.slug === tab) ? overlay<Row>(tab, [], edits) : null;
  }

  /** What was taken off a tab and could be put back. */
  async hidden(tab: string): Promise<Set<string>> {
    return new Set((await this.edits()).filter((e) => e.tab === tab && e.hidden).map((e) => e.item));
  }

  async marks(): Promise<Map<string, Mark>> {
    const { marks } = await call<{ marks: Mark[] }>("owner_marks", { p_token: this.#token });
    return new Map(marks.map((m) => [`${m.tab}/${m.item}`, m]));
  }

  mark(tab: string, item: string, status: string, note: string): Promise<{ change: number }> {
    return call("owner_mark", { p_token: this.#token, p_tab: tab, p_item: item, p_status: status, p_note: note });
  }

  edit(tab: string, item: string, patch: R, o: { hidden?: boolean; replace?: boolean; why: string }): Promise<{ change: number }> {
    this.#edits = null;
    return call("owner_edit", {
      p_token: this.#token,
      p_tab: tab,
      p_item: item,
      p_patch: patch,
      p_hidden: o.hidden ?? null,
      p_replace: o.replace ?? false,
      p_why: o.why,
    });
  }

  async history(limit: number, tab?: string, item?: string): Promise<Change[]> {
    const { changes } = await call<{ changes: Change[] }>("owner_history", {
      p_token: this.#token,
      p_limit: limit,
      p_tab: tab ?? null,
      p_item: item ?? null,
    });
    return changes;
  }

  undo(id: number, force: boolean): Promise<{ tab: string; item: string; change: number }> {
    this.#edits = null;
    return call("owner_undo", { p_token: this.#token, p_id: id, p_force: force });
  }

  async pages(): Promise<{ page: string; hidden: boolean; updated_at: string }[]> {
    return (await call<{ pages: { page: string; hidden: boolean; updated_at: string }[] }>("site_pages", { p_token: this.#token })).pages;
  }
}

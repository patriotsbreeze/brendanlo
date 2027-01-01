"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, usePathname } from "next/navigation";
import { accountHint } from "../../../(zetamath)/zetamath/_lib/browser";
import { dayNow } from "../../../_owner/types";

/* What may change under a tab the browser has kept: the marks, whether the lists
 * did, and who is logged in. A few KB, asked for on every tab and on coming back,
 * so a kept tab can be shown at once and still be right. */

export type Mark = { status: string; note: string };
export type Marks = Record<string, Mark>;

const API = "/opportunities/api/marks";
/** Every mark as last heard, by tab/item; null until heard. */
let heard: Marks | null = null;
/** Set here. `ok` is the last the server took, `busy` how many saves are out. */
const mine = new Map<string, { mark: Mark | null; ok?: Mark | null; busy: number; at: number }>();
const tails = new Map<string, Promise<unknown>>();
let clock = 0;
let version = 0;
const subs = new Set<() => void>();
const changed = () => {
  version++;
  for (const f of subs) f();
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const useMarksVersion = () => useSyncExternalStore(subscribe, () => version, () => 0);

/** A tab's marks: what was heard, or else what the page came with, under what was set here. */
export function marksOf(tab: string, came: Marks): Marks {
  const pre = `${tab}/`;
  const out: Marks = heard ? {} : { ...came };
  for (const k in heard) if (k.startsWith(pre)) out[k.slice(pre.length)] = heard[k];
  for (const [k, v] of mine) {
    if (!k.startsWith(pre)) continue;
    if (v.mark) out[k.slice(pre.length)] = v.mark;
    else delete out[k.slice(pre.length)];
  }
  return out;
}

/** One row's, without going through the rest. */
export function markOf(tab: string, item: string, came: string | null): string | null {
  const key = `${tab}/${item}`;
  const set = mine.get(key);
  if (set) return set.mark?.status ?? null;
  return heard ? (heard[key]?.status ?? null) : came;
}

/** Save only what was changed: the server keeps the other half as it is there. One
 * at a time for each row, so that the last one picked is the last one saved. */
export async function saveMark(tab: string, item: string, before: Mark | undefined, change: Partial<Mark>): Promise<boolean> {
  const key = `${tab}/${item}`;
  const next = { status: before?.status ?? (change.note ? "interested" : "none"), note: before?.note ?? "", ...change };
  const old = mine.get(key);
  mine.set(key, { mark: next.status === "none" && !next.note ? null : next, ok: old ? old.ok : (before ?? null), busy: (old?.busy ?? 0) + 1, at: ++clock });
  changed();
  const run = (tails.get(key) ?? Promise.resolve()).then(async () => {
    const res = await fetch(API, {
      method: "POST",
      // A note saved as the page closes still gets there.
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tab, item, ...change }),
    }).catch(() => null);
    return res?.ok ? ((await res.json().catch(() => null)) as { mark: Mark | null } | null) : null;
  });
  tails.set(key, run);
  const said = await run;
  const now = mine.get(key);
  if (now) {
    const ok = said ? said.mark : now.ok;
    const busy = now.busy - 1;
    mine.set(key, { mark: busy ? now.mark : (ok ?? null), ok, busy, at: ++clock });
    changed();
  }
  return !!said;
}

let asking = 0;
/** When the page last asked. */
let looked = -Infinity;
async function ask(): Promise<{ state: string; version?: string }> {
  const n = ++asking;
  const at = ++clock;
  const res = await fetch(API, { cache: "no-store" }).catch(() => null);
  if (!res) return { state: "down" };
  const said = (await res.json().catch(() => ({ state: "down" }))) as { state: string; version?: string; marks?: Marks };
  if (n === asking && said.state === "owner" && said.marks) {
    let news = JSON.stringify(said.marks) !== JSON.stringify(heard);
    // Anything saved since this was asked is newer than the answer.
    for (const [k, v] of mine) if (!v.busy && v.at < at) news = mine.delete(k);
    heard = said.marks;
    // The same marks as before: nothing to draw again.
    if (news) changed();
  }
  return said;
}

/** Ask again now: the tab already open was pressed. */
export const recheck = () => void dispatchEvent(new Event("opp:recheck"));

/** In the layout, once. `version` is of the lists as the layout came. */
export function Live({ version: came }: { version: string }) {
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    let off = false;
    const look = async (e?: Event) => {
      if (document.visibilityState !== "visible") return;
      // Coming back to the page is told twice, as focus and as being visible.
      if (e && e.type !== "opp:recheck" && performance.now() - looked < 300) return;
      looked = performance.now();
      const said = await ask();
      if (off) return;
      // Not a refresh: a new document is the one thing sure to forget everything.
      if (said.state === "nobody" || said.state === "other") location.reload();
      else if (said.version && said.version !== came) router.refresh();
    };
    void look();
    addEventListener("focus", look);
    addEventListener("opp:recheck", look);
    document.addEventListener("visibilitychange", look);
    const stop = accountHint.onChange(() => location.reload());
    return () => {
      off = true;
      removeEventListener("opp:recheck", look);
      removeEventListener("focus", look);
      document.removeEventListener("visibilitychange", look);
      stop();
    };
  }, [router, path, came]);
  return null;
}

/** Today, noticed within a minute of midnight. */
export function useDay(): string {
  const [day, setDay] = useState(() => dayNow());
  useEffect(() => {
    const look = () => setDay(dayNow());
    look();
    const every = setInterval(look, 60_000);
    addEventListener("focus", look);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(every);
      removeEventListener("focus", look);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);
  return day;
}

"use client";

import { useRouter } from "next/navigation";
import { startTransition, useRef, useState } from "react";
import { refusalWords } from "../../../(zetamath)/zetamath/_lib/accounts";
import type { Agent, Change } from "../../../_owner/server";

/* Who has been let in at /connect, what they (and you) changed, and taking either
 * back. */

/** One for all of them, since making one is slow. */
const WHEN = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const day = (iso: string) => WHEN.format(new Date(iso));

/** What a change was to: undoing it makes another change to the same. */
const thing = (c: Change) => `${c.kind}/${c.tab}/${c.item}`;

/** Older changes, or one agent's, once asked for. */
type Asked = {
  who: string;
  list: Change[];
  more: boolean;
  /** The newest change by anyone that the page had then. */
  upTo: number;
};

function said(c: Change): string {
  if (c.kind === "mark") return c.after ? `marked ${String(c.after.status)}` : "cleared the mark on";
  const was = c.before && !c.before.hidden;
  const is = c.after && !c.after.hidden;
  if (c.after?.hidden) return "took off";
  if (!c.after) return "put back as it was";
  if (c.before?.hidden && is) return "put back";
  return was ? "changed" : "added or changed";
}

/** `agents` is null when they couldn't be read; `page` is how many changes come at once. */
export function Agents({ agents, changes, page, address }: { agents: Agent[] | null; changes: Change[]; page: number; address: string }) {
  const router = useRouter();
  const [asked, setAsked] = useState<Asked | null>(null);
  /** Whose are being asked for now: shown as the choice at once. */
  const [picked, setPicked] = useState<string | null>(null);
  /** Counts what look() asks, so that only the newest answer is used. */
  const turn = useRef(0);
  /** What was pressed and isn't done yet: "u" and a change's number, or an agent's
   * id. The ref is for the press itself, the state for drawing. */
  const held = useRef(new Set<string>());
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set<string>());
  /** By thing, the change to it undone last here. */
  const [undone, setUndone] = useState<Readonly<Record<string, number>>>({});
  /** `at` is where it is said: beside what was pressed. */
  const [problem, setProblem] = useState<{ at: string; words: string } | null>(null);

  const who = picked ?? asked?.who ?? "";
  let list = changes;
  let more = changes.length === page;
  if (asked) {
    // The page's own go on top as they come. A change never changes once made, so
    // what was read before still stands.
    const theirs = asked.who ? changes.filter((c) => c.who === asked.who) : changes;
    const top = asked.list[0]?.id ?? 0;
    // So many new ones that some may be missing in between: start again from these.
    const gap = changes.length === page && changes[page - 1].id > Math.max(top, asked.upTo);
    list = gap ? theirs : [...theirs.filter((c) => c.id > top), ...asked.list];
    more = gap || asked.more;
  }
  const names = [...new Set([...(agents ?? []).map((a) => a.label), ...changes.map((c) => c.who), asked?.who ?? "", who])].filter(Boolean);

  const hold = (key: string) => {
    held.current.add(key);
    setBusy((now) => new Set(now).add(key));
  };
  const free = (key: string) => {
    held.current.delete(key);
    setBusy((now) => new Set([...now].filter((k) => k !== key)));
  };

  async function look(name: string, from: Change[]) {
    const mine = ++turn.current;
    setPicked(name);
    setProblem(null);
    let words: string | null = null;
    let got: Change[] | undefined;
    try {
      const q = new URLSearchParams(name ? { who: name } : {});
      if (from.length > 0) q.set("before", String(from[from.length - 1].id));
      const res = await fetch(`/admin/api/changes?${q}`);
      const said = (await res.json()) as { changes?: Change[]; error?: string };
      got = said.changes;
      if (!got) words = refusalWords(said.error);
    } catch {
      words = refusalWords("unreachable");
    }
    if (mine !== turn.current) return;
    setPicked(null);
    if (got) setAsked({ who: name, list: [...from, ...got], more: got.length === page, upTo: changes[0]?.id ?? 0 });
    if (words) setProblem({ at: from.length > 0 ? "older" : "who", words });
  }

  /** `of` is the change to undo. */
  async function send(key: string, body: { undo: number } | { remove: string }, of?: Change) {
    // `busy` too: the answer lets go of the ref, but the list it changed is still on
    // its way.
    if (held.current.has(key) || busy.has(key)) return;
    hold(key);
    setProblem(null);
    let words: string | null = null;
    // Whether the list may be out of date. Not when nothing could be asked: asking
    // for the page then would only lose it.
    let stale = false;
    try {
      const res = await fetch("/admin/api/changes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      stale = res.status < 500;
      if (!res.ok) words = refusalWords(((await res.json()) as { error?: string }).error);
    } catch {
      words = refusalWords("unreachable");
    }
    if (words) {
      setProblem({ at: key, words });
      free(key);
      if (stale) router.refresh();
      return;
    }
    // Let go in the same draw as the new list, not before it.
    startTransition(() => {
      router.refresh();
      free(key);
      if (!of) return;
      setUndone((now) => ({ ...now, [thing(of)]: of.id }));
      // Kept as asked for, so the new change on top doesn't push the last one off.
      setAsked((now) => now ?? { who: "", list: changes, more: changes.length === page, upTo: changes[0]?.id ?? 0 });
    });
  }

  const note = (at: string) =>
    problem?.at === at && (
      <p className="problemNote" role="alert">
        {problem.words}
      </p>
    );

  return (
    <>
      {agents === null ? null : agents.length === 0 ? (
        <p className="muted">
          none yet. in claude.ai: customize, connectors, add custom connector, <code>{address}</code>, connect, allow. then turn it on in
          the project.
        </p>
      ) : (
        <div className="scrollX">
          <table className="table">
            <thead>
              <tr>
                <th>agent</th>
                <th>may change</th>
                <th>let in</th>
                <th>signs in at</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={a.id} className={busy.has(a.id) ? "stale" : undefined}>
                  <td>{a.label}</td>
                  <td>{a.scopes.join(", ")}</td>
                  <td>{day(a.connected_at)}</td>
                  <td className="muted">{new URL(a.redirect).host}</td>
                  <td>
                    <button
                      type="button"
                      className="link"
                      aria-disabled={busy.has(a.id) || undefined}
                      aria-busy={busy.has(a.id) || undefined}
                      onClick={() => void send(a.id, { remove: a.id })}
                    >
                      cut off
                    </button>
                    {note(a.id)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(changes.length > 0 || asked) && (
        <details>
          <summary className="muted">what changed</summary>
          <p className="muted">
            <label>
              by{" "}
              <select value={who} onChange={(e) => void look(e.target.value, [])}>
                <option value="">anyone</option>
                {names.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </p>
          {note("who")}
          <div className="scrollX">
            <table className={who === (asked?.who ?? "") ? "table" : "table stale"} aria-busy={picked !== null || undefined}>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id}>
                    <td className="muted">{day(c.at)}</td>
                    <td>{c.who}</td>
                    <td>
                      {said(c)} <span className="mono">{c.tab === "site" ? `page ${c.item}` : `${c.tab}/${c.item}`}</span>
                      {c.why && <span className="muted"> {c.why}</span>}
                    </td>
                    <td>
                      <Undo
                        done={undone[thing(c)] === c.id}
                        busy={busy.has(`u${c.id}`)}
                        press={() => void send(`u${c.id}`, { undo: c.id }, c)}
                      />
                      {note(`u${c.id}`)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {more && (
            <button
              type="button"
              className="button small"
              aria-disabled={picked !== null || undefined}
              aria-busy={picked !== null || undefined}
              onClick={() => picked === null && void look(who, list)}
            >
              older
            </button>
          )}
          {note("older")}
        </details>
      )}
    </>
  );
}

/** The same button once done, so that whoever pressed it doesn't lose their place. */
function Undo({ done, busy, press }: { done: boolean; busy: boolean; press: () => void }) {
  return (
    <button
      type="button"
      className="link undo"
      aria-disabled={done || busy || undefined}
      aria-busy={busy || undefined}
      onClick={() => !done && press()}
    >
      {done ? "undone" : "undo"}
    </button>
  );
}

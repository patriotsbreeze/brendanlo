"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { refusalWords } from "../../../(zetamath)/zetamath/_lib/accounts";
import type { Agent, Change } from "../../../_owner/server";

/* Who has been let in at /connect, what they (and you) changed, and taking either
 * back. */

const day = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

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
  // Older ones, or one agent's, once asked for. The page's own are newer otherwise.
  const [asked, setAsked] = useState<{ who: string; list: Change[]; more: boolean } | null>(null);
  const who = asked?.who ?? "";
  const list = asked?.list ?? changes;
  const more = asked ? asked.more : changes.length === page;
  const names = [...new Set([...(agents ?? []).map((a) => a.label), ...changes.map((c) => c.who), ...(who ? [who] : [])])];
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function look(name: string, from: Change[]) {
    setBusy(true);
    setProblem(null);
    try {
      const q = new URLSearchParams(name ? { who: name } : {});
      if (from.length > 0) q.set("before", String(from[from.length - 1].id));
      const res = await fetch(`/admin/api/changes?${q}`);
      const said = (await res.json()) as { changes?: Change[]; error?: string };
      if (said.changes) setAsked({ who: name, list: [...from, ...said.changes], more: said.changes.length === page });
      else setProblem(refusalWords(said.error));
    } catch {
      setProblem(refusalWords("unreachable"));
    }
    setBusy(false);
  }

  async function send(body: { undo: number } | { remove: string }) {
    setBusy(true);
    setProblem(null);
    try {
      const res = await fetch("/admin/api/changes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) setProblem(refusalWords(((await res.json()) as { error?: string }).error));
      else setAsked(null);
      router.refresh();
    } catch {
      setProblem(refusalWords("unreachable"));
    }
    setBusy(false);
  }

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
                <tr key={a.id}>
                  <td>{a.label}</td>
                  <td>{a.scopes.join(", ")}</td>
                  <td>{day(a.connected_at)}</td>
                  <td className="muted">{new URL(a.redirect).host}</td>
                  <td>
                    <button type="button" className="link" disabled={busy} onClick={() => void send({ remove: a.id })}>
                      cut off
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {problem && <p className="problemNote">{problem}</p>}
      {changes.length > 0 && (
        <details>
          <summary className="muted">what changed</summary>
          <p className="muted">
            <label>
              by{" "}
              <select value={who} disabled={busy} onChange={(e) => void look(e.target.value, [])}>
                <option value="">anyone</option>
                {names.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </p>
          <div className="scrollX">
            <table className="table">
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
                      <button type="button" className="link" disabled={busy} onClick={() => void send({ undo: c.id })}>
                        undo
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {more && (
            <button type="button" className="button small" disabled={busy} onClick={() => void look(who, list)}>
              older
            </button>
          )}
        </details>
      )}
    </>
  );
}

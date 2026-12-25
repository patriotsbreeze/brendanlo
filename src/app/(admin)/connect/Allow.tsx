"use client";

import { useState } from "react";
import { refusalWords } from "../../(zetamath)/zetamath/_lib/accounts";
import { SCOPES, type Ask, type Scope } from "../../_owner/agent/oauth";

export function Allow({ ask, username, label }: { ask: Ask; username: string; label: string }) {
  const [name, setName] = useState(label);
  const [scopes, setScopes] = useState<readonly Scope[]>(ask.scopes);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const to = new URL(ask.redirect);
  const local = to.protocol === "http:";

  async function answer(allow: boolean) {
    setBusy(true);
    setProblem(null);
    try {
      const res = await fetch("/connect/allow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allow, label: name, scopes, redirect: ask.redirect, challenge: ask.challenge, state: ask.state }),
      });
      const said = (await res.json()) as { to?: string; error?: string };
      if (said.to) {
        window.location.assign(said.to);
        return;
      }
      setProblem(refusalWords(said.error));
    } catch {
      setProblem(refusalWords("unreachable"));
    }
    setBusy(false);
  }

  return (
    <section className="gate">
      <h1>connect</h1>
      <p className="lede">
        {local ? "a program on this computer" : <b>{to.hostname}</b>} wants to use brendanlo.dev as you ({username}).
      </p>
      <form
        className="allow"
        onSubmit={(e) => {
          e.preventDefault();
          void answer(true);
        }}
      >
        <fieldset disabled={busy}>
          <legend>let it</legend>
          {ask.scopes.map((s) => (
            <label key={s} className="check">
              <input
                type="checkbox"
                checked={scopes.includes(s)}
                onChange={(e) => setScopes(e.target.checked ? [...scopes, s] : scopes.filter((x) => x !== s))}
              />
              {SCOPES[s]}
            </label>
          ))}
        </fieldset>
        <label className="field">
          call it
          <input type="text" value={name} maxLength={60} required disabled={busy} onChange={(e) => setName(e.target.value)} />
        </label>
        <p className="muted">
          it can&rsquo;t see your resume, transcript or password, or apply to anything. everything it changes is on /admin, where
          you can undo it or cut it off.
        </p>
        <p className="muted">
          only allow this if you just pressed connect in your own claude. if a link brought you here, press no.
        </p>
        <p className="allowRow">
          <button type="submit" className="button" disabled={busy || scopes.length === 0 || name.trim() === ""}>
            allow
          </button>
          <button type="button" className="link" disabled={busy} onClick={() => void answer(false)}>
            no
          </button>
        </p>
        {problem && <p className="problemNote">{problem}</p>}
      </form>
    </section>
  );
}

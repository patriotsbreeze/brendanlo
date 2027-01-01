"use client";

import { useRef, useState } from "react";
import { refusalWords } from "../../(zetamath)/zetamath/_lib/accounts";
import { SCOPES, type Ask, type Scope } from "../../_owner/agent/oauth";

export function Allow({ ask, username, label }: { ask: Ask; username: string; label: string }) {
  const [name, setName] = useState(label);
  const [scopes, setScopes] = useState<readonly Scope[]>(ask.scopes);
  /** Which was pressed. Not `disabled`, which would drop the focus from it, and the
   * ref so that a second press never gets out before that is drawn. */
  const [busy, setBusy] = useState<"allow" | "no" | null>(null);
  const out = useRef(false);
  const [problem, setProblem] = useState<string | null>(null);
  const to = new URL(ask.redirect);
  const local = to.protocol === "http:";

  async function answer(allow: boolean) {
    if (out.current) return;
    out.current = true;
    setBusy(allow ? "allow" : "no");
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
    out.current = false;
    setBusy(null);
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
        <fieldset disabled={busy !== null}>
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
          <input type="text" value={name} maxLength={60} required readOnly={busy !== null} onChange={(e) => setName(e.target.value)} />
        </label>
        <p className="muted">
          it can&rsquo;t see your resume, transcript or password, or apply to anything. everything it changes is on /admin, where
          you can undo it or cut it off.
        </p>
        <p className="muted">
          only allow this if you just pressed connect in your own claude. if a link brought you here, press no.
        </p>
        <p className="allowRow">
          <button
            type="submit"
            className="button"
            disabled={scopes.length === 0 || name.trim() === ""}
            aria-disabled={busy !== null || undefined}
            aria-busy={busy === "allow" || undefined}
          >
            allow
          </button>
          <button
            type="button"
            className="link"
            aria-disabled={busy !== null || undefined}
            aria-busy={busy === "no" || undefined}
            onClick={() => void answer(false)}
          >
            no
          </button>
        </p>
        {problem && (
          <p className="problemNote" role="alert">
            {problem}
          </p>
        )}
      </form>
    </section>
  );
}

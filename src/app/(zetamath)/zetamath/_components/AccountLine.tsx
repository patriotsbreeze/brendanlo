"use client";

import { useState } from "react";
import { useRuns } from "./RunsProvider";
import { usePress } from "./usePress";
import { useRemembered } from "./useRemembered";
import { ZLink } from "./ZLink";

const SYNC_NOTE = {
  idle: null,
  saving: null,
  offline: "couldn't save yet, will retry",
  full: "this account has all the runs it can hold",
} as const;

export const count = (n: number) => (n === 1 ? "1 run" : `${n} runs`);

/** Footer line: who is playing, and whether their runs are safe. */
export function AccountLine() {
  const { account, status, sync, waiting, logOut } = useRuns();
  const [problem, setProblem] = useState<string | null>(null);
  const press = usePress(async () => setProblem(await logOut()));
  const remembered = useRemembered();
  // Most likely still logged in, so the line does not wait for the server.
  const name = account?.username ?? (status === "loading" ? remembered : null);
  if (status === "loading" && !name) return <div>&nbsp;</div>;
  const others = Object.entries(waiting).filter(([who, n]) => n > 0 && who !== name);
  const own = name ? (waiting[name] ?? 0) : 0;
  return (
    <div className="accountLine">
      {name ? (
        <span>
          logged in as <ZLink href="/zetamath/account">{name}</ZLink>, runs are recorded.{" "}
          <button type="button" className="link" {...press}>
            log out
          </button>
          {problem && (
            <span className="problemNote" role="alert">
              {" "}
              {problem}
            </span>
          )}
        </span>
      ) : (
        <ZLink href="/zetamath/account">log in or sign up</ZLink>
      )}
      {own > 0 && SYNC_NOTE[sync] && (
        <span className="note" role="status">
          {" "}
          {SYNC_NOTE[sync]}. {count(own)} kept in this browser.
        </span>
      )}
      {others.map(([who, n]) => (
        <span className="note" key={who}>
          {" "}
          {count(n)} here will be saved when {who} logs in.
        </span>
      ))}
    </div>
  );
}

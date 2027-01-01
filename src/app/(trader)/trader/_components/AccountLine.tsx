"use client";

import { useState } from "react";
import { useRuns } from "../../../(zetamath)/zetamath/_components/RunsProvider";
import { usePress } from "../../../(zetamath)/zetamath/_components/usePress";
import { useTrader } from "./TraderProvider";
import { TLink } from "./TLink";

const SYNC_NOTE = {
  idle: null,
  saving: "saving",
  // The network, or any other refusal: not only "can't reach the server".
  offline: "couldn't save yet, will retry",
  full: "this account is full",
  // A day's limit for the account, or the site's.
  slow_down: "too many saved for now, will retry later",
};

/** Footer line: who is practising, and whether their attempts are safe. */
export function AccountLine() {
  const { account, status, logOut } = useRuns();
  const { sync, waiting } = useTrader();
  const [problem, setProblem] = useState<string | null>(null);
  const press = usePress(async () => {
    setProblem(null);
    setProblem(await logOut());
  });
  if (status === "loading") return <div>&nbsp;</div>;
  return (
    <div className="accountLine">
      {account ? (
        <span>
          logged in as <TLink href="/trader/account">{account.username}</TLink> (the same account as zetamath).{" "}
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
        <span>
          <TLink href="/trader/account">log in or sign up</TLink> to keep your stats everywhere.
        </span>
      )}
      {waiting > 0 && SYNC_NOTE[sync] && (
        <span className="note" role="status">
          {" "}
          {SYNC_NOTE[sync]}. {waiting === 1 ? "1 attempt" : `${waiting} attempts`} kept in this browser.
        </span>
      )}
    </div>
  );
}

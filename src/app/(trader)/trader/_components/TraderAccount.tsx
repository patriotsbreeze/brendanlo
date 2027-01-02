"use client";

import { useState } from "react";
import { EnterForm } from "../../../(zetamath)/zetamath/_components/Account";
import { useRuns } from "../../../(zetamath)/zetamath/_components/RunsProvider";
import { usePress } from "../../../(zetamath)/zetamath/_components/usePress";
import { useTrader } from "./TraderProvider";
import { ZetamathLink } from "./TLink";

/** Log in or sign up with zetamath's own form: it is the same account. */
export function TraderAccount() {
  const { status: accountStatus, account, logOut } = useRuns();
  const { status, attempts, guests, adoptGuests } = useTrader();
  const [problem, setProblem] = useState<string | null>(null);
  const press = usePress(async () => {
    setProblem(null);
    setProblem(await logOut());
  });
  if (accountStatus === "loading") return <p className="note">loading…</p>;
  if (!account) {
    return (
      <div className="section">
        <h1>log in</h1>
        <p className="lede">
          one account for trader and <ZetamathLink>zetamath</ZetamathLink>: log in on either and you&rsquo;re logged in
          on both, on every address of this site. with an account your attempts are kept and graphed, and nobody else
          can see them.
        </p>
        {guests.length > 0 && (
          <p className="note">
            {guests.length === 1 ? "1 attempt" : `${guests.length} attempts`} from this browser can go to the account
            you log in to.
          </p>
        )}
        <EnterForm />
      </div>
    );
  }
  return (
    <div className="section">
      <h1>{account.username}</h1>
      <p className="lede">
        {status === "loading"
          ? "loading attempts…"
          : status === "error"
            ? "couldn't load your attempts. reload to try again."
            : `${attempts.length === 1 ? "1 attempt" : `${attempts.length} attempts`} recorded.`}{" "}
        the same account as zetamath.
      </p>
      {guests.length > 0 && (
        <div className="callout">
          <p>
            {guests.length === 1 ? "1 attempt" : `${guests.length} attempts`} played on this browser while logged out.
          </p>
          <button type="button" className="button small" onClick={adoptGuests}>
            add them to {account.username}
          </button>
        </div>
      )}
      <p>
        change the password, link google, or delete the account on{" "}
        <ZetamathLink href="/zetamath/account">zetamath&rsquo;s account tab</ZetamathLink>.
      </p>
      <button type="button" className="link" {...press}>
        log out
      </button>
      {problem && (
        <span className="problemNote" role="alert">
          {" "}
          {problem}
        </span>
      )}
    </div>
  );
}

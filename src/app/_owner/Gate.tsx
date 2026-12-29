"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EnterForm } from "../(zetamath)/zetamath/_components/Account";
import { RunsProvider, useRuns } from "../(zetamath)/zetamath/_components/RunsProvider";

/* The page anyone but the owner sees on /admin and /opportunities: zetamath's
 * own log-in form (same accounts, same cookie), and once someone logs in, the
 * server is asked again. */

type State = "nobody" | "other" | "down";

export function Gate({ state, name }: { state: State; name: string }) {
  return (
    <RunsProvider>
      <Inner state={state} name={name} />
    </RunsProvider>
  );
}

function Inner({ state, name }: { state: State; name: string }) {
  const router = useRouter();
  const { status, account, logOut } = useRuns();
  const [problem, setProblem] = useState<string | null>(null);
  // Who the server last decided about. Coming from another site's link the browser
  // holds back the cookie (SameSite=Strict), so "nobody" may be the owner after all:
  // finding an account then is news too.
  const seen = useRef<string | null | undefined>(state === "nobody" ? null : undefined);

  // Logged in (or out) here or in another tab: let the server decide again. Only
  // once it is known who that is, not going by last time.
  useEffect(() => {
    if (status !== "ready") return;
    const now = account?.username ?? null;
    if (seen.current !== undefined && seen.current !== now) router.refresh();
    seen.current = now;
  }, [status, account, router]);

  return (
    <section className="gate">
      <h1>{name}</h1>
      {state === "down" ? (
        <p className="lede">
          couldn&rsquo;t reach the database.{" "}
          <button type="button" className="link" onClick={() => router.refresh()}>
            try again
          </button>
        </p>
      ) : status === "loading" ? (
        <p className="lede">&nbsp;</p>
      ) : account && state === "other" ? (
        <>
          <p className="lede">
            logged in as {account.username}, which isn&rsquo;t the owner&rsquo;s account. this page is
            private.
          </p>
          <button type="button" className="link" onClick={async () => setProblem(await logOut())}>
            log out
          </button>
          {problem && <p className="problemNote">{problem}</p>}
        </>
      ) : (
        <>
          <p className="lede">private. log in with the zetamath account.</p>
          <EnterForm />
        </>
      )}
    </section>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { EnterForm } from "../(zetamath)/zetamath/_components/Account";
import { RunsProvider, useRuns } from "../(zetamath)/zetamath/_components/RunsProvider";
import { usePress } from "../(zetamath)/zetamath/_components/usePress";
import { accountHint } from "../(zetamath)/zetamath/_lib/browser";

/* The page anyone but the owner sees on /admin and /opportunities: zetamath's
 * own log-in form (same accounts, same cookie), and once someone logs in, the
 * server is asked again. */

type State = "nobody" | "other" | "down";

export function Gate({ state, name }: { state: State; name: string }) {
  return (
    <RunsProvider runs={false}>
      <Inner state={state} name={name} />
    </RunsProvider>
  );
}

function Inner({ state, name }: { state: State; name: string }) {
  const router = useRouter();
  const { status, account, logOut } = useRuns();
  const [problem, setProblem] = useState<string | null>(null);
  /** The server is being asked again. */
  const [asking, start] = useTransition();
  /** It said nobody, but this browser was logged in last time. */
  const [guess, setGuess] = useState(false);
  const press = usePress(async () => {
    setProblem(null);
    setProblem(await logOut());
  });
  // Who the server last decided about. Coming from another site's link the browser
  // holds back the cookie (SameSite=Strict), so "nobody" may be the owner after all:
  // finding an account then is news too.
  const seen = useRef<string | null | undefined>(state === "nobody" ? null : undefined);

  // So then it is asked again at once, without first waiting to hear who this is: a
  // request from the page itself brings the cookie. Only a guess, and the server
  // still decides. On arriving alone, whatever changes later.
  useEffect(() => {
    const last = state === "nobody" ? accountHint.get() : null;
    if (!last) return;
    seen.current = last.username;
    setGuess(true);
    start(() => {
      router.refresh();
      setGuess(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Logged in (or out) here or in another tab: let the server decide again. Only
  // once it is known who that is, not going by last time. Before the browser draws,
  // or the form would look ready for another go in between.
  useLayoutEffect(() => {
    if (status !== "ready") return;
    const now = account?.username ?? null;
    const news = seen.current !== undefined && seen.current !== now;
    seen.current = now;
    // Nobody, as the server said too.
    if (now === null && state === "nobody") return;
    if (news) start(() => router.refresh());
  }, [status, account, router, state]);

  const out = useRef(false);
  useEffect(() => {
    out.current = asking;
  }, [asking]);
  const again = () => {
    if (out.current) return;
    out.current = true;
    start(() => router.refresh());
  };

  return (
    <section className="gate">
      <h1>{name}</h1>
      {state === "down" ? (
        <p className="lede">
          couldn&rsquo;t reach the database.{" "}
          <button type="button" className="link" aria-disabled={asking || undefined} aria-busy={asking || undefined} onClick={again}>
            try again
          </button>
        </p>
      ) : status === "loading" || guess ? (
        <p className="lede">&nbsp;</p>
      ) : account && state === "other" ? (
        <>
          <p className="lede">
            logged in as {account.username}, which isn&rsquo;t the owner&rsquo;s account. this page is
            private.
          </p>
          <button type="button" className="link" {...press}>
            log out
          </button>
          {problem && (
            <p className="problemNote" role="alert">
              {problem}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="lede">private. log in with the zetamath account.</p>
          <fieldset className="bare" disabled={asking}>
            <EnterForm />
          </fieldset>
        </>
      )}
    </section>
  );
}

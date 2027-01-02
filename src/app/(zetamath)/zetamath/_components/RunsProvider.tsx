"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { parseAccount, refusalWords, type Account } from "../_lib/accounts";
import { accountHint, unsynced } from "../_lib/browser";
import type { GoogleProof } from "../_lib/google";
import { oldestFirst, parseRun, type Run, type Solved } from "../_lib/runs";

/* Who is logged in, and one copy of the runs for every tab. The layout that
 * mounts this stays put while the tabs change, so a finished run survives a look
 * at the tricks.
 *
 * Saving is queue-first: a run goes into this browser's storage, then to the
 * server, and leaves the queue only once the server has it. */

export type Result = {
  run: Run;
  solved: Solved[];
  /** The account it went to, whoever is logged in now. */
  keptBy?: string;
};

type Sync = "idle" | "saving" | "offline" | "full";

type RunsContext = {
  status: "loading" | "ready" | "error";
  account: Account | null;
  /** This account's. Empty when nobody is logged in. */
  runs: readonly Run[];
  /** Goes up each time the runs come from the server. Those come without their
   * answers, so answers fetched before may be missing some of them. */
  loads: number;
  /** Asks the server for the runs again: after it said this browser's login is
   * gone, say. Settles once they are in, or could not be had. */
  reload: () => Promise<void>;
  sync: Sync;
  /** Runs this browser has that the server does not, by username. */
  waiting: Readonly<Record<string, number>>;
  result: Result | null;
  finish: (result: Result) => void;
  clearResult: () => void;
  record: (run: Run) => void;
  setExcluded: (id: string, excluded: boolean) => void;
  /** These return what went wrong, in words, or null. */
  enter: (how: "log in" | "sign up", username: string, password: string, run?: Run) => Promise<string | null>;
  /** Log in with Google, or sign up given a username. */
  enterGoogle: (google: GoogleProof, username?: string, run?: Run) => Promise<GoogleEntry>;
  logOut: () => Promise<string | null>;
  changePassword: (current: string, next: string) => Promise<string | null>;
  linkGoogle: (google: GoogleProof, password: string) => Promise<GoogleSaid>;
  unlinkGoogle: (password: string) => Promise<string | null>;
  /** Given the password, or the Google account linked, for an account with none. */
  deleteAccount: (proof: string | GoogleProof) => Promise<string | null>;
};

export type GoogleSaid = {
  problem: string | null;
  /** That Google sign-in can't be used again: press the button again. */
  again?: boolean;
};

export type GoogleEntry = GoogleSaid & {
  /** No account has that Google account yet: ask for a name, starting from this. */
  pick?: string;
};

const Context = createContext<RunsContext | null>(null);

export function useRuns(): RunsContext {
  const value = useContext(Context);
  if (!value) throw new Error("useRuns needs RunsProvider");
  return value;
}

const RUNS_API = "/zetamath/api/runs";
const SESSION_API = "/zetamath/api/session";
const ACCOUNT_API = "/zetamath/api/account";
const GOOGLE_API = "/zetamath/api/google";

/** For a form that asked for this account's password. */
const passwordWords = (code: string) => (code === "wrong" ? "that's not your password." : refusalWords(code));

/** What changePassword() says when it is the current one that is wrong. */
export const NOT_CURRENT = "that's not your current password.";

type Reply = { error?: string; [key: string]: unknown };

declare global {
  interface Window {
    /** The first ask for the runs, sent by the page itself: see (zetamath)/layout.tsx. */
    __zmRuns?: Promise<Reply>;
  }
}

/** Good for the first load alone: by a later one it is out of date. */
function askedAhead(): Promise<Reply> | undefined {
  const reply = window.__zmRuns;
  delete window.__zmRuns;
  return reply;
}

/** Browsers refuse a `keepalive` request much bigger than this (64 KiB, headers
 * and all). */
const KEEPALIVE_MAX = 60_000;

async function ask(url: string, method: string, body?: unknown): Promise<Reply> {
  const json = body === undefined ? undefined : JSON.stringify(body);
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      ...(json === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: json }),
      // Still sent if the page closes right after the buzzer. Runs only: anything
      // else is of no use with nobody there for the answer.
      keepalive: url === RUNS_API && json !== undefined && json.length < KEEPALIVE_MAX,
    });
    const reply = (await res.json()) as Reply;
    return res.ok ? reply : { error: reply.error ?? "unreachable" };
  } catch {
    return { error: "unreachable" };
  }
}

const parseRuns = (v: unknown): Run[] =>
  (Array.isArray(v) ? v : []).map(parseRun).filter((r) => r !== null);

/** After a failed save, doubled each time it fails again. */
const FIRST_WAIT = 15_000;
const LONGEST_WAIT = 300_000;
/** After a failed load, doubled the same way. Someone is looking at an empty page. */
const FIRST_LOAD_WAIT = 3_000;

const byId = (runs: readonly Run[]) => Object.fromEntries(runs.map((r) => [r.id, r]));

/** The counts there already if the new ones say the same, so nothing draws again. */
function sameCounts(was: Record<string, number>, now: Record<string, number>) {
  const names = Object.keys(now);
  return names.length === Object.keys(was).length && names.every((n) => was[n] === now[n]) ? was : now;
}

export function RunsProvider({ children, runs: wantRuns = true }: { children: React.ReactNode; runs?: boolean }) {
  const [status, setStatus] = useState<RunsContext["status"]>("loading");
  const [account, setAccount] = useState<Account | null>(null);
  const [mine, setMine] = useState<Record<string, Run>>({});
  const [loads, setLoads] = useState(0);
  const [sync, setSync] = useState<Sync>("idle");
  const [waiting, setWaiting] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Result | null>(null);

  /** Whose runs `mine` holds, for code that outlives a render. */
  const who = useRef<string | null>(null);
  const flushing = useRef(false);
  /** Loads that are out now. */
  const loading = useRef(0);
  /** Counts loads, so that only the newest one's answer is used. */
  const asked = useRef(0);
  /** Saved while the current load is out, so its answer may predate them. */
  const confirmed = useRef<Record<string, Run>>({});
  const reload = useRef<() => Promise<void>>(async () => {});
  /** How long until a failed save is tried again. */
  const wait = useRef(FIRST_WAIT);
  /** The log out that is on its way, so that a second press only waits for it. */
  const leaving = useRef<Promise<string | null> | null>(null);

  const countWaiting = useCallback(() => {
    const now = unsynced.counts();
    setWaiting((was) => sameCounts(was, now));
  }, []);

  const become = useCallback((next: Account | null) => {
    who.current = next?.username ?? null;
    setAccount(next);
    accountHint.set(next);
  }, []);

  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    try {
      for (;;) {
        countWaiting();
        // Read each time round: someone else may have logged in meanwhile.
        const username = who.current;
        const batch = username === null ? [] : unsynced.of(username).slice(0, 100);
        if (username === null || batch.length === 0) {
          setSync("idle");
          return;
        }
        setSync("saving");
        const reply = await ask(RUNS_API, "POST", { account: username, runs: batch });
        if (reply.error && who.current !== username) continue;
        if (reply.error) {
          setSync(reply.error === "full" ? "full" : "offline");
          // Logged out, or in as someone else, since this tab last looked.
          if (reply.error === "not_logged_in" || reply.error === "other_account") void reload.current();
          return;
        }
        unsynced.confirm(batch);
        if (who.current !== username) continue;
        for (const r of batch) confirmed.current[r.id] = r;
        // Typed in by hand, and now hidden behind the real runs.
        const gone = new Set(Array.isArray(reply.replaced) ? reply.replaced : []);
        for (const id of gone) delete confirmed.current[id as string];
        if (gone.size > 0) {
          setMine((now) => byId(Object.values(now).filter((r) => !gone.has(r.id))));
        }
      }
    } finally {
      flushing.current = false;
    }
  }, [countWaiting]);

  /** The server said who is logged in, and gave their runs if they were wanted. */
  const arrived = useCallback(
    (reply: Reply) => {
      const next = parseAccount(reply.account);
      // What was saved meanwhile went to the account before, if they differ.
      const same = next !== null && next.username === who.current;
      become(next);
      // Newest word last: the queue, read now rather than before the request,
      // holds whatever the server has not heard about yet.
      setMine(
        next
          ? byId([
              ...parseRuns(reply.runs),
              ...(same ? Object.values(confirmed.current) : []),
              ...unsynced.of(next.username),
            ])
          : {},
      );
      setLoads((n) => n + 1);
      setStatus("ready");
      void flush();
    },
    [become, flush],
  );

  const load = useCallback(async () => {
    const turn = ++asked.current;
    confirmed.current = {};
    countWaiting();
    loading.current++;
    const reply = await ((wantRuns && askedAhead()) || ask(wantRuns ? RUNS_API : SESSION_API, "GET"));
    loading.current--;
    if (turn !== asked.current) return;
    if (reply.error) {
      // Could not ask, so go by last time: a run finished now still queues.
      const last = reply.error === "no_database" ? null : accountHint.get();
      if (who.current !== (last?.username ?? null)) setMine({});
      if (last) setMine((now) => ({ ...now, ...byId(unsynced.of(last.username)) }));
      become(last);
      setSync("offline");
      setStatus(reply.error === "no_database" ? "ready" : "error");
    } else arrived(reply);
  }, [arrived, become, countWaiting, wantRuns]);

  useEffect(() => {
    reload.current = load;
    void load();
    return accountHint.onChange(() => void load());
  }, [load]);

  // Only for the first look (see (zetamath)/layout.tsx): from here on the page
  // itself shows who is here.
  useEffect(() => {
    if (status !== "loading") document.documentElement.removeAttribute("data-known");
  }, [status]);

  // Another tab's runs, and its ticks, show here as it saves them. Only listens:
  // two tabs that wrote on hearing each other would never stop.
  useEffect(
    () =>
      unsynced.onChange((queued) => {
        countWaiting();
        const own = queued.flatMap((q) => (q.username === who.current ? [q.run] : []));
        if (own.length === 0) return;
        // A load that is out now may have been answered before these were saved.
        for (const r of own) confirmed.current[r.id] = r;
        setMine((now) => {
          const next = { ...now };
          for (const r of own) {
            // Ticked in a tab that has the run without its answers: keep the ones here.
            const answers = r.answers ?? now[r.id]?.answers;
            next[r.id] = answers ? { ...r, answers } : r;
          }
          return next;
        });
      }),
    [countWaiting],
  );

  // A load that failed is tried again by itself while the page is in front. It
  // sets the next try itself: failing again is no change of `status`.
  useEffect(() => {
    if (status !== "error") return;
    let gap = FIRST_LOAD_WAIT;
    let timer: ReturnType<typeof setTimeout>;
    const again = () => {
      // Out of sight it waits: coming back asks at once, below.
      if (document.visibilityState === "visible") {
        if (loading.current === 0) void load();
        gap = Math.min(gap * 2, LONGEST_WAIT);
      }
      timer = setTimeout(again, gap);
    };
    timer = setTimeout(again, gap);
    return () => clearTimeout(timer);
  }, [status, load]);

  useEffect(() => {
    if (status === "loading") return;
    let live = true;
    let checking = false;
    // Every address of this site shares the login, but only tabs on this one
    // hear of a change through accountHint, so look again on coming back. Loads
    // only if it did change: one that failed would spoil a good page.
    const check = async () => {
      if (checking) return;
      checking = true;
      const reply = await ask(SESSION_API, "GET");
      checking = false;
      if (!live || reply.error) return;
      if ((parseAccount(reply.account)?.username ?? null) !== who.current) void load();
    };
    const retry = () => {
      if (document.visibilityState !== "visible") return;
      if (status === "error") {
        void load();
        return;
      }
      if (account && unsynced.of(account.username).length > 0) void flush();
      void check();
    };
    // Brought back by the back button, as it was left. Every page's first load
    // fires this too, and that has only just asked.
    const back = (e: PageTransitionEvent) => {
      if (e.persisted) retry();
    };
    window.addEventListener("online", retry);
    window.addEventListener("pageshow", back);
    document.addEventListener("visibilitychange", retry);
    return () => {
      live = false;
      window.removeEventListener("online", retry);
      window.removeEventListener("pageshow", back);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [account, status, load, flush]);

  // A page left open in front gets none of those events, so it also tries again
  // by itself. "saving" clears the timer, and the next failure sets a new one. It
  // also sets the next itself, for when the tries never show as "saving".
  useEffect(() => {
    if (sync === "idle") wait.current = FIRST_WAIT;
    if (sync !== "offline" || !account) return;
    let timer: ReturnType<typeof setTimeout>;
    const again = () => {
      wait.current = Math.min(wait.current * 2, LONGEST_WAIT);
      if (unsynced.of(account.username).length === 0) return;
      void flush();
      timer = setTimeout(again, wait.current);
    };
    timer = setTimeout(again, wait.current);
    return () => clearTimeout(timer);
  }, [sync, account, flush]);

  /** Logged in now, as `next`: the run that was waiting goes to it. The answer to
   * logging in brings the runs with it, when the server could get them. */
  const entered = useCallback(
    (reply: Reply, next: Account, run?: Run) => {
      if (run) {
        unsynced.put(run, next.username);
        setResult((now) => (now?.run.id === run.id ? { ...now, keptBy: next.username } : now));
      }
      // Asked before this, so its answer is about whoever was here then.
      asked.current++;
      confirmed.current = {};
      // When it could not, it says only the name: whether there is a password, and
      // Google, is left out then, and parseAccount() would be guessing.
      const whole = wantRuns
        ? Array.isArray(reply.runs)
        : Object.hasOwn(reply.account as object, "password");
      if (whole) {
        arrived(reply);
        return;
      }
      become(next);
      setMine(run ? { [run.id]: run } : {});
      setStatus("loading");
      void load();
    },
    [arrived, become, load, wantRuns],
  );

  /** Nobody is logged in now, and the server said so: nothing to ask it. */
  const left = useCallback(() => {
    asked.current++;
    become(null);
    setMine({});
    countWaiting();
    setSync("idle");
    setStatus("ready");
  }, [become, countWaiting]);

  const logOut = useCallback(() => {
    leaving.current ??= (async () => {
      const reply = await ask(SESSION_API, "DELETE");
      leaving.current = null;
      // The cookie is still good, so still logged in.
      if (reply.error) return refusalWords(reply.error);
      left();
      return null;
    })();
    return leaving.current;
  }, [left]);

  /** The same account, changed: with Google linked or not. */
  const changed = useCallback(
    async (reply: unknown) => {
      const next = parseAccount(reply);
      if (next && next.username === who.current) become(next);
      else await load();
      return null;
    },
    [become, load],
  );

  const save = useCallback(
    (run: Run, username: string) => {
      setMine((now) => ({ ...now, [run.id]: run }));
      unsynced.put(run, username);
      setResult((now) => (now?.run.id === run.id ? { ...now, keptBy: username } : now));
      countWaiting();
      void flush();
    },
    [countWaiting, flush],
  );

  // Apart from the rest, which changes with every save: the pages add these up.
  const runs = useMemo(() => Object.values(mine).sort(oldestFirst), [mine]);

  /** What to send back with a log in. */
  const want = wantRuns ? "runs" : "account";

  const value = useMemo<RunsContext>(
    () => ({
      status,
      account,
      runs,
      loads,
      reload: load,
      sync,
      waiting,
      result,
      finish(next) {
        setResult(next);
        const username = account?.username ?? (status === "loading" ? accountHint.get()?.username : null);
        if (username) save(next.run, username);
      },
      clearResult: () => setResult(null),
      record(run) {
        if (account) save(run, account.username);
      },
      setExcluded(id, excluded) {
        const run = mine[id];
        if (account && run && run.excluded !== excluded) save({ ...run, excluded }, account.username);
      },
      async enter(how, username, password, run) {
        const reply = await ask(SESSION_API, "POST", { username, password, create: how === "sign up", want });
        const next = parseAccount(reply.account);
        if (reply.error || !next) return refusalWords(reply.error);
        entered(reply, next, run);
        return null;
      },
      async enterGoogle(google, username, run) {
        const reply = await ask(GOOGLE_API, "POST", { google, username, want });
        if (reply.error) return { problem: refusalWords(reply.error), again: reply.error === "bad_google" };
        const next = parseAccount(reply.account);
        if (!next) return { problem: null, pick: typeof reply.suggestion === "string" ? reply.suggestion : "" };
        entered(reply, next, run);
        return { problem: null };
      },
      logOut,
      async changePassword(current, next) {
        const reply = await ask(ACCOUNT_API, "POST", { account: account?.username, current, next });
        if (reply.error === "wrong") return NOT_CURRENT;
        return reply.error ? refusalWords(reply.error) : null;
      },
      async linkGoogle(google, password) {
        const reply = await ask(GOOGLE_API, "PUT", { account: account?.username, password, google });
        // Only a wrong password is worth another go with the same sign-in.
        if (reply.error) return { problem: passwordWords(reply.error), again: reply.error !== "wrong" };
        return { problem: await changed(reply.account) };
      },
      async unlinkGoogle(password) {
        const reply = await ask(GOOGLE_API, "DELETE", { account: account?.username, password });
        return reply.error ? passwordWords(reply.error) : changed(reply.account);
      },
      async deleteAccount(proof) {
        // Trader's queue has to be emptied after, and only this needs its code. Got
        // first: once the account is gone there is no trying again.
        const trader = await import("../../../(trader)/trader/_lib/browser").catch(() => null);
        if (!trader) return refusalWords(undefined);
        const reply = await ask(ACCOUNT_API, "DELETE", {
          account: account?.username,
          ...(typeof proof === "string" ? { password: proof } : { google: proof }),
        });
        if (reply.error === "wrong") return "that's not your password.";
        if (reply.error) return refusalWords(reply.error);
        if (account) {
          unsynced.forget(account.username);
          // Trader's queue too, or a new account under this name would get them.
          trader.unsynced.forget(account.username);
        }
        left();
        return null;
      },
    }),
    [status, account, mine, runs, loads, sync, waiting, result, want, save, load, entered, changed, left, logOut],
  );

  return <Context value={value}>{children}</Context>;
}

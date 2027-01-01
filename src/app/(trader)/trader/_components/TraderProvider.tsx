"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRuns } from "../../../(zetamath)/zetamath/_components/RunsProvider";
import { parseAccount } from "../../../(zetamath)/zetamath/_lib/accounts";
import { oldestFirst, parseAttempt, type Attempt } from "../_lib/attempts";
import { guest, unsynced } from "../_lib/browser";
import { accountHint } from "../../../(zetamath)/zetamath/_lib/browser";

/* Every attempt of whoever is logged in, for every tab of /trader.
 *
 * Who is logged in comes from zetamath's RunsProvider, which the layout puts
 * around this: one login for both, and its log-in form, Google button and
 * account line work here as they are. This adds the attempts, saved the same
 * queue-first way: into this browser's storage, then to the server, and out of
 * the queue only once the server has them. Logged out, attempts stay in this
 * browser, and the first account to log in here can take them. */

type Sync = "idle" | "saving" | "offline" | "full" | "slow_down";

type TraderContext = {
  status: "loading" | "ready" | "error";
  username: string | null;
  /** The account's attempts, or this browser's when nobody is logged in. */
  attempts: readonly Attempt[];
  sync: Sync;
  /** Attempts waiting in this browser for the server. */
  waiting: number;
  /** Played logged out, and not handed to an account yet. */
  guests: readonly Attempt[];
  record: (attempt: Attempt) => void;
  setExcluded: (id: string, excluded: boolean) => void;
  /** Give the attempts played logged out on this browser to the account. */
  adoptGuests: () => void;
};

const Context = createContext<TraderContext | null>(null);

export function useTrader(): TraderContext {
  const value = useContext(Context);
  if (!value) throw new Error("useTrader needs TraderProvider");
  return value;
}

const API = "/trader/api/attempts";

type Reply = { error?: string; account?: unknown; attempts?: unknown };

/** Long enough for a full account's attempts, about 3.5 MB, on a slow line. Giving
 * up on a save is safe: sending the same attempts again changes nothing. */
const PATIENCE = 30_000;
/** Browsers refuse a `keepalive` request much bigger than this (64 KiB, headers
 * and all). */
const KEEPALIVE_MAX = 60_000;

async function ask(method: "GET" | "POST", body?: unknown): Promise<Reply> {
  const json = body === undefined ? undefined : JSON.stringify(body);
  try {
    const res = await fetch(API, {
      method,
      cache: "no-store",
      ...(json === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: json }),
      // Still sent if the page closes right after the buzzer.
      keepalive: json !== undefined && json.length < KEEPALIVE_MAX,
      // A line that has gone quiet would otherwise hold this for minutes, and every
      // save after it. Older browsers have no timeout().
      signal: AbortSignal.timeout?.(PATIENCE),
    });
    const reply = (await res.json()) as Reply;
    return res.ok ? reply : { error: reply.error ?? "unreachable" };
  } catch {
    return { error: "unreachable" };
  }
}

/** After a failed save, doubled each time it fails again. */
const FIRST_WAIT = 15_000;
const LONGEST_WAIT = 300_000;
/** After a failed load, doubled the same way. Someone is looking at an empty page. */
const FIRST_LOAD_WAIT = 3_000;

const byId = (list: readonly Attempt[]) => Object.fromEntries(list.map((a) => [a.id, a]));

export function TraderProvider({ children }: { children: React.ReactNode }) {
  const { status: accountStatus, account, reload: reloadAccount } = useRuns();
  const username = account?.username ?? null;
  const [status, setStatus] = useState<TraderContext["status"]>("loading");
  const [mine, setMine] = useState<Record<string, Attempt>>({});
  const [sync, setSync] = useState<Sync>("idle");
  const [waiting, setWaiting] = useState(0);
  const [guests, setGuests] = useState<Attempt[]>([]);
  const who = useRef<string | null>(null);
  const flushing = useRef(false);
  const asked = useRef(0);
  /** A load is out now. */
  const loading = useRef(false);
  /** The last load got no attempts, so there is still something to ask for. */
  const failed = useRef(false);
  /** Saved while the current load is out, so its answer may predate them. */
  const confirmed = useRef<Record<string, Attempt>>({});
  /** How long until a failed save is tried again. */
  const wait = useRef(FIRST_WAIT);
  /** The first ask, sent before the account is known when this browser had one. */
  const early = useRef<Promise<Reply> | null>(null);
  useEffect(() => {
    if (accountHint.get()) early.current ??= ask("GET");
  }, []);
  // useRuns() hands out a new reload each render: kept here so it isn't a
  // dependency, or every change over there would load the attempts again.
  const reloadRef = useRef(reloadAccount);
  useEffect(() => {
    reloadRef.current = reloadAccount;
  });

  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    try {
      for (;;) {
        const name = who.current;
        const batch = name === null ? [] : unsynced.of(name).slice(0, 50);
        setWaiting(name === null ? 0 : unsynced.count(name));
        if (name === null || batch.length === 0) {
          setSync("idle");
          return;
        }
        setSync("saving");
        const reply = await ask("POST", { account: name, attempts: batch });
        if (reply.error && who.current !== name) continue;
        if (reply.error) {
          setSync(reply.error === "full" || reply.error === "slow_down" ? reply.error : "offline");
          if (reply.error === "not_logged_in" || reply.error === "other_account") reloadRef.current();
          return;
        }
        unsynced.confirm(batch);
        if (who.current === name) for (const a of batch) confirmed.current[a.id] = a;
      }
    } finally {
      flushing.current = false;
    }
  }, []);

  const load = useCallback(async () => {
    const turn = ++asked.current;
    // Trying again for the same account: what is on screen stays until there is an
    // answer, or the page would flash at every try.
    const again = failed.current;
    failed.current = false;
    confirmed.current = {};
    const name = who.current;
    // Good for the first load alone: by a later one it is out of date.
    const ahead = early.current;
    early.current = null;
    loading.current = name !== null;
    setGuests(guest.all());
    if (!again) setSync("idle");
    setWaiting(name === null ? 0 : unsynced.count(name));
    if (name === null) {
      setMine(byId(guest.all()));
      setStatus("ready");
      return;
    }
    if (!again) {
      setStatus("loading");
      // What this browser has first, so the page has something while it asks.
      setMine(byId(unsynced.of(name)));
    }
    let reply = await (ahead ?? ask("GET"));
    if (ahead && (reply.error || parseAccount(reply.account)?.username !== name)) reply = await ask("GET");
    if (turn !== asked.current) return;
    loading.current = false;
    if (reply.error) {
      failed.current = reply.error !== "no_database";
      setStatus(reply.error === "no_database" ? "ready" : "error");
      setSync("offline");
      return;
    }
    // Logged out or in as someone else since the account was checked: check it
    // again, and show and send nothing until then.
    if (parseAccount(reply.account)?.username !== name) {
      failed.current = true;
      reloadRef.current();
      return;
    }
    const server = (Array.isArray(reply.attempts) ? reply.attempts : [])
      .map(parseAttempt)
      .filter((a): a is Attempt => a !== null);
    // The queue last: it holds whatever the server has not heard about yet.
    setMine(byId([...server, ...Object.values(confirmed.current), ...unsynced.of(name)]));
    setStatus("ready");
    void flush();
  }, [flush]);

  useEffect(() => {
    if (accountStatus === "loading") return;
    const same = username !== null && username === who.current;
    // Only the check of who is logged in went from failed to done: their attempts
    // are here, or on their way.
    if (same && (loading.current || !failed.current)) return;
    if (!same) failed.current = false;
    who.current = username;
    void load();
  }, [accountStatus, username, load]);

  useEffect(() => {
    const retry = () => {
      if (document.visibilityState !== "visible" || loading.current) return;
      if (failed.current) {
        void load();
        return;
      }
      if (who.current && unsynced.count(who.current) > 0) void flush();
    };
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [flush, load]);

  // A load that failed is tried again by itself while the page is in front. It
  // sets the next try itself: failing again is no change of `status`.
  useEffect(() => {
    if (status !== "error") return;
    let gap = FIRST_LOAD_WAIT;
    let timer: ReturnType<typeof setTimeout>;
    const again = () => {
      // Out of sight it waits: coming back asks at once, above.
      if (document.visibilityState === "visible") {
        if (!loading.current) void load();
        gap = Math.min(gap * 2, LONGEST_WAIT);
      }
      timer = setTimeout(again, gap);
    };
    timer = setTimeout(again, gap);
    return () => clearTimeout(timer);
  }, [status, load]);

  // A page left open in front gets neither event, so it also tries again by
  // itself. "saving" clears the timer, and the next failure sets a new one. It
  // also sets the next itself, for when the tries never show as "saving". Not when
  // "full", which waiting doesn't change.
  useEffect(() => {
    if (sync === "idle") wait.current = FIRST_WAIT;
    if ((sync !== "offline" && sync !== "slow_down") || username === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const again = () => {
      wait.current = Math.min(wait.current * 2, LONGEST_WAIT);
      if (unsynced.count(username) === 0) return;
      void flush();
      timer = setTimeout(again, wait.current);
    };
    timer = setTimeout(again, wait.current);
    return () => clearTimeout(timer);
  }, [sync, username, flush]);

  // Apart from the rest, which changes with every save: the stats add these up.
  const attempts = useMemo(() => Object.values(mine).sort(oldestFirst), [mine]);

  const value = useMemo<TraderContext>(
    () => ({
      status: accountStatus === "loading" ? "loading" : status,
      username,
      attempts,
      sync,
      waiting,
      guests,
      record(attempt) {
        setMine((now) => ({ ...now, [attempt.id]: attempt }));
        if (username) {
          unsynced.put(attempt, username);
          setWaiting(unsynced.count(username));
          void flush();
        } else {
          guest.put(attempt);
          setGuests(guest.all());
        }
      },
      setExcluded(id, excluded) {
        const found = mine[id];
        if (!found || (found.excluded ?? false) === excluded) return;
        const next: Attempt = { ...found };
        if (excluded) next.excluded = true;
        else delete next.excluded;
        setMine((now) => ({ ...now, [id]: next }));
        if (username) {
          unsynced.put(next, username);
          void flush();
        } else {
          guest.put(next);
        }
      },
      adoptGuests() {
        if (!username) return;
        const list = guest.all();
        // Only once the queue has them in storage: until then the guest copy is the safe one.
        if (unsynced.putAll(list, username)) {
          guest.clear();
          setGuests([]);
        }
        setMine((now) => ({ ...now, ...byId(list) }));
        void flush();
      },
    }),
    [accountStatus, status, username, mine, attempts, sync, waiting, guests, flush],
  );

  return <Context value={value}>{children}</Context>;
}

import { USERNAME } from "../../../(zetamath)/zetamath/_lib/accounts.ts";
import { parseAttempt, type Attempt } from "./attempts.ts";

/* Attempts the server has not confirmed yet, each with the account it was played
 * under, so it can never land in another one that logs in on this browser. Like
 * zetamath's queue, and apart from it. Every access is guarded, because storage
 * can be blocked. */

type Queue = Record<string, { attempt: Attempt; username: string }>;

const QUEUE = "trader.queue";
let memory: Queue = {};
let stuck = false;

function load(): Queue {
  if (stuck) return { ...memory };
  let stored: unknown = null;
  try {
    stored = JSON.parse(localStorage.getItem(QUEUE) ?? "null");
  } catch {
    return { ...memory };
  }
  const out: Queue = {};
  if (typeof stored !== "object" || stored === null) return out;
  for (const v of Object.values(stored) as { attempt?: unknown; username?: unknown }[]) {
    const attempt = parseAttempt(v?.attempt);
    if (attempt && typeof v.username === "string" && USERNAME.test(v.username)) {
      out[attempt.id] = { attempt, username: v.username };
    }
  }
  return out;
}

function save(next: Queue): void {
  memory = next;
  try {
    localStorage.setItem(QUEUE, JSON.stringify(next));
    stuck = false;
  } catch {
    stuck = true;
  }
}

export const unsynced = {
  of: (username: string): Attempt[] =>
    Object.values(load()).flatMap((q) => (q.username === username ? [q.attempt] : [])),
  count: (username: string) => unsynced.of(username).length,
  put(attempt: Attempt, username: string) {
    const now = load();
    if (now[attempt.id] && now[attempt.id].username !== username) return;
    save({ ...now, [attempt.id]: { attempt, username } });
  },
  /** Many at once: one read, one write. False if storage did not keep them. */
  putAll(list: readonly Attempt[], username: string): boolean {
    const now = load();
    for (const attempt of list) {
      if (now[attempt.id] && now[attempt.id].username !== username) continue;
      now[attempt.id] = { attempt, username };
    }
    save(now);
    return !stuck;
  },
  /** Give up on an account's attempts, because it is being deleted. */
  forget(username: string) {
    save(Object.fromEntries(Object.entries(load()).filter(([, q]) => q.username !== username)));
  },
  confirm(sent: readonly Attempt[]) {
    const now = load();
    for (const a of sent) {
      if (JSON.stringify(now[a.id]?.attempt) === JSON.stringify(a)) delete now[a.id];
    }
    save(now);
  },
};

// ------------------------------------------------------------- guest attempts

/* Played while logged out. Kept in this browser only (the stats work on them
 * too), and handed to the first account that logs in here, if the player says so. */

const GUEST = "trader.guest";

export const guest = {
  all(): Attempt[] {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(GUEST) ?? "[]");
      return (Array.isArray(stored) ? stored : []).map(parseAttempt).filter((a): a is Attempt => a !== null);
    } catch {
      return [];
    }
  },
  put(attempt: Attempt) {
    const next = [...guest.all().filter((a) => a.id !== attempt.id), attempt].slice(-500);
    try {
      localStorage.setItem(GUEST, JSON.stringify(next));
    } catch {
      // Full or blocked: it lives as long as the page.
    }
  },
  clear() {
    try {
      localStorage.removeItem(GUEST);
    } catch {
      // Nothing to do.
    }
  },
};

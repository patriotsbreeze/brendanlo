import { splitKind } from "./skills.ts";

/* What a finished test or drill is, as the browser, the API and the database
 * (zetamath.trader_attempts) agree. Kept small: the questions themselves are
 * not stored, only which skill each one tested, how long it took, and how it
 * went, which is all the stats need. */

/** One question: [skill, ms, outcome, points]. skill is the question's skill,
 * with its kind after it when it has one ("prob.count.sum"; see splitKind).
 * outcome is 1 right, 0 wrong, -1
 * skipped or out of time. points is what it scored, which under negative
 * marking can be below zero, and for an interval is a fraction of one. */
export type Item = [skill: string, ms: number, outcome: 1 | 0 | -1, points: number];

export type Attempt = {
  id: string;
  /** When it ended, ms since the epoch. */
  at: number;
  /** The player's own date then, YYYY-MM-DD. */
  day: string;
  /** Minutes behind UTC then, as Date.getTimezoneOffset() says. */
  offset: number;
  /** A drill id from _lib/drills.ts. */
  test: string;
  score: number;
  max: number;
  seconds: number;
  items: Item[];
  excluded?: boolean;
};

export const TEST_ID = /^[a-z0-9][a-z0-9.-]{0,47}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const FIRST_DAY = "2019-12-31";
export const LAST_DAY = "2100-01-02";

/** A date that exists: 2024-02-30 matches DAY, but the database's date type refuses it. */
function realDay(day: string): boolean {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const round3 = (n: number) => Math.round(n * 1000) / 1000;

function parseItem(v: unknown): Item | null {
  if (!Array.isArray(v) || v.length !== 4) return null;
  const [skill, ms, outcome, points] = v as unknown[];
  if (typeof skill !== "string" || splitKind(skill) === null) return null;
  if (!finite(ms) || ms < 0 || ms > 3_600_000) return null;
  if (outcome !== 1 && outcome !== 0 && outcome !== -1) return null;
  if (!finite(points) || Math.abs(points) > 100) return null;
  return [skill, Math.round(ms), outcome, round3(points)];
}

/** An attempt from anywhere (storage, the network, the database), or null if
 * any part of it is wrong. */
export function parseAttempt(v: unknown): Attempt | null {
  if (typeof v !== "object" || v === null) return null;
  const a = v as Record<string, unknown>;
  if (typeof a.id !== "string" || !UUID.test(a.id)) return null;
  if (!finite(a.at) || a.at < Date.UTC(2020, 0, 1) || a.at > Date.UTC(2100, 0, 1)) return null;
  if (typeof a.day !== "string" || !DAY.test(a.day) || a.day < FIRST_DAY || a.day > LAST_DAY || !realDay(a.day)) {
    return null;
  }
  if (!finite(a.offset) || !Number.isInteger(a.offset) || Math.abs(a.offset) > 900) return null;
  if (typeof a.test !== "string" || !TEST_ID.test(a.test)) return null;
  if (!finite(a.score) || Math.abs(a.score) > 2000) return null;
  if (!finite(a.max) || a.max < 0 || a.max > 2000) return null;
  if (!finite(a.seconds) || !Number.isInteger(a.seconds) || a.seconds < 1 || a.seconds > 7200) return null;
  if (!Array.isArray(a.items) || a.items.length > 400) return null;
  const items = a.items.map(parseItem);
  if (items.some((i) => i === null)) return null;
  return {
    id: a.id,
    at: Math.round(a.at),
    day: a.day,
    offset: a.offset,
    test: a.test,
    score: round3(a.score),
    max: round3(a.max),
    seconds: a.seconds,
    items: items as Item[],
    ...(a.excluded === true ? { excluded: true } : {}),
  };
}

export const oldestFirst = (a: Attempt, b: Attempt) => a.at - b.at || (a.id < b.id ? -1 : 1);

/** Today's date where the player is, and their offset, for a new attempt. */
export function stamp(at = Date.now()): Pick<Attempt, "at" | "day" | "offset"> {
  const d = new Date(at);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { at, day, offset: d.getTimezoneOffset() };
}

/** Score as a share of the best possible, 0 to 1 (negative marking can take
 * the raw score below zero; that shows as 0). */
export const share = (a: Pick<Attempt, "score" | "max">) => (a.max > 0 ? Math.max(0, a.score) / a.max : 0);

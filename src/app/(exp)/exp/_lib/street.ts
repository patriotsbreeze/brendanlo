/* The glue between the map and the code it runs. Both the server render and
 * the client island call statusesAt, so the no-JS map and the scrubbed map
 * come from the same function: rowStatusAt, vendored unchanged from
 * yogendrarau/Sidewalk commit a180159 (see street-rules/).
 *
 * Nothing here imports sidewalk.json. The client only ever gets the compact
 * Rules object (which schedule and season each row uses); the 84 KB of path
 * strings stay in the server render. */

import { rowStatusAt } from "./street-rules/status.js";

export type Wall = { y: number; m: number; d: number; weekday: number; minutes: number };

type Schedule = Parameters<typeof rowStatusAt>[0];
type Season = Parameters<typeof rowStatusAt>[1];

export type Rules = {
  rows: [number, number][]; // [schedule index, season index] per row, in map order
  schedules: unknown[];
  seasons: unknown[];
};

export type Status =
  | "restricted_now"
  | "restricted_later_today"
  | "not_restricted_today"
  | "out_of_season"
  | "unknown";

/* 5:01 pm, saturday aug 15 2026, new york: the author time of a180159, the
 * commit that added street rules. The page renders this minute until someone
 * moves the controls. */
export const COMMIT_WALL: Wall = { y: 2026, m: 8, d: 15, weekday: 6, minutes: 17 * 60 + 1 };

export function statusesAt(rules: Rules, wall: Wall): Status[] {
  return rules.rows.map(
    ([sch, sea]) =>
      rowStatusAt(rules.schedules[sch] as Schedule, rules.seasons[sea] as Season, wall).status as Status,
  );
}

/* His own labels, from src/i18n/catalogs/marketplace.js (statusRestrictedNow
 * and so on), lowercased. statusUnknown's em dash becomes a comma. */
export const STATUS_ORDER: { s: Status; label: string }[] = [
  { s: "restricted_now", label: "restricted now" },
  { s: "restricted_later_today", label: "restricted later today" },
  { s: "not_restricted_today", label: "no hours listed today" },
  { s: "out_of_season", label: "out of listed season" },
  { s: "unknown", label: "on the list, check with the city" },
];

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function clockLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/* The readout: the moment, then how many rows are restricted right then.
 * n comes from statusesAt, never typed. At the commit minute it says so. */
export function countSentence(statuses: Status[], w: Wall, atCommit = false): string {
  const now = statuses.filter((x) => x === "restricted_now").length;
  const when = `${DAYS[w.weekday]} ${MONTHS[w.m - 1]} ${w.d}, ${clockLabel(w.minutes)}`;
  const head = atCommit ? `${when}, the minute i committed this.` : `${when}.`;
  return `${head} ${now} of ${statuses.length} rows restricted.`;
}

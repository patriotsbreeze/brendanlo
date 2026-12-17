/* ReSource, HooHacks 2026. Every commit in patriotsbreeze/hoohacksv2 (public),
 * oldest first, as `git log --date=format:'%Y-%m-%d %H:%M'` prints them in the
 * committer's own timezone (-04:00). All 41 are his. Messages are verbatim,
 * typos included; they render in mono because they are literal machine text.
 *
 * `photos` lists the public/uploads/*.blob files each commit added, by hash
 * prefix. Two are never shown because someone else is in the frame:
 * 2711488d and eb4e922a. Nine files from "init" are byte-identical
 * (md5 a059c1ff...), so they all render from rs-143253ef.webp. */

export type NightCommit = { at: string; msg: string; photos?: string[] };

export const NIGHT: NightCommit[] = [
  { at: "2026-03-21 14:41", msg: "Initial commit" },
  { at: "2026-03-21 16:56", msg: "init", photos: ["143253ef", "143253ef", "143253ef", "143253ef", "143253ef", "143253ef", "143253ef", "143253ef", "143253ef"] },
  { at: "2026-03-21 17:22", msg: "fixed gemini api not working", photos: ["15c7135b", "6bc14476", "ba90f318"] },
  { at: "2026-03-21 17:58", msg: "vercel deployment", photos: ["79f1ba3c", "79f1ba3c", "e87c4c11"] },
  { at: "2026-03-21 21:43", msg: "commented out mock items" },
  { at: "2026-03-21 22:58", msg: "removed auth0", photos: ["1ccc5697", "4e3a162d", "cba1a9ef"] },
  { at: "2026-03-21 23:06", msg: "working photo upload", photos: ["1de32ec5", "e62a1c98"] },
  { at: "2026-03-21 23:23", msg: "supabase update" },
  { at: "2026-03-21 23:36", msg: "supabase fix v1" },
  { at: "2026-03-21 23:51", msg: "supabase fix v2" },
  { at: "2026-03-22 00:03", msg: "image loading fix" },
  { at: "2026-03-22 00:05", msg: "Update route.ts" },
  { at: "2026-03-22 00:31", msg: "map fixes" },
  { at: "2026-03-22 00:38", msg: "photo upload button" },
  { at: "2026-03-22 00:51", msg: "dots for scrap location" },
  { at: "2026-03-22 00:53", msg: "current location" },
  { at: "2026-03-22 01:59", msg: "green little points on map" },
  { at: "2026-03-22 02:07", msg: "visible addresses on item card" },
  { at: "2026-03-22 02:13", msg: "bigger claim pins" },
  { at: "2026-03-22 03:18", msg: "rose + reuse implementation" },
  { at: "2026-03-22 03:26", msg: "post to community map + reuse/rose" },
  { at: "2026-03-22 04:09", msg: "failed to current location; also 4amprojectbreakdown.md" },
  { at: "2026-03-22 04:18", msg: "fixed user  account button" },
  { at: "2026-03-22 04:55", msg: "Create ChallengesFaced.md" },
  { at: "2026-03-22 04:57", msg: "green pins (possible treasures)" },
  { at: "2026-03-22 05:08", msg: "fixed pin drop (hopefully)" },
  { at: "2026-03-22 05:14", msg: "get rid of the expand button (unnecesasayr)" },
  { at: "2026-03-22 05:16", msg: "delist claimed" },
  { at: "2026-03-22 05:18", msg: "credit market" },
  { at: "2026-03-22 05:20", msg: "claimed = blue pin, delist from sidebar" },
  { at: "2026-03-22 05:33", msg: "fixed claim listing" },
  { at: "2026-03-22 05:39", msg: "clamed fix?" },
  { at: "2026-03-22 05:43", msg: "removed notifications button" },
  { at: "2026-03-22 05:59", msg: "fix db claim + post user profile" },
  { at: "2026-03-22 06:30", msg: "front page combined!" },
  { at: "2026-03-22 06:33", msg: "fixed the routed miscredit" },
  { at: "2026-03-22 06:36", msg: "search bar" },
  { at: "2026-03-22 09:37", msg: "default address" },
  { at: "2026-03-22 09:54", msg: "user profile" },
  { at: "2026-03-22 11:12", msg: "new color scheme" },
  { at: "2026-03-22 11:20", msg: "update" },
];

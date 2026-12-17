/* Commit counts for the footer sentence and the gap line in the ledger.
 *
 * Generated on 2026-12-17 from every commit authored by patriotsbreeze or
 * Brendan Lo across the 48 repos he has pushed to (git log --all in each),
 * de-duplicated on (author time, message). That de-dupe matters: HealthAR
 * mirrors 29 HealthAI commits and one VizWeight commit is listed twice, so
 * the raw count, 1,144, is 30 too high.
 *
 * Hours are the hour on the committer's own clock (the offset git stored),
 * not converted to one zone. Don't edit these by hand; re-run the count. */

export const COMMITS = {
  total: 1114,
  thisYear: 1030, // 2026
  busiestHour: 23,
  busiestHourCount: 153,
  midnightToSix: 381, // hours 0 to 5
  // commit 15 and commit 16, oldest first
  quietFrom: "nov 13, 2020",
  quietTo: "mar 18, 2025",
  quietDays: 1586,
} as const;

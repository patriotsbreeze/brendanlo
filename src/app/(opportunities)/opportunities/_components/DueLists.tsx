"use client";

import type { Due } from "../../../_owner/digest";
import { daysUntil, DONE } from "../../../_owner/types";
import { DueTable } from "./DueTable";
import { markOf, useDay, useMarksVersion } from "./live";
import { MoreDue } from "./MoreDue";

/** What is due by the marks and the day as they are now, not as the page came. */
function useDue(came: Due[]): Due[] {
  useMarksVersion();
  useDay();
  return came
    .flatMap((x) => {
      const said = markOf(x.tab, x.id, x.mark);
      // A note with no status.
      const mark = said === "none" ? null : said;
      const days = daysUntil(x.deadline) ?? -1;
      return days < 0 || (mark ? DONE.has(mark) : x.notYet) ? [] : [{ ...x, mark, days }];
    })
    .sort((a, b) => a.days - b.days || a.org.localeCompare(b.org, "en"));
}

export const DueCount = ({ due }: { due: Due[] }) => useDue(due).length;

// Handshake has hundreds, which would bury the rest: it has a tab for that.
const now = (x: Due) => x.mark !== null || (x.sure && x.tab !== "handshake" && x.days <= 21);

export function DueLists({ due: came }: { due: Due[] }) {
  const due = useDue(came);
  const first = due.filter(now);
  const rest = due.filter((x) => !now(x));
  return (
    <>
      {first.length > 0 && (
        <section className="section">
          <h2>
            due soon <small>the next three weeks, and anything you marked</small>
          </h2>
          <DueTable due={first} />
        </section>
      )}
      {rest.length > 0 && <MoreDue due={rest} />}
    </>
  );
}

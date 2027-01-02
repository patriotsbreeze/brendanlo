"use client";

import type { Due } from "../../../_owner/digest";
import { OLink } from "../../../_owner/OLink";
import { TABS } from "../../../_owner/types";

const HREF: Record<string, string> = Object.fromEntries(TABS.map((t) => [t.tab, t.href]));

/** A row's own address, which opens it. */
const rowHref = (tab: string, id: string) => `${HREF[tab] ?? `/opportunities/list/${tab}`}#${encodeURIComponent(id)}`;

export function DueTable({ due }: { due: Due[] }) {
  return (
    <div className="scrollX">
      <table className="table">
        <thead>
          <tr>
            <th>deadline</th>
            <th>what</th>
            <th>tab</th>
            <th>my status</th>
          </tr>
        </thead>
        <tbody>
          {due.map((x) => (
            <tr key={`${x.tab}/${x.id}`}>
              <td className={x.days <= 7 ? "soon" : undefined}>
                {x.deadline} ({x.days === 0 ? "today" : `${x.days}d`})
              </td>
              <td>
                {x.url ? (
                  <a href={x.url} target="_blank" rel="noopener noreferrer">
                    {x.title}
                  </a>
                ) : (
                  x.title
                )}{" "}
                <span className="muted">{x.org}</span>
              </td>
              <td>
                <OLink prefetch={false} href={rowHref(x.tab, x.id)}>{x.tab}</OLink>
              </td>
              <td>{x.mark ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


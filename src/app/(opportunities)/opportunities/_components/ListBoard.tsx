"use client";

import type { ListItem } from "../../../_owner/types";
import { Explorer, type Marks } from "./Explorer";
import { Deadline, deadlineKey, Ext, host, Sources, statusNow, Tags } from "./kit";

export function ListBoard({ name, items, marks }: { name: string; items: ListItem[]; marks: Marks }) {
  return (
    <Explorer
      tab={name}
      noun="things"
      items={items}
      marks={marks}
      id={(t) => t.id}
      text={(t) => [t.title, t.org, t.summary, t.details, t.amount, t.tags.join(" ")].filter(Boolean).join(" ")}
      filters={[
        { key: "tags", label: "tags", values: (t) => t.tags },
        { key: "status", label: "status", values: (t) => [statusNow(t)], order: ["open", "not-yet-open", "unknown", "closed"] },
      ]}
      sorts={[
        { key: "deadline", label: "deadline (soonest)", value: (t) => deadlineKey(t.deadline) },
        { key: "title", label: "name", value: (t) => t.title.toLowerCase() },
      ]}
      head={(t) => (
        <>
          <div className="cardTitle">
            {t.title} {t.org && <span className="org">· {t.org}</span>}
          </div>
          <div className="cardMeta">{t.summary}</div>
        </>
      )}
      side={(t) => (
        <>
          {t.amount && <span>{t.amount}</span>}
          <Deadline iso={t.deadline} text={t.deadlineText} />
        </>
      )}
      body={(t) => (
        <>
          <div className="links">{t.url && <Ext href={t.url}>{host(t.url)} ↗</Ext>}</div>
          {t.details && <p className="pre">{t.details}</p>}
          <Tags items={t.tags} />
          <Sources urls={t.sources} />
        </>
      )}
    />
  );
}

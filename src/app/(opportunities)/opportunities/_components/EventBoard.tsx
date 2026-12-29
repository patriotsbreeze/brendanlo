"use client";

import type { Event } from "../../../_owner/types";
import { Explorer, type Marks } from "./Explorer";
import { Deadline, deadlineKey, Ext, Q, Sources, statusNow } from "./kit";

const KINDS: Record<string, string> = { hackathon: "hackathons", "trading-competition": "trading comps", datathon: "datathons" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthOf(e: Event): string {
  const iso = e.start ?? null;
  if (!iso || !/^\d{4}-\d{2}/.test(iso)) return "tbd";
  return `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}

function eventDates(e: Event): string {
  if (e.start && e.end && e.end !== e.start) return `${e.start} → ${e.end}`;
  if (e.start) return e.start;
  return e.dates ?? "dates tbd";
}

export function EventBoard({ items, marks }: { items: Event[]; marks: Marks }) {
  return (
    <Explorer
      tab="events"
      noun="hackathons & competitions"
      items={items}
      marks={marks}
      id={(t) => t.id}
      text={(t) => [t.name, t.organizer, t.location, t.prizes, t.notes, t.prestigeReason, t.eligibility].filter(Boolean).join(" ")}
      filters={[
        { key: "kind", label: "kind", values: (t) => [t.kind], names: KINDS },
        { key: "tier", label: "prestige tier", values: (t) => [t.tier ?? "unrated"], order: ["S", "A", "B", "C", "unrated"] },
        {
          key: "travel",
          label: "travel paid",
          values: (t) => [t.travel.reimbursed],
          order: ["yes", "partial", "no", "unknown"],
          names: { yes: "reimbursed", partial: "partial", no: "not reimbursed" },
        },
        { key: "format", label: "format", values: (t) => [t.format], order: ["in-person", "hybrid", "virtual"] },
        { key: "qualified", label: "eligible", values: (t) => [t.qualified], order: ["yes", "maybe", "no"], initial: ["yes", "maybe"] },
        { key: "status", label: "status", values: (t) => [statusNow(t)], order: ["open", "not-yet-open", "unknown", "closed"] },
        { key: "month", label: "when", values: (t) => [monthOf(t)] },
        { key: "apply", label: "application", values: (t) => [t.requirements.application ? "apply first" : t.requirements.application === false ? "open sign-up" : "unknown"] },
      ]}
      sorts={[
        { key: "prestige", label: "prestige", value: (t) => t.prestige, desc: true },
        { key: "start", label: "date (soonest)", value: (t) => t.start },
        { key: "deadline", label: "deadline (soonest)", value: (t) => deadlineKey(t.deadline) },
        { key: "name", label: "name", value: (t) => t.name.toLowerCase() },
      ]}
      head={(t) => (
        <>
          <div className="cardTitle">
            {t.name} {t.organizer && <span className="org">· {t.organizer}</span>}
          </div>
          <div className="cardMeta">
            <span>{eventDates(t)}</span>
            <span>{t.location ?? "location tbd"}</span>
            <span>{t.format}</span>
            <span>
              travel:{" "}
              {t.travel.reimbursed === "yes" ? "reimbursed" : t.travel.reimbursed === "partial" ? "partial" : t.travel.reimbursed === "no" ? "not covered" : "?"}
            </span>
          </div>
        </>
      )}
      side={(t) => (
        <>
          <span className="badge ink" title={t.prestigeReason ?? undefined}>
            {t.tier ?? "?"} · {t.prestige ?? "?"}/10
          </span>
          <Q q={t.qualified} why={t.qualifiedReason} />
          <Deadline iso={t.deadline} text={t.deadlineText} />
        </>
      )}
      body={(t) => (
        <>
          <div className="links">
            <Ext href={t.url}>event page ↗</Ext>
            <Ext href={t.applyUrl}>apply / register ↗</Ext>
          </div>
          <dl className="kv">
            <dt>prestige</dt>
            <dd>
              {t.tier ?? "?"} tier, {t.prestige ?? "?"}/10{t.prestigeReason && ` — ${t.prestigeReason}`}
            </dd>
            <dt>dates</dt>
            <dd>{[eventDates(t), t.dates && t.dates !== eventDates(t) ? t.dates : null].filter(Boolean).join(" · ")}</dd>
            <dt>deadline</dt>
            <dd>
              <Deadline iso={t.deadline} text={t.deadlineText} />
              {t.deadlineText && t.deadline && <span className="muted"> · {t.deadlineText}</span>}
            </dd>
            <dt>travel</dt>
            <dd>
              {t.travel.reimbursed}
              {t.travel.text && ` — ${t.travel.text}`}
            </dd>
            <dt>eligibility</dt>
            <dd>
              {t.eligibility ?? "not stated"}
              {t.qualifiedReason && <span className="muted"> — {t.qualifiedReason}</span>}
            </dd>
            <dt>application</dt>
            <dd>
              {[
                t.requirements.application === true && "application",
                t.requirements.resume && "resume",
                t.requirements.essays && "essays",
                t.requirements.github && "github",
                t.requirements.portfolio && "portfolio",
                t.requirements.team && `team: ${t.requirements.team}`,
                ...t.requirements.other,
              ]
                .filter(Boolean)
                .join(" · ") || "not listed"}
            </dd>
            {t.prizes && (
              <>
                <dt>prizes</dt>
                <dd>{t.prizes}</dd>
              </>
            )}
            {t.notes && (
              <>
                <dt>notes</dt>
                <dd>{t.notes}</dd>
              </>
            )}
          </dl>
          <Sources urls={t.sources} />
        </>
      )}
    />
  );
}

"use client";

import { FORMS, type ApplySteps, type HandshakeJob, type Job, type Program } from "../../../_owner/types";
import { Copy, Explorer, type Filter, type Marks, type Sort } from "./Explorer";
import { cityOf, Deadline, deadlineKey, Ext, host, monthDay, needKeys, needs, payText, Q, Sources, Tags } from "./kit";

/* Internships, quant, YC, programs, NASA & labs and Handshake: all jobs, with a
 * few extra columns where a tab has them. */

type Any = Job & Partial<Program> & Partial<HandshakeJob>;

export type Variant = "internships" | "quant" | "yc" | "programs" | "nasa" | "handshake";

const CATEGORY_NAMES: Record<string, string> = {
  swe: "software",
  ml: "ML",
  ai: "AI",
  research: "research",
  data: "data",
  "quant-trading": "trading",
  "quant-research": "quant research",
  "quant-dev": "quant dev",
  hardware: "hardware",
  product: "product",
  other: "other",
};

const NOUN: Record<Variant, string> = {
  internships: "internships",
  quant: "quant roles",
  yc: "YC roles",
  programs: "programs",
  nasa: "NASA & lab opportunities",
  handshake: "Handshake roles",
};

const FORM_NAMES: Record<ApplySteps["form"], string> = {
  resume: "resume only",
  extras: "resume + extras",
  short: "short answers",
  essay: "essays",
  account: "account, no resume",
  unknown: "form not seen",
  "not-open": "not open yet",
  closed: "closed",
};
const OA_NAMES: Record<ApplySteps["oa"]["status"], string> = {
  yes: "OA",
  reported: "OA likely",
  no: "no OA found",
  unknown: "OA unknown",
};

/** From what the posting asks for only: qualifiedReason talks about him, and he is
 * a first-year whether or not the role takes them. */
function yearOf(t: Any): string[] {
  const g = (t.gradYears ?? "").toLowerCase();
  const out: string[] = [];
  if (/first[- ]year|\b1st\b|freshm|frosh|2030/.test(g)) out.push("first-years");
  if (/sophomore|second[- ]year|\b2nd\b|2029/.test(g)) out.push("sophomores");
  if (/all (class )?years|any year|no (class|year) restriction|all undergrad/.test(g)) out.push("all years");
  if (/junior|senior|2027|2028|penultimate|final[- ]year/.test(g)) out.push("juniors/seniors");
  return out.length ? out : ["unstated"];
}

/** Open first, but only where it says so: "legally authorized" has "all" in it. */
function citizenshipOf(c: string | null | undefined): string {
  if (!c) return "unstated";
  const open = /^open|domestic and international|foreign nationals|non-citizens (at|may)|international students (at|enrolled|may)|no citizenship/i;
  if (open.test(c) && !/not eligible/i.test(c)) return "open to all";
  if (/resident|\bL?PRs?\b/i.test(c)) return "citizens + PR";
  return /citizen/i.test(c) ? "US citizens only" : "other";
}

export function JobBoard({ variant, items, marks }: { variant: Variant; items: Any[]; marks: Marks }) {
  const filters: Filter<Any>[] = [];
  if (items.some((t) => t.apply))
    filters.push(
      {
        key: "form",
        label: "application",
        values: (t) => (t.apply ? [t.apply.form] : ["unchecked"]),
        order: FORMS,
        names: FORM_NAMES,
      },
      {
        key: "oa",
        label: "OA",
        values: (t) => (t.apply ? [t.apply.oa.status] : ["unchecked"]),
        order: ["no", "reported", "yes", "unknown"],
        names: OA_NAMES,
      },
    );
  filters.push(
    {
      key: "qualified",
      label: "eligible",
      values: (t) => [t.qualified],
      order: ["yes", "maybe", "no"],
      names: { yes: "qualified", maybe: "maybe", no: "not yet (2028+)" },
      initial: variant === "quant" ? undefined : ["yes", "maybe"],
    },
    { key: "years", label: "class years", values: yearOf, order: ["first-years", "sophomores", "all years", "unstated", "juniors/seniors"] },
    {
      key: "status",
      label: "status",
      values: (t) => [t.status],
      order: ["open", "not-yet-open", "unknown", "closed"],
    },
  );
  if (variant === "programs" || variant === "nasa") {
    filters.push({ key: "type", label: "program type", values: (t) => [t.programType ?? "other"] });
    filters.push({ key: "citizenship", label: "citizenship", values: (t) => [citizenshipOf(t.citizenship)] });
    filters.push({ key: "topics", label: "topics", values: (t) => (t.topics ?? []).map((x) => x.toLowerCase()).slice(0, 6) });
  } else {
    filters.push({ key: "category", label: "kind", values: (t) => [t.category], names: CATEGORY_NAMES });
  }
  filters.push(
    { key: "remote", label: "where", values: (t) => [t.remote], order: ["remote", "hybrid", "onsite", "unknown"] },
    { key: "city", label: "city", values: (t) => [...new Set(t.locations.map(cityOf))] },
    { key: "needs", label: "asks for", values: (t) => needKeys(t.requirements) },
  );
  if (variant === "yc") filters.push({ key: "batch", label: "batch", values: (t) => [t.batch ?? "unknown"] });
  if (items.some((t) => t.coverLetter))
    filters.push({
      key: "letter",
      label: "cover letter",
      values: (t) => [t.coverLetter ? "drafted" : t.requirements.coverLetter ? "needed, not drafted" : "not needed"],
    });
  if (variant === "handshake")
    filters.push({
      key: "applied",
      label: "handshake says",
      values: (t) => [t.applied ? "applied" : "not applied"],
      order: ["applied", "not applied"],
    });

  const sorts: Sort<Any>[] = [
    { key: "deadline", label: "deadline (soonest)", value: (t) => deadlineKey(t.deadline) },
    { key: "pay", label: "pay", value: (t) => t.hourly, desc: true },
    { key: "company", label: variant === "programs" || variant === "nasa" ? "host" : "company", value: (t) => (t.host ?? t.company).toLowerCase() },
    { key: "posted", label: "newest posted", value: (t) => t.postedOn, desc: true },
    { key: "qualified", label: "best fit first", value: (t) => ({ yes: 0, maybe: 1, no: 2 })[t.qualified] },
  ];

  return (
    <Explorer
      tab={variant}
      items={items}
      noun={NOUN[variant]}
      id={(t) => t.id}
      text={(t) =>
        [t.company, t.title, t.category, t.locations.join(" "), t.notes, t.companyInfo, t.host, (t.topics ?? []).join(" "), t.description, t.gradYears]
          .filter(Boolean)
          .join(" ")
      }
      filters={filters}
      sorts={sorts}
      marks={marks}
      head={(t) => (
        <>
          <div className="cardTitle">
            {t.title} <span className="org">· {variant === "programs" || variant === "nasa" ? (t.host ?? t.company) : t.company}</span>
          </div>
          <div className="cardMeta">
            <span>{t.locations.slice(0, 3).join(" / ") || "location n/a"}{t.locations.length > 3 ? ` +${t.locations.length - 3}` : ""}</span>
            {t.remote !== "unknown" && <span>{t.remote}</span>}
            {t.term && <span>{t.term}</span>}
            {t.batch && <span>YC {t.batch}</span>}
            {t.programType && <span>{t.programType}</span>}
          </div>
        </>
      )}
      side={(t) => (
        <>
          {t.applied && <span className="badge ink">applied {monthDay(t.applied)}</span>}
          <Q q={t.qualified} why={t.qualifiedReason} />
          {t.apply && (
            <span>
              <span className="badge">{FORM_NAMES[t.apply.form]}</span>{" "}
              {t.apply.form !== "closed" && t.apply.form !== "not-open" && (
                <span className="badge">{OA_NAMES[t.apply.oa.status]}</span>
              )}
            </span>
          )}
          <span>{payText(t.pay, t.hourly) ?? <span className="muted">pay n/a</span>}</span>
          <Deadline iso={t.deadline} text={t.deadlineText} />
        </>
      )}
      body={(t) => (
        <>
          <div className="links">
            <Ext href={t.url}>{variant === "handshake" ? "open in handshake" : "apply / posting"} ↗</Ext>
            <Ext href={t.companyUrl}>{t.companyUrl ? host(t.companyUrl) : ""} ↗</Ext>
          </div>
          {(t.companyInfo || t.description) && <p>{t.description ?? t.companyInfo}</p>}
          <dl className="kv">
            <dt>eligibility</dt>
            <dd>
              {t.gradYears ?? "not stated"}
              {t.qualifiedReason && <span className="muted"> — {t.qualifiedReason}</span>}
            </dd>
            {t.citizenship && (
              <>
                <dt>citizenship</dt>
                <dd>{t.citizenship}</dd>
              </>
            )}
            <dt>pay</dt>
            <dd>{payText(t.pay, t.hourly) ?? "not listed"}</dd>
            {(t.housing || t.travel) && (
              <>
                <dt>housing / travel</dt>
                <dd>{[t.housing, t.travel].filter(Boolean).join(" · ")}</dd>
              </>
            )}
            <dt>dates</dt>
            <dd>{[t.term, t.dates].filter(Boolean).join(" · ") || "not listed"}</dd>
            <dt>deadline</dt>
            <dd>
              <Deadline iso={t.deadline} text={t.deadlineText} />
              {t.deadlineText && t.deadline && <span className="muted"> · {t.deadlineText}</span>}
            </dd>
            <dt>locations</dt>
            <dd>
              {t.locations.join(" · ") || "not listed"} ({t.remote})
            </dd>
            {t.apply && (
              <>
                <dt>to apply</dt>
                <dd>
                  {FORM_NAMES[t.apply.form]}
                  {t.apply.checked && <span className="muted"> · checked {monthDay(t.apply.checked)}</span>}
                  {t.apply.todo.length > 0 && (
                    <ul>
                      {t.apply.todo.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  )}
                </dd>
                <dt>after you apply</dt>
                <dd>
                  {[OA_NAMES[t.apply.oa.status], t.apply.oa.what].filter(Boolean).join(": ")}
                  {t.apply.oa.source && <span className="muted"> · from: {t.apply.oa.source}</span>}
                </dd>
              </>
            )}
            <dt>application</dt>
            <dd>{needs(t.requirements).join(" · ") || "not listed"}</dd>
            {t.applied && (
              <>
                <dt>handshake says</dt>
                <dd>you applied on {t.applied}</dd>
              </>
            )}
            {t.documentsRequired && t.documentsRequired.length > 0 && (
              <>
                <dt>handshake asks for</dt>
                <dd>{t.documentsRequired.join(" · ")}</dd>
              </>
            )}
            {t.topics && t.topics.length > 0 && (
              <>
                <dt>topics</dt>
                <dd>
                  <Tags items={t.topics} />
                </dd>
              </>
            )}
            {t.notes && (
              <>
                <dt>notes</dt>
                <dd>{t.notes}</dd>
              </>
            )}
            {t.posted && (
              <>
                <dt>posted</dt>
                <dd>{t.posted}</dd>
              </>
            )}
          </dl>
          {t.coverLetter && (
            <div>
              <div className="letterHead">
                <b>cover letter draft</b>
                <Copy text={t.coverLetter} label="copy letter" />
              </div>
              {t.letterChecks && t.letterChecks.length > 0 && (
                <>
                  <p className="tiny">before sending:</p>
                  <ul className="tiny">
                    {t.letterChecks.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </>
              )}
              <pre className="letter">{t.coverLetter}</pre>
              <p className="tiny muted">
                {variant === "handshake" ? (
                  <>
                    nothing has been submitted. set your status to &ldquo;approved&rdquo; and tell claude to submit it,
                    or submit it yourself on handshake.
                  </>
                ) : (
                  "a draft: read it through before sending it. nothing has been submitted."
                )}
              </p>
            </div>
          )}
          <Sources urls={t.sources} />
        </>
      )}
    />
  );
}

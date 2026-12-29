"use client";

import { Fragment } from "react";
import { payText, type HandshakeJob, type Job, type Money, type Program } from "../../../_owner/types";
import { Copy, Explorer, type Filter, type Marks, type Sort } from "./Explorer";
import { cityOf, Deadline, deadlineKey, Ext, host, monthDay, needKeys, needs, Q, Sources, statusNow, Tags } from "./kit";

/* Internships, quant, YC, programs, NASA & labs, Handshake and UChicago money: all jobs, with a
 * few extra columns where a tab has them. */

type Any = Job & Partial<Program> & Partial<HandshakeJob> & Partial<Money>;

export type Variant = "internships" | "quant" | "yc" | "programs" | "nasa" | "handshake" | "uchicago";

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
  uchicago: "ways to get paid, funded or recognized",
};

const words = (s: string) => s.replaceAll("-", " ");

function sizeOf(max: number | null | undefined): string {
  if (max === null || max === undefined) return "unstated";
  return max >= 5000 ? "$5k+" : max >= 2000 ? "$2k-5k" : max >= 500 ? "$500-2k" : "under $500";
}

/** "Third-year", and "third" where the year comes later: "third- and fourth-years",
 * "1st to 3rd years". */
const nth = (words: string) =>
  new RegExp(`\\b(${words})(?:[-\\s,/–]|to|through|or|and|first|second|third|fourth|penultimate|final|[1-4](?:st|nd|rd|th))*years?\\b`);
const FIRST = nth("first|1st");
const SECOND = nth("second|2nd");
const LATER = nth("third|fourth|3rd|4th|penultimate|final");
/** "First- through third-years" takes the ones between too. */
const ACROSS = /\b(first|1st)[-\s]*(years?\s*)?(to|through|–|-)\s*(third|fourth|3rd|4th)/;

/** From what the posting asks for only: qualifiedReason talks about him, and he is
 * a first-year whether or not the role takes them. */
function yearOf(t: Any): string[] {
  const g = (t.gradYears ?? "").toLowerCase();
  const out: string[] = [];
  if (FIRST.test(g) || /\b1st\b|freshm|frosh|2030/.test(g)) out.push("first-years");
  if (SECOND.test(g) || ACROSS.test(g) || /sophomore|\b2nd\b|2029/.test(g)) out.push("sophomores");
  if (/\b(all|any)( undergraduate)?( class)? years?\b|no (class|year|class[- ]year) (restriction|limit)\b(?! (stated|listed|found|on)\b)|\b(all|any)( enrolled| full-time)? undergrad/.test(g)) out.push("all years");
  if (LATER.test(g) || /junior|senior|2027|2028|penultimate/.test(g)) out.push("juniors/seniors");
  return out.length ? out : ["unstated"];
}

/** Open first, but only where it says so: "legally authorized" has "all" in it. */
function citizenshipOf(c: string | null | undefined): string {
  if (!c) return "unstated";
  const open = /^open|domestic and international|foreign nationals|non-citizens (at|may)|international students (at|enrolled|may)|no citizenship/i;
  if (open.test(c) && !/not eligible/i.test(c)) return "open to all";
  if (/resident|\bL?PRs?\b/i.test(c)) return "citizens + PR";
  if (/not required|non-citizens|visa holder|legal status|foreign citizens|clearance positions|\bsome (awards|positions|projects)\b/i.test(c)) return "other";
  return /citizen/i.test(c) ? "US citizens only" : "other";
}

export function JobBoard({ variant, items, marks }: { variant: Variant; items: Any[]; marks: Marks }) {
  const orgOf = (t: Any) => (variant === "programs" || variant === "nasa" ? t.host : null) ?? t.company;
  const filters: Filter<Any>[] = [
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
      values: (t) => [statusNow(t)],
      order: ["open", "not-yet-open", "unknown", "closed"],
    },
  ];
  if (variant === "uchicago") {
    filters.splice(1, 0, { key: "kind", label: "kind", values: (t) => [words(t.kind ?? "other")] });
    filters.splice(2, 0, { key: "size", label: "pays up to", values: (t) => [sizeOf(t.amountMax)], order: ["$5k+", "$2k-5k", "$500-2k", "under $500", "unstated"] });
  } else if (variant === "programs" || variant === "nasa") {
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
    variant === "uchicago"
      ? { key: "amount", label: "amount", value: (t) => t.amountMax, desc: true }
      : { key: "pay", label: "pay", value: (t) => t.hourly, desc: true },
    { key: "company", label: variant === "programs" || variant === "nasa" ? "host" : "company", value: (t) => orgOf(t).toLowerCase() },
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
        [t.company, t.title, t.category, t.kind, t.play, t.careerValue, t.locations.join(" "), t.notes, t.companyInfo, t.host, (t.topics ?? []).join(" "), t.description, t.gradYears]
          .filter(Boolean)
          .join(" ")
      }
      filters={filters}
      sorts={sorts}
      marks={marks}
      head={(t) => (
        <>
          <div className="cardTitle">
            {t.title} <span className="org">· {orgOf(t)}</span>
          </div>
          <div className="cardMeta">
            {t.kind && <span>{words(t.kind)}</span>}
            <span>{t.locations.slice(0, 3).join(" / ") || "location n/a"}{t.locations.length > 3 ? ` +${t.locations.length - 3}` : ""}</span>
            {t.remote !== "unknown" && <span>{t.remote}</span>}
            {t.term && <span>{t.term}</span>}
            {t.batch && <span>YC {t.batch}</span>}
            {t.programType && variant !== "uchicago" && <span>{t.programType}</span>}
          </div>
        </>
      )}
      side={(t) => (
        <>
          {t.applied && <span className="badge ink">applied {monthDay(t.applied)}</span>}
          <Q q={t.qualified} why={t.qualifiedReason} />
          <span>{(variant === "uchicago" ? t.amount : null) ?? payText(t.pay, t.hourly) ?? <span className="muted">pay n/a</span>}</span>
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
          {t.play && (
            <p>
              <b>how to use it:</b> {t.play}
            </p>
          )}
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
            <dd>{t.amount ?? payText(t.pay, t.hourly) ?? "not listed"}</dd>
            {(
              [
                ["first-years", t.firstYear],
                ["every year", t.cycle],
                ["goes with", t.stacks],
                ["gets you", t.careerValue],
                ["work to apply", t.effort],
              ] as const
            ).map(
              ([name, said]) =>
                said && (
                  <Fragment key={name}>
                    <dt>{name}</dt>
                    <dd>{said}</dd>
                  </Fragment>
                ),
            )}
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

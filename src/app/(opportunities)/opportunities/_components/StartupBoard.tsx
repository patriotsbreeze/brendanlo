"use client";

import type { Startup } from "../../../_owner/types";
import { Copy, Explorer, type Marks } from "./Explorer";
import { Ext, mailTo, Sources } from "./kit";

const STAGES = ["pre-seed", "seed", "early", "series-a", "series-b", "series-c", "growth", "unknown"];

export function StartupBoard({ items, marks }: { items: Startup[]; marks: Marks }) {
  return (
    <Explorer
      tab="startups"
      noun="startups"
      items={items}
      marks={marks}
      id={(t) => t.id}
      text={(t) => [t.company, t.oneLiner, t.whyFit, t.buildIdea.title, t.buildIdea.pitch, t.location, t.batch, t.contact.name].filter(Boolean).join(" ")}
      filters={[
        { key: "route", label: "how", values: (t) => [t.route], order: ["apply", "both", "cold-email"], names: { "cold-email": "cold email" } },
        { key: "stage", label: "stage", values: (t) => [t.stage], order: STAGES },
        { key: "theme", label: "theme", values: (t) => [t.theme] },
        { key: "where", label: "where", values: (t) => [whereOf(t.location)] },
        { key: "yc", label: "yc", values: (t) => [t.batch ? "YC" : "not YC"] },
        { key: "email", label: "contact", values: (t) => [t.contact.email ? "public email" : "find email"] },
      ]}
      sorts={[
        { key: "company", label: "company", value: (t) => t.company.toLowerCase() },
        { key: "stage", label: "earliest stage first", value: (t) => STAGES.indexOf(t.stage) },
        { key: "route", label: "official applications first", value: (t) => ["apply", "both", "cold-email"].indexOf(t.route) },
      ]}
      head={(t) => (
        <>
          <div className="cardTitle">
            {t.company} <span className="org">· {t.oneLiner}</span>
          </div>
          <div className="cardMeta">
            <span>build: {t.buildIdea.title}</span>
          </div>
        </>
      )}
      side={(t) => (
        <>
          <span className="badge">{t.route === "cold-email" ? "cold email" : t.route}</span>
          <span>{[t.batch && `YC ${t.batch}`, t.stage !== "unknown" && t.stage].filter(Boolean).join(" · ")}</span>
          <span className="muted">{t.location}</span>
        </>
      )}
      body={(t) => {
        const mailto =
          t.contact.email &&
          `mailto:${mailTo(t.contact.email)}?subject=${encodeURIComponent(t.coldEmail.subject)}&body=${encodeURIComponent(t.coldEmail.body)}`;
        return (
          <>
            <div className="links">
              <Ext href={t.url}>site ↗</Ext>
              <Ext href={t.applyUrl}>careers / apply ↗</Ext>
              <Ext href={t.contact.linkedin}>{t.contact.name ?? "founder"} on linkedin ↗</Ext>
              <Ext href={t.contact.twitter}>x / twitter ↗</Ext>
            </div>
            <dl className="kv">
              <dt>contact</dt>
              <dd>
                {[t.contact.name, t.contact.role].filter(Boolean).join(", ") || "not found"}
                {t.contact.email && ` · ${t.contact.email}`}
              </dd>
              <dt>team</dt>
              <dd>{t.teamSize ?? "unknown"}</dd>
              <dt>why you</dt>
              <dd>{t.whyFit}</dd>
              <dt>build this</dt>
              <dd>
                <b>{t.buildIdea.title}.</b> {t.buildIdea.pitch}
                {t.buildIdea.stack && <span className="muted"> stack: {t.buildIdea.stack}.</span>}
                {t.buildIdea.proof && <span className="muted"> send: {t.buildIdea.proof}</span>}
              </dd>
            </dl>
            <div>
              <div className="letterHead">
                <b>cold email</b>
                <span className="links">
                  <Copy text={`Subject: ${t.coldEmail.subject}\n\n${t.coldEmail.body}`} label="copy email" />
                  {mailto && <a href={mailto}>open in mail</a>}
                </span>
              </div>
              <pre className="letter">
                <b>subject: {t.coldEmail.subject}</b>
                {"\n\n"}
                {t.coldEmail.body}
              </pre>
            </div>
            <Sources urls={t.sources} />
          </>
        );
      }}
    />
  );
}

function whereOf(loc: string | null): string {
  const l = (loc ?? "").toLowerCase();
  if (/new york|nyc|brooklyn/.test(l)) return "NYC";
  if (/chicago/.test(l)) return "Chicago";
  if (/san francisco|sf|bay area|palo alto|mountain view|berkeley/.test(l)) return "Bay Area";
  if (/remote/.test(l)) return "remote";
  return l ? "elsewhere" : "unknown";
}

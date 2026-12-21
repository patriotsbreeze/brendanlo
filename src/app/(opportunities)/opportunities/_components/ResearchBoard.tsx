"use client";

import { UNIVERSITIES, type Professor } from "../../../_owner/types";
import { Explorer, type Marks } from "./Explorer";
import { Ext, Sources, Tags } from "./kit";

const RANK = Object.fromEntries(UNIVERSITIES.map((u, i) => [u.id, i]));
const UNI_NAME = Object.fromEntries(UNIVERSITIES.map((u) => [u.id, u.name]));
const FIELD_NAMES: Record<string, string> = { ai: "AI", ml: "ML", cs: "CS", math: "math", stats: "stats" };

const num = (n: number | null) => (n === null ? "—" : n.toLocaleString("en-US"));

function citationBand(n: number | null): string {
  if (n === null) return "unknown";
  if (n >= 100_000) return "100k+";
  if (n >= 25_000) return "25k–100k";
  if (n >= 5_000) return "5k–25k";
  if (n >= 1_000) return "1k–5k";
  return "< 1k";
}

export function ResearchBoard({ items, marks }: { items: Professor[]; marks: Marks }) {
  return (
    <Explorer
      tab="professors"
      noun="professors"
      items={items}
      marks={marks}
      id={(t) => t.id}
      text={(t) => [t.name, t.department, t.title, t.areas.join(" "), t.summary, t.details, t.lab?.name].filter(Boolean).join(" ")}
      filters={[
        {
          key: "university",
          label: "university",
          values: (t) => [t.university],
          order: UNIVERSITIES.map((u) => u.id),
          names: UNI_NAME,
        },
        { key: "field", label: "field", values: (t) => t.fields, order: ["ai", "ml", "cs", "math", "stats"], names: FIELD_NAMES },
        { key: "dept", label: "department", values: (t) => t.department.split(/;|,| and /).map((d) => d.trim()).filter(Boolean) },
        { key: "title", label: "rank", values: (t) => [rankOf(t.title)], order: ["professor", "associate", "assistant", "research", "other"] },
        { key: "cites", label: "citations", values: (t) => [citationBand(t.citations)], order: ["100k+", "25k–100k", "5k–25k", "1k–5k", "< 1k", "unknown"] },
        {
          key: "has",
          label: "has",
          values: (t) =>
            [t.email && "email", t.scholar && "scholar", t.lab?.url && "lab page", t.undergrads && "takes undergrads"].filter(
              (x): x is string => Boolean(x),
            ),
        },
        { key: "areas", label: "areas", values: (t) => t.areas.map((a) => a.toLowerCase()).slice(0, 8) },
      ]}
      sorts={[
        { key: "school", label: "university (uchicago first), then citations", value: (t) => RANK[t.university] * 1e9 - (t.citations ?? 0) },
        { key: "citations", label: "citations", value: (t) => t.citations, desc: true },
        { key: "h", label: "h-index", value: (t) => t.hIndex, desc: true },
        { key: "name", label: "name", value: (t) => t.name.split(" ").slice(-1)[0].toLowerCase() },
      ]}
      head={(t) => (
        <>
          <div className="cardTitle">
            {t.name} <span className="org">· {t.title}, {t.department}</span>
          </div>
          <div className="cardMeta">
            <span>{t.summary}</span>
          </div>
          <div className="cardMeta">
            <Tags items={t.areas.slice(0, 5)} />
          </div>
        </>
      )}
      side={(t) => (
        <>
          <span className="badge">{UNI_NAME[t.university]}</span>
          <span title={t.citationSource ? `from ${t.citationSource}` : undefined}>{num(t.citations)} cites</span>
          {t.hIndex !== null && <span className="muted">h {t.hIndex}</span>}
        </>
      )}
      body={(t) => (
        <>
          <div className="links">
            <Ext href={t.lab?.url}>{t.lab?.name ?? "lab"} ↗</Ext>
            <Ext href={t.homepage}>homepage ↗</Ext>
            {t.scholar ? (
              <Ext href={t.scholar}>google scholar ↗</Ext>
            ) : (
              <Ext href={`https://scholar.google.com/scholar?q=${encodeURIComponent(`${t.name} ${UNI_NAME[t.university]}`)}`}>
                search scholar ↗
              </Ext>
            )}
            {t.email && <a href={`mailto:${t.email}`}>{t.email}</a>}
          </div>
          <p>{t.details || t.summary}</p>
          <dl className="kv">
            <dt>areas</dt>
            <dd>
              <Tags items={t.areas} />
            </dd>
            <dt>citations</dt>
            <dd>
              {num(t.citations)}
              {t.hIndex !== null && ` · h-index ${t.hIndex}`}
              {t.citationSource && <span className="muted"> ({t.citationSource.replace("_", " ")})</span>}
            </dd>
            {t.undergrads && (
              <>
                <dt>undergrads</dt>
                <dd>{t.undergrads}</dd>
              </>
            )}
          </dl>
          <Sources urls={t.sources} />
        </>
      )}
    />
  );
}

function rankOf(title: string): string {
  const t = title.toLowerCase();
  if (/research/.test(t)) return "research";
  if (/assistant/.test(t)) return "assistant";
  if (/associate/.test(t)) return "associate";
  if (/professor|chair/.test(t)) return "professor";
  return "other";
}

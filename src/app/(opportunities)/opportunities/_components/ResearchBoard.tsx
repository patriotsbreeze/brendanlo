"use client";

import { UNIVERSITIES, type Professor } from "../../../_owner/types";
import { Explorer, type Marks } from "./Explorer";
import { Ext, mailTo, Sources, Tags } from "./kit";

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
      text={(t) => [t.name, UNI_NAME[t.university], t.department, t.title, t.areas.join(" "), t.summary, t.details, t.lab?.name].filter(Boolean).join(" ")}
      filters={[
        {
          key: "university",
          label: "university",
          values: (t) => [t.university],
          order: UNIVERSITIES.map((u) => u.id),
          names: UNI_NAME,
        },
        { key: "field", label: "field", values: (t) => t.fields, order: ["ai", "ml", "cs", "math", "stats"], names: FIELD_NAMES },
        { key: "subject", label: "department", values: (t) => departments(t.department) },
        { key: "title", label: "rank", values: (t) => [rankOf(t.title)], order: ["professor", "associate", "assistant", "research", "other"] },
        { key: "cites", label: "citations", values: (t) => [citationBand(t.citations)], order: ["100k+", "25k–100k", "5k–25k", "1k–5k", "< 1k", "unknown"] },
        {
          key: "has",
          label: "has",
          values: (t) =>
            [t.email && "email", t.scholar && "scholar", t.lab?.url && "lab page", t.undergrads && "undergrad info"].filter(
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
            {t.name} <span className="org">· {rankAndPlace(t.title, t.department)}</span>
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
            {t.email && <a href={`mailto:${mailTo(t.email)}`}>{t.email}</a>}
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

/** Five schools name the same department many ways ("Computer Science
 * Department", "EECS [CS]", "CSAIL PI"), so the filter goes by subject. One person
 * can be in several. */
const SUBJECTS: [string, RegExp][] = [
  ["computer science", /computer science|\bcs\b|csail|informatics institute|ttic|toyota technological/i],
  ["machine learning & AI", /machine learning|artificial intelligence|\bai\b|ai\+d/i],
  ["robotics", /robotics/i],
  ["language technologies", /language technologies/i],
  ["human-computer interaction & media", /human-computer|media lab|media arts/i],
  ["software & society", /software and societal/i],
  ["electrical engineering", /electrical|\bece\b|\bee\b|\beecs\b/i],
  ["math", /math|ccam|\bicme\b/i],
  ["statistics & data science", /statistic|data science|\bdsi\b|\bidss\b|\bsdsc\b/i],
  ["operations research", /operations|management science|\bieor\b/i],
  ["biology & medicine", /bio|medic|health|genetic|neuro|radiolog|nursing|psychiatr|epidemiolog|patholog|cardiolog|oncolog|physiolog|surgery|cognitive|pediatric|ophthalm|ecology/i],
  ["physics & chemistry", /(?<!geo)physics|chemist|astronom|molecular engineering|material/i],
  ["other engineering & earth science", /mechanical|civil|aeronautic|aerospace|environmental|energy|chemical eng|industrial|geophys|planetary|nuclear/i],
  ["business & economics", /business|econom|finance|sloan|booth|tepper|marketing|^management \(|technology and management/i],
  ["social science & policy", /politic|psycholog|policy|sociolog|law\b|urban|education|teachers college|philosoph|linguist|heinz|decision sciences|journalism|comparative media/i],
];

function departments(department: string): string[] {
  const found = SUBJECTS.filter(([, words]) => words.test(department)).map(([name]) => name);
  return found.length > 0 ? found : ["other"];
}

/** "Professor of Statistics", not "Professor of Statistics, Statistics". */
function rankAndPlace(title: string, department: string): string {
  const plain = (s: string) => ` ${s.toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]|—.*$/g, " ").replace(/&/g, " and ").replace(/\bdepartment( of)?\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim()} `;
  const said = plain(title);
  const rest = department.split(";").map((d) => d.trim()).filter((d) => d && !said.includes(plain(d)));
  return [title, rest.join("; ")].filter(Boolean).join(", ");
}

/** By the whole rank, not a word of it: a professor of operations research is not
 * research staff, nor is one who is also an associate dean an associate professor. */
function rankOf(title: string): string {
  const t = title.toLowerCase();
  if (/research (assistant |associate )?prof|research (scientist|faculty|associate)|professor \(research/.test(t)) return "research";
  if (/associate (teaching )?professor/.test(t)) return "associate";
  if (/assistant (teaching )?professor/.test(t)) return "assistant";
  if (/professor|chair/.test(t)) return "professor";
  return "other";
}

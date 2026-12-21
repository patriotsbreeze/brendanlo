import type { Metadata } from "next";
import { digest } from "../../_owner/digest";
import { OLink } from "../../_owner/OLink";
import { isOwner } from "../../_owner/server";

export const metadata: Metadata = { title: { absolute: "opportunities" } };

const TILES: [key: string, name: string, href: string][] = [
  ["professors", "professors", "/opportunities/research"],
  ["nasa", "NASA & labs", "/opportunities/research?view=nasa"],
  ["handshake", "handshake", "/opportunities/handshake"],
  ["internships", "internships", "/opportunities/internships"],
  ["quant", "quant", "/opportunities/quant"],
  ["yc", "yc jobs", "/opportunities/yc"],
  ["startups", "startups", "/opportunities/startups"],
  ["programs", "programs", "/opportunities/programs"],
  ["events", "hackathons & comps", "/opportunities/events"],
];

const TAB_HREF: Record<string, string> = Object.fromEntries(TILES.map(([k, , h]) => [k, h]));

export default async function Page() {
  if (!(await isOwner())) return null;
  const d = await digest(45);
  return (
    <>
      <section className="section">
        <h2>
          everything <small>{d.due.length} due in the next 45 days</small>
        </h2>
        <div className="tiles">
          {TILES.map(([key, name, href]) => (
            <OLink key={key} className="tile" href={href}>
              <b>{d.counts[key as keyof typeof d.counts] ?? 0}</b>
              <span>
                {name}
                {d.qualified[key] !== undefined && ` · ${d.qualified[key]} qualified`}
              </span>
            </OLink>
          ))}
        </div>
      </section>

      {d.due.length > 0 && (
        <section className="section">
          <h2>due soon</h2>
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
                {d.due.map((x) => (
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
                      <OLink href={TAB_HREF[x.tab === "professors" ? "professors" : x.tab] ?? "/opportunities"}>{x.tab}</OLink>
                    </td>
                    <td>{x.mark ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="section">
        <h2>resume &amp; transcript</h2>
        <div className="docs">
          {(
            [
              ["resume.pdf", "resume (cs, dec 2026)"],
              ["transcript.pdf", "unofficial transcript (dec 2026)"],
            ] as const
          ).map(([file, name]) => (
            <figure key={file}>
              <figcaption>
                <span>{name}</span>
                <span className="links">
                  <a href={`/opportunities/api/file/${file}`} target="_blank" rel="noopener noreferrer">
                    open
                  </a>
                  <a href={`/opportunities/api/file/${file}?download=1`}>download</a>
                </span>
              </figcaption>
              <iframe src={`/opportunities/api/file/${file}`} title={name} />
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}

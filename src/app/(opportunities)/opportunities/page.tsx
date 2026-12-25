import type { Metadata } from "next";
import { digest, type Due } from "../../_owner/digest";
import { OLink } from "../../_owner/OLink";
import { isOwner, ownerMade } from "../../_owner/server";
import { TABS } from "../../_owner/types";

export const metadata: Metadata = { title: { absolute: "opportunities" } };

const HREF: Record<string, string> = Object.fromEntries(TABS.map((t) => [t.tab, t.href]));

/** A row's own address, which opens it. */
const rowHref = (tab: string, id: string) => `${HREF[tab] ?? `/opportunities/list/${tab}`}#${encodeURIComponent(id)}`;

function DueTable({ due }: { due: Due[] }) {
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
                <OLink href={rowHref(x.tab, x.id)}>{x.tab}</OLink>
              </td>
              <td>{x.mark ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function Page() {
  if (!(await isOwner())) return null;
  const [d, made] = await Promise.all([digest(45), ownerMade()]);
  // Handshake has hundreds, which would bury the rest: it has a tab for that.
  const now = (x: Due) => x.mark !== null || (x.sure && x.tab !== "handshake" && x.days <= 21);
  const first = d.due.filter(now);
  const rest = d.due.filter((x) => !now(x));
  return (
    <>
      <section className="section">
        <h2>
          everything <small>{d.due.length} due in the next 45 days</small>
        </h2>
        <div className="tiles">
          {TABS.map(({ tab, name, href }) => (
            <OLink key={tab} className="tile" href={href}>
              <b>{d.counts[tab]}</b>
              <span>
                {name}
                {d.qualified[tab] !== undefined && ` · ${d.qualified[tab]} qualified`}
                {d.fresh[tab] > 0 && ` · ${d.fresh[tab]} new`}
              </span>
            </OLink>
          ))}
          {made.map((l) => (
            <OLink key={l.slug} className="tile" href={`/opportunities/list/${l.slug}`}>
              <b>{l.title}</b>
              <span>{l.lede ?? "made by your agent"}</span>
            </OLink>
          ))}
        </div>
      </section>

      {first.length > 0 && (
        <section className="section">
          <h2>
            due soon <small>the next three weeks, and anything you marked</small>
          </h2>
          <DueTable due={first} />
        </section>
      )}
      {rest.length > 0 && (
        <details className="section">
          <summary className="muted">
            {rest.length} more due in the next 45 days: handshake&rsquo;s, the maybes, and later ones
          </summary>
          <DueTable due={rest} />
        </details>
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

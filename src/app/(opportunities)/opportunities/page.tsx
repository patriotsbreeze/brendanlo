import type { Metadata } from "next";
import { digest } from "../../_owner/digest";
import { OLink } from "../../_owner/OLink";
import { isOwner, ownerMade, quietly } from "../../_owner/server";
import { token } from "../../(zetamath)/zetamath/_server/session";
import { TABS } from "../../_owner/types";
import { DueCount, DueLists } from "./_components/DueLists";

export const metadata: Metadata = { title: { absolute: "opportunities" } };

export default async function Page() {
  if (!(await token())) return null;
  const asked = quietly(Promise.all([digest(45), ownerMade()]));
  if (!(await isOwner())) return null;
  const [d, made] = await asked;
  const due = [...d.due, ...d.done];
  return (
    <>
      <section className="section">
        <h2>
          everything <small><DueCount due={due} /> due in the next 45 days</small>
        </h2>
        <div className="tiles">
          {TABS.map(({ tab, name, href }) => (
            <OLink prefetch={false} key={tab} className="tile" href={href}>
              <b>{d.counts[tab]}</b>
              <span>
                {name}
                {d.qualified[tab] !== undefined && ` · ${d.qualified[tab]} qualified`}
                {d.fresh[tab] > 0 && ` · ${d.fresh[tab]} new`}
              </span>
            </OLink>
          ))}
          {made.map((l) => (
            <OLink prefetch={false} key={l.slug} className="tile" href={`/opportunities/list/${l.slug}`}>
              <b>{l.title}</b>
              <span>{l.lede ?? "made by your agent"}</span>
            </OLink>
          ))}
        </div>
      </section>

      <DueLists due={due} />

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
              <iframe src={`/opportunities/api/file/${file}`} title={name} loading="lazy" />
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}

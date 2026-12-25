import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { Refused } from "../../(zetamath)/zetamath/_server/db";
import { token } from "../../(zetamath)/zetamath/_server/session";
import { digest } from "../../_owner/digest";
import { Gate } from "../../_owner/Gate";
import { LogOut } from "../../_owner/LogOut";
import { origin, resourceOf } from "../../_owner/agent/oauth";
import { CHANGES, ownerAgents, ownerChanges, ownerDocs, quietly, siteBase, whoami } from "../../_owner/server";
import { TABS } from "../../_owner/types";
import { Agents } from "./_components/Agents";
import { ROUTES, SECTIONS, SHORT_LINKS, SITE, type Page } from "./_lib/sitemap";

export const metadata: Metadata = { title: { absolute: "admin" } };

const TAB = new Map<string, (typeof TABS)[number]>(TABS.map((t) => [t.tab, t]));

function PageLink({ page, base }: { page: Page; base: string }) {
  return (
    <li>
      <a href={`${base}${page.path}`} className={page.private ? "lock" : undefined}>
        {page.name}
      </a>
      <code className="muted">{page.path}</code>
      {page.note && <span className="muted tiny">{page.note}</span>}
    </li>
  );
}

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Null if it can't be had. One part failing mustn't take the rest with it: cutting an
 * agent off is here, and what it wrote may be what is failing. */
async function orNull<T>(what: string, get: Promise<T>): Promise<T | null> {
  try {
    return await get;
  } catch (e) {
    unstable_rethrow(e);
    // Someone else's account, who is shown none of it.
    if (e instanceof Refused && e.code === "not_owner") return null;
    console.error(`admin ${what}:`, e);
    return null;
  }
}

const Missing = ({ what }: { what: string }) => <p className="problemNote">couldn&rsquo;t load {what}. reload to try again.</p>;

const everything = () =>
  Promise.all([
    orNull("lists", digest(30)),
    orNull("files", ownerDocs()),
    siteBase(),
    orNull("agents", ownerAgents()),
    orNull("changes", ownerChanges()),
  ]);

export default async function AdminPage() {
  // Asked for alongside who it is: the database gives it to nobody but the owner.
  const asked = (await token()) ? quietly(everything()) : null;
  const who = await whoami();
  if (who.state !== "owner") {
    return (
      <div className="page">
        <Gate state={who.state} name="admin" />
      </div>
    );
  }
  const [d, docs, base, agents, changes] = await (asked ?? everything());
  const markCounts = new Map<string, number>();
  for (const m of d?.marks ?? []) markCounts.set(m.status, (markCounts.get(m.status) ?? 0) + 1);

  return (
    <div className="page wide">
      <header className="top">
        <span className="mark">admin</span>
        <nav className="tabs" aria-label="admin">
          <a href={`${base}/`}>home</a>
          <a href={`${base}/opportunities`}>opportunities</a>
          <a href={`${base}/zetamath`}>zetamath</a>
          <a href={`${base}/trader`}>trader</a>
        </nav>
      </header>
      <main>
        <section className="section">
          <h2>
            opportunities {d && <small>{d.due.length} due in the next 30 days</small>}
          </h2>
          {!d && <Missing what="the lists" />}
          <div className="tiles">
            {Object.entries(d?.counts ?? {}).map(([tab, n]) => (
              <a key={tab} className="tile" href={`${base}${TAB.get(tab)?.href ?? `/opportunities/${tab}`}`}>
                <b>{n}</b>
                <span>
                  {TAB.get(tab)?.name ?? tab}
                  {d?.qualified[tab] !== undefined && ` · ${d.qualified[tab]} qualified`}
                </span>
              </a>
            ))}
          </div>
          {d && d.due.length > 0 && (
            <div className="scrollX">
              <table className="table">
                <thead>
                  <tr>
                    <th>due</th>
                    <th>what</th>
                    <th>tab</th>
                    <th>marked</th>
                  </tr>
                </thead>
                <tbody>
                  {d.due.slice(0, 25).map((x) => (
                    <tr key={`${x.tab}/${x.id}`}>
                      <td className={x.days <= 7 ? "soon" : undefined}>
                        {x.deadline} ({x.days === 0 ? "today" : `${x.days}d`})
                      </td>
                      <td>
                        {x.url ? <a href={x.url}>{x.title}</a> : x.title} <span className="muted">{x.org}</span>
                      </td>
                      <td>{x.tab}</td>
                      <td>{x.mark ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {markCounts.size > 0 && (
            <p className="muted">
              marked: {[...markCounts].map(([s, n]) => `${n} ${s}`).join(" · ")}
            </p>
          )}
        </section>

        <section className="section">
          <h2>
            claude <small>what it changed, and whether it still can</small>
          </h2>
          {!agents && <Missing what="who is let in" />}
          {!changes && <Missing what="what has changed" />}
          <Agents agents={agents} changes={changes ?? []} page={CHANGES} address={resourceOf(origin(null))} />
        </section>

        <section className="section">
          <h2>
            every page <small>{SITE.replace("https://", "")}</small>
          </h2>
          <div className="cols">
            {SECTIONS.map((s) => (
              <div key={s.name}>
                <h3>{s.name}</h3>
                <p className="muted tiny">{s.about}</p>
                <ul className="linkList">
                  {s.pages.map((p) => (
                    <PageLink key={p.path} page={p} base={base} />
                  ))}
                </ul>
                {s.more?.map((m) => (
                  <details key={m.name}>
                    <summary className="muted">{m.name}</summary>
                    <ul className="linkList">
                      {m.pages.map((p) => (
                        <PageLink key={p.path} page={p} base={base} />
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>short names &amp; redirects</h2>
          <ul className="linkList cols">
            {SHORT_LINKS.map((l) => (
              <li key={l.host}>
                <a href={`https://${l.host}`}>{l.host}</a>
                <span className="muted tiny">{l.shows}</span>
              </li>
            ))}
          </ul>
          <div className="scrollX">
            <table className="table">
              <thead>
                <tr>
                  <th>from</th>
                  <th>to</th>
                  <th>how</th>
                </tr>
              </thead>
              <tbody>
                {ROUTES.map((r) => (
                  <tr key={r.from}>
                    <td className="mono">{r.from}</td>
                    <td className="mono">{r.to}</td>
                    <td>{r.kind === "shows" ? "rewrite (address stays)" : r.kind === "redirect" ? "307 redirect" : "api"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section">
          <h2>
            private files <small>supabase owner_docs</small>
          </h2>
          {!docs ? (
            <Missing what="the files" />
          ) : docs.length === 0 ? (
            <p className="muted">none uploaded yet. run scripts/upload-opportunities.mts.</p>
          ) : (
            <table className="table">
              <tbody>
                {docs.map((f) => (
                  <tr key={f.name}>
                    <td className="mono">{f.name}</td>
                    <td>{kb(f.bytes)}</td>
                    <td className="muted">{f.updated_at.slice(0, 16).replace("T", " ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="section">
          <h2>tools</h2>
          <ul className="linkList cols">
            <li>
              <a href="https://github.com/patriotsbreeze/brendanlo">github repo</a>
            </li>
            <li>
              <a href="https://vercel.com/dashboard">vercel</a>
            </li>
            <li>
              <a href="https://supabase.com/dashboard/project/qsgcljgkbtenripxkegb">supabase (zetamath)</a>
            </li>
            <li>
              <a href="https://app.joinhandshake.com/stu/postings">handshake</a>
            </li>
            <li>
              <a href="https://www.ycombinator.com/jobs">yc jobs</a>
            </li>
            <li>
              <a href="https://search.google.com/search-console">search console</a>
            </li>
          </ul>
        </section>
      </main>
      <footer className="footer">
        <span>
          logged in as {who.account.username} (owner). <LogOut />
        </span>
      </footer>
    </div>
  );
}

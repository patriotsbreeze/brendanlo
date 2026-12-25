import { bits, type SitePage } from "../../_owner/site";

/* Any page made of words: the home page and those at /p/<name>. */

function Text({ children }: { children: string }) {
  return bits(children).map((b, i) =>
    typeof b === "string" ? (
      b
    ) : (
      <a key={i} href={b.url} {...away(b.url)}>
        {b.text}
      </a>
    ),
  );
}

/** Another site, or a file, opens beside this one. */
const away = (url: string) =>
  /^https:/.test(url) || /\.pdf$/i.test(url) ? { target: "_blank", rel: "noopener noreferrer" } : {};

export function Words({ page, children }: { page: SitePage; children?: React.ReactNode }) {
  return (
    <main>
      <div className="headerRow">
        <h1>{page.name}</h1>
        {page.aside && <span className="aside">{page.aside}</span>}
      </div>

      {page.links && (
        <p className="links">
          {page.links.map((l, i) => (
            <span key={i}>
              {i > 0 && <span className="sep">|</span>}
              <a href={l.url} {...away(l.url)}>
                {l.text}
              </a>
            </span>
          ))}
        </p>
      )}

      {page.intro && (
        <p className="bio">
          <Text>{page.intro}</Text>
        </p>
      )}

      {page.sections.map((s, i) => (
        <section key={i}>
          <h2>{s.title}</h2>
          {s.text?.split(/\n{2,}/).map((p, j) => (
            <p key={j}>
              <Text>{p}</Text>
            </p>
          ))}
          {s.points && (
            <ul>
              {s.points.map((p, j) => (
                <li key={j}>
                  <Text>{typeof p === "string" ? p : p.text}</Text>
                  {typeof p !== "string" && (
                    <ul>
                      {p.points.map((q, k) => (
                        <li key={k}>
                          <Text>{q}</Text>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {children}
    </main>
  );
}

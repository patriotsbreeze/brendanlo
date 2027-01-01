import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FirmProgress } from "../../_components/FirmProgress";
import { TLink } from "../../_components/TLink";
import { firmBySlug, FIRMS } from "../../_content/firms";
import { drillById, drillsOfFirm } from "../../_lib/drills";
import { Named } from "./Named";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return FIRMS.map((f) => ({ slug: f.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const firm = firmBySlug((await params).slug);
  if (!firm) return {};
  return {
    title: firm.name,
    description: `how ${firm.name} hires traders: ${firm.process.map((s) => s.stage.toLowerCase()).join(", ")}. every test and how to get very good at it.`,
    alternates: { canonical: `/trader/firms/${firm.slug}` },
  };
}

export default async function FirmPage({ params }: Props) {
  const firm = firmBySlug((await params).slug);
  if (!firm) notFound();
  const drills = drillsOfFirm(firm.slug);
  return (
    <article>
      <p className="kicker">
        <TLink href="/trader/firms">firms</TLink> / {firm.kind}
      </p>
      <h1>{firm.name}</h1>
      <p className="lede">{firm.about}</p>
      <dl className="facts">
        <dt>based</dt>
        <dd>{firm.hq}</dd>
        <dt>offices</dt>
        <dd>{firm.offices.join(", ")}</dd>
        <dt>roles</dt>
        <dd>{firm.roles.join(", ")}</dd>
        {firm.timeline && (
          <>
            <dt>timeline</dt>
            <dd>{firm.timeline}</dd>
          </>
        )}
      </dl>

      <section className="section">
        <h2>practise it</h2>
        {drills.length > 0 ? (
          <FirmProgress drills={drills} />
        ) : (
          <p>
            {firm.name} gives no timed test to simulate, so practise what its plan below names: the drills, and
            the market-making games.
          </p>
        )}
        <p>
          <TLink href={`/trader/stats/firms/${firm.slug}`}>your {firm.name} stats</TLink>
          <span className="note">
            {" "}
            · readiness, weak spots on the skills it tests down to the kind of question, and each test over time
          </span>
        </p>
      </section>

      <section className="section">
        <h2>the process</h2>
        <ol className="steps-list">
          {firm.process.map((s) => (
            <li key={s.stage}>
              <h3>{s.stage}</h3>
              <p>
                <Named text={s.what} />
              </p>
              {s.format && (
                <p className="note">
                  <Named text={s.format} />
                </p>
              )}
              {s.tips && s.tips.length > 0 && (
                <ul>
                  {s.tips.map((t) => (
                    <li key={t}>
                      <Named text={t} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </section>

      {firm.tests.length > 0 && (
        <section className="section">
          <h2>the tests, and how to get very good at each</h2>
          {firm.tests.map((t) => {
            const drill = t.drill ? drillById(t.drill) : null;
            return (
              <div key={t.name} className="testGuide" id={t.drill ?? undefined}>
                <h3>
                  {t.name}
                  {t.official && <span className="note"> · {t.official}</span>}
                </h3>
                <p className="note">{t.when}</p>
                <p className="callout">
                  <Named text={t.format} />
                </p>
                <p>
                  {t.covers.map((c) => (
                    <span key={c} className="pill">
                      {c}
                    </span>
                  ))}
                </p>
                {t.strategy.length > 0 && (
                  <>
                    <p>
                      <strong>how to max it</strong>
                    </p>
                    <ol>
                      {t.strategy.map((s) => (
                        <li key={s}>
                          <Named text={s} />
                        </li>
                      ))}
                    </ol>
                  </>
                )}
                {t.traps.length > 0 && (
                  <p className="note">
                    <strong>traps:</strong> {t.traps.join(" · ")}
                  </p>
                )}
                {t.target && (
                  <p className="note">
                    <strong>a strong score:</strong> {t.target}
                  </p>
                )}
                {t.samples.length > 0 && (
                  <details className="more">
                    <summary>
                      {t.samples.length} example {t.samples.length === 1 ? "question" : "questions"}
                    </summary>
                    {t.samples.map((s) => (
                      <div key={s.q} className="callout">
                        <p>{s.q}</p>
                        <p className="note">
                          <strong>{s.a}</strong>. {s.how}
                        </p>
                      </div>
                    ))}
                  </details>
                )}
                {drill && (
                  <p>
                    <TLink className="button small" href={`/trader/drills/${drill.id}`}>
                      take the {drill.name} simulator
                    </TLink>
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {firm.interviews.length > 0 && (
        <section className="section">
          <h2>the interviews</h2>
          {firm.interviews.map((iv) => (
            <div key={iv.round} className="testGuide">
              <h3>{iv.round}</h3>
              <p className="note">{iv.format}</p>
              <p>
                {iv.topics.map((t) => (
                  <span key={t} className="pill">
                    {t}
                  </span>
                ))}
              </p>
              {iv.examples.length > 0 && (
                <details className="more">
                  <summary>
                    {iv.examples.length} example {iv.examples.length === 1 ? "question" : "questions"}
                  </summary>
                  {iv.examples.map((e) => (
                    <div key={e.q} className="callout">
                      <p>{e.q}</p>
                      <p className="note">{e.a}</p>
                    </div>
                  ))}
                </details>
              )}
            </div>
          ))}
        </section>
      )}

      <section className="section">
        <h2>what they screen for</h2>
        <ul>
          {firm.screensFor.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h2>the plan</h2>
        <ol>
          {firm.plan.map((s) => (
            <li key={s}>
              <Named text={s} />
            </li>
          ))}
        </ol>
      </section>

      {firm.disagreements && firm.disagreements.length > 0 && (
        <section className="section">
          <h2>where sources disagree</h2>
          <ul>
            {firm.disagreements.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="section">
        <h2>sources</h2>
        <p className="note">checked {firm.checked}. written in our own words from these:</p>
        <ul className="note">
          {firm.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} rel="noopener noreferrer">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

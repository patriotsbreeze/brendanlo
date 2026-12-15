import type { Metadata } from "next";
import { OverviewStats } from "./_components/OverviewStats";
import { TLink, ZetamathLink } from "./_components/TLink";
import { FIRMS } from "./_content/firms";
import { LESSONS } from "./_content/lessons";
import { FIRM_DRILLS } from "./_lib/drills";
import { AREAS } from "./_lib/skills";

export const metadata: Metadata = {
  title: { absolute: "trader" },
  description:
    "practice for trading-firm online tests: optiver, sig, jane street, citadel securities and more. every firm's process, a simulator of each test, lessons, and stats that find your weak spots.",
  alternates: { canonical: "/trader" },
};

export default function Overview() {
  const withTests = FIRMS.filter((f) => FIRM_DRILLS.some((d) => d.firm === f.slug));
  return (
    <>
      <h1>get very good at trading-firm tests</h1>
      <p className="lede">
        every firm&rsquo;s hiring process, a simulator of each online test it gives (same number of questions, same
        clock, same negative marking), lessons on every kind of question, and stats that find where you&rsquo;re weak
        and send you to fix it. {FIRMS.length} firms, {FIRM_DRILLS.length} simulators.
      </p>

      <OverviewStats />

      <section className="section">
        <h2>how to use it</h2>
        <ol className="steps-list">
          <li>
            <h3>pick a firm</h3>
            <p>
              read <TLink href="/trader/firms">its guide</TLink>: the whole process, each test&rsquo;s real numbers, and
              what a strong score is.
            </p>
          </li>
          <li>
            <h3>take its simulators cold</h3>
            <p>a baseline under the real clock and scoring. the review shows the fast way for every question.</p>
          </li>
          <li>
            <h3>fix the weak spots</h3>
            <p>
              <TLink href="/trader/stats">stats</TLink> ranks the skills that cost you the most, each with a focus drill
              and <TLink href="/trader/learn">a lesson</TLink>. do those, then retake the simulator.
            </p>
          </li>
          <li>
            <h3>keep the arithmetic sharp</h3>
            <p>
              two minutes on <ZetamathLink>zetamath</ZetamathLink>{" "}a day: same account, so it&rsquo;s one login.
            </p>
          </li>
        </ol>
      </section>

      <section className="section">
        <h2>firms with simulators</h2>
        <ul className="cards">
          {withTests.map((f) => (
            <li key={f.slug}>
              <TLink className="card" href={`/trader/firms/${f.slug}`}>
                <h3>{f.name}</h3>
                <p className="note">
                  {FIRM_DRILLS.filter((d) => d.firm === f.slug)
                    .map((d) => d.name)
                    .join(" · ")}
                </p>
              </TLink>
            </li>
          ))}
        </ul>
        <p>
          <TLink href="/trader/firms">every firm →</TLink>
        </p>
      </section>

      <section className="section">
        <h2>the kinds of question</h2>
        <ul className="cards">
          {LESSONS.map((l) => (
            <li key={l.area}>
              <TLink className="card" href={`/trader/learn/${l.area}`}>
                <h3>{AREAS[l.area].name}</h3>
                <p className="note">{AREAS[l.area].blurb}</p>
              </TLink>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

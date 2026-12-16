import type { Metadata } from "next";
import { TLink } from "../_components/TLink";
import { FIRMS } from "../_content/firms";
import { drillsOfFirm } from "../_lib/drills";

export const metadata: Metadata = {
  title: "firms",
  description: "how each trading firm hires: every online test, interview and game, and how to get very good at each.",
  alternates: { canonical: "/trader/firms" },
};

export default function FirmsTab() {
  return (
    <>
      <h1>firms</h1>
      <p className="lede">
        each firm&rsquo;s whole process, from the application to the superday: the online tests with their real
        numbers, what the interviews ask, and a plan. where a test can be simulated, there is a simulator with the same
        clock and scoring.
      </p>
      <ul className="cards">
        {FIRMS.map((f) => {
          const drills = drillsOfFirm(f.slug);
          return (
            <li key={f.slug}>
              <TLink className="card" href={`/trader/firms/${f.slug}`}>
                <p className="kicker">
                  {f.short} · {f.kind}
                </p>
                <h3>{f.name}</h3>
                <p className="note">{f.offices.slice(0, 3).join(" · ")}</p>
                <p className="note">
                  {f.tests.length === 0
                    ? "no online test: interviews and games"
                    : `${f.tests.length} ${f.tests.length === 1 ? "test" : "tests"}`}
                  {drills.length > 0 && `, ${drills.length} ${drills.length === 1 ? "simulator" : "simulators"}`}
                </p>
              </TLink>
            </li>
          );
        })}
      </ul>
    </>
  );
}

import type { Metadata } from "next";
import { TLink } from "../_components/TLink";
import { LESSONS } from "../_content/lessons";
import { AREAS, skillsIn } from "../_lib/skills";

export const metadata: Metadata = {
  title: "learn",
  description: "how to get very fast at each kind of trading-test question: mental math, sequences, probability, estimation, arbitrage, market making.",
  alternates: { canonical: "/trader/learn" },
};

export default function LearnTab() {
  return (
    <>
      <h1>learn</h1>
      <p className="lede">
        every firm&rsquo;s tests are built from the same few kinds of question. get very good at these and every test
        gets easier. each lesson: what the tests look for, tactics in order of payoff, every kind of question worked,
        the traps, and a routine.
      </p>
      <ul className="cards">
        {LESSONS.map((l) => (
          <li key={l.area}>
            <TLink className="card" href={`/trader/learn/${l.area}`}>
              <h3>{l.title}</h3>
              <p className="note">{AREAS[l.area].blurb}</p>
              <p className="note">{skillsIn(l.area).length} kinds of question</p>
            </TLink>
          </li>
        ))}
      </ul>
    </>
  );
}

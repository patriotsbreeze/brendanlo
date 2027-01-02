import type { Metadata } from "next";
import { DrillList } from "../_components/DrillList";
import { firmBySlug, FIRMS } from "../_content/firms";
import { IntentLink } from "../firms/IntentLink";
import { FIRM_DRILLS, FOCUS_DRILLS } from "../_lib/drills";
import { MARKET_DRILLS } from "../_lib/market";
import { AREAS, skillOf, type Area } from "../_lib/skills";

export const metadata: Metadata = {
  title: "drills",
  description:
    "simulators of trading firms' online tests, with the real clock and scoring, and one-skill drills for your weak spots.",
  alternates: { canonical: "/trader/drills" },
};

/** "jane-street" to "Jane Street", for a firm with no guide yet. */
const pretty = (slug: string) =>
  slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");

export default function DrillsTab() {
  // Firms in the order the firms page has them; any without a guide after.
  const rank = (slug: string) => {
    const i = FIRMS.findIndex((f) => f.slug === slug);
    return i < 0 ? FIRMS.length : i;
  };
  const firms = [...new Set(FIRM_DRILLS.flatMap((d) => (d.firm ? [d.firm] : [])))].sort((a, b) => rank(a) - rank(b));

  const areas = (Object.keys(AREAS) as Area[])
    .map((area) => ({
      area,
      drills: FOCUS_DRILLS.filter((d) => skillOf(d.options.skills?.[0] ?? "")?.area === area),
    }))
    .filter((g) => g.drills.length > 0);
  const focus = FOCUS_DRILLS[0];
  // Their clock goes by area: a ranking takes longer than a sum.
  const clocks = FOCUS_DRILLS.map((d) => d.seconds / 60);

  return (
    <>
      <h1>drills</h1>
      <p className="lede">
        each firm&rsquo;s online tests as simulators, with the same number of questions, clock, scoring and skip rule
        as the real thing as near as is known. then drills of one skill at a time, for the weak spots the stats find.
      </p>
      <p className="note jumpLinks">
        <a href="#firm-tests">firm tests</a>
        {MARKET_DRILLS.length > 0 && (
          <>
            {" · "}
            <a href="#market-making">market making</a>
          </>
        )}
        {" · "}
        <a href="#one-skill">one skill at a time</a>
      </p>

      <section className="section" aria-labelledby="firm-tests">
        <h2 id="firm-tests">firm tests</h2>
        {firms.map((slug) => (
          <div key={slug} className="drillGroup">
            <h3>
              {/* The cards are what this page is for: a guide is fetched when reached for. */}
              <IntentLink href={`/trader/firms/${slug}`}>{firmBySlug(slug)?.name ?? pretty(slug)}</IntentLink>
            </h3>
            <DrillList drills={FIRM_DRILLS.filter((d) => d.firm === slug)} />
          </div>
        ))}
      </section>

      {MARKET_DRILLS.length > 0 && (
        <section className="section" aria-labelledby="market-making">
          <h2 id="market-making">market making</h2>
          <p className="note">{AREAS.mm.blurb}: the &ldquo;make me a market&rdquo; game firms play in interviews.</p>
          <DrillList drills={MARKET_DRILLS} />
        </section>
      )}

      {focus && (
        <section className="section" aria-labelledby="one-skill">
          <h2 id="one-skill">one skill at a time</h2>
          <p className="note">
            {focus.questions} questions on one skill in {Math.min(...clocks)} to {Math.max(...clocks)} minutes,
            depending on the skill
            {focus.scoring.wrong === 0 ? ", nothing taken off for a wrong answer" : ""}. the stats tab sends you to the
            ones you are slowest or least accurate at.
          </p>
          {areas.map(({ area, drills }) => (
            <div key={area} className="drillGroup">
              <h3>{AREAS[area].name}</h3>
              <p className="note">{AREAS[area].blurb}</p>
              <DrillList drills={drills} compact />
            </div>
          ))}
        </section>
      )}
    </>
  );
}

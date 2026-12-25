import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lesson } from "../../_components/Lesson";
import { DrillRunner } from "../../_components/DrillRunner";
import { TLink } from "../../_components/TLink";
import { firmBySlug } from "../../_content/firms";
import { ALL_DRILLS, drillById, type DrillSpec } from "../../_lib/drills";
import { ENGINES } from "../../_lib/engines";
import { asksOf } from "../../_lib/make";
import { rng } from "../../_lib/questions";
import { AREAS, skillOf, type Area } from "../../_lib/skills";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return ALL_DRILLS().map((d) => ({ id: d.id }));
}

export const dynamicParams = false;

const pretty = (slug: string) =>
  slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");

const firmName = (slug: string) => firmBySlug(slug)?.name ?? pretty(slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const drill = drillById((await params).id);
  if (!drill) return {};
  return {
    title: drill.firm ? `${drill.name}, ${firmName(drill.firm)}` : drill.name,
    description: drill.blurb,
    alternates: { canonical: `/trader/drills/${drill.id}` },
  };
}

const ENGINE_AREA: Record<Exclude<DrillSpec["engine"], "mix">, Area> = {
  math: "math",
  sequence: "seq",
  probability: "prob",
  interval: "est",
  rank: "rank",
  orderbook: "arb",
  memory: "cog",
  market: "mm",
};

/** The areas a drill's questions come from: one for most drills, each one a
 * test with sections asks (read off a sample of its questions). */
function areasOf(drill: DrillSpec): Area[] {
  if (drill.engine !== "mix") return [ENGINE_AREA[drill.engine]];
  const seen: Area[] = [];
  try {
    const r = rng(1);
    for (let i = 0; i < drill.questions; i++) {
      const area = skillOf(ENGINES.mix.make(r, i, drill.options).skill)?.area;
      if (area && !seen.includes(area)) seen.push(area);
    }
  } catch {
    // No lessons rather than no page.
  }
  return seen;
}

const MINUS = "−";
const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `${MINUS}${-v}` : "0");
const pct = (v: number) => `${Math.round(v * 100)}%`;
const round1 = (v: number) => Math.round(v * 10) / 10;

function span(seconds: number): string {
  if (seconds < 120 && seconds % 60 !== 0) return `${seconds} seconds`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${s} s` : `${m} ${m === 1 ? "minute" : "minutes"}`;
}

function scoringFact(d: DrillSpec): string {
  const { right, wrong, skip } = d.scoring;
  if (d.engine === "interval") return `up to ${signed(right)} for bounds that hold the answer, more the tighter; ${signed(wrong)} for a miss`;
  if (d.engine === "orderbook") return `${signed(right)} for an arbitrage; a wrong submit costs only time`;
  if (d.engine === "rank") return `${signed(right)} for a fully right order, ${signed(wrong)} otherwise`;
  return d.skip === "none" && !d.perQuestion
    ? `${signed(right)} right, ${signed(wrong)} wrong`
    : `${signed(right)} right, ${signed(wrong)} wrong, ${signed(skip)} skipped`;
}

function skipFact(d: DrillSpec): string {
  if (d.skip === "skip") return "skip any question; it does not come back";
  if (d.skip === "return") return "skipped questions come back at the end, while the clock runs";
  return d.perQuestion ? "none: answer, or wait out the question's clock" : "none: answer each one to move on";
}

export default async function DrillPage({ params }: Props) {
  const drill = drillById((await params).id);
  if (!drill) notFound();
  const market = drill.engine === "market";
  const areas = areasOf(drill);
  const max = drill.questions * drill.scoring.right;

  return (
    <article>
      <p className="kicker">
        <TLink href="/trader/drills">drills</TLink> /{" "}
        {drill.firm ? (
          <TLink href={`/trader/firms/${drill.firm}`}>{firmName(drill.firm)}</TLink>
        ) : market ? (
          "market making"
        ) : (
          `one skill, ${AREAS[areas[0] ?? "math"].name}`
        )}
      </p>
      <h1>{drill.name}</h1>
      <p className="lede">{drill.blurb}</p>
      <dl className="facts">
        {drill.firm && (
          <>
            <dt>firm</dt>
            <dd>
              <TLink href={`/trader/firms/${drill.firm}`}>{firmName(drill.firm)}</TLink>
            </dd>
          </>
        )}
        {drill.official && (
          <>
            <dt>its own name</dt>
            <dd>{drill.official}</dd>
          </>
        )}
        <dt>{market ? "rounds" : "questions"}</dt>
        <dd>{drill.questions}</dd>
        <dt>time</dt>
        <dd>
          {span(drill.seconds)}
          {drill.perQuestion
            ? `, at most ${span(drill.perQuestion)} on each`
            : market
              ? ""
              : `, about ${round1(drill.seconds / drill.questions)} s a question`}
        </dd>
        {!market && (
          <>
            <dt>scoring</dt>
            <dd>{scoringFact(drill)}</dd>
            <dt>skipping</dt>
            <dd>{skipFact(drill)}</dd>
          </>
        )}
        <dt>{drill.firm ? "a strong score" : "aim for"}</dt>
        <dd>
          {pct(drill.target)}
          {!market && ` (${Math.round(drill.target * max * 100) / 100} of ${max})`}
        </dd>
      </dl>

      <p className="note">
        <TLink href={`/trader/stats/drills/${drill.id}`}>your stats on it</TLink>: score over time, weak kinds of
        question, where the points go.
      </p>

      {areas.map((area) => (
        <Lesson key={area} area={area} compact />
      ))}

      <DrillRunner spec={drill} asks={drill.engine === "market" ? null : asksOf(drill, ENGINES[drill.engine])} />
    </article>
  );
}

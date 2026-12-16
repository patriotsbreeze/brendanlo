import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TestStats } from "../../../_components/stats/TestStats";
import { TLink } from "../../../_components/TLink";
import { firmBySlug } from "../../../_content/firms";
import { ALL_DRILLS, drillById } from "../../../_lib/drills";
import { prettyFirm } from "../../../_lib/stats";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return ALL_DRILLS().map((d) => ({ id: d.id }));
}

export const dynamicParams = false;

const firmName = (slug: string) => firmBySlug(slug)?.name ?? prettyFirm(slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const drill = drillById((await params).id);
  if (!drill) return {};
  const name = drill.firm ? `${drill.name}, ${firmName(drill.firm)}` : drill.name;
  return {
    title: `stats: ${name}`,
    description: `your stats on ${name}: score over time, weak skills and kinds of question, where the points go, and pace from the first question to the last.`,
    alternates: { canonical: `/trader/stats/drills/${drill.id}` },
    robots: { index: false, follow: true },
  };
}

/** One test's or drill's own stats. The attempts are only known in the
 * browser, so the page is its frame and TestStats fills it in. */
export default async function DrillStatsPage({ params }: Props) {
  const drill = drillById((await params).id);
  if (!drill) notFound();
  const firm = drill.firm ? firmName(drill.firm) : null;
  return (
    <article>
      <p className="kicker">
        <TLink href="/trader/stats">stats</TLink> /{" "}
        {drill.firm ? (
          <TLink href={`/trader/stats/firms/${drill.firm}`}>{firm}</TLink>
        ) : drill.engine === "market" ? (
          "market making"
        ) : (
          "one skill"
        )}
      </p>
      <h1>
        {drill.name}
        {drill.official && <span className="note"> · {drill.official}</span>}
      </h1>
      <p className="lede">{drill.blurb}</p>
      <p className="note tsLinks">
        <TLink href={`/trader/drills/${drill.id}`}>take it</TLink>
        {drill.firm && firmBySlug(drill.firm) && (
          <>
            {" · "}
            <TLink href={`/trader/firms/${drill.firm}#${drill.id}`}>how to get very good at it</TLink>
          </>
        )}
      </p>
      <Suspense fallback={<p className="lede holding">loading attempts…</p>}>
        <TestStats id={drill.id} firm={firm} />
      </Suspense>
    </article>
  );
}

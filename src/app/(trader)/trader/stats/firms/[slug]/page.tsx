import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FirmStats } from "../../../_components/stats/FirmStats";
import { TLink } from "../../../_components/TLink";
import { firmBySlug, FIRMS } from "../../../_content/firms";
import { firmPrepOf } from "../../../_lib/firmPrep";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return FIRMS.map((f) => ({ slug: f.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const firm = firmBySlug((await params).slug);
  if (!firm) return {};
  return {
    title: `stats: ${firm.name}`,
    description: `your ${firm.name} stats: readiness for its tests, weak spots on the skills it tests down to the kind of question, and each test over time.`,
    alternates: { canonical: `/trader/stats/firms/${firm.slug}` },
    robots: { index: false, follow: true },
  };
}

/** One firm's stats. What they cover (its tests, the drills its guide names,
 * the skills those ask) is worked out here, when the page is built; the
 * attempts are only known in the browser, so FirmStats fills in the rest. */
export default async function FirmStatsPage({ params }: Props) {
  const firm = firmBySlug((await params).slug);
  const prep = firm ? firmPrepOf(firm.slug) : null;
  if (!firm || !prep) notFound();
  const tests = prep.own.length;
  return (
    <article>
      <p className="kicker">
        <TLink href="/trader/stats">stats</TLink> / <TLink href="/trader/stats#firms">firms</TLink>
      </p>
      <h1>{firm.name}</h1>
      <p className="lede">
        {tests > 0
          ? `your practice for ${firm.name}: its ${tests === 1 ? "test" : `${tests} tests`}, the ${prep.prep.length} drills its guide sends you to, and every answer on the ${prep.skills.length} skills they ask.`
          : `${firm.name} has no test to simulate, so this follows what its guide sends you to: ${prep.prep.length} drills, and every answer on the ${prep.skills.length} skills they ask.`}
      </p>
      <p className="note tsLinks">
        <TLink href={`/trader/firms/${firm.slug}`}>the {firm.name} guide</TLink>
      </p>
      <Suspense fallback={<p className="lede holding">loading attempts…</p>}>
        <FirmStats prep={prep} />
      </Suspense>
    </article>
  );
}

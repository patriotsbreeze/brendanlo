import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Professor, type Program } from "../../../_owner/types";
import { JobBoard } from "../_components/JobBoard";
import { OLink } from "../../../_owner/OLink";
import { ResearchBoard } from "../_components/ResearchBoard";

export const metadata: Metadata = { title: "research" };

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const nasa = (await searchParams).view === "nasa";
  const [profs, labs] = await Promise.all([
    nasa ? null : tabData<Professor>("professors", DOCS.professors),
    nasa ? tabData<Program>("nasa", DOCS.nasa) : null,
  ]);
  return (
    <>
      <nav className="spans" aria-label="research view">
        <OLink prefetch={false} href="/opportunities/research" className="link" aria-pressed={!nasa}>
          professors
        </OLink>
        <OLink prefetch={false} href="/opportunities/research?view=nasa" className="link" aria-pressed={nasa}>
          NASA &amp; national labs
        </OLink>
      </nav>
      {profs && (
        <>
          <p className="lede">
            AI, ML, CS, math and stats faculty at UChicago (with TTIC), Stanford, CMU, MIT and Columbia. citation counts
            are from google scholar where its profile could be read, else OpenAlex; the source is on each.
          </p>
          <ResearchBoard items={profs.items} marks={profs.marks} />
        </>
      )}
      {labs && (
        <>
          <p className="lede">
            NASA internships (OSTEM, JPL), and national-lab and federal research programs. many need US citizenship:
            it&rsquo;s on each.
          </p>
          <JobBoard variant="nasa" items={labs.items} marks={labs.marks} />
        </>
      )}
    </>
  );
}

import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Program } from "../../../_owner/types";
import { JobBoard } from "../_components/JobBoard";

export const metadata: Metadata = { title: "programs" };

export default async function Page() {
  const { items, marks } = await tabData<Program>("programs", DOCS.programs);
  return (
    <>
      <p className="lede">research programs (REUs, SURF, national labs), early-talent internship programs and fellowships.</p>
      <JobBoard variant="programs" items={items} marks={marks} />
    </>
  );
}

import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Job } from "../../../_owner/types";
import { JobBoard } from "../_components/JobBoard";

export const metadata: Metadata = { title: "internships" };

export default async function Page() {
  const { items, marks } = await tabData<Job>("internships", DOCS.internships);
  return (
    <>
      <p className="lede">summer 2027 software, AI/ML, research and engineering internships from across the web, checked for whether a first-year can apply.</p>
      <JobBoard variant="internships" items={items} marks={marks} />
    </>
  );
}

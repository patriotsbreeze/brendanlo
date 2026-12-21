import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Job } from "../../../_owner/types";
import { JobBoard } from "../_components/JobBoard";

export const metadata: Metadata = { title: "yc jobs" };

export default async function Page() {
  const { items, marks } = await tabData<Job>("yc", DOCS.yc);
  return (
    <>
      <p className="lede">engineering, AI and data internships at Y Combinator companies.</p>
      <JobBoard variant="yc" items={items} marks={marks} />
    </>
  );
}

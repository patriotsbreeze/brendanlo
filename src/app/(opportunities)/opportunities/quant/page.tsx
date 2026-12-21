import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Job } from "../../../_owner/types";
import { JobBoard } from "../_components/JobBoard";

export const metadata: Metadata = { title: "quant" };

export default async function Page() {
  const { items, marks } = await tabData<Job>("quant", DOCS.quant);
  return (
    <>
      <p className="lede">trading, quant research and quant dev: first-year programs, summer internships, and the junior-only ones to plan for in 2028.</p>
      <JobBoard variant="quant" items={items} marks={marks} />
    </>
  );
}

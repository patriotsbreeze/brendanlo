import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Money } from "../../../_owner/types";
import { JobBoard } from "../_components/JobBoard";

export const metadata: Metadata = { title: "uchicago" };

export default async function Page() {
  const { items, marks } = await tabData<Money>("uchicago", DOCS.uchicago);
  return (
    <>
      <p className="lede">
        what being at uchicago can get you: research grants, internship funding, travel money, awards, paid campus work,
        startup money and career programs, with how to use each. a few outside ones uchicago students can win are here
        too.
      </p>
      <JobBoard variant="uchicago" items={items} marks={marks} />
    </>
  );
}

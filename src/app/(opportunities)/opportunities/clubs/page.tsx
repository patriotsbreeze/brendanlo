import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Club } from "../../../_owner/types";
import { ClubBoard } from "../_components/ClubBoard";

export const metadata: Metadata = { title: "clubs" };

export default async function Page() {
  const { items, marks } = await tabData<Club>("clubs", DOCS.clubs);
  return (
    <>
      <p className="lede">
        uchicago clubs worth your time, best fit first: what they do, who they take, and when they have opened
        applications before, from their own sites and instagram.
      </p>
      <ClubBoard items={items} marks={marks} />
    </>
  );
}

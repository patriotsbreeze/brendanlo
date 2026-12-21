import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Event } from "../../../_owner/types";
import { EventBoard } from "../_components/EventBoard";

export const metadata: Metadata = { title: "hackathons & competitions" };

export default async function Page() {
  const { items, marks } = await tabData<Event>("events", DOCS.events);
  return (
    <>
      <p className="lede">
        hackathons, trading competitions and datathons, rated for prestige (S ≥ 9/10, A 7–8, B 5–6, C ≤ 4) by
        selectivity, size and who recruits from them.
      </p>
      <EventBoard items={items} marks={marks} />
    </>
  );
}

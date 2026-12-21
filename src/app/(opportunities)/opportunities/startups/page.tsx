import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type Startup } from "../../../_owner/types";
import { StartupBoard } from "../_components/StartupBoard";

export const metadata: Metadata = { title: "startups" };

export default async function Page() {
  const { items, marks } = await tabData<Startup>("startups", DOCS.startups);
  return (
    <>
      <p className="lede">
        startups to apply to or cold email. each has something specific to build for them first, and an email that
        points at it. build it, swap the [link]s in, then send.
      </p>
      <StartupBoard items={items} marks={marks} />
    </>
  );
}

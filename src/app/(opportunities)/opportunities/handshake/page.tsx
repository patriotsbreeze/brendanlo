import type { Metadata } from "next";
import { tabData } from "../../../_owner/server";
import { DOCS, type HandshakeJob } from "../../../_owner/types";
import { JobBoard } from "../_components/JobBoard";

export const metadata: Metadata = { title: "handshake" };

export default async function Page() {
  const { items, marks } = await tabData<HandshakeJob>("handshake", DOCS.handshake);
  return (
    <>
      <p className="lede">roles found on UChicago Handshake, with a cover letter drafted wherever one is asked for. nothing is submitted until you say so.</p>
      <JobBoard variant="handshake" items={items} marks={marks} />
    </>
  );
}

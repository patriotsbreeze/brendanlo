import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isOwner, madeList, marksFor } from "../../../../_owner/server";
import { ListBoard } from "../../_components/ListBoard";

/* A list one of the owner's agents made (save_list in _owner/agent/tools.ts). */

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).name };
}

export default async function Page({ params }: Props) {
  // The layout shows the log-in form to anyone else.
  if (!(await isOwner())) return null;
  const { name } = await params;
  const found = await madeList(name);
  if (!found) notFound();
  const marks = await marksFor(name);
  return (
    <>
      <p className="lede">{found.list.lede ?? found.list.title}</p>
      <ListBoard name={name} items={found.items} marks={marks} />
    </>
  );
}

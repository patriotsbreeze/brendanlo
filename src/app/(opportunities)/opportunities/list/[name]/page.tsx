import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { token } from "../../../../(zetamath)/zetamath/_server/session";
import { isOwner, madeList, marksFor, quietly } from "../../../../_owner/server";
import { ListBoard } from "../../_components/ListBoard";

/* A list one of the owner's agents made (save_list in _owner/agent/tools.ts). */

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).name };
}

export default async function Page({ params }: Props) {
  if (!(await token())) return null;
  const { name } = await params;
  const asked = quietly(Promise.all([madeList(name), marksFor(name)]));
  // The layout shows the log-in form to anyone else.
  if (!(await isOwner())) return null;
  const [found, marks] = await asked;
  if (!found) notFound();
  return (
    <>
      <p className="lede">{found.list.lede ?? found.list.title}</p>
      <ListBoard name={name} items={found.items} marks={marks} />
    </>
  );
}

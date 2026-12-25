import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { PAGE_NAME, sitePage, type SitePage } from "../../../_owner/site";
import { Words } from "../../_components/Words";

/* A page the owner's agent made (save_page in _owner/agent/tools.ts). */

export const revalidate = 3600;
/** None at build: each is made the first time someone asks for it. */
export const generateStaticParams = () => [];

type Props = { params: Promise<{ page: string }> };

async function read(params: Props["params"]): Promise<SitePage | null> {
  const { page } = await params;
  // "home" is the front page, not one of these.
  if (!PAGE_NAME.test(page) || page === "home") return null;
  return unstable_cache(() => sitePage(page), ["site-page", page], { revalidate: 3600 })();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await read(params);
  if (!found) return {};
  const title = `${found.name} | brendan lo`;
  const description = found.description ?? found.intro?.slice(0, 200);
  return { title, description, openGraph: { title, description }, twitter: { title, description } };
}

export default async function Page({ params }: Props) {
  const found = await read(params);
  if (!found) notFound();
  return (
    <Words page={found}>
      <p className="footer">
        {/* A full load, so the front page is never one kept from before. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/">brendan lo</a>
      </p>
    </Words>
  );
}

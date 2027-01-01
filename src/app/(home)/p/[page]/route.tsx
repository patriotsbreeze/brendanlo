import { unstable_cache } from "next/cache";
import { PAGE_NAME, sitePage, type SitePage } from "../../../_owner/site";
import { NotFound } from "../../_components/NotFound";
import { Words } from "../../_components/Words";
import { home } from "../../_lib/home";
import { About, plain } from "../../_lib/plain";

/* A page the owner's agent made (save_page in _owner/agent/tools.ts). */

export const dynamic = "force-static";
export const revalidate = 3600;
/** None at build: each is made the first time someone asks for it. */
export const generateStaticParams = () => [];

async function read(page: string): Promise<SitePage | null> {
  // "home" is the front page, not one of these.
  if (!PAGE_NAME.test(page) || page === "home") return null;
  return unstable_cache(() => sitePage(page), ["site-page", page], { revalidate: 3600 })();
}

export async function GET(_: Request, { params }: { params: Promise<{ page: string }> }) {
  const found = await read((await params).page);
  if (!found) {
    return plain(
      <>
        <title>404: This page could not be found.</title>
        <meta name="robots" content="noindex" />
      </>,
      <NotFound />,
      404,
    );
  }
  return plain(
    <About
      title={`${found.name} | brendan lo`}
      description={found.description ?? found.intro?.slice(0, 200)}
      owner={await home()}
    />,
    <Words page={found}>
      <p className="footer">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/">brendan lo</a>
      </p>
    </Words>,
  );
}

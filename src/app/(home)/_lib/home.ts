import { unstable_cache } from "next/cache";
import { HOME, sitePage, type SitePage } from "../../_owner/site";

/* The words are in _owner/site.ts, or in the database once they have been changed
 * there. Kept ready-made either way: saving a change remakes the page, and the hour
 * is only in case that didn't reach it. */

const saved = unstable_cache(() => sitePage("home"), ["site-page", "home"], { revalidate: 3600 });

export async function home(): Promise<SitePage> {
  try {
    return (await saved()) ?? HOME;
  } catch (e) {
    // Building: the site has to build with no database there. Remaking it later:
    // throwing keeps the page as it was, which is better than going back.
    if (process.env.VERCEL_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") throw e;
    return HOME;
  }
}

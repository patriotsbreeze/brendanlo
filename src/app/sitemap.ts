import type { MetadataRoute } from "next";
import { FIRMS } from "./(trader)/trader/_content/firms";
import { LESSONS } from "./(trader)/trader/_content/lessons";
import { ALL_DRILLS } from "./(trader)/trader/_lib/drills";

/* What search engines are asked to read. Built from the lists the pages are, so a new
 * firm, drill or lesson is in it at once. Left out: everything that is noindex (stats,
 * accounts, /exp, /experimental) or private, and the pages at /p/, which only the
 * database knows and this is made with no database there. */

const SITE = "https://brendanlo.dev";

/** When each part's words last changed: bump by hand. The time of the build would tell
 * a search engine that every page is new on every deploy. */
const CHANGED = { home: "2026-08-25", zetamath: "2026-11-25", trader: "2026-12-15" };

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, part: keyof typeof CHANGED, priority = 0.5) => ({
    url: SITE + path,
    lastModified: CHANGED[part],
    changeFrequency: "monthly" as const,
    priority,
  });
  return [
    page("/", "home", 1),
    page("/zetamath", "zetamath"),
    page("/zetamath/tricks", "zetamath"),
    page("/trader", "trader"),
    page("/trader/firms", "trader"),
    page("/trader/learn", "trader"),
    page("/trader/drills", "trader"),
    ...FIRMS.map((f) => page(`/trader/firms/${f.slug}`, "trader")),
    ...LESSONS.map((l) => page(`/trader/learn/${l.area}`, "trader")),
    ...ALL_DRILLS().map((d) => page(`/trader/drills/${d.id}`, "trader")),
  ];
}

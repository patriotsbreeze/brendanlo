/* The names /admin and /opportunities answer to, the way z.brendanlo.dev shows
 * zetamath (see (zetamath)/zetamath/_lib/hosts.ts):
 *
 *   admin.brendanlo.dev                      shows /admin
 *   opp. / opps. / opportunities.brendanlo.dev  show /opportunities, and
 *                                            opp.brendanlo.dev/research is /opportunities/research
 *   brendanlo.dev/opp, /opps                 redirect to /opportunities
 *
 * next.config.ts does the rewriting. Each name must also be one of the Vercel
 * project's domains. Also under localhost, so admin.localhost:3000 tries it with
 * `next dev`. */

export const ADMIN_NAMES = ["admin"] as const;
export const OPP_NAMES = ["opp", "opps", "opportunities"] as const;

const hostOf = (names: readonly string[]) => `(?:${names.join("|")})\\.(?:brendanlo\\.dev|localhost)`;
export const ADMIN_HOST = hostOf(ADMIN_NAMES);
export const OPP_HOST = hostOf(OPP_NAMES);

const OPP = new RegExp(`^${OPP_HOST}$`);
export const isOppHost = (hostname: string) => OPP.test(hostname.toLowerCase());

/** The tabs under /opportunities besides the overview. Keep in step with the
 * folders in (opportunities)/opportunities. "list", which shows the lists the
 * owner's agents make (list/<name>), is not one itself. */
export const OPP_PAGES = [
  "uchicago",
  "clubs",
  "research",
  "handshake",
  "internships",
  "quant",
  "yc",
  "startups",
  "programs",
  "events",
] as const;

/** "/opportunities/yc" is "/yc" on a short name, and "/opportunities" is "/". */
export function shortenOpp(href: string): string {
  if (href === "/opportunities" || href.startsWith("/opportunities?") || href.startsWith("/opportunities#")) {
    return `/${href.slice("/opportunities".length)}`;
  }
  if (href.startsWith("/opportunities/")) return href.slice("/opportunities".length);
  return href;
}

/** An /opportunities page's path whichever way it was reached. */
export function canonicalOpp(path: string): string {
  if (path === "/opportunities" || path.startsWith("/opportunities/")) return path;
  return path === "/" ? "/opportunities" : `/opportunities${path}`;
}

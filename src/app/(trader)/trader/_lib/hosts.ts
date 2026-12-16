/* The other names /trader answers to. brendanlo.dev/trading redirects to
 * /trader (next.config.ts). trader.brendanlo.dev and trading.brendanlo.dev show
 * it at their own address with no redirect, the way z.brendanlo.dev shows
 * zetamath: trader.brendanlo.dev/stats is the stats tab. next.config.ts rewrites
 * them to the pages under /trader, and links say the short address there.
 *
 * Each name is one of the Vercel project's domains, under the wildcard DNS
 * record. The login is shared with zetamath and every other name: see
 * zetamath/_server/session.ts. */

export const SHORT_NAMES = ["trader", "trading"] as const;

/** A host one of them is on, as a regex, also under localhost so that
 * trader.localhost:3000 tries it out with `next dev`. */
export const SHORT_HOST = `(?:${SHORT_NAMES.join("|")})\\.(?:brendanlo\\.dev|localhost)`;

const SHORT = new RegExp(`^${SHORT_HOST}$`);

export const isShortHost = (hostname: string) => SHORT.test(hostname.toLowerCase());

/** The top-level pages besides the overview, which is the short name itself.
 * Each may have pages under it (firms/optiver, drills/optiver-80in8). */
export const PAGES = ["firms", "drills", "learn", "stats", "account"] as const;

/** "/trader/stats" is "/stats" on a short name, and "/trader" is "/". */
export function shorten(href: string): string {
  if (href === "/trader" || href.startsWith("/trader?") || href.startsWith("/trader#")) {
    return `/${href.slice("/trader".length)}`;
  }
  if (href.startsWith("/trader/")) return href.slice("/trader".length);
  return href;
}

/** A trader page's path whichever way it was reached. */
export function canonical(path: string): string {
  if (path === "/trader" || path.startsWith("/trader/")) return path;
  return path === "/" ? "/trader" : `/trader${path}`;
}

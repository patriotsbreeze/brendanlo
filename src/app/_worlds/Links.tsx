import type { Link } from "./content";

/* Plain <a> on purpose, also for our own pages: every version, /zetamath and
 * /trader have their own root layout, so next/link would load a whole page
 * anyway, after fetching what it can't use. */

export function Links({ links, className }: { links: Link[]; className?: string }) {
  return links.length ? (
    <ul className={className}>
      {links.map((l) => (
        <li key={l.href}>
          <a href={l.href}>{l.label}</a>
        </li>
      ))}
    </ul>
  ) : null;
}

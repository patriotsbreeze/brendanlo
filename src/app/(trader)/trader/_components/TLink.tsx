"use client";

import Link, { useLinkStatus } from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";
import { isShortHost, shorten } from "../_lib/hosts";
import { inProgress, mayLeave } from "../_lib/inProgress";

const never = () => () => {};

/** Whether this is trader.brendanlo.dev or trading.brendanlo.dev. False until
 * hydrated: the pages are built for brendanlo.dev/trader. */
export function useShortHost(): boolean {
  return useSyncExternalStore(never, () => isShortHost(location.hostname), () => false);
}

/** A link to a trader page, written "/trader/…", that says the short address on
 * a short name. With a test on it asks first, as leaving loses it. */
export function TLink({ href, children, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const short = useShortHost();
  return (
    <Link
      href={short ? shorten(href) : href}
      onNavigate={(e) => {
        if (inProgress() && !mayLeave()) e.preventDefault();
      }}
      {...rest}
    >
      {children}
      <Waiting />
    </Link>
  );
}

/** Marks its link while the page it opens is on the way, for trader.css to keep
 * the pressed look on (.linkWait). Hidden, so it takes no room and isn't read. */
function Waiting() {
  return useLinkStatus().pending ? <span className="linkWait" hidden /> : null;
}

/** The bare domain from a short name: trader.brendanlo.dev to brendanlo.dev. */
function site(): string {
  if (!isShortHost(location.hostname)) return "";
  const bare = location.hostname.replace(/^[^.]+\./, "");
  return `${location.protocol}//${bare}${location.port ? `:${location.port}` : ""}`;
}

/** The bare domain spelled out before hydration, when the name isn't known yet:
 * the pages are built ahead, so this way the links leave a short name without
 * scripts too. `next dev` is on localhost:3000. */
const BARE = process.env.NODE_ENV === "production" ? "https://brendanlo.dev" : "http://localhost:3000";

const useSite = () => useSyncExternalStore(never, site, () => BARE);

/** A page with a different root layout, so a full load either way. The browser
 * does it, not Next: Next would remember the page it was leaving for, and do
 * nothing on a second click once the first was cancelled to keep a test. */
function FullLoad({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      prefetch={false}
      onNavigate={(e) => {
        e.preventDefault();
        location.assign(href);
      }}
    >
      {children}
    </Link>
  );
}

export function HomeLink({ children }: { children: React.ReactNode }) {
  return <FullLoad href={`${useSite()}/`}>{children}</FullLoad>;
}

/** A zetamath page ("/zetamath/tricks"), on the bare domain from a short name. */
export function ZetamathLink({ href = "/zetamath", children }: { href?: string; children: React.ReactNode }) {
  return <FullLoad href={`${useSite()}${href}`}>{children}</FullLoad>;
}

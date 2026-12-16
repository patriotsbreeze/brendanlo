"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";
import { isShortHost, shorten } from "../_lib/hosts";

const never = () => () => {};

/** Whether this is trader.brendanlo.dev or trading.brendanlo.dev. False until
 * hydrated: the pages are built for brendanlo.dev/trader. */
export function useShortHost(): boolean {
  return useSyncExternalStore(never, () => isShortHost(location.hostname), () => false);
}

/** A link to a trader page, written "/trader/…", that says the short address on
 * a short name. */
export function TLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const short = useShortHost();
  return <Link href={short ? shorten(href) : href} {...rest} />;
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

/** The home page: a different root layout, so a full load either way. */
export function HomeLink({ children }: { children: React.ReactNode }) {
  const base = useSite();
  return (
    <Link href={`${base}/`} prefetch={false}>
      {children}
    </Link>
  );
}

/** A zetamath page ("/zetamath/tricks"), on the bare domain from a short name. */
export function ZetamathLink({ href = "/zetamath", children }: { href?: string; children: React.ReactNode }) {
  const base = useSite();
  return (
    <Link href={`${base}${href}`} prefetch={false}>
      {children}
    </Link>
  );
}

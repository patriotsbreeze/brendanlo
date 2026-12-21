"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";
import { isOppHost, shortenOpp } from "./hosts";

const never = () => () => {};

/** Whether this is opp.brendanlo.dev or another short name. False until hydrated. */
export function useOppHost(): boolean {
  return useSyncExternalStore(never, () => isOppHost(location.hostname), () => false);
}

/** A link to an /opportunities page, written "/opportunities/…", that says the
 * short address on a short name. */
export function OLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const short = useOppHost();
  return <Link href={short ? shortenOpp(href) : href} {...rest} />;
}

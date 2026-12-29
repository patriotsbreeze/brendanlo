"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type ComponentProps } from "react";
import { isOppHost, shortenOpp } from "./hosts";

const never = () => () => {};

/** Whether this is opp.brendanlo.dev or another short name. False until hydrated. */
export function useOppHost(): boolean {
  return useSyncExternalStore(never, () => isOppHost(location.hostname), () => false);
}

/** In a link pressed whose page is not here yet: owner.css shows it as pressed. */
function Pending() {
  return useLinkStatus().pending && <i className="pending" hidden />;
}

/** Addresses asked for in full by pointing at them, until the lists change. */
export const askedAhead = new Set<string>();

/** A link to an /opportunities page, written "/opportunities/…", that says the
 * short address on a short name. The whole page is asked for as soon as the link is
 * pointed at; one seen in the last five minutes is still here, and is not. */
export function OLink({ href, children, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const router = useRouter();
  const to = useOppHost() ? shortenOpp(href) : href;
  const ahead = () => {
    askedAhead.add(to);
    router.prefetch(to, { kind: "full" as never });
  };
  return (
    <Link href={to} onPointerEnter={ahead} onPointerDown={ahead} onFocus={ahead} {...rest}>
      {children}
      <Pending />
    </Link>
  );
}

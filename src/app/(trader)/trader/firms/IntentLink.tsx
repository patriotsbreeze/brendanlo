"use client";

import { useState, type ComponentProps } from "react";
import { TLink } from "../_components/TLink";

/** A TLink that fetches its page once you reach for it, not when it scrolls into
 * view. For links beside the point of a page, where fetching every one in sight
 * costs more than it saves. The first press then waits on the server, so not for
 * a page's main links. */
export function IntentLink({
  onPointerEnter,
  onFocus,
  onTouchStart,
  ...rest
}: Omit<ComponentProps<typeof TLink>, "prefetch">) {
  const [wanted, setWanted] = useState(false);
  return (
    <TLink
      // null is Next's usual prefetch; true would fetch more than that.
      prefetch={wanted ? null : false}
      onPointerEnter={(e) => {
        setWanted(true);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        setWanted(true);
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        setWanted(true);
        onTouchStart?.(e);
      }}
      {...rest}
    />
  );
}

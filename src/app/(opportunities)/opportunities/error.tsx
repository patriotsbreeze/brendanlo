"use client";

import { useEffect } from "react";

/** When this last tried again by itself. */
let tried = 0;

/* A tab that couldn't be read. The tabs stay. Trying again asks the server for this
 * page anew and forgets every copy the browser kept, failed ones too. */
export default function TabError({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  // This may be an old failure the browser kept: ask once before saying so for good.
  useEffect(() => {
    if (Date.now() - tried < 15_000) return;
    tried = Date.now();
    unstable_retry();
  }, [unstable_retry]);
  return (
    <p className="lede">
      couldn&rsquo;t read this list.{" "}
      <button type="button" className="link" onClick={unstable_retry}>
        try again
      </button>
    </p>
  );
}

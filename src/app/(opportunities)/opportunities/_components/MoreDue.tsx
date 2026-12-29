"use client";

import { startTransition, useEffect, useState } from "react";
import type { Due } from "../../../_owner/digest";
import { DueTable } from "./DueTable";

/** The rest of what is due: a thousand rows, closed. Drawn just after the page is up,
 * not with it, so that opening the page doesn't wait for them; but drawn, so that
 * the browser's own search finds them. */
export function MoreDue({ due }: { due: Due[] }) {
  const [near, setNear] = useState(false);
  const draw = () => setNear(true);
  useEffect(() => {
    const later = setTimeout(() => startTransition(() => setNear(true)), 600);
    return () => clearTimeout(later);
  }, []);
  return (
    <details className="section" onToggle={draw}>
      <summary className="muted" onPointerDown={draw}>
        {`${due.length} more due in the next 45 days: handshake’s, the maybes, and later ones`}
      </summary>
      {near && <DueTable due={due} />}
    </details>
  );
}

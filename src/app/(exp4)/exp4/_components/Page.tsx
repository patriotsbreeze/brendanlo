"use client";

import type { CSSProperties, ReactNode } from "react";
import { useTv } from "./context";

/** A channel's page: with the scene up only the tuned one is there; without
 * it they follow each other. ch 0 is what lies below the couch. */
export default function Page({ ch, id, className, style, children }: { ch: number; id?: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  const { state, on } = useTv();
  return (
    <section id={id} className={className} style={style} hidden={state === "live" && on !== ch} data-ch={ch}>
      {children}
    </section>
  );
}

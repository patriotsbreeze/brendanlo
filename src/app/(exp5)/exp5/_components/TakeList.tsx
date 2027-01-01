"use client";

import { Children, type ReactNode } from "react";
import { useNews } from "./Run";
import s from "./run.module.css";

/** Every take, for a page or a screen reader. Beside the sign, which has the
 *  words, only what he says behind the one it is showing. */
export default function TakeList({ children }: { children: ReactNode }) {
  const at = Number(useNews().said.takes?.take ?? 0);
  return (
    <ol className={s.takes}>
      {Children.map(children, (c, i) => (
        <li data-item={i} data-on={i === at || undefined}>
          {c}
        </li>
      ))}
    </ol>
  );
}

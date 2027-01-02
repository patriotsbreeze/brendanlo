"use client";

import { useRef } from "react";
import type { StopId } from "../_lib/look";
import { useNews } from "./Run";
import s from "./run.module.css";

/* The way about: his name goes to the top, every project by name. Where there
 * is no room for the names they are one press away, big. */

export default function Nav({ names }: { names: { id: StopId; name: string }[] }) {
  const { at } = useNews();
  const list = useRef<HTMLDialogElement>(null);
  return (
    <header className={s.nav}>
      <a href="#top" className={s.home}>
        Brendan Lo
      </a>
      <nav aria-label="Projects" className={s.names}>
        <ul>
          {names.map((n) => (
            <li key={n.id}>
              <a href={`#${n.id}`} aria-current={at === n.id ? "true" : undefined}>
                {n.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <button type="button" className={s.all} onClick={() => list.current?.showModal()}>
        All projects
      </button>
      <dialog ref={list} className={s.list} aria-label="All projects" onClick={(e) => (e.target === e.currentTarget || (e.target as Element).closest("a")) && list.current?.close()}>
        <button type="button" className={s.block} onClick={() => list.current?.close()}>
          Close
        </button>
        <ul>
          {names.map((n) => (
            <li key={n.id} data-look={n.id}>
              <a href={`#${n.id}`}>{n.name}</a>
            </li>
          ))}
        </ul>
      </dialog>
    </header>
  );
}

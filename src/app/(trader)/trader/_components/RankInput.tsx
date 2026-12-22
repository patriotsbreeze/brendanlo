"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { Given, RankQ } from "../_lib/questions";

/* Put the statements in order, most likely first. Each row moves with its ↑ ↓
 * buttons, or from the keyboard: ↑ ↓ pick a row, alt + ↑ ↓ move it, a number
 * key sends it to that place, enter submits. The answer is the list as it
 * stands, as indexes into q.items. */

type Props = { q: RankQ; onAnswer: (g: Given) => void; locked: boolean };

/** What to focus after a move: a row (by item), or one of its buttons. `still`
 * leaves the page where it is. */
type Target = { item: number; part: "row" | "up" | "down"; still?: boolean };

export function RankInput({ q, onAnswer, locked }: Props) {
  const [forQ, setForQ] = useState(q);
  const [order, setOrder] = useState(() => q.items.map((_, i) => i));
  const [active, setActive] = useState(0);
  const [said, setSaid] = useState("");
  if (forQ !== q) {
    setForQ(q);
    setOrder(q.items.map((_, i) => i));
    setActive(0);
    setSaid("");
  }
  const nodes = useRef(new Map<string, HTMLElement>());
  // The first row to begin with, or the keys do nothing until one is picked. A
  // long prompt stays in view.
  const focusNext = useRef<Target | null>({ item: 0, part: "row", still: true });
  const id = useId();
  const n = order.length;

  // After a move React has put the row in its new place: focus follows it.
  useEffect(() => {
    const t = focusNext.current;
    if (!t) return;
    focusNext.current = null;
    const button = t.part === "row" ? null : nodes.current.get(`${t.item}:${t.part}`);
    if (button && !(button as HTMLButtonElement).disabled) button.focus();
    else nodes.current.get(String(t.item))?.focus({ preventScroll: t.still });
  });

  const register = (key: string) => (el: HTMLElement | null) => {
    if (el) nodes.current.set(key, el);
    else nodes.current.delete(key);
  };

  const move = (from: number, to: number, part: Target["part"]) => {
    if (locked || to < 0 || to >= n || to === from) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    focusNext.current = { item, part };
    setOrder(next);
    setActive(item);
    setSaid(`${q.items[item]}: now ${to + 1} of ${n}`);
  };

  const focusRow = (pos: number) => {
    const item = order[Math.max(0, Math.min(n - 1, pos))];
    setActive(item);
    nodes.current.get(String(item))?.focus();
  };

  const submit = () => {
    if (!locked) onAnswer({ kind: "rank", order: [...order] });
  };

  const onKey = (e: KeyboardEvent<HTMLLIElement>, pos: number) => {
    const onRow = e.target === e.currentTarget;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const step = e.key === "ArrowUp" ? -1 : 1;
      if (e.altKey) move(pos, pos + step, "row");
      else focusRow(pos + step);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      if (e.altKey) move(pos, e.key === "Home" ? 0 : n - 1, "row");
      else focusRow(e.key === "Home" ? 0 : n - 1);
    } else if (onRow && /^[1-9]$/.test(e.key) && Number(e.key) <= n) {
      e.preventDefault();
      move(pos, Number(e.key) - 1, "row");
    } else if (onRow && e.key === "Enter") {
      e.preventDefault();
      // Not from an enter still held down from the question before.
      if (!e.repeat) submit();
    }
  };

  return (
    <div className="ranker">
      <p id={`${id}-hint`} className="note">
        most likely first. ↑ ↓ pick a line, alt + ↑ ↓ move it (or press its new place, 1–{n}), enter submits.
      </p>
      <ol className="rankList" aria-label="your order, most likely first" aria-describedby={`${id}-hint`}>
        {order.map((item, pos) => (
          <li
            key={item}
            ref={register(String(item))}
            tabIndex={item === active ? 0 : -1}
            aria-label={`${pos + 1} of ${n}: ${q.items[item]}`}
            onFocus={(e) => {
              if (e.target === e.currentTarget) setActive(item);
            }}
            onKeyDown={(e) => onKey(e, pos)}
          >
            <span className="rankPos" aria-hidden="true">
              {pos + 1}
            </span>
            <span className="rankText">{q.items[item]}</span>
            <button
              type="button"
              ref={register(`${item}:up`)}
              className="rankMove"
              tabIndex={-1}
              aria-label={`move up: ${q.items[item]}`}
              disabled={locked || pos === 0}
              onClick={() => move(pos, pos - 1, "up")}
            >
              ↑
            </button>
            <button
              type="button"
              ref={register(`${item}:down`)}
              className="rankMove"
              tabIndex={-1}
              aria-label={`move down: ${q.items[item]}`}
              disabled={locked || pos === n - 1}
              onClick={() => move(pos, pos + 1, "down")}
            >
              ↓
            </button>
          </li>
        ))}
      </ol>
      <p className="srOnly" aria-live="polite">
        {said}
      </p>
      <button type="button" className="button small" disabled={locked} onClick={submit}>
        submit
      </button>
    </div>
  );
}

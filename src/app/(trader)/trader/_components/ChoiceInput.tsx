"use client";

import { useEffect } from "react";
import type { ChoiceQ, Given } from "../_lib/questions";

/* Multiple choice: a button for each, and the keys 1 to 9 pick one wherever the
 * focus is, unless it is in a field someone is typing into. */

/** Whether a key press is someone typing into a field rather than a shortcut. */
export function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (!(target instanceof HTMLInputElement)) return false;
  return !["button", "checkbox", "radio", "range", "submit", "reset", "color", "file", "image"].includes(target.type);
}

export function ChoiceInput({ q, onAnswer, locked }: { q: ChoiceQ; onAnswer: (g: Given) => void; locked: boolean }) {
  const count = Math.min(q.choices.length, 9);

  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (!/^[1-9]$/.test(e.key)) return;
      const n = Number(e.key);
      if (n > count) return;
      e.preventDefault();
      onAnswer({ kind: "choice", index: n - 1 });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, onAnswer, locked]);

  return (
    <div className={q.choices.length > 4 ? "runChoices many" : "runChoices"} role="group" aria-label="choices">
      {q.choices.map((choice, i) => (
        <button
          key={i}
          type="button"
          className="runChoice"
          disabled={locked}
          aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}
          onClick={() => onAnswer({ kind: "choice", index: i })}
        >
          {i < 9 && (
            <span className="runChoiceKey" aria-hidden="true">
              {i + 1}
            </span>
          )}
          <span className={q.skill === "cog.speed" ? "runChoiceText runChoiceMono" : "runChoiceText"}>{choice}</span>
        </button>
      ))}
    </div>
  );
}

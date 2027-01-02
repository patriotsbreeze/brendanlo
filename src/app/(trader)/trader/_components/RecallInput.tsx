"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Given, RecallQ } from "../_lib/questions";

/* A memory game: q.show for q.showMs, with a bar running down, then gone and
 * the box focused to type it back. Enter hands it in. Dashes and spaces do not
 * count, nor does case. */

export function RecallInput({ q, onAnswer, locked }: { q: RecallQ; onAnswer: (g: Given) => void; locked: boolean }) {
  const [goneFor, setGoneFor] = useState<RecallQ | null>(null);
  const [entry, setEntry] = useState<{ q: RecallQ; text: string } | null>(null);
  const gone = goneFor === q;
  const text = entry?.q === q ? entry.text : "";
  const typed = text.replace(/[^0-9a-z]/gi, "");
  const digits = /^\d+$/.test(q.answer);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    const timer = setTimeout(() => setGoneFor(q), q.showMs);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (gone && !locked) input.current?.focus();
  }, [gone, locked]);

  return (
    <form
      className="recall"
      onSubmit={(e) => {
        e.preventDefault();
        if (!locked && gone && typed) onAnswer({ kind: "recall", text: typed });
      }}
    >
      <p className="recallShow" aria-live="polite">
        {gone ? <span className="recallGone">gone: type it back</span> : q.show}
      </p>
      <div className="recallTrack" aria-hidden="true">
        {!gone && <span className="recallClock" key={`${q.show}|${q.showMs}`} style={{ animationDuration: `${q.showMs}ms` }} />}
      </div>
      <div className="recallRow">
        <label htmlFor={id} className="srOnly">
          what you saw
        </label>
        <input
          ref={input}
          id={id}
          type="text"
          className="recallAnswer"
          value={text}
          disabled={locked || !gone}
          placeholder={gone ? "" : "wait"}
          inputMode={digits ? "numeric" : "text"}
          enterKeyHint="go"
          data-numeric={digits ? "" : undefined}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setEntry({ q, text: e.target.value })}
        />
        <button type="submit" className="button small" disabled={locked || !gone || !typed}>
          enter
        </button>
      </div>
    </form>
  );
}

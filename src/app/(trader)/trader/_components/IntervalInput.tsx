"use client";

import { useEffect, useId, useRef, useState } from "react";
import { parseAmount } from "../_lib/amount";
import { intervalPoints, type Given, type IntervalQ } from "../_lib/questions";

/* A lower and an upper bound. Takes "1.2k", "3e5", "2.5m", "1,200", "1/3",
 * "45%" (0.45 on a probability) and the unit typed after the number ("12
 * years"). Enter in the lower box goes to the upper one while
 * that is empty; Enter there submits. As you type it shows how wide the
 * interval is and what it is worth if the answer is inside. An s in an empty
 * box (data-bound) is the runner's skip key. */

type Props = { q: IntervalQ; onAnswer: (g: Given) => void; locked: boolean };

function show(n: number): string {
  return Math.abs(n) >= 1e6
    ? n.toLocaleString("en-US", { notation: "compact", maximumSignificantDigits: 3 })
    : n.toLocaleString("en-US", { maximumSignificantDigits: 4 });
}

type Read = { value: number | null; problem: string | null };

function read(text: string, q: IntervalQ): Read {
  if (!text.trim()) return { value: null, problem: null };
  const value = parseAmount(text, q.unit);
  if (value === null) return { value: null, problem: `"${text.trim()}" is not a number` };
  if (q.scale === "absolute" && (value < 0 || value > 1)) return { value: null, problem: "a probability is 0 to 1: type 0.45 or 45%" };
  if (q.scale === "ratio" && value <= 0) return { value: null, problem: "bounds here are above 0" };
  return { value, problem: null };
}

export function IntervalInput({ q, onAnswer, locked }: Props) {
  const [forQ, setForQ] = useState(q);
  const [lo, setLo] = useState("");
  const [hi, setHi] = useState("");
  if (forQ !== q) {
    setForQ(q);
    setLo("");
    setHi("");
  }
  const loBox = useRef<HTMLInputElement>(null);
  const hiBox = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    loBox.current?.focus();
  }, [q]);

  const a = read(lo, q);
  const b = read(hi, q);
  const both = a.value !== null && b.value !== null;
  const low = both ? Math.min(a.value!, b.value!) : 0;
  const high = both ? Math.max(a.value!, b.value!) : 0;
  const worth = both ? intervalPoints({ ...q, answer: (low + high) / 2 }, low, high) : 0;
  const width = !both ? "" : q.scale === "ratio" ? `×${(high / low).toFixed(2)} wide` : `${show(high - low)} wide`;

  const shorthand = "1.2k, 3e5 and 2.5m all work";
  const hint =
    q.scale === "absolute"
      ? "a probability: 0.45, 45% or 9/20"
      : q.unit === "%"
        ? "in %: 11.5 or 11.5%"
        : q.unit
          ? `in ${q.unit === "$" ? "dollars" : q.unit} · ${shorthand}`
          : shorthand;

  const submit = () => {
    if (locked || !both) return;
    onAnswer({ kind: "interval", lo: low, hi: high });
  };

  return (
    <form
      className="bounds"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      aria-describedby={`${id}-hint`}
    >
      <div className="boundRow">
        <div className="bound">
          <label htmlFor={`${id}-lo`}>lower</label>
          <input
            ref={loBox}
            id={`${id}-lo`}
            type="text"
            // What enter does here: see onKeyDown.
            enterKeyHint={hi.trim() ? "go" : "next"}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            data-bound=""
            value={lo}
            disabled={locked}
            aria-invalid={a.problem ? true : undefined}
            aria-describedby={`${id}-note`}
            onChange={(e) => setLo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !hi.trim()) {
                e.preventDefault();
                hiBox.current?.focus();
              }
            }}
          />
        </div>
        <span className="boundTo" aria-hidden="true">
          to
        </span>
        <div className="bound">
          <label htmlFor={`${id}-hi`}>upper</label>
          <input
            ref={hiBox}
            id={`${id}-hi`}
            type="text"
            enterKeyHint="go"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            data-bound=""
            value={hi}
            disabled={locked}
            aria-invalid={b.problem ? true : undefined}
            aria-describedby={`${id}-note`}
            onChange={(e) => setHi(e.target.value)}
          />
        </div>
        <button type="submit" className="button small boundGo" disabled={locked || !both}>
          submit
        </button>
      </div>
      <p id={`${id}-note`} className={a.problem || b.problem ? "boundNote problemNote" : "boundNote"}>
        {a.problem ?? b.problem ?? (both ? `${show(low)} to ${show(high)} · ${width} · worth ${worth.toFixed(2)} if the answer is inside` : " ")}
      </p>
      <p id={`${id}-hint`} className="note">
        {hint}
      </p>
    </form>
  );
}

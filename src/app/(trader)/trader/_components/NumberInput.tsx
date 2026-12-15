"use client";

import { useId, useState } from "react";
import { grade, type Given, type NumberQ } from "../_lib/questions";

/* A typed answer: one field, enter submits. Takes what people type under a
 * clock: "12", "-3", "0.25", ".25", "1,125", "1/4", "1 1/2", "25%". */

/** What may be typed at all. Anything else is dropped as it is typed, which
 * also leaves "s" free to mean skip (see Runner). */
const ALLOWED = /[^0-9.,/%+\-−– ]/g;

/** A typed number, or null if it is not one. "25%" is 0.25, or 25 with
 * `percentIsUnit`, for a question that asks in percent. */
export function parseNumber(raw: string, percentIsUnit = false): number | null {
  let s = raw.trim().replace(/[−–]/g, "-").replace(/\s+/g, " ");
  let percent = false;
  if (s.endsWith("%")) {
    percent = true;
    s = s.slice(0, -1).trim();
  }
  if (s.startsWith("+")) s = s.slice(1);
  if (s === "") return null;
  // Thousands separators only where they are unambiguous: 1,125 and 12,000.5.
  if (s.includes(",")) {
    if (!/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return null;
    s = s.replace(/,/g, "");
  }
  const DEC = "\\d+(?:\\.\\d*)?|\\.\\d+";
  let value: number;
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^(-?)(\\d+) (\\d+) ?/ ?(\\d+)$`).exec(s))) {
    // A mixed number: 1 1/2.
    const den = Number(m[4]);
    if (den === 0) return null;
    value = (Number(m[2]) + Number(m[3]) / den) * (m[1] ? -1 : 1);
  } else if ((m = new RegExp(`^(-?)(${DEC}) ?/ ?(-?)(${DEC})$`).exec(s))) {
    const den = Number(m[4]);
    if (den === 0) return null;
    value = (Number(m[2]) / den) * (m[1] ? -1 : 1) * (m[3] ? -1 : 1);
  } else if (new RegExp(`^-?(?:${DEC})$`).test(s)) {
    value = Number(s);
  } else {
    return null;
  }
  if (percent && !percentIsUnit) value /= 100;
  return Number.isFinite(value) ? value : null;
}

/** Whether the question may ask for its answer in percent. */
export const asksInPercent = (prompt: string) => /%|percent/i.test(prompt);

/** What a typed answer means for this question. "25%" is 0.25; but where the
 * question talks in percent ("what % of 80 is 20?"), "25%" may be 25 in its
 * units, and it is read that way if that, and only that, is right. */
export function readAnswer(q: NumberQ, text: string): number | null {
  const value = parseNumber(text);
  if (value === null || !text.trim().endsWith("%") || !asksInPercent(q.prompt)) return value;
  const inUnits = parseNumber(text, true);
  if (inUnits === null) return value;
  const right = (v: number) => grade(q, { kind: "number", value: v }).right;
  return !right(value) && right(inUnits) ? inUnits : value;
}

export function NumberInput({ q, onAnswer, locked }: { q: NumberQ; onAnswer: (g: Given) => void; locked: boolean }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const hint = useId();
  return (
    <form
      className="runNumber"
      onSubmit={(e) => {
        e.preventDefault();
        if (locked) return;
        const value = readAnswer(q, text);
        if (value === null) {
          setBad(text.trim() !== "");
          return;
        }
        onAnswer({ kind: "number", value });
      }}
    >
      <input
        className="runNumberField"
        type="text"
        inputMode="text"
        enterKeyHint="go"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        autoFocus
        aria-label={`${q.prompt.replace(/\s+/g, " ")}: your answer`}
        aria-describedby={hint}
        aria-invalid={bad || undefined}
        data-numeric=""
        readOnly={locked}
        value={text}
        onChange={(e) => {
          setText(e.target.value.replace(ALLOWED, ""));
          setBad(false);
        }}
      />
      <p id={hint} className={bad ? "runNumberHint bad" : "runNumberHint"}>
        {bad ? "type a number, a fraction like 3/8, or a percentage like 25%." : "enter to answer"}
      </p>
    </form>
  );
}

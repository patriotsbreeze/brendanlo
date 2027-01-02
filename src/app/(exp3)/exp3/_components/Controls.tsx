"use client";

import { useRef, useState } from "react";
import { useStreet } from "./street";
import type { Said, StopId } from "./talk";
import s from "./block.module.css";

/* The buttons on a shop's sign. Each does what touching the thing itself
 * does, so a keyboard or a screen reader gets all of it. They are there only
 * while the street is. */

type Act = { label: string; what: string; arg?: number; on?: boolean; off?: boolean; main?: boolean; fast?: boolean };

const SETS: Partial<Record<StopId, (q: Said) => Act[]>> = {
  vizweight: (q) => [
    { label: "Weigh an apple", what: "add", arg: 0, main: q.step !== "full" },
    { label: "A banana", what: "add", arg: 1 },
    { label: "A pear", what: "add", arg: 2 },
    { label: q.step === "ate" ? "Eat more" : "Eat some", what: "eat", off: !q.step || q.step === "empty", main: q.step === "full" },
    { label: "Start over", what: "clear", off: !q.step || q.step === "empty" },
  ],
  sidewalk: (q) =>
    q.step === "store"
      ? [
          { label: "Order a pork tamal", what: "order", arg: 0, main: true },
          { label: "A rajas tamal", what: "order", arg: 1 },
          { label: "Champurrado", what: "order", arg: 2 },
        ]
      : q.step === "ready"
        ? [{ label: "Do it again", what: "again", main: true }]
        : [{ label: "Take a photo of the menu", what: "snap", main: true }],
  healthar: () => [{ label: "Push the chest", what: "push", main: true, fast: true }],
  "pickle-ai": (q) =>
    q.step === "seen"
      ? [{ label: "Watching your swing", what: "", off: true, main: true }]
      : q.step === "caught"
        ? [{ label: "Lower the contact", what: "lower", main: true }]
        : q.step === "fixed"
          ? [{ label: "Play on", what: "play", main: true }]
          : [{ label: "Tap yourself", what: "spot", main: true }],
  resource: (q) =>
    q.step === "held"
      ? [
          { label: "Claim it", what: "claim", main: true },
          { label: "Put it back", what: "put" },
        ]
      : q.step === "claimed"
        ? [
            { label: "Pick up the next one", what: "pick", main: true },
            { label: "Put it back", what: "put" },
          ]
        : [{ label: "Pick something up", what: "pick", main: true }],
  proteus: (q) => [
    { label: "Tag it on top", what: "tag", arg: 0, on: q.step === "loose", main: true },
    { label: "Tag it by the mouth", what: "tag", arg: 1, on: q.step === "tight", main: true },
    { label: q.step === "out" ? "Put the drug in" : "Pull the drug out", what: "key" },
  ],
};

/** What a hand can do in the picture, until the shop has something to say. */
const HINTS: Partial<Record<StopId, string>> = {
  vizweight: "Or drag fruit onto the scale.",
  sidewalk: "Or tap the menu board.",
  healthar: "Or press the chest in the window.",
  "pickle-ai": "Or tap the player in yellow.",
  resource: "Or tap anything out front.",
  proteus: "Or drag the tag onto the lock.",
};

export function Buttons({ id, acts }: { id: StopId; acts: Act[] }) {
  const street = useStreet();
  return (
    <div className={s.buttons}>
      {acts.map((a, i) => (
        <button
          // by place: the first button keeps the focus as its job changes
          key={i}
          type="button"
          className={a.main ? s.go : s.button}
          aria-pressed={a.on}
          aria-disabled={a.off || undefined}
          // a push has to land when the finger does
          onPointerDown={a.fast ? (e) => e.button === 0 && street.act(id, a.what, a.arg) : undefined}
          onClick={(e) => {
            if (a.off || (a.fast && e.detail > 0)) return;
            street.act(id, a.what, a.arg);
          }}
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}

export function Controls({ id }: { id: StopId }) {
  const { said } = useStreet();
  const q = said[id] ?? {};
  const acts = SETS[id]?.(q);
  return (
    <div className={s.controls}>
      {id === "trading" ? <Answer /> : acts && <Buttons id={id} acts={acts} />}
      <p className={s.said} aria-live="polite">
        {id === "trading" ? (q.step === "right" ? q.text : "Or slide the beads on the counter.") : (q.text ?? HINTS[id])}
      </p>
    </div>
  );
}

/** Zetamath's sum, to type an answer to. */
function Answer() {
  const { said, act } = useStreet();
  const [text, setText] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const q = said.trading ?? {};
  const [sum, setSum] = useState("");
  // the sum stays up while its answer is being read out
  if (q.step === "ask" && q.text && /\D/.test(q.text) && q.text !== sum) {
    setSum(q.text);
    setText("");
  }
  return (
    <form
      className={s.answer}
      onSubmit={(e) => {
        e.preventDefault();
        if (text) act("trading", "type", Number(text));
      }}
    >
      <label>
        <span>{sum || "7 × 8"} =</span>
        <input
          ref={box}
          value={text}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={3}
          autoComplete="off"
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            setText(v);
            // like Zetamath: a right answer needs no Enter
            act("trading", "type", Number(v || 0));
          }}
        />
      </label>
      <button
        type="button"
        className={s.button}
        onClick={() => {
          act("trading", "skip");
          box.current?.focus();
        }}
      >
        Another one
      </button>
    </form>
  );
}

type Pic = { src: string; w: number; h: number; full: string; alt: string; label: string };

/** The app's real screens. With the street up a press holds the phone up with
 * that screen on it; without it, it is a link to the picture. */
export function Screens({ id, name, shots, wide }: { id: StopId; name: string; shots: Pic[]; wide: boolean }) {
  const { live, show } = useStreet();
  return (
    <ul className={`${s.screens} ${wide ? s.wide : ""}`} aria-label={`Screens from ${name}`}>
      {shots.map((q, i) => (
        <li key={q.src}>
          <a
            href={q.full}
            onClick={(e) => {
              if (!live || e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              show(id, i);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={q.src} width={q.w} height={q.h} alt={q.alt} loading="lazy" decoding="async" />
            <span>{q.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

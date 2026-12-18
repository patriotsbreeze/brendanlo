"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

/* A phone stage step's action (pickle-ai's "select the player"): a button
 * under the step labels, shown on its step once JS is on (device.module.css),
 * and a polite live region that says when it has happened.
 *
 * A click asks the 3d scene first, with a cancelable "exp-act" event on the
 * button: when the scene is live, _gl/show.ts takes it, plays the selection
 * and calls done once it has shown. With no scene (posters, no WebGL) no one
 * takes it, and the stage moves on at once. Either way the next step's radio
 * is checked (its change event moves the scene too), and focus follows it
 * if it was on the button, which hides with its step. If the visitor has
 * picked another step during the scene's hold, nothing moves. */

export type ActDetail = { k: number; done: () => void };

export default function StepAct({
  name,
  k,
  label,
  done,
  className,
}: {
  name: string;
  k: number;
  label: string;
  done: string;
  className: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [said, setSaid] = useState("");

  const onClick = () => {
    const btn = ref.current;
    if (!btn) return;
    const next = () => {
      const radios = document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${name}"]`);
      // still on this step: the visitor may have moved on during the hold
      if (!radios[k]?.checked) return;
      // cleared and committed first, so a second selection is announced again
      flushSync(() => setSaid(""));
      window.setTimeout(() => setSaid(done), 80);
      const radio = radios[k + 1];
      if (!radio || !radio.isConnected) return;
      const had = document.activeElement === btn;
      radio.click();
      if (had) radio.focus();
    };
    const ev = new CustomEvent<ActDetail>("exp-act", { bubbles: true, cancelable: true, detail: { k, done: next } });
    btn.dispatchEvent(ev);
    if (!ev.defaultPrevented) next();
  };

  return (
    <>
      <button ref={ref} type="button" className={className} data-act={k} onClick={onClick}>
        {label}
      </button>
      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>
    </>
  );
}

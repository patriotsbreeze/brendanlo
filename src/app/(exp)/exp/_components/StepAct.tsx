"use client";

import { useEffect, useRef, useState } from "react";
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
 * picked another step during the scene's hold, nothing moves.
 *
 * A step with a second action (vizweight's scan: the top view, then 45
 * degrees) has `then`: the scene answers the first click with more(), the
 * button takes then's label and says done, and focus stays on it. The next
 * click is the last one. Coming back to the step starts it over. With no
 * scene, one click moves on. */

export type ActDetail = { k: number; done: () => void; more: () => void };

export default function StepAct({
  name,
  k,
  label,
  done,
  then,
  className,
}: {
  name: string;
  k: number;
  label: string;
  done: string;
  then?: { label: string; done: string };
  className: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [said, setSaid] = useState("");
  const [stage, setStage] = useState(0);

  // back on this step (or left mid-way): start over at the first action
  useEffect(() => {
    if (!then) return;
    const radios = () => document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${name}"]`);
    const onChange = (e: Event) => {
      if ([...radios()].includes(e.target as HTMLInputElement)) setStage(0);
    };
    document.addEventListener("change", onChange);
    return () => document.removeEventListener("change", onChange);
  }, [name, then]);

  const say = (t: string) => {
    // cleared and committed first, so a second selection is announced again
    flushSync(() => setSaid(""));
    window.setTimeout(() => setSaid(t), 80);
  };

  const onClick = () => {
    const btn = ref.current;
    if (!btn) return;
    const radios = () => document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${name}"]`);
    const more = () => {
      if (!then || !radios()[k]?.checked) return;
      setStage(1);
      say(done);
    };
    const next = () => {
      const rs = radios();
      // still on this step: the visitor may have moved on during the hold
      if (!rs[k]?.checked) return;
      say(then?.done ?? done);
      const radio = rs[k + 1];
      if (!radio || !radio.isConnected) return;
      const had = document.activeElement === btn;
      radio.click();
      if (had) radio.focus();
    };
    const ev = new CustomEvent<ActDetail>("exp-act", { bubbles: true, cancelable: true, detail: { k, done: next, more } });
    btn.dispatchEvent(ev);
    if (!ev.defaultPrevented) next();
  };

  return (
    <>
      <button ref={ref} type="button" className={className} data-act={k} onClick={onClick}>
        {stage && then ? then.label : label}
      </button>
      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>
    </>
  );
}

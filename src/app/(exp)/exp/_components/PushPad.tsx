"use client";

import { useEffect, useRef, useState } from "react";
import { HEALTHAR } from "../_data/facts";

/* healthar's push step: a button to press with the beat, and a line that
 * reads back the visitor's own rate against the app's 100 to 120 a minute
 * (CompressionRate.swift, AHA 2025), in the app's words (phrases.v1.json
 * rate_faster, rate_slower, keep_going). Shown on its step once JS is on
 * (device.module.css), as StepAct is.
 *
 * Every press is one "exp-press" event ({ down }) from the button, bubbling:
 * its own pointer and key handlers send it, and _gl/show.ts sends it here
 * for a press on the 3d chest. This listens on the button and keeps the run;
 * show.ts hears it on the box and sinks the scene's chest. The rate shows
 * from the third press of a run: 60 over the median of the last five gaps.
 * A gap over 1.5 s starts a new run, and the line keeps its last reading
 * until the third press of that one. */

export type PressDetail = { down: boolean };

const [LO, HI] = HEALTHAR.rate;
const IDLE = `press with the beat. aim for ${LO} to ${HI} a minute.`;
const GAP_MS = 1500;

function reading(times: number[]): string | null {
  if (times.length < 3) return null;
  // the last five gaps
  const t = times.slice(-6);
  const s = t
    .slice(1)
    .map((x, i) => x - t[i])
    .sort((a, b) => a - b);
  const mid = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  const n = Math.round(60000 / mid);
  return `${n} a minute. ${n < LO ? "a bit faster." : n > HI ? "a bit slower." : "keep going."}`;
}

export default function PushPad({ k, className }: { k: number; className: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [line, setLine] = useState(IDLE);
  const [said, setSaid] = useState("");
  const down = useRef(false);
  const viaKey = useRef(false);

  // the run, from every press the button hears (its own and the 3d chest's)
  useEffect(() => {
    const btn = ref.current;
    if (!btn) return;
    let times: number[] = [];
    let last = "";
    let lastSaid = 0;
    const onPress = (e: Event) => {
      if (!(e as CustomEvent<PressDetail>).detail.down) return;
      const now = performance.now();
      if (times.length && now - times[times.length - 1] > GAP_MS) times = [];
      times.push(now);
      if (times.length > 6) times.shift();
      const r = reading(times);
      if (!r) return;
      setLine(r);
      // spoken at most every 2 s, or when the cue word changes
      const cue = r.slice(r.indexOf(".") + 2);
      if (cue !== last || now - lastSaid > 2000) {
        last = cue;
        lastSaid = now;
        setSaid(r);
      }
    };
    btn.addEventListener("exp-press", onPress);
    return () => btn.removeEventListener("exp-press", onPress);
  }, []);

  const send = (d: boolean) => {
    if (down.current === d) return;
    down.current = d;
    ref.current?.dispatchEvent(new CustomEvent<PressDetail>("exp-press", { bubbles: true, detail: { down: d } }));
  };

  return (
    <div className={className} data-pushpad={k}>
      <button
        ref={ref}
        type="button"
        data-push={k}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          // a pointer the browser can't capture (one made up by a script)
          // still presses
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
          send(true);
        }}
        onPointerUp={() => send(false)}
        onPointerCancel={() => send(false)}
        onLostPointerCapture={() => send(false)}
        onKeyDown={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          if (e.repeat) return;
          viaKey.current = true;
          send(true);
        }}
        onKeyUp={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          send(false);
          // the click a key makes comes after this, and is skipped
          window.setTimeout(() => (viaKey.current = false), 0);
        }}
        onClick={(e) => {
          // pointer and keys press on their own; a click with neither (an
          // assistive tech's activate) is one whole press
          e.preventDefault();
          if (e.detail || viaKey.current) return;
          send(true);
          window.setTimeout(() => send(false), 120);
        }}
      >
        push
      </button>
      <p data-rate="">{line}</p>
      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

"use client";

import { useEffect, useRef, useTransition } from "react";

/** When this last tried again by itself. */
let tried = 0;
/** "try again" was pressed, and what came of it isn't up yet. */
let pressed = false;

/* A tab that couldn't be read. The tabs stay. Trying again asks the server for this
 * page anew and forgets every copy the browser kept, failed ones too. */
export default function TabError({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  const [asking, start] = useTransition();
  const button = useRef<HTMLButtonElement>(null);
  // This may be an old failure the browser kept: ask once before saying so for good.
  useEffect(() => {
    // Having just been pressed, it was asked: once is enough, and another would take
    // the button away again.
    if (pressed || Date.now() - tried < 15_000) return;
    tried = Date.now();
    unstable_retry();
  }, [unstable_retry]);
  // Failing again draws a new one of these, and the button pressed goes with the old
  // one: whoever pressed it by keyboard is still on it.
  useEffect(() => {
    if (pressed && (document.activeElement ?? document.body) === document.body) button.current?.focus({ preventScroll: true });
    pressed = false;
    // After the new one, if there is one, has looked.
    return () => void setTimeout(() => (pressed = false));
  }, []);
  return (
    <p className="lede">
      couldn&rsquo;t read this list.{" "}
      <button
        ref={button}
        type="button"
        className="link"
        aria-disabled={asking || undefined}
        aria-busy={asking || undefined}
        onClick={() => {
          if (asking) return;
          pressed = true;
          start(() => unstable_retry());
        }}
      >
        try again
      </button>
    </p>
  );
}

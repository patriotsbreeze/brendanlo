"use client";

import { useEffect, useRef } from "react";
import { useRuns } from "./RunsProvider";
import { usePress } from "./usePress";

/** After "the database didn't answer.", say. It asks again by itself too: see
 * RunsProvider. */
export function ReloadWords() {
  const { reload } = useRuns();
  const pressed = useRef(false);
  const press = usePress(() => {
    pressed.current = true;
    return reload();
  });

  // It worked, so the button is gone. Whoever pressed it goes on from the heading.
  useEffect(
    () => () => {
      if (pressed.current && document.activeElement === document.body) {
        document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
      }
    },
    [],
  );

  return (
    <>
      <button type="button" className="link" {...press}>
        reload
      </button>{" "}
      to try again.
    </>
  );
}

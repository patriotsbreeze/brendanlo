import type { KeyboardEvent } from "react";

/** For a button that a held enter must not press again: the key that quits a test
 * would go on to press "start", which takes its place. */
export function noRepeat(e: KeyboardEvent): void {
  if (e.key === "Enter" && e.repeat) e.preventDefault();
}

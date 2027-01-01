"use client";

import { useRuns } from "./RunsProvider";
import { usePress } from "./usePress";

/** After "the database didn't answer.", say. It asks again by itself too: see
 * RunsProvider. */
export function ReloadWords() {
  const { reload } = useRuns();
  const press = usePress(reload);
  return (
    <>
      <button type="button" className="link" {...press}>
        reload
      </button>{" "}
      to try again.
    </>
  );
}

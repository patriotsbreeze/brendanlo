import { useCallback, useEffect, useRef } from "react";

/** Runs a task once the next frame is on screen, so that a press shows before the
 * sums it asks for begin. Another click before then runs it first: a change of
 * address coming after a link was pressed would call the link off. Leaving the page
 * drops it. */
export function useAfterPaint(): (task: () => void) => void {
  const drop = useRef(() => {});
  useEffect(() => () => drop.current(), []);
  return useCallback((task) => {
    drop.current();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      drop.current();
      task();
    };
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(run);
    });
    window.addEventListener("click", run, true);
    drop.current = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("click", run, true);
    };
  }, []);
}

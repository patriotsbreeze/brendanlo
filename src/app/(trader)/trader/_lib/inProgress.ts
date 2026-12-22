/* Whether a test or a game is on right now. A link inside /trader changes the
 * page without a full load, and so does the browser's back button, so
 * beforeunload never fires for them: TLink looks here and asks first, and back is
 * caught below. One flag is enough, as a page has one drill. */

declare global {
  interface Window {
    /** Hears the back button before Next does, while a test is on. */
    traderBack?: (e: PopStateEvent) => void;
  }
}

let on = false;

export const inProgress = () => on;

/** Ask before leaving a test half done. True to go. */
export const mayLeave = () => confirm("leave? what you have done so far is lost.");

/** Where this page is in the tab's history, in browsers that say. */
function place(): number | null {
  const nav = (window as { navigation?: { currentEntry?: { index: number } | null } }).navigation;
  return nav?.currentEntry?.index ?? null;
}

/** Say one is on, and warn before the tab closes or goes back too. Returns the
 * undo, for an effect. */
export function guardProgress(): () => void {
  const here = place();
  let returning = false;

  const warn = (e: BeforeUnloadEvent) => e.preventDefault();

  // The address has already changed by now, but Next has not drawn the page for
  // it: the layout's script calls this before Next hears of it. So hide the event
  // from Next, and go back to where the test is.
  const back = (e: PopStateEvent) => {
    // A browser that doesn't say where it is has most likely gone back one.
    const now = place();
    const steps = here === null || now === null ? 1 : here - now;
    if (returning) {
      e.stopImmediatePropagation();
      // A second press of back can land between the first and the way back.
      if (here !== null && now !== null && steps !== 0) history.go(steps);
      else returning = false;
      return;
    }
    if (steps === 0 || mayLeave()) return;
    e.stopImmediatePropagation();
    returning = true;
    history.go(steps);
  };

  on = true;
  window.addEventListener("beforeunload", warn);
  window.traderBack = back;
  return () => {
    on = false;
    window.removeEventListener("beforeunload", warn);
    if (window.traderBack === back) window.traderBack = undefined;
  };
}

import { useSyncExternalStore } from "react";
import { accountHint } from "../_lib/browser";

const never = () => () => {};

/** Who was logged in on this browser last time: null for nobody, and undefined
 * until the page has hydrated. Only for what to show while `status` is still
 * "loading". Anything that acts on who is logged in waits for the server. */
export function useRemembered(): string | null | undefined {
  return useSyncExternalStore(
    never,
    () => accountHint.get()?.username ?? null,
    () => undefined,
  );
}

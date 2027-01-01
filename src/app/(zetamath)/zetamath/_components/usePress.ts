import { useRef, useState } from "react";

/** The props of a button that asks the server something: it shows at once that it
 * was pressed, and more presses do nothing until the answer is in. Not `disabled`,
 * which would drop the focus of whoever pressed it. */
export function usePress(action: () => Promise<unknown>) {
  const [busy, setBusy] = useState(false);
  const out = useRef(false);
  return {
    "aria-disabled": busy || undefined,
    "aria-busy": busy || undefined,
    onClick: async () => {
      if (out.current) return;
      out.current = true;
      setBusy(true);
      try {
        await action();
      } finally {
        out.current = false;
        setBusy(false);
      }
    },
  };
}

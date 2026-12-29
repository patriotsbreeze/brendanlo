"use client";

import { useState } from "react";

/** Log out of the site's one account (zetamath's), then show the gate. */
export function LogOut() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="link"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await fetch("/zetamath/api/session", { method: "DELETE" }).catch(() => null);
        if (!res?.ok) {
          setBusy(false);
          alert("couldn't log out. try again.");
          return;
        }
        try {
          // So zetamath and /trader tabs notice too.
          localStorage.setItem("zetamath.account", "null");
        } catch {
          // Storage blocked: they find out on their next request.
        }
        // A new document: nothing private stays in this one's memory.
        location.reload();
      }}
    >
      log out
    </button>
  );
}

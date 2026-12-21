"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Log out of the site's one account (zetamath's), then show the gate. */
export function LogOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="link"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/zetamath/api/session", { method: "DELETE" }).catch(() => null);
        try {
          // So zetamath and /trader tabs notice too.
          localStorage.setItem("zetamath.account", "null");
        } catch {
          // Storage blocked: they find out on their next request.
        }
        router.refresh();
        setBusy(false);
      }}
    >
      log out
    </button>
  );
}

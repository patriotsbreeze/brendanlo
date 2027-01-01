"use client";

import { useState } from "react";
import { usePress } from "../(zetamath)/zetamath/_components/usePress";

/** Log out of the site's one account (zetamath's), then show the gate. */
export function LogOut() {
  const [failed, setFailed] = useState(false);
  const press = usePress(async () => {
    setFailed(false);
    const res = await fetch("/zetamath/api/session", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setFailed(true);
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
    // Stays pressed until that is here.
    await new Promise(() => {});
  });
  return (
    <>
      <button type="button" className="link" {...press}>
        log out
      </button>
      {failed && (
        <span className="problemNote" role="alert">
          {" "}
          couldn&rsquo;t log out. try again.
        </span>
      )}
    </>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { useRuns } from "../../../(zetamath)/zetamath/_components/RunsProvider";
import { canonical } from "../_lib/hosts";
import { TLink } from "./TLink";

const TABS = [
  ["/trader", "overview"],
  ["/trader/firms", "firms"],
  ["/trader/drills", "drills"],
  ["/trader/learn", "learn"],
  ["/trader/stats", "stats"],
  ["/trader/account", "account"],
] as const;

export function Tabs() {
  // Compared the long way, as the pages were built: see zetamath's Tabs.
  const here = canonical(usePathname());
  const { status, account } = useRuns();
  return (
    <nav className="tabs" aria-label="trader">
      {TABS.map(([href, name]) => {
        const current = href === "/trader" ? here === href : here === href || here.startsWith(`${href}/`);
        return (
          <TLink key={href} href={href} aria-current={current ? "page" : undefined}>
            {name === "account" && status !== "loading" && !account ? "log in" : name}
          </TLink>
        );
      })}
    </nav>
  );
}

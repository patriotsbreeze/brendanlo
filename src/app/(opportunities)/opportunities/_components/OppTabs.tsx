"use client";

import { usePathname } from "next/navigation";
import { canonicalOpp } from "../../../_owner/hosts";
import { OLink } from "../../../_owner/OLink";

const TABS = [
  ["/opportunities", "overview"],
  ["/opportunities/research", "research"],
  ["/opportunities/handshake", "handshake"],
  ["/opportunities/internships", "internships"],
  ["/opportunities/quant", "quant"],
  ["/opportunities/yc", "yc"],
  ["/opportunities/startups", "startups"],
  ["/opportunities/programs", "programs"],
  ["/opportunities/events", "hackathons & comps"],
] as const;

export function OppTabs() {
  const here = canonicalOpp(usePathname());
  return (
    <nav className="tabs" aria-label="opportunities">
      {TABS.map(([href, name]) => {
        const current = href === "/opportunities" ? here === href : here === href || here.startsWith(`${href}/`);
        return (
          <OLink key={href} href={href} aria-current={current ? "page" : undefined}>
            {name}
          </OLink>
        );
      })}
    </nav>
  );
}

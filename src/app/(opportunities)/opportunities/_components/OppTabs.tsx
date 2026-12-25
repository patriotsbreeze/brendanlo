"use client";

import { usePathname } from "next/navigation";
import { canonicalOpp } from "../../../_owner/hosts";
import { OLink } from "../../../_owner/OLink";
import type { MadeList } from "../../../_owner/types";

const TABS = [
  ["/opportunities", "overview"],
  ["/opportunities/uchicago", "uchicago"],
  ["/opportunities/clubs", "clubs"],
  ["/opportunities/internships", "internships"],
  ["/opportunities/handshake", "handshake"],
  ["/opportunities/quant", "quant"],
  ["/opportunities/programs", "programs"],
  ["/opportunities/events", "hackathons & comps"],
  ["/opportunities/yc", "yc"],
  ["/opportunities/startups", "startups"],
  ["/opportunities/research", "research"],
] as const;

export function OppTabs({ made }: { made: MadeList[] }) {
  const here = canonicalOpp(usePathname());
  const tabs = [...TABS, ...made.map((l) => [`/opportunities/list/${l.slug}`, l.title] as const)];
  return (
    <nav className="tabs" aria-label="opportunities">
      {tabs.map(([href, name]) => {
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

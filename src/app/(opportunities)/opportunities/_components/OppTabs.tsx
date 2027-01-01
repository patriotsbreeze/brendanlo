"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { canonicalOpp, shortenOpp } from "../../../_owner/hosts";
import { askedAhead, OLink, useOppHost } from "../../../_owner/OLink";
import { recheck } from "./live";
import type { MadeList } from "../../../_owner/types";
// Not used here: with these in what every tab loads, the tabs share one copy of them
// instead of each bringing its own.
import "./Explorer";
import "./kit";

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

const saving = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** Bytes. The first answer for each address is only which layouts it has, a few hundred;
 * the smallest page is twice this. */
const PAGE_SIZE = 1500;

/** One request for this page answered, or given up on: a kept page asks for nothing. */
function answered(href: string) {
  const path = new URL(href, location.origin).pathname;
  return new Promise<void>((resolve) => {
    const seen = new PerformanceObserver((l) => {
      const whole = (e: PerformanceEntry) => (e as PerformanceResourceTiming).decodedBodySize > PAGE_SIZE;
      if (l.getEntries().some((e) => e.name.includes("_rsc=") && new URL(e.name).pathname === path && whole(e))) end();
    });
    const late = setTimeout(end, 4000);
    function end() {
      seen.disconnect();
      clearTimeout(late);
      resolve();
    }
    seen.observe({ type: "resource" });
  });
}

/** The other tabs, fetched ahead one at a time once this page is up, and again
 * whenever the lists have changed. */
function useWarm(hrefs: string[], version: string) {
  const router = useRouter();
  const short = useOppHost();
  const all = hrefs.map((h) => (short ? shortenOpp(h) : h)).join(" ");
  useEffect(() => {
    if (saving()) return;
    askedAhead.clear();
    let off = false;
    const timer = setTimeout(async () => {
      for (const href of all.split(" ")) {
        if (off) return;
        if (href === location.pathname || askedAhead.has(href)) continue;
        const done = answered(href);
        router.prefetch(href, { kind: "full" as never });
        await done;
      }
    }, 800);
    return () => {
      off = true;
      clearTimeout(timer);
    };
  }, [all, version, router]);

  // The page it opened on was on the screen but isn't kept, and asking for it while
  // it is there does nothing: ask once it has been left.
  const path = usePathname();
  const first = useRef(path);
  useEffect(() => {
    const href = first.current;
    if (path === href || askedAhead.has(href) || saving()) return;
    const timer = setTimeout(() => {
      askedAhead.add(href);
      router.prefetch(href, { kind: "full" as never });
    }, 200);
    return () => clearTimeout(timer);
  }, [path, router]);
}

export function OppTabs({ made, version }: { made: MadeList[]; version: string }) {
  const here = canonicalOpp(usePathname());
  const tabs = [...TABS, ...made.map((l) => [`/opportunities/list/${l.slug}`, l.title] as const)];
  // And the other half of research, which has no tab of its own.
  useWarm([...tabs.map(([href]) => href), "/opportunities/research?view=nasa"], version);
  return (
    <nav className="tabs" aria-label="opportunities">
      {tabs.map(([href, name]) => {
        const current = href === "/opportunities" ? here === href : here === href || here.startsWith(`${href}/`);
        return (
          <OLink prefetch={false} key={href} href={href} onClick={current ? recheck : undefined} aria-current={current ? "page" : undefined}>
            {name}
          </OLink>
        );
      })}
    </nav>
  );
}

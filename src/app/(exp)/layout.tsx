import type { Metadata, Viewport } from "next";
import { body, display, mono } from "./fonts";
import "./exp.css";

/* Third root layout, for /exp. Like (lab), it owns its <html>, so its fonts
 * and colors can't leak into "/" or "/experimental", and moving between them
 * is a full page load (route-groups.md). Metadata isn't inherited across root
 * layouts, so metadataBase is set again. */

const DESCRIPTION =
  "brendan lo’s projects, running: vizweight, pickle-ai, sidewalk’s street rules, healthar, resource, and everything since 2020.";

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { absolute: "brendan lo" },
  description: DESCRIPTION,
  alternates: { canonical: "/exp" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://brendanlo.dev/exp",
    title: "brendan lo",
    description: DESCRIPTION,
    siteName: "brendan lo",
  },
  twitter: {
    card: "summary",
    title: "brendan lo",
    description: DESCRIPTION,
    creator: "@patriotsbreeze",
  },
  // Not the main site yet. noindex, and robots.txt must NOT disallow /exp,
  // or crawlers never read this tag.
  robots: { index: false, follow: true },
};

/* Memory (spec-final 3.5): /exp keeps the stage and steps a visitor left
 * it on, in localStorage "exp:v1" (exp/_components/Index.tsx writes it).
 * This runs before first paint: on desktop, with no hash and no ?fresh, it
 * puts the last stage on <html> (data-exp-last) with rules that show that
 * stage and its row's band instead of the default ones (the ids win on
 * specificity; nothing hides unless that stage exists), so the page never
 * flashes vizweight first. A #p-<id> hash takes the same path (and wins
 * over memory), so a shared link doesn't flash vizweight before :target
 * applies either (round-5 review F3). Index takes over at hydration and
 * drops it.
 * The stage id is checked against [a-z0-9-] before it goes in a selector.
 * If storage throws, nothing happens. A plain inline <script> in <head>,
 * not next/script: beforeInteractive inline scripts run from Next's
 * bootstrap, after the first paint this has to beat. */
const RESTORE = `try{var d=document.documentElement,h=/^#p-([a-z0-9-]+)$/.exec(location.hash),i,m;if(h)i=h[1];else if(!location.hash&&!/[?&]fresh\\b/.test(location.search)){m=JSON.parse(localStorage.getItem("exp:v1"));if(m&&m.v==1)i=m.stage}if(innerWidth>959&&/^[a-z0-9-]+$/.test(i)){d.dataset.expLast=i;var y="[data-exp-last] ",x=y.trim()+":has([id=p-"+i+"]) ";document.head.insertAdjacentHTML("beforeend","<style>"+x+"[data-default]{display:none!important}"+y+"#p-"+i+"{display:grid!important}"+x+"a[data-row]:has(+[data-default]){background:none!important;color:inherit!important}"+y+"#r-"+i+"{background:var(--bf,var(--f))!important;color:var(--bi,var(--i))!important}</style>")}}catch(e){}`;

export const viewport: Viewport = {
  // vizweight's calorie-ring orange, the first thing on the page
  themeColor: "#f29900",
  colorScheme: "light",
};

export default function ExpRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: RESTORE may set data-exp-last before React hydrates
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: RESTORE }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

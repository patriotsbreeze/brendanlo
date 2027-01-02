import type { Metadata, Viewport } from "next";
import "./zetamath.css";

/* Its own root layout, like the other pages here: "/" keeps its stylesheet and
 * metadata to itself, and so does this. System fonts only. */

const DESCRIPTION =
  "two minutes of arithmetic, as fast as you can. plus graphs of your runs, and tricks for getting faster.";

export const metadata: Metadata = {
  // Not inherited across root layouts, so it is set again here.
  metadataBase: new URL("https://brendanlo.dev"),
  title: { default: "zetamath", template: "%s | zetamath" },
  description: DESCRIPTION,
  // No title, description or url here: the tabs inherit this object, and each
  // one fills the gaps from its own.
  openGraph: { type: "website", locale: "en_US", siteName: "brendan lo" },
  twitter: { card: "summary", creator: "@patriotsbreeze" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

/* Runs before anything else here loads. The runs are asked for now, not once the
 * scripts are in and React has started, which on a phone is a second later: see
 * askedAhead() in RunsProvider, which takes the answer. And if someone was logged
 * in last time, <html> says so (data-known), so that a page still loading leaves
 * room for theirs: see .roomy in zetamath.css. */
const FIRST = `window.__zmRuns=fetch("/zetamath/api/runs",{cache:"no-store"}).then(function(r){return r.json().then(function(b){return r.ok?b:{error:b.error||"unreachable"}})}).catch(function(){return{error:"unreachable"}});
try{if(JSON.parse(localStorage.getItem("zetamath.account")))document.documentElement.setAttribute("data-known","")}catch(e){}`;

export default function ZetamathRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The script above adds an attribute, which React would otherwise warn about.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FIRST }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

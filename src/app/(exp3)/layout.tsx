import type { Metadata, Viewport } from "next";
import { deco, fat, hand, round, sign } from "./fonts";
import "./exp3.css";

/* Its own root layout, like every version of the site, so its fonts and colors
 * reach nothing else and moving to another is a full page load. */

const DESCRIPTION = "Brendan Lo’s projects are the shops on one New York street at dusk. Walk down it and try everything.";

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { absolute: "Brendan Lo" },
  description: DESCRIPTION,
  alternates: { canonical: "/exp3" },
  openGraph: { type: "website", url: "https://brendanlo.dev/exp3", title: "Brendan Lo", description: DESCRIPTION, siteName: "Brendan Lo" },
  // One of several to compare, not the main site. robots.txt must not
  // disallow it, or crawlers never read this.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#143c4e", colorScheme: "dark", viewportFit: "cover" };

export default function Root({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={[sign, fat, deco, round, hand].map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}

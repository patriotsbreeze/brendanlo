import type { Metadata, Viewport } from "next";
import { jost } from "./fonts";
import "./exp5.css";

/* Its own root layout, like every version of the site, so its fonts and colors
 * reach nothing else and moving to another is a full page load. */

const DESCRIPTION = "Brendan Lo’s projects as a wooden marble run. Scroll to let the marble go.";

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { absolute: "Brendan Lo" },
  description: DESCRIPTION,
  alternates: { canonical: "/exp5" },
  openGraph: { type: "website", url: "https://brendanlo.dev/exp5", title: "Brendan Lo", description: DESCRIPTION, siteName: "Brendan Lo" },
  // One of several to compare, not the main site. robots.txt must not
  // disallow it, or crawlers never read this.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#2B50E2", colorScheme: "light" };

export default function Root({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}

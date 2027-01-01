import type { Metadata, Viewport } from "next";
import { big, text } from "./fonts";
import "./exp4.css";

/* Its own root layout, like every version of the site, so its fonts and colors
 * reach nothing else and moving to another is a full page load. */

const DESCRIPTION = "Brendan Lo’s projects, one to a channel, on a pile of old televisions.";

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { absolute: "Brendan Lo" },
  description: DESCRIPTION,
  alternates: { canonical: "/exp4" },
  openGraph: { type: "website", url: "https://brendanlo.dev/exp4", title: "Brendan Lo", description: DESCRIPTION, siteName: "Brendan Lo" },
  // One of several to compare, not the main site. robots.txt must not
  // disallow it, or crawlers never read this.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#2a120a", colorScheme: "dark", viewportFit: "cover" };

export default function Root({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${big.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}

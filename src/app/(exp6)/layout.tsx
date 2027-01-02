import type { Metadata, Viewport } from "next";
import { dark } from "./fonts";
import "./exp6.css";

/* Its own root layout, like every version of the site, so its fonts and colors
 * reach nothing else and moving to another is a full page load. */

const DESCRIPTION = "Brendan Lo’s projects on one long ribbon, bending through space.";

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { absolute: "Brendan Lo" },
  description: DESCRIPTION,
  alternates: { canonical: "/exp6" },
  openGraph: { type: "website", url: "https://brendanlo.dev/exp6", title: "Brendan Lo", description: DESCRIPTION, siteName: "Brendan Lo" },
  // One of several to compare, not the main site. robots.txt must not
  // disallow it, or crawlers never read this.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#ff9db8", colorScheme: "light" };

export default function Root({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${dark.variable}`}>
      <body>{children}</body>
    </html>
  );
}

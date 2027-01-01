import type { Metadata, Viewport } from "next";
import { club, cabin } from "./fonts";
import "./exp7.css";

/* Its own root layout, like every version of the site, so its fonts and colors
 * reach nothing else and moving to another is a full page load. */

const DESCRIPTION = "Brendan Lo’s projects as a course of mini golf you can play.";

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { absolute: "Brendan Lo" },
  description: DESCRIPTION,
  alternates: { canonical: "/exp7" },
  openGraph: { type: "website", url: "https://brendanlo.dev/exp7", title: "Brendan Lo", description: DESCRIPTION, siteName: "Brendan Lo" },
  // One of several to compare, not the main site. robots.txt must not
  // disallow it, or crawlers never read this.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#f78a99", colorScheme: "light" };

export default function Root({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${club.variable} ${cabin.variable}`}>
      <body>{children}</body>
    </html>
  );
}

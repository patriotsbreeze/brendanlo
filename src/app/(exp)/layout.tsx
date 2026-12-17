import type { Metadata, Viewport } from "next";
import { body, display, mono } from "./fonts";
import "./exp.css";

/* Third root layout, for /exp. Like (lab), it owns its <html>, so its fonts
 * and colors can't leak into "/" or "/experimental", and moving between them
 * is a full page load (route-groups.md). Metadata isn't inherited across root
 * layouts, so metadataBase is set again. */

const DESCRIPTION =
  "brendan lo’s projects, running: vizweight, pickle-ai, sidewalk’s street rules, zetamath, resource, and everything since 2020.";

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

export const viewport: Viewport = {
  // vizweight's calorie-ring orange, the first thing on the page
  themeColor: "#f29900",
  colorScheme: "light",
};

export default function ExpRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

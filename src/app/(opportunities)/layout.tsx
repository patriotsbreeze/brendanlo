import type { Metadata, Viewport } from "next";
import "../(zetamath)/zetamath.css";
import "../_owner/owner.css";
import "./opportunities.css";

/* Its own root layout, on zetamath's stylesheet like /trader and /admin. Private,
 * so never indexed. */

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { default: "opportunities", template: "%s | opportunities" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function OpportunitiesRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import "../(zetamath)/zetamath.css";
import "../_owner/owner.css";

/* Its own root layout, on zetamath's stylesheet like /trader, so it reads as the
 * same site. Never indexed. */

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { default: "admin", template: "%s | admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

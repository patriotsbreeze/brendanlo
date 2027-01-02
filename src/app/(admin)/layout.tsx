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

/* A link pointed at for a moment has its page fetched, so pressing it opens at once.
 * In the layout, since a browser reads these only in the page as it first came, which
 * may be the gate. As a plain string: set as HTML, React would write it again on
 * each refresh, which the browser refuses. On admin.brendanlo.dev the links go to
 * another site, and this does nothing. */
const AHEAD = JSON.stringify({ prefetch: [{ where: { href_matches: "/*" }, eagerness: "moderate" }] });

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <script type="speculationrules">{AHEAD}</script>
      </body>
    </html>
  );
}

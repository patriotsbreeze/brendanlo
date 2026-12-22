import type { Metadata, Viewport } from "next";
import "../(zetamath)/zetamath.css";
import "./trader.css";

/* Its own root layout, like zetamath's, and on zetamath's stylesheet: the same
 * paper, ink and one red, so the two read as one site. trader.css adds what
 * only these pages use. */

const DESCRIPTION =
  "practice for trading-firm online tests: every firm's process, simulators of each test, and stats that find your weak spots.";

export const metadata: Metadata = {
  metadataBase: new URL("https://brendanlo.dev"),
  title: { default: "trader", template: "%s | trader" },
  description: DESCRIPTION,
  openGraph: { type: "website", locale: "en_US", siteName: "brendan lo" },
  twitter: { card: "summary", creator: "@patriotsbreeze" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

/* Runs before Next starts, so that this hears the back button before Next's router
 * does and can hide it: listeners on the window are called in the order they were
 * added. See _lib/inProgress.ts, which sets the function while a test is on. */
const BACK_FIRST = 'addEventListener("popstate",function(e){if(window.traderBack)window.traderBack(e)})';

export default function TraderRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: BACK_FIRST }} />
        {children}
      </body>
    </html>
  );
}

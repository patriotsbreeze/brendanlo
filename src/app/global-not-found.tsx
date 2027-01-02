import type { Metadata } from "next";
import { NotFound } from "./(home)/_components/NotFound";
import { CSS } from "./(home)/_lib/css";

/* Every part has its own root layout ((lab), (zetamath) and the rest), so there is
 * no single layout left to compose a 404 from.
 * Per node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md
 * this file (behind `experimental.globalNotFound` in next.config.ts) renders
 * unmatched URLs instead.
 *
 * It is Next's default not-found markup on top of the home styles, like the
 * 404 the site served before the split, but without Next's
 * `prefers-color-scheme: dark` rule: it is always light. */

export const metadata: Metadata = {
  title: "404: This page could not be found.",
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
      </head>
      <body>
        <NotFound />
      </body>
    </html>
  );
}

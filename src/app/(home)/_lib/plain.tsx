import type { SitePage } from "../../_owner/site";
import { CSS } from "./css";

/* The home page and /p/<name> are words and links, so they are sent as plain HTML,
 * from a route: a page.tsx always comes with React and Next's own scripts, 146 KB
 * that did nothing here. What a layout and its metadata would have put in the head
 * is written out below.
 *
 * No web font either: the page uses the system's, so there is nothing to download. */

const SITE = "https://brendanlo.dev";

/** The whole page. `head` is what this one adds to the head. */
export async function plain(head: React.ReactNode, body: React.ReactNode, status = 200): Promise<Response> {
  // Next refuses this import at the top of a file.
  const { renderToStaticMarkup } = await import("react-dom/server");
  const html = renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {head}
        <link rel="icon" href="/icon.png" sizes="96x96" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-icon.png" sizes="180x180" type="image/png" />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
      </head>
      <body>{body}</body>
    </html>,
  );
  // React writes no doctype, and drops ontouchstart. An iPhone shows a press
  // (:active) only on a page that listens for touches.
  return new Response("<!DOCTYPE html>" + html.replace("<body>", '<body ontouchstart="">'), {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

/** What a search engine or a link preview reads. `front` is the home page, which
 * also says what site this is. */
export function About({
  title,
  description,
  owner,
  front = false,
}: {
  title: string;
  description?: string;
  /** The home page's words: the person the site is about, on every page. */
  owner: SitePage;
  front?: boolean;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Brendan Lo",
    url: SITE,
    description: owner.description,
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: "University of Chicago",
    },
    knowsAbout: [
      "Machine Learning",
      "Computational Biology",
      "Topological Data Analysis",
      "Full-stack Development",
    ],
    sameAs: [
      "https://github.com/patriotsbreeze",
      "https://www.linkedin.com/in/brendan-lo-8b0b80247/",
      "https://beliapp.co/app/brendanlo",
    ],
  };

  return (
    <>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      <meta name="author" content="Brendan Lo" />
      <meta name="creator" content="Brendan Lo" />
      <meta name="robots" content="index, follow" />
      <meta property="og:title" content={title} />
      {description && <meta property="og:description" content={description} />}
      {front && (
        <>
          <meta property="og:url" content={SITE} />
          <meta property="og:site_name" content="brendan lo" />
          <meta property="og:locale" content="en_US" />
          <meta property="og:type" content="website" />
        </>
      )}
      <meta name="twitter:card" content="summary" />
      {front && <meta name="twitter:creator" content="@patriotsbreeze" />}
      <meta name="twitter:title" content={title} />
      {description && <meta name="twitter:description" content={description} />}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import { home } from "./_lib/home";

/* No next/font: the page uses the system UI stack, so there is nothing to
 * download and no font-loading class to thread onto <html>. */

export async function generateMetadata(): Promise<Metadata> {
  const { description } = await home();
  return {
    metadataBase: new URL("https://brendanlo.dev"),
    title: "hi, i'm brendan lo",
    description,
    authors: [{ name: "Brendan Lo" }],
    creator: "Brendan Lo",
    openGraph: {
      type: "website",
      locale: "en_US",
      url: "https://brendanlo.dev",
      title: "hi, i'm brendan lo",
      description,
      siteName: "brendan lo",
    },
    twitter: {
      card: "summary",
      title: "hi, i'm brendan lo",
      description,
      creator: "@patriotsbreeze",
    },
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { description } = await home();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Brendan Lo",
    url: "https://brendanlo.dev",
    description,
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
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

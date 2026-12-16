import type { NextConfig } from "next";
import { PAGES, SHORT_HOST } from "./src/app/(zetamath)/zetamath/_lib/hosts";
import { PAGES as TRADER_PAGES, SHORT_HOST as TRADER_HOST } from "./src/app/(trader)/trader/_lib/hosts";

// zetamath at its short names, z.brendanlo.dev and the rest: see _lib/hosts.ts.
const onShortName = [{ type: "host" as const, value: SHORT_HOST }];
const page = `:page(${PAGES.join("|")})`;

// /trader at trader.brendanlo.dev and trading.brendanlo.dev: see
// src/app/(trader)/trader/_lib/hosts.ts. Its pages have pages under them
// (firms/optiver), hence :rest*.
const onTraderName = [{ type: "host" as const, value: TRADER_HOST }];
const traderPage = `:page(${TRADER_PAGES.join("|")})`;

const nextConfig: NextConfig = {
  // So that z.localhost:3000 can load the dev server's scripts.
  allowedDevOrigins: ["*.localhost"],
  async redirects() {
    // A zetamath page reached on a short name by its long address: the short
    // one, so there is one address for each page there. Temporary (307), so
    // that a name can be given to something else later without browsers
    // holding on to it.
    return [
      { source: "/zetamath", has: onShortName, destination: "/", permanent: false },
      { source: `/zetamath/${page}`, has: onShortName, destination: "/:page", permanent: false },
      // The same for /trader on its names. Not /trader/api, which stays put.
      { source: "/trader", has: onTraderName, destination: "/", permanent: false },
      {
        source: `/trader/${traderPage}/:rest*`,
        has: onTraderName,
        destination: "/:page/:rest*",
        permanent: false,
      },
      // brendanlo.dev/trading is another way to say /trader.
      { source: "/trading", destination: "/trader", permanent: false },
      { source: "/trading/:rest*", destination: "/trader/:rest*", permanent: false },
    ];
  },
  async rewrites() {
    // Before the files, or "/" would be the home page. Everything else on a
    // short name, the API under /zetamath/api and /_next among it, is as it is.
    // A rule whose destination uses none of what it matched passes all of it on
    // as query, so the play page is rendered with ?host=z.brendanlo.dev: it
    // reads no query, and if it ever does, "host" is taken.
    return {
      beforeFiles: [
        { source: "/", has: onShortName, destination: "/zetamath" },
        { source: `/${page}`, has: onShortName, destination: "/zetamath/:page" },
        { source: "/", has: onTraderName, destination: "/trader" },
        { source: `/${traderPage}/:rest*`, has: onTraderName, destination: "/trader/:page/:rest*" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  // The in-process Postgres `next dev` uses for /zetamath. It loads a .wasm file
  // from its own folder, so it cannot be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  experimental: {
    // Every page has its own root layout, so there is no shared one for a 404 and
    // src/app/global-not-found.tsx renders unmatched URLs. See
    // node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md
    globalNotFound: true,
  },
};

export default nextConfig;

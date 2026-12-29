import type { NextConfig } from "next";
import { PAGES, SHORT_HOST } from "./src/app/(zetamath)/zetamath/_lib/hosts";
import { PAGES as TRADER_PAGES, SHORT_HOST as TRADER_HOST } from "./src/app/(trader)/trader/_lib/hosts";
import { ADMIN_HOST, OPP_HOST, OPP_PAGES } from "./src/app/_owner/hosts";

// zetamath at its short names, z.brendanlo.dev and the rest: see _lib/hosts.ts.
const onShortName = [{ type: "host" as const, value: SHORT_HOST }];
const page = `:page(${PAGES.join("|")})`;

// /trader at trader.brendanlo.dev and trading.brendanlo.dev: see
// src/app/(trader)/trader/_lib/hosts.ts. Its pages have pages under them
// (firms/optiver), hence :rest*.
const onTraderName = [{ type: "host" as const, value: TRADER_HOST }];
const traderPage = `:page(${TRADER_PAGES.join("|")})`;

// /admin at admin.brendanlo.dev, /opportunities at opp., opps. and
// opportunities.brendanlo.dev: see src/app/_owner/hosts.ts.
const onAdminName = [{ type: "host" as const, value: ADMIN_HOST }];
const onOppName = [{ type: "host" as const, value: OPP_HOST }];
const oppPage = `:page(${OPP_PAGES.join("|")})`;
// And the lists agents make: opp.brendanlo.dev/list/scholarships.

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
      // The same for /admin and /opportunities on their names.
      { source: "/admin", has: onAdminName, destination: "/", permanent: false },
      { source: "/opportunities", has: onOppName, destination: "/", permanent: false },
      { source: `/opportunities/${oppPage}`, has: onOppName, destination: "/:page", permanent: false },
      { source: "/opportunities/list/:name", has: onOppName, destination: "/list/:name", permanent: false },
      // The resume's old address, for links already out there.
      { source: "/BrendanLo_Resume.pdf", destination: "/exp/brendan-lo-resume.pdf", permanent: false },
      // brendanlo.dev/opp and /opps are other ways to say /opportunities.
      { source: "/:short(opp|opps)", destination: "/opportunities", permanent: false },
      { source: "/:short(opp|opps)/:rest*", destination: "/opportunities/:rest*", permanent: false },
    ];
  },
  async headers() {
    // The page that lets an agent in must not be shown inside another site's, where
    // a press on "allow" could be tricked out of the owner. Its address holds the
    // agent's request, so other sites get only the origin: Google's button needs that.
    return [
      {
        source: "/connect",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Referrer-Policy", value: "strict-origin" },
        ],
      },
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
        // What Claude reads to find out how to sign in to /mcp.
        { source: "/.well-known/oauth-protected-resource", destination: "/mcp/oauth/resource" },
        { source: "/.well-known/oauth-protected-resource/mcp", destination: "/mcp/oauth/resource" },
        { source: "/.well-known/oauth-authorization-server", destination: "/mcp/oauth/server" },
        { source: "/", has: onShortName, destination: "/zetamath" },
        { source: `/${page}`, has: onShortName, destination: "/zetamath/:page" },
        { source: "/", has: onTraderName, destination: "/trader" },
        { source: `/${traderPage}/:rest*`, has: onTraderName, destination: "/trader/:page/:rest*" },
        { source: "/", has: onAdminName, destination: "/admin" },
        { source: "/", has: onOppName, destination: "/opportunities" },
        { source: `/${oppPage}`, has: onOppName, destination: "/opportunities/:page" },
        { source: "/list/:name", has: onOppName, destination: "/opportunities/list/:name" },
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

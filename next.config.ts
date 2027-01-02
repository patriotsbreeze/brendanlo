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

// An empty module, for what a browser is sent and never runs: see turbopack below.
const nothing = { browser: "./src/app/_none.js" };

const nextConfig: NextConfig = {
  // So that z.localhost:3000 can load the dev server's scripts.
  allowedDevOrigins: ["*.localhost"],
  poweredByHeader: false,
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
    // These match the address as it was asked for, before the rewrites below, so the
    // owner's pages are named at their short names too. Only those keep other sites
    // from framing them: the public ones may be shown inside anything. 'self' because
    // the viewer on /opportunities frames /opportunities/api/file.
    const ownFrames = [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" }];

    // The page that lets an agent in must not be shown inside another site's, where
    // a press on "allow" could be tricked out of the owner. Its address holds the
    // agent's request, so other sites get only the origin: Google's button needs that.
    // It is last because the last rule to set a header wins.
    return [
      { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }] },
      { source: "/admin/:path*", headers: ownFrames },
      { source: "/opportunities/:path*", headers: ownFrames },
      { source: "/:path*", has: onAdminName, headers: ownFrames },
      { source: "/:path*", has: onOppName, headers: ownFrames },
      // /exp's clips and their posters, which were asked for again on every visit.
      // A browser may hold one for days: give a replaced clip a new name.
      {
        source: "/exp/v/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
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
        // Browsers ask for this when what they opened has no head to name its icon:
        // a file, like the resume.
        { source: "/favicon.ico", destination: "/icon.png" },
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
  turbopack: {
    // Parts of Next's server that its browser code asks for only when there is no
    // window. Turbopack does not see that a browser always has one, and sent them to
    // every page: 15 KB, never run. The names are exactly as Next writes them, and
    // the server still gets the real ones. If an upgrade renames one, it matches
    // nothing here and only the 15 KB comes back.
    resolveAlias: {
      "../../server/request/search-params": nothing,
      "../../server/request/params": nothing,
      "../../server/app-render/dynamic-rendering": nothing,
      "../../server/app-render/work-unit-async-storage.external": nothing,
      "./unstable-rethrow.server": nothing,
    },
  },
  experimental: {
    // Styles in the page itself: the stylesheet was the only thing first paint waited
    // for. Not together with prefetchInlining, which would put them in what every
    // link fetches ahead. Does nothing in `next dev`.
    inlineCss: true,
    // Every page has its own root layout, so there is no shared one for a 404 and
    // src/app/global-not-found.tsx renders unmatched URLs. See
    // node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md
    globalNotFound: true,
  },
};

export default nextConfig;

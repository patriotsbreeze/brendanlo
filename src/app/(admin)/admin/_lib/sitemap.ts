import { FIRMS } from "../../../(trader)/trader/_content/firms";
import { LESSONS } from "../../../(trader)/trader/_content/lessons";
import { ALL_DRILLS } from "../../../(trader)/trader/_lib/drills";
import { PAGES as TRADER_PAGES, SHORT_NAMES as TRADER_NAMES } from "../../../(trader)/trader/_lib/hosts";
import { PAGES as ZM_PAGES, SHORT_NAMES as ZM_NAMES } from "../../../(zetamath)/zetamath/_lib/hosts";
import { ADMIN_NAMES, OPP_NAMES, OPP_PAGES } from "../../../_owner/hosts";

/* Every page on the site, and every other way to reach one, for the admin
 * dashboard. Built from the same lists the pages and next.config.ts are, so it
 * stays in step with them. */

export type Page = { path: string; name: string; note?: string; private?: boolean };
export type Section = { name: string; about: string; pages: Page[]; more?: { name: string; pages: Page[] }[] };

export const SITE = "https://brendanlo.dev";

export const SECTIONS: Section[] = [
  {
    name: "home",
    about: "the personal site.",
    pages: [
      { path: "/", name: "home" },
      { path: "/experimental", name: "experimental", note: "the pin-bed lab page" },
      { path: "/exp", name: "exp", note: "projects as their real ui, noindex" },
      { path: "/exp1", name: "exp1", note: "a 3d version of exp, to compare" },
      { path: "/exp2", name: "exp2", note: "another" },
      { path: "/exp3", name: "exp3", note: "the block" },
      { path: "/exp4", name: "exp4", note: "the tv wall" },
      { path: "/exp5", name: "exp5", note: "the marble run" },
      { path: "/exp6", name: "exp6", note: "the ribbon" },
      { path: "/exp7", name: "exp7", note: "mini golf" },
      { path: "/exp/resume", name: "exp resume" },
      { path: "/exp/brendan-lo-resume.pdf", name: "resume (public pdf)" },
      { path: "/sitemap.xml", name: "sitemap.xml" },
      { path: "/robots.txt", name: "robots.txt" },
    ],
  },
  {
    name: "zetamath",
    about: "mental-math trainer. accounts here are the site's one login.",
    pages: [
      { path: "/zetamath", name: "play" },
      ...ZM_PAGES.map((p) => ({ path: `/zetamath/${p}`, name: p })),
    ],
  },
  {
    name: "trader",
    about: "trading-firm online-test practice, on the zetamath account.",
    pages: [
      { path: "/trader", name: "overview" },
      ...TRADER_PAGES.map((p) => ({ path: `/trader/${p}`, name: p })),
    ],
    more: [
      { name: `firm guides (${FIRMS.length})`, pages: FIRMS.map((f) => ({ path: `/trader/firms/${f.slug}`, name: f.name })) },
      {
        name: `firm stats (${FIRMS.length})`,
        pages: FIRMS.map((f) => ({ path: `/trader/stats/firms/${f.slug}`, name: f.name })),
      },
      {
        name: `drills (${ALL_DRILLS().length})`,
        pages: ALL_DRILLS().map((d) => ({ path: `/trader/drills/${d.id}`, name: d.name, note: d.firm ?? "focus" })),
      },
      {
        name: `drill stats (${ALL_DRILLS().length})`,
        pages: ALL_DRILLS().map((d) => ({ path: `/trader/stats/drills/${d.id}`, name: d.name, note: d.firm ?? "focus" })),
      },
      { name: `lessons (${LESSONS.length})`, pages: LESSONS.map((l) => ({ path: `/trader/learn/${l.area}`, name: l.title })) },
    ],
  },
  {
    name: "opportunities",
    about: "private. resume, transcript, and every list of things to apply to.",
    pages: [
      { path: "/opportunities", name: "overview", private: true },
      ...OPP_PAGES.map((p) => ({ path: `/opportunities/${p}`, name: p, private: true })),
    ],
  },
  {
    name: "admin",
    about: "private. this page.",
    pages: [
      { path: "/admin", name: "dashboard", private: true },
      { path: "/connect", name: "connect", note: "where claude asks to be let in", private: true },
    ],
  },
];

export type Route = { from: string; to: string; kind: "redirect" | "shows" | "api" };

const hosts = (names: readonly string[]) => names.map((n) => `${n}.brendanlo.dev`);

/** Every other way in, as next.config.ts has it. "shows" is a rewrite: the
 * address stays and shows the page. "redirect" is a 307. */
export const ROUTES: Route[] = [
  ...hosts(ZM_NAMES).map((h) => ({ from: h, to: "/zetamath", kind: "shows" as const })),
  ...hosts(ZM_NAMES).map((h) => ({ from: `${h}/{${ZM_PAGES.join(",")}}`, to: "/zetamath/…", kind: "shows" as const })),
  ...hosts(TRADER_NAMES).map((h) => ({ from: h, to: "/trader", kind: "shows" as const })),
  ...hosts(TRADER_NAMES).map((h) => ({
    from: `${h}/{${TRADER_PAGES.join(",")}}/…`,
    to: "/trader/…",
    kind: "shows" as const,
  })),
  ...hosts(ADMIN_NAMES).map((h) => ({ from: h, to: "/admin", kind: "shows" as const })),
  ...hosts(OPP_NAMES).map((h) => ({ from: h, to: "/opportunities", kind: "shows" as const })),
  ...hosts(OPP_NAMES).map((h) => ({ from: `${h}/{${OPP_PAGES.join(",")}}`, to: "/opportunities/…", kind: "shows" as const })),
  { from: "brendanlo.dev/trading/…", to: "/trader/…", kind: "redirect" },
  { from: "brendanlo.dev/opp/…", to: "/opportunities/…", kind: "redirect" },
  { from: "brendanlo.dev/opps/…", to: "/opportunities/…", kind: "redirect" },
  { from: "<short name>/zetamath/…", to: "the short address", kind: "redirect" },
  { from: "<short name>/trader/…", to: "the short address", kind: "redirect" },
  { from: "<short name>/opportunities/…", to: "the short address", kind: "redirect" },
  { from: "/zetamath/api/{runs,answers,session,account,google,keep-awake}", to: "zetamath api", kind: "api" },
  { from: "/trader/api/attempts", to: "trader api", kind: "api" },
  { from: "/mcp", to: "mcp server for your claude project", kind: "api" },
  { from: "/mcp/oauth/{resource,server,register,token}", to: "signing in to it", kind: "api" },
  { from: "/.well-known/oauth-{protected-resource,authorization-server}", to: "/mcp/oauth/…", kind: "shows" },
  { from: "/admin/api/changes", to: "undo, and cutting an agent off (owner only)", kind: "api" },
  { from: "/opportunities/api/{file,marks}", to: "opportunities api (owner only)", kind: "api" },
];

/** The short names, as links, for the dashboard's quick list. */
export const SHORT_LINKS: { host: string; shows: string }[] = [
  ...hosts(ZM_NAMES).map((host) => ({ host, shows: "zetamath" })),
  ...hosts(TRADER_NAMES).map((host) => ({ host, shows: "trader" })),
  ...hosts(ADMIN_NAMES).map((host) => ({ host, shows: "admin" })),
  ...hosts(OPP_NAMES).map((host) => ({ host, shows: "opportunities" })),
];

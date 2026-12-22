# brendanlo.dev

Personal site, live at <https://brendanlo.dev>. Next.js 16 App Router, no CSS
framework. Each page has its own root layout:

- `/`: one static page of text (name, links, bio, highlights, takes). No client
  components, no `next/font`, system UI stack.
- `/experimental`: the same person as a 3D "shape display". Each project's
  real data shape (a depth map, a street graph, a pass@k field, a meal's depth
  mesh) is pressed into a lit bed of pins. Yellow pin tips are what a model
  said; green is what something deterministic checked. The only page that uses
  `next/font` or `three`.
- `/zetamath`: a timed arithmetic drill, accounts, graphs of every run, stats on
  where the time goes, and tricks. System UI stack.
- `/trader`: practice for trading-firm online tests. Every firm's process, a
  simulator of each test it gives, lessons, and stats that find weak spots. Same
  accounts and login as `/zetamath`, and on its stylesheet (system UI stack).

```bash
npm run dev
```

## Layout

The pages are route groups with their own root layouts, so no page's CSS,
fonts, or metadata can reach another (navigating between them is a full page
load). See `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route-groups.md`.

| Path | What's in it |
| :--- | :--- |
| `src/app/(home)/page.tsx` | The home page. Content is inline JSX, not data arrays; edit the copy in place. |
| `src/app/(home)/globals.css` | Every home style. ~160 lines, no CSS modules, locked to light via `color-scheme: light`. |
| `src/app/(home)/layout.tsx` | Home metadata, OpenGraph/Twitter cards, and the `Person` JSON-LD block. |
| `src/app/global-not-found.tsx` | The 404 for unmatched URLs (needs `experimental.globalNotFound` in `next.config.ts`, since there is no shared root layout). Renders Next's default 404 markup on the home stylesheet, always light: unlike the 404 before the split, it has no dark-mode colors. |
| `src/app/(lab)/layout.tsx` | `/experimental` root: fonts, `lab.css`, metadata (`noindex` while experimental). |
| `src/app/(lab)/experimental/page.tsx` | All `/experimental` copy, server-rendered. Client islands enhance it. |
| `src/app/(lab)/experimental/_tensors/` | Pure functions that build each bed's pin heights and dyes (no three, no React). Shared by the WebGL beds, the SVG posters and the DOM readouts. |
| `src/app/(lab)/experimental/_components/stage/` | The renderer: plain three, one canvas per bed, lazy-loaded after idle. The only code that imports `three`. |
| `src/app/(lab)/experimental/_components/` | Store, capability probe, bed slot, controls, posters. |
| `src/app/(lab)/experimental/_content/resourceCommits.json` | ReSource's real commit log (from the public `hoohacksv2` repo). |
| `src/app/(zetamath)/` | `/zetamath`: see below. |
| `src/app/(trader)/` | `/trader`: see below. |
| `scripts/verify-tensors.mts` | Checks for the `/experimental` tensors: shapes, BFS, pass@k monotonicity, the engine never letting a model lower urgency, MAP bounds. |
| `src/app/icon.png`, `apple-icon.png` | Favicon and touch icon (headshot). Apply to every page. |
| `public/BrendanLo_Resume.pdf` | Resume, linked from the home page's top row. |
| `public/robots.txt`, `sitemap.xml` | Hand-written; `sitemap.xml` has a `lastmod` to bump. |

The home description string is shared between `metadata` and the JSON-LD in
`(home)/layout.tsx`; change `DESCRIPTION` once and both follow. Everything else
in the home copy lives only in `(home)/page.tsx`. The email is written out as a
decoy string with a working `mailto` underneath, on `/` and `/experimental`.

### /experimental notes

- Testing overrides: `?gl=off` forces the SVG poster fallback, `?tier=low|mid|high`
  pins a quality tier. `g` toggles grader view; typing `swag` does what you'd
  expect. Both can be switched off in the footer.
- Stand-ins are labelled on the page: the HealthAR depth is a synthetic
  manikin, the SIDEWALK grid is schematic and its rules paraphrased, the pass@k
  field is a toy, the meal is a demo plate. The HealthAR protocol states and
  urgencies are the real ones from that repo's `clinical/adult_arrest.v1.json`.
- It is `noindex` and not in `sitemap.xml`. To launch it, flip `robots` in
  `(lab)/layout.tsx` and add a `<url>` to `sitemap.xml`. Do not `Disallow` it in
  `robots.txt`, or crawlers never see the `noindex`.

## Domain

The canonical URL is hard-coded rather than read from an env var, so changing
domains means editing each of these by hand:

| Path | What to change |
| :--- | :--- |
| `src/app/(home)/layout.tsx` | `metadataBase`, the OpenGraph `url`, and the JSON-LD `url` |
| `src/app/(lab)/layout.tsx` | `metadataBase` and the OpenGraph `url` |
| `src/app/(zetamath)/layout.tsx` | `metadataBase` |
| `src/app/(trader)/layout.tsx` | `metadataBase` |
| `src/app/(zetamath)/zetamath/_server/session.ts` | `SITE`, the domain the login cookie is shared across |
| `public/sitemap.xml` | `<loc>` |
| `public/robots.txt` | the `Sitemap:` line |

DNS and the domain binding itself live in Vercel, outside this repo. The build
passes either way, so a missed record only shows up as a dead link.

## /zetamath

Anyone can play. With an account (a username and a password, no email) your runs
are kept and graphed, and nobody else can open them. An account can log in with
Google instead, or as well. `blo` is the owner, which only means it can't be
deleted through the site.

| Path (under `src/app/(zetamath)/zetamath/`) | What's in it |
| :--- | :--- |
| `_lib/problems.ts` | Settings and the problem generator. `STANDARD` is the 120 s default. |
| `_lib/tricks.ts` | Every trick as code: which problems it fits and how it works one. The page, the drills, the percentages and the "a faster way" links all read from here. |
| `_lib/runs.ts` | The shape of a run, its validation, and the grouping the graphs use. |
| `_lib/kinds.ts` | The general kinds of problem ("7 × …", carries, borrows, answer size) the stats split answers into. |
| `_lib/stats.ts` | Periods (day, Monday week, month, all time) and every sum the stats tab shows: per operation, kind and problem, weak spots, maps, trend lines. |
| `_lib/accounts.ts` | The rules for usernames and passwords, and the words for every refusal. |
| `_lib/browser.ts` | Remembered settings, and the queue of runs the server has not confirmed. |
| `_lib/hosts.ts` | The short names (`z`, `zm`, `zeta`, `zetam`, `zmath`, `zetamath`.brendanlo.dev). `next.config.ts` rewrites them to these pages, and `ZLink` writes links the short way there. |
| `_server/db.ts`, `devdb.ts`, `session.ts` | The database, the local one, and the login cookie. |
| `_server/google.ts`, `_lib/google.ts` | Checking a Google ID token, and what the button and the server agree on. |
| `api/` | Read and record runs, log in and out (with Google too), change a password, delete an account. |
| `_components/` | Play, graphs and stats (hand-drawn SVG, no chart library), account, trick drills. |

- **Database.** Postgres on Supabase, project `zetamath`. All of it is
  `supabase/migrations/`: tables the API cannot see, and the `zetamath_*` functions
  that are the only way in. The key in `_server/db.ts` is the publishable one and
  is meant to be public, so those functions trust nobody.
- **Google sign-in.** The button hands the browser an ID token, and the server
  checks Google's signature on it (`_server/google.ts`). The functions that then
  take a Google account on the server's word (`zetamath_google_enter`, `_link`,
  `_delete`) are granted to `service_role` alone, and called with Supabase's
  secret key, so nobody with the publishable key can claim to be a Google user.
  Only a hash of Google's id for the person is kept. It needs two environment
  variables on Vercel: `NEXT_PUBLIC_ZETAMATH_GOOGLE_CLIENT_ID` (public, read at
  build time) and `ZETAMATH_DB_SECRET` (a Supabase `sb_secret_...` key; secret,
  production only). Locally only the client id is needed, in `.env.local`.
  Without them there is no Google button. A new Google user picks a username; an
  existing account links Google from the account tab with its password.
- **The Google client** is "zetamath web" in Google Cloud project
  `zetamath-516004`. Its JavaScript origins are every address the button is on:
  `https://brendanlo.dev`, each short name's `https://<name>.brendanlo.dev`,
  `http://localhost`, `:3000` and `:3001`. A new address needs adding there, or
  the button fails on it. Google refuses `*.localhost`, so locally the button
  works only on plain `localhost`. The consent screen is in Testing until it is
  published, and then only test users can sign in.
- **Changing the schema.** Add a migration, run the tests, then
  `supabase db push` (after `supabase link --project-ref qsgcljgkbtenripxkegb`).
- **A new database.** Push the migrations, then make the owner before anyone else
  can take the name: `insert into zetamath.accounts (username, password_hash, owner)
  values ('blo', zetamath.hash_password('...'), true);`
- **Passwords.** Stored as bcrypt. Forgotten ones are reset in the Supabase SQL
  editor: `select zetamath.set_password('someone', 'a new password');`. That also
  gives an account made with Google a password, for someone who lost the Google
  account.
- **Free plan.** Supabase pauses a free project that gets few requests for a week,
  so a daily cron in `vercel.json` makes some. If it is paused anyway, restore it
  from the Supabase dashboard: runs wait in the browser they were played in
  meanwhile. There are no automatic backups on the free plan.
- **Scores** are written once. They can be left out of the graphs and put back,
  never edited. So are a run's answers (`[operation, a, b, ms, misses]` each),
  which runs played before 2026-11-26 do not have. Each account but the owner
  can store 20,000 answers a day (`zetamath.answers_limit()`), since answers
  make a run some two hundred times bigger.
- **Short names.** z.brendanlo.dev and the others show zetamath at their own
  address, no redirect: z.brendanlo.dev/stats is the stats tab. Each is one of the
  Vercel project's domains, under a wildcard DNS record on Vercel's nameservers,
  so a new one goes in `_lib/hosts.ts` and the project's domains. The runs a
  browser has not saved yet belong to the address they were played on.
  `z.localhost:3000` tries them out locally.
- **One login for the whole site.** The cookie (`brendanlo_session`, in
  `_server/session.ts`) is for path `/` and, on brendanlo.dev, the whole domain,
  so logging in on z.brendanlo.dev logs in on brendanlo.dev/trader and
  trader.brendanlo.dev too, and logging out anywhere logs out everywhere. Off
  brendanlo.dev (localhost, previews) it stays with the host. The old
  `zetamath_session` cookie (path `/zetamath`, one host) is moved over the first
  time a request sees it, unless this browser has had the new cookie
  (`brendanlo_moved`, which logging out keeps, says so): then the old one is
  thrown away and its login ended, so logging out stays logged out.
- **Local.** `npm run dev` runs the same migrations in a Postgres inside the
  process and keeps it in `.data/` (gitignored). The owner there is `blo` /
  `localhost`, which is public, so the dev server answers this machine only. To
  try a phone on the same network, `npx next dev -H 0.0.0.0`. Preview deployments
  have no database; `ZETAMATH_DB_URL` and `ZETAMATH_DB_KEY` would give them one.
- Runs on different settings are never graphed together; `settingsKey()` is what
  decides "different".
- `npm run test:zetamath` checks the database functions as a stranger would call
  them, that a Google token is believed only when it should be, works every trick
  on every standard problem it fits, and checks that the stats add up.
- The stats tab keeps its view in the address (`?span=week&day=2026-11-26`), so a
  reload or a link lands on the same period.

## /trader

Practice for the online tests trading firms give, written up from tradermath.org
(read firm by firm, December 2026) and checked against the firms' own pages,
Glassdoor, Reddit, WallStreetOasis and candidates' write-ups. Anyone can practise;
logged out, attempts stay in the browser. With a zetamath account they are kept
and graphed, and can be handed over from the browser after logging in.

| Path (under `src/app/(trader)/trader/`) | What's in it |
| :--- | :--- |
| `_content/firms/` | One guide per firm (`types.ts` is the shape): process, every test with its real numbers and how to max it, interviews, a plan, sources. `index.ts` lists them. |
| `_content/lessons/` | One lesson per area of question (mental math, sequences, probability, estimation, arbitrage, likelihood, market making, cognitive): tactics by payoff, every kind of question worked, benchmarks, a routine. |
| `_lib/skills.ts` | Every skill a question can test. Ids are stored in attempts, so never renamed. |
| `_lib/drills.ts` | Every simulator and drill: each firm test's question count, clock, per-question clock, scoring (negative marking too), skip rule, engine and style. Focus drills (`focus-<skill>`) drill one skill. Ids are stored, never renamed. |
| `_lib/questions.ts` | The question kinds, the seeded random source, grading, interval scoring and the arbitrage check. |
| `_lib/engines/` | The question makers: math, sequence, probability, interval, rank, orderbook, memory, and `mix` for tests with sections. Every answer is computed. |
| `_lib/market.ts` | The market-making games' logic. |
| `_lib/attempts.ts` | An attempt (one finished test) and its per-question items `[skill, ms, outcome, points]`, and their validation. An item's skill carries its question's kind after it (`prob.count.sum`). |
| `_lib/kinds/` | The name of every kind of question, one file per engine, by id (`math.mul.2d-1d`). Engines tag each question with its kind; ids are stored, never renamed. |
| `_lib/stats.ts` | Per-test series, per-skill accuracy and speed, weak spots, firm readiness, streaks. |
| `_lib/breakdown.ts` | One test's, one firm's and one kind's stats: kind rows and weak kinds, where a test's points go, how it holds up from the first question to the last. |
| `_lib/firmPrep.ts` | What each firm's stats cover, worked out at build: its tests, the drills its guide names, the skills they ask. |
| `_lib/hosts.ts` | trader.brendanlo.dev and trading.brendanlo.dev, which `next.config.ts` rewrites to these pages. brendanlo.dev/trading redirects here. |
| `_lib/inProgress.ts` | Asks before a link, the back button or closing the tab loses a test half done. Back needs the script in `layout.tsx`, which has to run before Next. |
| `api/attempts/` | Read and record attempts, through `zetamath_trader_read` and `zetamath_trader_save`. |
| `_components/` | The runner (any engine's test, exactly as timed and scored), inputs per kind of question, the review, the market game, stats, firm progress. |

- **Database.** The same Supabase project and accounts as zetamath: one table,
  `zetamath.trader_attempts`, and two functions, in
  `supabase/migrations/20261215000000_trader.sql`. 5,000 attempts and 100,000
  questions an account, the owner too; 1,000 attempts and `answers_limit()` items
  a day, the owner apart.
- **Short names.** trader.brendanlo.dev and trading.brendanlo.dev must be domains
  of the Vercel project, and origins of the Google client, like zetamath's.
- **Stats.** `/trader/stats` adds everything up; `/trader/stats/drills/<id>` is one
  test's or game's own (weak kinds, where the points go, pace from the first
  question to the last, every attempt), `/trader/stats/firms/<slug>` one firm's.
- `npm run test:trader` checks the database functions; `scripts/verify-trader-*.mts`
  check each engine's answers and kinds, the market game and the stats.

## /admin and /opportunities

Private pages for the owner only (the `blo` account), on the same login as
zetamath and /trader: anyone else gets the log-in form, and the database
answers nobody else.

- **/admin** (also `admin.brendanlo.dev`): every page on the site, every short
  name and redirect, what is due soon, and the private files.
- **/opportunities** (also `/opp`, `/opps`, `opp.`, `opps.` and
  `opportunities.brendanlo.dev`): resume and transcript, and tabs of things to
  apply to (professors and NASA/national labs, Handshake roles with drafted cover
  letters, internships, quant, YC jobs, startups with cold emails, programs,
  hackathons and trading competitions), each with search, filters, sorting, and
  a status and note per row.
- **Where the data is.** This repo is public, so none of it is here. The lists
  are built from research notes in `.data/opportunities` (gitignored) by
  `node scripts/build-opportunities.mts`, and put in the `zetamath.owner_docs`
  table by `ZETAMATH_DB_SECRET=sb_secret_... node scripts/upload-opportunities.mts`.
  `next dev` reads `.data/opportunities/dist` instead. Statuses live in
  `zetamath.owner_marks`, by id, so the build keeps every id already in `dist`:
  don't delete it between builds. It names rows that may be one posting listed
  twice; `.data/opportunities/aliases.json` (`{"duplicate id": "id to keep"}`)
  makes them one. `raw/letters/*.json` holds cover letter drafts
  (`{"id", "coverLetter"}`) and what to check before sending each
  (`{"id", "checks"}`). Notes that call the owner by name are turned into "you"
  (`scripts/you.ts`). See `supabase/migrations/20261221000000_owner.sql`;
  `scripts/test-owner-db.mts` checks it.
- **Names.** `src/app/_owner/hosts.ts`; each needs to be a domain on the Vercel
  project.

## Deploy

Vercel, from `main` (`vercel.json` pins the framework preset and the cron). The
only environment variables are Google sign-in's two (see /zetamath above).

```bash
npm run build                     # next build
npm run lint                      # eslint
npm run test:zetamath             # the database and the tricks
npm run test:trader               # /trader's database functions and engines
node scripts/verify-tensors.mts   # the /experimental tensors
```

## Other files

`githubREADME.md` is a draft of a GitHub *profile* readme (the bio/stats card
version). Nothing on this site reads it; it is kept here as the working copy.

The previous WebGL/editorial design is archived on the `archive/v2-editorial-webgl`
branch.

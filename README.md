# brendanlo.dev

Personal site, live at <https://brendanlo.dev>. Next.js 16 App Router, no CSS
framework. Each page has its own root layout:

- `/`: one static page of text (name, links, bio, highlights, takes). No client
  components, no `next/font`, system UI stack.
- `/experimental`: the same person as a 3D "shape display". Each project's
  real data shape (a depth map, a street graph, a pass@k field, a meal's depth
  mesh) is pressed into a lit bed of pins. Yellow pin tips are what a model
  said; green is what something deterministic checked. Uses `three`, as `/exp`
  does.
- `/exp`: the projects page (`noindex` for now). A switchboard: the project
  rows sit on the left and the active project's stage on the right, each on
  colors sampled from its own app. Hover, tap or use the arrow keys to switch.
  The stages are the real things. The first three are lit 3d objects drawn by
  one shared WebGL canvas: vizweight's test plate with its dot field and a phone
  showing its weigh, confirm and answer screens; pickle-ai's phone at the
  sideline of a court, filming a 3d stand-in player (no footage) for the app's
  "tap yourself" screen (a sweep, its pose dots, the tap, then its "Is this
  you?" screen), then four app screens; and street rules' map as a
  tile of the city where every street restricted at that minute stands up as a
  red wall, following the clock. Then a 30-second zetamath round, ReSource's
  real screens (the app run locally, its services stubbed; a phone gets a crop
  of each), healthar's two arrest screens (rebuilt in HTML from its SwiftUI,
  which only runs on an iPhone), then clips, embeds
  and figures for the smaller projects. Then everything since 2020, and
  `/exp/resume` (no GPA, no phone number). Each 3d stage is server-rendered
  first as a CSS phone or the SVG map, so the page works without WebGL and
  without JavaScript (`:target`).
  Uses `next/font` (Archivo, Atkinson Hyperlegible Next and Mono).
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
| `src/app/(exp)/exp/page.tsx` | `/exp`, server-rendered: header, the rows and their stages, tier 3. Client islands in `_components/`: `Index` (which stage shows, hover intent, keys, the clip registry), `Clip` (video), `Facade` (the ReSource demo's YouTube embed loads only on click), `Lift` (full-size image dialog), `ZetaRound` (a round of `/zetamath`'s game), `StreetClock`, `Theater` (one per page: the capability gate, loads the 3d engine after idle, keeps which 3d boxes there are and which one `Index` shows) and `GlBox` (wraps a 3d stage's server markup and registers it with `Theater`). The rest comes with the engine, off first paint: `_gl/show.ts` owns the one canvas and moves it into the box that should show it, handles context loss and fallback, and wires each box (pointer, steps, street statuses, bleed); `_gl/pins.ts` places pins, leaders and the click target over the drawn phone screen each frame. `Stepper` (healthar's screens beside their labels, ReSource's desktop captures over theirs, with a crop of each in a `<picture>` under 600px wide; ReSource's frames are also the box its demo video's `Facade` swaps in) is radios plus CSS `:has`, no JS. `Device` (a CSS 3d phone with step radios), `Plate` (the flat plate and its SVG dots) and `Pins` are the server-rendered posters the 3d scenes draw over. `StepAct` is a phone step's action button (pickle-ai's "select the player"): the live scene plays it first (an `exp-act` event `show.ts` takes), and without one it just moves to the next step; it says "player selected" in a live region. |
| `src/app/(exp)/exp/_gl/` | `/exp`'s WebGL, loaded lazily by `Theater` (its own chunk, with `three`): `show.ts` (which box holds the canvas, each box's wiring), `engine.ts` (renderer, render on demand, pixel-ratio backoff, a 4-texture LRU, context loss), `pins.ts` (pin and leader placement), the scenes `viz.ts`, `court.ts` and `city.ts` (with `sidewalk.json` as its own lazy chunk), `tap.ts` and `player.ts` (pickle-ai's tap step, a lazy chunk of their own that `court.ts` loads with its first screen: a faceless stand-in player, one vertex-lit mesh with the app's 12 pose joints, filmed from the phone's back into a render target only while the step is shown and something moves, swept, with the app's dots and selection drawn over it, then the app's "Is this you?" screen on the phone with the pick cropped into its tile; a selection's hold is cancelled when the step or the stage changes, and the target goes with it; three comes to them through `kit.ts`, so the chunk holds only their code), `poly.ts` (squircles, flat and extruded outlines and `merge`, in place of three's Shape and ExtrudeGeometry, to keep the lazy chunks under 160 KB), and `device.ts` (the phone model), `fit.ts` (camera poses and fitting), `shadow.ts` (contact shadows), `types.ts` (the only part the page imports, types only). |
| `src/app/(exp)/exp/_lib/plate.ts` | The vizweight plate's dot grid and mound heights, shared by `Plate.tsx` and `_gl/viz.ts` so the flat and 3d plates draw the same dots. Reads `_data/mounds.json` (VizWeight's own hand-measured mounds). |
| `src/app/(exp)/exp/_data/` | Everything `/exp` states, each with the source it came from: `index.ts` (the rows, stages, links and tier 3), `work.ts` (every project the page shows, with where each number came from), `resume.ts` (the resume, no GPA), `facts.ts` (counts read off the apps), `sidewalk.json` (built by `scripts/exp-sidewalk-data.mjs` from the Sidewalk repo). |
| `src/app/(exp)/exp/_lib/street-rules/` | Street rules' status code, vendored unchanged from `yogendrarau/Sidewalk` (commit a180159). Re-copy, don't edit. |
| `src/app/(exp)/exp/_img/`, `public/exp/v/` | `/exp`'s stills (through `next/image`) and clips (mp4 with a `.poster.webp`). `pickle-tap-*.webp` is the tap step's poster: the app's anchor screen laid out from `game-scan/anchor.tsx` (its status bar and sheet top from the measuring capture), with the video frame rendered once from the 3d scene itself (the stand-in, scanned); no real person and no game footage. |
| `scripts/exp-3d-check.mjs` | The acceptance run for `/exp`'s 3d stages, against a running server (`node scripts/exp-3d-check.mjs [url] [--only=static,desk,phone,reduced,fallback,a11y] [--out=dir]`): tsc, lint, the privacy and rulebook greps, chunk budgets, then Playwright on software WebGL for frames at rest, steps, keyboard, the lift, arrival, the street tile, phones, reduced motion, no WebGL, no JS, a lost context, the backoff, axe and words. Saves screenshots (default `.next/exp-3d-check/`). Exits 1 on any miss. |
| `scripts/exp-words.mjs` | Counts `/exp`'s visible words from a running server (`node scripts/exp-words.mjs [url] [--dump]`), every stage forced open. Fails over 900 words, or over 35 in any project's sources. |
| `scripts/exp-resume-pdf.mjs` | Prints `/exp/resume` to `public/exp/brendan-lo-resume.pdf` from a running server (`node scripts/exp-resume-pdf.mjs http://localhost:3000`). Refuses to write if the page mentions a GPA. The home page's resume link points at its output. |
| `src/app/(zetamath)/` | `/zetamath`: see below. |
| `src/app/(trader)/` | `/trader`: see below. |
| `scripts/verify-tensors.mts` | Checks for the `/experimental` tensors: shapes, BFS, pass@k monotonicity, the engine never letting a model lower urgency, MAP bounds. |
| `src/app/icon.png`, `apple-icon.png` | Favicon and touch icon (headshot). Apply to every page. |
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
passes either way, so a missed record only shows up as a dead link. `brendanlo.com`
is the previous domain and should stay pointed here so old links survive.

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
  `localhost`. Preview deployments have no database; `ZETAMATH_DB_URL` and
  `ZETAMATH_DB_KEY` would give them one.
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

## Deploy

Vercel, from `main` (`vercel.json` pins the framework preset and the cron). The
only environment variables are Google sign-in's two (see /zetamath above).

```bash
npm run build                     # next build
npm run lint                      # eslint
npm run test:zetamath             # the database and the tricks
npm run test:trader               # /trader's database functions and engines
node scripts/verify-tensors.mts   # the /experimental tensors
node scripts/exp-3d-check.mjs     # /exp's 3d stages, against next start -p 3100
```

## Other files

`githubREADME.md` is a draft of a GitHub *profile* readme (the bio/stats card
version). Nothing on this site reads it; it is kept here as the working copy.

The previous WebGL/editorial design is archived on the `archive/v2-editorial-webgl`
branch.

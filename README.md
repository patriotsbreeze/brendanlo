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
- `/exp1` and `/exp2`: two other takes on `/exp`'s projects page, to compare
  (`noindex`, same facts from `/exp`'s `_data`). `/exp1` is one world that
  scrolling only ever pulls back from: vizweight's plate on a table, healthar's
  manikin, resource's box of scrap, pickle-ai's court, a lot off 47th street
  with sidewalk's 120 m check round it, then manhattan with every restricted
  street standing up at the time of day you set. `/exp2` is a board with the
  same things on slabs of their apps' colors, and a phone you move over them:
  its screen shows what the app sees (depth dots, pose, chest ring, red
  streets), and a click moves in and docks it with the app's real screens.
  Both list the smaller projects under that, and both are plain colored
  sections without WebGL or scripts.
- `/exp`: the projects page (`noindex` for now). A switchboard: the project
  rows sit on the left and the active project's stage on the right, each on
  colors sampled from its own app. Hover, tap or use the arrow keys to switch.
  The stages are the real things. The first four are lit 3d objects drawn by
  one shared WebGL canvas, each one you can grab and turn: vizweight's test plate with its dot field and a phone
  that lifts off its stand to scan it (its own camera's view under the app's
  scan screen, two taps), then its confirm, weigh and answer screens, with the
  cal ai comparison as two flat bars under the stage; pickle-ai's phone at the
  sideline of a court, filming a 3d stand-in player (no footage) for the app's
  "tap yourself" screen (a sweep, its pose dots, the tap, then its "Is this
  you?" screen), then four app screens; and street rules' map as a
  tile of the city where every street restricted at that minute stands up as a
  red wall, following the clock; a tap on the tile (or "check the next spot")
  checks a spot the way the app does: the camera dives to it, a 120 m ring
  sweeps out and lights the listed blocks in reach, then a card gives the
  app's report in its words. Its five carts are the app's made-up samples,
  and its demo video loads only on click. Then healthar's phone held over a 3d
  stand-in manikin (no real person): its camera's live view under the app's
  screens rebuilt in HTML from its SwiftUI (it only runs on an iPhone), the
  app's own chest estimate drawn as a ring, a tap to place your hands, and a
  push button that keeps time with the app's 110 a minute; its demo video loads
  only on click. Then ReSource's real screens (the app run locally, its
  services stubbed; a phone gets a crop of each), opening on its Mapbox map
  with the run's test posts pinned, then clips, embeds and figures for the
  smaller projects; zetamath (2026) is a deck of its own 36 trick cards that
  flip to the trick and deal off with a drag, with its real 30-second round a
  button away,
  the proteus poster (icml 2026) is a text row on the page's own paper with
  its openreview link, and
  force network (2022) steps through captures of forcenetwork.cloud. Under
  vizweight and resource sits one real commit of his from that public repo,
  at its own wall-clock time, linked to the commit. Switching rows draws the new
  stage's own scan line down it, a phone carried between phone stages lands
  where the last one was, and the page reopens on the stage you left. Typing
  `ping` lights the 2020 discord bot's line in everything else. Then
  everything since 2020, and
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
| `src/app/_owner/site.ts` | The home page's words, and how a page made of words is checked. Once changed over MCP the database's copy is shown instead (see /opportunities below). |
| `src/app/(home)/route.tsx`, `p/[page]/route.tsx` | The home page and any others made over MCP, drawn by `_components/Words.tsx`. Route handlers, not pages, so they are sent as plain HTML with no JavaScript. Kept static, and remade when the words change. |
| `src/app/(home)/_lib/css.ts` | Every home style, put in the page itself. Locked to light via `color-scheme: light`. |
| `src/app/(home)/_lib/plain.tsx` | The HTML around the words: home metadata, OpenGraph/Twitter cards, and the `Person` JSON-LD block. |
| `src/app/global-not-found.tsx` | The 404 for unmatched URLs (needs `experimental.globalNotFound` in `next.config.ts`, since there is no shared root layout). Renders Next's default 404 markup on the home styles, always light: unlike the 404 before the split, it has no dark-mode colors. |
| `src/app/(lab)/layout.tsx` | `/experimental` root: fonts, `lab.css`, metadata (`noindex` while experimental). |
| `src/app/(lab)/experimental/page.tsx` | All `/experimental` copy, server-rendered. Client islands enhance it. |
| `src/app/(lab)/experimental/_tensors/` | Pure functions that build each bed's pin heights and dyes (no three, no React). Shared by the WebGL beds, the SVG posters and the DOM readouts. |
| `src/app/(lab)/experimental/_components/stage/` | The renderer: plain three, one canvas per bed, lazy-loaded after idle. The only `/experimental` code that imports `three`. |
| `src/app/(lab)/experimental/_components/` | Store, capability probe, bed slot, controls, posters. |
| `src/app/(lab)/experimental/_content/resourceCommits.json` | ReSource's real commit log (from the public `hoohacksv2` repo). |
| `src/app/(exp)/exp/page.tsx` | `/exp`, server-rendered: header, the rows and their stages, tier 3. Client islands in `_components/`: `Index` (which stage shows, hover intent, keys, the clip registry; the page layer: the row band that glides to the active row, the 220 ms top-down scan sweep between stages in the stage's own scan color, 140 ms while browsing, an interrupted sweep cut short, and memory of the last stage and its steps in `localStorage` (`exp:v1`), which an inline script in the layout applies before first paint; a `#p-` hash wins, `?fresh` ignores it; and `ping`: typed outside a text field, it gives tier 3's easyanswer line the band's colors for one beat at 110 a minute and says "Pong" in a live region), `Clip` (video), `Facade` (the demo videos' YouTube embeds load only on click; with `closable`, as sidewalk's, a "back to the map" link puts the stage back), `SpotCheck` (sidewalk's spot check: the button, the card and its live line; it decides the answer from `_lib/spot.ts`, mirrors it onto the SVG map, and hands it to the scene with an `exp-spot-show` event `show.ts` takes; with `?gl=off` or no WebGL a click on the flat map checks a spot), `Lift` (full-size image dialog), `Deck` (zetamath's stage: its 36 trick cards as strings the server computes from `tricks.ts`, four in the DOM, flipped about the long edge in 240 ms and dealt by a drag past 40% of the card or "next card" on `_lib/hand.ts`'s spring; reduced motion swaps at once with no drag; with no JS, the first six as `<details>`; "play a round" mounts `ZetaRound`, and esc comes back), `ZetaRound` (a round of `/zetamath`'s game), `StreetClock`, `Theater` (one per page: the capability gate, loads the 3d engine after idle, keeps which 3d boxes there are and which one `Index` shows) and `GlBox` (wraps a 3d stage's server markup and registers it with `Theater`). The rest comes with the engine, off first paint: `_gl/show.ts` owns the one canvas and moves it into the box that should show it, handles context loss and fallback, and wires each box (the grab: a press that travels 6 px turns the scene, the hand's spring brings it back on release, and hover draws nothing; steps, street statuses, bleed; on a phone, the scan-in from poster to live); `_gl/pins.ts` places pins, leaders and the click target over the drawn phone screen each frame. `Stepper` (ReSource's desktop captures over their labels, with a crop of each in a `<picture>` under 600px wide; ReSource's frames are also the box its demo video's `Facade` swaps in) is radios plus CSS `:has`, no JS. `Device` (a CSS 3d phone with step radios), `Plate` (the flat plate and its SVG dots) and `Pins` are the server-rendered posters the 3d scenes draw over. `StepAct` is a phone step's action button (pickle-ai's "select the player"): the live scene plays it first (an `exp-act` event `show.ts` takes), and without one it just moves to the next step; it says "player selected" in a live region. A step with a second action (vizweight's scan: the top view, then 45°) relabels the button between them. `PushPad` is healthar's push step: a button that presses the 3d chest (an `exp-press` event `show.ts` forwards) and, from the third press, a rate from your own taps against the app's 100 to 120 a minute. `Versus` draws vizweight's two cal ai bars, server-rendered. `page.tsx`'s `Bar` adds the commit line from `_data/commits.json` under each tier-1 stage that has one: the time read off the commit's own iso string (never the visitor's zone) and the subject in mono, verbatim, linked to the commit on GitHub. An open demo video holds its stage against hover and closes (unmounting the iframe) when a desktop switch takes its stage away. |
| `src/app/(exp)/exp/_gl/` | `/exp`'s WebGL, loaded lazily by `Theater` (its own chunk, with `three`): `show.ts` (which box holds the canvas, each box's wiring), `engine.ts` (renderer, render on demand, pixel-ratio backoff, a 4-texture LRU, context loss), `pins.ts` (pin and leader placement), `later.ts` (puts each scene behind its own lazy chunk: a stand-in scene that loads the real one the first time its box is shown, so a visitor fetches only the scenes they look at), the scenes `viz.ts`, `court.ts` and `city.ts` (each its own lazy chunk, `city.ts` with `sidewalk.json` as a file it fetches; three comes to them through `kit.ts`), `scan.ts` (vizweight's scan step, a lazy chunk like `tap.ts` that `viz.ts` loads: the phone held over the plate, its camera's live view under the app's scan screen rebuilt from `ScanView.swift` (an atlas of five states), the site's sweep drawing the dots, the top view and the 45° capture, then confirm), `tap.ts` and `player.ts` (pickle-ai's tap step, a lazy chunk of their own that `court.ts` loads with its first screen: a faceless stand-in player, one vertex-lit mesh with the app's 12 pose joints, filmed from the phone's back into a render target only while the step is shown and something moves, swept, with the app's dots and selection drawn over it, then the app's "Is this you?" screen on the phone with the pick cropped into its tile; a selection's hold is cancelled when the step or the stage changes, and the target goes with it; three comes to them through `kit.ts` too, so the chunk holds only their code), `spot.ts` (sidewalk's spot check, a lazy chunk `city.ts` loads with `sidewalk.json`: the carts' pins, two instanced meshes facing the camera, and the 120 m ring's sweep as one shader quad; `city.ts` dives its camera to the spot and lights the matches), `cpr.ts` and `manikin.ts` (healthar's lazy chunk: a faceless stand-in manikin, one vertex-lit mesh whose chest sinks with each press, and the phone over it filming into a render target, with the app's scan, keypoint dots, TorsoMap ring and beat dot drawn over its rebuilt screens), `poly.ts` (squircles, flat and extruded outlines and `merge`, in place of three's Shape and ExtrudeGeometry, to keep a visitor's 3d code under 160 KB), and `device.ts` (the phone model), `fit.ts` (camera poses and fitting), `shadow.ts` (contact shadows), `types.ts` (the only part the page imports, types only), `hands.ts` (the grab's physics: rubber band, release velocity and the spring back, its own small lazy chunk) and `carry.ts` (a phone scene's arrival: the phone's screen starts where the last stage's was and glides into place, or a small settle; copied into each scene that uses it). |
| `src/app/(exp)/exp/_lib/hand.ts` | The page's critically damped spring (ω 12, at rest by 600 ms) and the same curve as a CSS `linear()` easing, for page elements that should move like the grab. `Deck` uses it. |
| `src/app/(exp)/exp/_lib/plate.ts` | The vizweight plate's dot grid and mound heights, shared by `Plate.tsx` and `_gl/viz.ts` so the flat and 3d plates draw the same dots. Reads `_data/mounds.json` (VizWeight's own hand-measured mounds). |
| `src/app/(exp)/exp/_data/` | Everything `/exp` states, each with the source it came from: `index.ts` (the rows, stages, links and tier 3), `work.ts` (every project the page shows, with where each number came from), `resume.ts` (the resume, no GPA), `facts.ts` (counts read off the apps), `sidewalk.json` (built by `scripts/exp-sidewalk-data.mjs` from the Sidewalk repo: the listed blocks, and the five sample carts in its frame), `commits.json` (built by `scripts/exp-commits.mjs`: one commit per tier-1 stage that has one, repo, sha, iso time with its own offset, subject). |
| `src/app/(exp)/exp/_lib/street-rules/` | Street rules' status code and `geo.js` (meters from a point to a street), vendored unchanged from `yogendrarau/Sidewalk` (commit a180159). Re-copy, don't edit. |
| `src/app/(exp)/exp/_lib/spot.ts` | Sidewalk's spot check, a port of the app's `queryPointReport` (25 m on a block, 120 m nearby): which listed blocks are in reach and the card's words, from the app's catalog. Loaded on first use with `sidewalk.json`. |
| `src/app/(exp)/exp/_img/`, `public/exp/v/` | `/exp`'s stills (through `next/image`) and clips (mp4 with a `.poster.webp`). `pickle-tap-*.webp` is the tap step's poster: the app's anchor screen laid out from `game-scan/anchor.tsx` (its status bar and sheet top from the measuring capture), with the video frame rendered once from the 3d scene itself (the stand-in, scanned); no real person and no game footage. `vizweight-scan-*.webp` is the scan step's poster and `vizweight-scan-hud-*.webp` its chrome atlas (find, top, tilt, 45°, processing): rebuilt from code (`ScanView.swift`), its status bar, sheet top, Cancel and title from the weigh capture, the camera's view rendered once from the 3d scene. `healthar-{ask,hands,push}-*.webp` are healthar's three screens, rebuilt in HTML from the app's SwiftUI, with the camera's view and marks rendered from the 3d scene; no real person. `resource-*.webp` are ReSource run locally from its repo with Gemini and Supabase stubbed; `resource-map*` and `resource-04-claim*` come from the same run with the deploy's public Mapbox token, which lived only in that local copy's env file and is not in this repo. `force-*.webp` are forcenetwork.cloud at 1440 and 390 (the `-crop` files are the 390 captures), cookie banner accepted; Minecraft scenery, no people. |
| `src/app/(exp)/_world/` | What `/exp1` and `/exp2` share: `props.ts` (the plate, manikin, court, scrap and cart as models in metres, each with the app's marks as a separate part), `city.ts` (the boroughs, the listed streets as walls, midtown's blocks as plain boxes, the 120 m ring), `street.ts` (where the city sits in the world, no three, so the server counts the rows in the ring with it), `stage.ts` (renderer with no tone mapping so app colors come out exact, slow-frame backoff, sun, capture textures) and `Rest.tsx` (the smaller projects). They use `/exp`'s `_gl` figures and phone without changing them. |
| `src/app/(exp)/exp1/` | `/exp1`. `_components/scene.ts` keeps the camera one unit away and scales the world by 1 / distance, so 50 cm to 20 km needs one camera; the shots are its `SHOTS`. `Pull.tsx` turns native scroll into a place along the pull, `Clock.tsx` is the time of day (`/exp2` uses it too). |
| `src/app/(exp)/exp2/` | `/exp2`. `_components/scene.ts` draws the board twice, the second time with the apps' marks on (their own layer) and clipped to the phone, whose screen shows that picture where it stands. `Point.tsx` has the pointer, a finger's grip on the phone, the address (`#vizweight`), focus and escape. |
| `scripts/exp-3d-check.mjs` | The acceptance run for `/exp`'s 3d stages, against a running server (`node scripts/exp-3d-check.mjs [url] [--only=static,desk,phone,reduced,fallback,city,content,layer,homey,a11y] [--out=dir] [--build-log=file]`): tsc, lint, the privacy and rulebook greps, chunk budgets, then Playwright on software WebGL for frames at rest, steps, keyboard, the lift, arrival, the street tile and its spot check, phones, reduced motion, no WebGL, no JS, a lost context, the backoff, the round-5 content rows, the page layer (grab, sweep, carry, memory), the zetamath deck, the commit lines and ping, axe and words. Saves screenshots (default `.next/exp-3d-check/`). Exits 1 on any miss. |
| `scripts/exp-commits.mjs` | Writes `/exp`'s `_data/commits.json` from hand-picked shas (`node scripts/exp-commits.mjs [--cache=dir]`). Refuses unless each repo is patriotsbreeze's own and public (the GitHub API without a token, or an anonymous `git ls-remote` with credential helpers off) and each commit's author is patriotsbreeze. Bare, blob-less clones. pickle-ai (private) and sidewalk (a team repo under another owner) get none; healthar none either (its one short subject was "Initial commit"). |
| `scripts/exp-words.mjs` | Counts `/exp`'s visible words from a running server (`node scripts/exp-words.mjs [url] [--dump]`), every stage forced open. Fails over 900 words, or over 35 in any project's sources. |
| `scripts/exp-resume-pdf.mjs` | Prints `/exp/resume` to `public/exp/brendan-lo-resume.pdf` from a running server (`node scripts/exp-resume-pdf.mjs http://localhost:3000`). Refuses to write if the page mentions a GPA. |
| `src/app/(zetamath)/` | `/zetamath`: see below. |
| `src/app/(trader)/` | `/trader`: see below. |
| `scripts/verify-tensors.mts` | Checks for the `/experimental` tensors: shapes, BFS, pass@k monotonicity, the engine never letting a model lower urgency, MAP bounds. |
| `src/app/icon.png`, `apple-icon.png` | Favicon and touch icon (headshot). Apply to every page. |
| `public/exp/brendan-lo-resume.pdf` | Resume, linked from the home page's top row and `/exp`. Its old address, `/BrendanLo_Resume.pdf`, redirects to it. |
| `public/robots.txt` | Hand-written. |
| `src/app/sitemap.ts` | `/sitemap.xml`, made from the lists the pages use. |
| `src/app/_worlds/` | What `/exp3` to `/exp7` share: `content.ts` (every word, link and take), `Links.tsx`, and `kit/` (loading and fallback, the renderer and its slow-frame backoff, pointer, textures, motion, sound). `?gl=off`, `?tier=low\|mid\|high` and `?backoff=off` are for testing. |
| `src/app/(exp3)/` to `(exp7)/` | Five 3D versions to compare, `noindex`: `/exp3` the block (a street at dusk), `/exp4` the TV wall, `/exp5` the marble run, `/exp6` the ribbon, `/exp7` mini golf. |

The home description string is shared between `metadata` and the JSON-LD in
`(home)/_lib/plain.tsx`; change it once and both follow. Everything else
in the home copy lives only in `_owner/site.ts`. The email is written out as a
decoy string with a working `mailto` underneath, on `/` and `/experimental`.

### /experimental notes

- Testing overrides: `?gl=off` forces the SVG poster fallback, `?tier=low|mid|high`
  pins a quality tier. `g` toggles grader view; typing `swag` does what you'd
  expect. Both can be switched off in the footer.
- Stand-ins are labelled on the page: the HealthAR depth is a synthetic
  manikin, the SIDEWALK grid is schematic and its rules paraphrased, the pass@k
  field is a toy, the meal is a demo plate. The HealthAR protocol states and
  urgencies are the real ones from that repo's `clinical/adult_arrest.v1.json`.
- It is `noindex` and not in `/sitemap.xml`. To launch it, flip `robots` in
  `(lab)/layout.tsx` and add it to `src/app/sitemap.ts`. Do not `Disallow` it in
  `robots.txt`, or crawlers never see the `noindex`.

## Domain

The canonical URL is hard-coded rather than read from an env var, so changing
domains means editing each of these by hand:

| Path | What to change |
| :--- | :--- |
| `src/app/(home)/_lib/plain.tsx` | `SITE`, for the OpenGraph and JSON-LD `url`s |
| `src/app/(lab)/layout.tsx` | `metadataBase` and the OpenGraph `url` |
| `src/app/(zetamath)/layout.tsx` | `metadataBase` |
| `src/app/(trader)/layout.tsx` | `metadataBase` |
| `src/app/(zetamath)/zetamath/_server/session.ts` | `SITE`, the domain the login cookie is shared across |
| `src/app/sitemap.ts` | `SITE` |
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
  `supabase db push` (after `supabase link --project-ref qsgcljgkbtenripxkegb`),
  and only then deploy: pages that call a function that isn't there yet fail.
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
  apply to (money, awards and programs at UChicago, clubs, professors and
  NASA/national labs, Handshake roles with drafted cover letters, internships,
  quant, YC jobs, startups with cold emails, programs, hackathons and trading
  competitions), each with search, filters, sorting, and a status and note per
  row. Rows listed in the last week say so. Lists made over MCP get a tab too,
  at `/opportunities/list/<name>`.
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
  (`src/app/_owner/you.ts`). See `supabase/migrations/20261221000000_owner.sql`;
  `scripts/test-owner-db.mts` checks it. `patches/*.json`
  (`[{"tab", "id", "set"}]`) corrects rows without touching the notes they came
  from.
- **Claude can edit it.** `brendanlo.dev/mcp` is an MCP server. In claude.ai,
  under customize > connectors, add it as a custom connector and press connect:
  it sends you to `/connect`, where you log in and choose what it may change (the
  lists, what the public pages say, or both). Its tools are in
  `src/app/_owner/agent/tools.ts` and the sign-in, OAuth 2.1 with PKCE, in
  `agent/oauth.ts`. It can't read the resume or transcript, mark something
  approved, change a row that is, or apply to anything. Changing the password
  cuts every agent off.
- **Where its changes go.** Not into the lists, which an upload replaces whole,
  but beside them in `zetamath.owner_edits`, laid over them as they are read
  (`src/app/_owner/edits.ts`), so they outlast uploads. Every change is in
  `zetamath.owner_history` for 180 days with what was there before; `/admin` shows
  them, undoes them, and cuts an agent off. `scripts/test-edits.mts` checks how a
  change is read. See
  `supabase/migrations/20261224000000_agents.sql`; `scripts/test-agents-db.mts`
  checks it, and `node scripts/test-mcp.mts http://localhost:3000` tries all of it
  against `next dev`.
- **The public words.** The home page's are in `src/app/_owner/site.ts` until they
  are changed over MCP; from then on the database has them, and editing the file
  does nothing until that change is undone. Pages made the same way are at
  `/p/<name>`.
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
node scripts/exp-3d-check.mjs     # /exp's 3d stages, against next start -p 3100
node scripts/exp-commits.mjs      # /exp's commit lines (network: github)
```

## Other files

`githubREADME.md` is a draft of a GitHub *profile* readme (the bio/stats card
version). Nothing on this site reads it; it is kept here as the working copy.

The previous WebGL/editorial design is archived on the `archive/v2-editorial-webgl`
branch.

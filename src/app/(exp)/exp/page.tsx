import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import StreetClock from "./_components/StreetClock";
import StreetMap, { FRAMED, RULES, SOURCE } from "./_components/StreetMap";
import Swing from "./_components/Swing";
import { COMMITS } from "./_data/commits";
import { PICKLE, RESOURCE_UPLOADS, VIZ } from "./_data/facts";
import { NIGHT } from "./_data/resource";
import { PUBLICATIONS, RESEARCH } from "./_data/resume";
import { TEN_MINUTE_GAME } from "./_data/swing";
import { ROWS } from "./_data/work";
import pkReport from "./_img/pk-report.webp";
import rs143253ef from "./_img/rs-143253ef.jpg";
import rs15c7135b from "./_img/rs-15c7135b.jpg";
import rs1ccc5697 from "./_img/rs-1ccc5697.jpg";
import rs1de32ec5 from "./_img/rs-1de32ec5.jpg";
import rs4e3a162d from "./_img/rs-4e3a162d.jpg";
import rs6bc14476 from "./_img/rs-6bc14476.jpg";
import rs79f1ba3c from "./_img/rs-79f1ba3c.jpg";
import rsba90f318 from "./_img/rs-ba90f318.jpg";
import rscba1a9ef from "./_img/rs-cba1a9ef.jpg";
import rse62a1c98 from "./_img/rs-e62a1c98.jpg";
import rse87c4c11 from "./_img/rs-e87c4c11.jpg";
import vizAnswer from "./_img/viz-answer.webp";
import vizConfirm from "./_img/viz-confirm.webp";
import vizPlate from "./_img/viz-plate.webp";
import s from "./page.module.css";

/* Each project shows up as the real thing it was tested on, next to what the
 * software said back. Every count and date in the write-ups comes from a _data
 * file (or sidewalk.json) that says where it came from. */

const PHOTO: Record<string, StaticImageData> = {
  "143253ef": rs143253ef,
  "15c7135b": rs15c7135b,
  "1ccc5697": rs1ccc5697,
  "1de32ec5": rs1de32ec5,
  "4e3a162d": rs4e3a162d,
  "6bc14476": rs6bc14476,
  "79f1ba3c": rs79f1ba3c,
  ba90f318: rsba90f318,
  cba1a9ef: rscba1a9ef,
  e62a1c98: rse62a1c98,
  e87c4c11: rse87c4c11,
};

// What each webcam photo is of, for alt text. Looked at, not guessed.
const PHOTO_ALT: Record<string, string> = {
  "143253ef": "a sugar-free red bull held up to the laptop camera",
  "15c7135b": "a red bull held up to the camera",
  "6bc14476": "a red bull held up to the camera",
  ba90f318: "a red bull held up to the camera",
  "79f1ba3c": "a bottle of kirkland water held up to the camera",
  e87c4c11: "a bottle of kirkland water held up to the camera",
  "1ccc5697": "a “sus it? sustainable” sticker held up to the camera",
  cba1a9ef: "a “sus it? sustainable” sticker held up to the camera",
  "4e3a162d": "a tide pen held up to the camera",
  "1de32ec5": "a tide pen held up to the camera",
  e62a1c98: "a tide pen held up to the camera",
};

const EMAIL = "brendanlo@uchicago.edu";

function clock(at: string) {
  const [h, m] = at.slice(11).split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

function ordinal(n: number) {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

function Pub({ p }: { p: (typeof PUBLICATIONS)[number] }) {
  return (
    <li>
      {p.authors.map((a, i) => (
        <span key={i}>
          {i === p.me ? <b>{a}</b> : a}
          {i < p.authors.length - 1 ? ", " : " "}
        </span>
      ))}
      {p.year ? `(${p.year}). ` : ""}
      {p.title} <i>{p.venue}</i>
      {p.note && !p.note.startsWith("doi:") ? `, ${p.note}` : ""}.{" "}
      {p.href ? (
        <a href={p.href} className={s.muted}>
          {p.href.replace("https://", "")}
        </a>
      ) : null}
    </li>
  );
}

export default function ExpPage() {
  const first = NIGHT[0];
  const last = NIGHT[NIGHT.length - 1];
  const small = NIGHT.filter((c) => c.at.startsWith("2026-03-22") && Number(c.at.slice(11, 13)) < 7).length;
  const lastPhoto = [...NIGHT].reverse().find((c) => c.photos);

  const icml = PUBLICATIONS.filter((p) => p.venue.includes("ICML"));
  const jcb = PUBLICATIONS.find((p) => p.venue === "Journal of Cell Biology")!;
  const viz = PUBLICATIONS.find((p) => p.title.startsWith("VizWeight"))!;

  const years = [...new Set(ROWS.map((r) => r.year))];

  return (
    <>
      <a className={s.skip} href="#everything">
        skip to everything else
      </a>
      <main>
        <div className={s.top}>
          <div className={s.viz}>
            <header className={s.masthead}>
              <Image
                className={s.avatar}
                src={rs143253ef}
                alt="me at hoohacks, holding a red bull up to my laptop camera"
                sizes="128px"
                preload
              />
              <h1 className={s.name}>brendan lo</h1>
              <div className={s.who}>
                <p className={s.bio}>
                  18, cs + math @ uchicago. i enjoy ai/ml research, hanging out with my friends, and building really
                  cool things.
                </p>
                <p className={s.bio}>
                  3x icml (workshop posters), yc sus ’26, eagle scout, 2nd @ nyc hackathon, 1x journal of cell biology
                  paper.
                </p>
              </div>
              <nav className={s.mastLinks} aria-label="me elsewhere">
                <ul className={s.links}>
                  <li>
                    <Link href="/exp/resume">resume</Link>
                  </li>
                  <li>
                    <a href="https://github.com/patriotsbreeze">github</a>
                  </li>
                  <li>
                    <a href="https://www.linkedin.com/in/brendan-lo-8b0b80247/">linkedin</a>
                  </li>
                  <li>
                    <a href={`mailto:${EMAIL}`}>brendanlo [at] uchicago [dot] edu</a>
                  </li>
                </ul>
              </nav>
            </header>

            <section className={s.vizSection} aria-labelledby="vizweight">
            <div className={s.vizBody}>
              <h2 id="vizweight" className={`${s.h2} ${s.span}`}>
                vizweight
              </h2>
              <div className={s.vizText}>
                <p>
                  weigh the plate before you eat and again after. the difference is what you ate, and the plate’s own
                  weight cancels out. you scan the plate first with an iphone pro’s lidar, and gemini names each food.
                  it’s free on the app store.
                </p>
                <p>
                  in our {VIZ.meals}-meal test with a kitchen scale, cal ai was off by {VIZ.calAiOff} calories a meal
                  and vizweight by {VIZ.vizOff}. we make vizweight, so that isn’t an independent test.
                </p>
                <ul className={s.links}>
                  <li>
                    <a href="https://apps.apple.com/app/id6811005278">on the app store</a>
                  </li>
                  <li>
                    <a href="https://patriotsbreeze.github.io/VizWeight/">the site</a>
                  </li>
                  <li>
                    <a href="https://github.com/patriotsbreeze/VizWeight">the repo</a>
                  </li>
                </ul>
                <figure className={s.plate}>
                  <Image
                    src={vizPlate}
                    alt="overhead photo of a white plate with a red apple and a banana on it"
                    sizes="320px"
                  />
                  <figcaption className={s.cap}>the test plate from the paper. 359 g before eating.</figcaption>
                </figure>
              </div>
              <figure className={s.answer}>
                <Image
                  src={vizAnswer}
                  alt="vizweight’s results screen for that plate: 116 calories consumed in an orange ring, with 0.7 g protein, 27.5 g carbs, 0.3 g fat and 3.1 g fiber from 210 g eaten"
                  sizes="(min-width: 760px) 360px, 100vw"
                  preload
                />
                <figcaption className={s.cap}>
                  what it said was eaten from that plate. a simulator render of the same plate.
                </figcaption>
              </figure>
            </div>

            <div className={s.vizMore}>
              <figure className={s.confirm}>
                <Image
                  src={vizConfirm}
                  alt="vizweight’s confirm screen, where the food gemini named pear has been changed to apple"
                  sizes="260px"
                />
                <figcaption className={s.cap}>gemini guessed pear. the person eating picked apple.</figcaption>
              </figure>
              <div className={s.prose}>
                <p>
                  usda’s current data dropped the inedible part of each food, like a banana’s peel, so vizweight pulls
                  it for {VIZ.refuseFoods.toLocaleString("en-US")} foods from field {VIZ.refuseField} of an older usda
                  file, sr28’s ABBREV.txt.
                </p>
                <p>
                  first of {viz.authors.length} authors on the paper, {viz.venue.toLowerCase()} (in submission). built
                  at nyu’s shasha lab starting in june 2026. all {VIZ.mainCommits} commits on its main branch are
                  mine. the first was {VIZ.firstCommit}, and it went live on the app store {VIZ.onStore}.
                </p>
              </div>
            </div>
            </section>
          </div>

          <section className={s.pickle} aria-labelledby="pickle-ai">
            <Swing />
            <div className={s.pickleMore}>
              <h2 id="pickle-ai" className={`${s.h2} ${s.span}`}>
                pickle-ai
              </h2>
              <div className={s.prose}>
                <p>
                  an iphone app that grades your pickleball form from a video of a real game. you tap yourself once,
                  and the phone finds your swings with pose estimation. only keyframes with the skeleton drawn in, plus
                  a table of numbers, go to gemini, so the video never leaves the phone and a 10-minute game costs the
                  same to grade as a 30-second clip.
                </p>
                <p>
                  on a 10-minute game it found {TEN_MINUTE_GAME.found} possible swings, measured{" "}
                  {TEN_MINUTE_GAME.measured} and graded {TEN_MINUTE_GAME.graded}. it only grades the ones it can see
                  clearly. first commit {PICKLE.firstCommit}, on the app store {PICKLE.onStore}. apple bounced it once
                  on the way, for a missing terms of use link.
                </p>
                <ul className={s.links}>
                  <li>
                    <a href="https://apps.apple.com/app/id6799509159">on the app store</a>
                  </li>
                  <li>
                    <a href="https://pickle-ai.app">pickle-ai.app</a>
                  </li>
                </ul>
              </div>
              <figure>
                <Image
                  src={pkReport}
                  alt="pickle-ai’s game report screen, with a form score and thumbnails of graded swings"
                  sizes="(min-width: 1100px) 300px, 220px"
                />
                <figcaption className={s.cap}>a game report, from the app store screenshots. a different game.</figcaption>
              </figure>
            </div>
          </section>
        </div>

        <section className={`${s.section} ${s.sidewalk}`} aria-labelledby="sidewalk">
          <StreetClock
            rules={RULES}
            intro={
              <div className={s.prose}>
                <h2 id="sidewalk" className={s.h2}>
                  sidewalk
                </h2>
                <p>
                  2nd place at the nyc hackathon (shopify × base44), aug 2026, on a team of four. my part was street
                  rules. nyc’s health department publishes the streets where food vendors are restricted only as a pdf,{" "}
                  {SOURCE.counts.rows} rows of streets, hours and seasons. i turned every row into map geometry, and
                  the parser stops with an error unless it reads exactly {SOURCE.counts.rows}.
                </p>
                <p>
                  {SOURCE.counts.polyline} rows became block ranges walked along the city’s street centerline graph,{" "}
                  {SOURCE.counts.corridor}, where that graph breaks up, became the pieces of the street that lie near a
                  straight line between the two cross streets, and {SOURCE.counts.midpoint_pin} became single points.
                  every line on these maps is one of
                  those rows, colored by the same code the app uses to tell a vendor whether a block is restricted
                  right now. the big map holds {FRAMED} of them.
                </p>
                <p>yogendra rautela, jiwon (izzie) lee and aiden jin built the marketplace and the rest of the app.</p>
                <ul className={s.links}>
                  <li>
                    <a href="https://github.com/yogendrarau/Sidewalk">the team repo</a>
                  </li>
                  <li>
                    <a href="https://www.nyc.gov/assets/doh/downloads/pdf/permit/mfv_restricted_streets.pdf">
                      the city’s pdf
                    </a>
                  </li>
                </ul>
              </div>
            }
          >
            <StreetMap />
          </StreetClock>
        </section>

        <section className={`${s.section} ${s.resource}`} aria-labelledby="resource">
          <div className={s.resHead}>
            <h2 id="resource" className={s.h2}>
              resource
            </h2>
            <p className={s.night}>
              first commit {clock(first.at)}. last commit {clock(last.at)}.
            </p>
          </div>

          <div className={s.resIntro}>
            <div className={s.prose}>
              <p>
                hoohacks 2026. resource is a map for leftover scrap and e-waste around uva. you take a photo, gemini
                writes the listing and suggests where it should go, and someone claims it.
              </p>
              <p>
                the repo still has the photos from my laptop camera while i wired up the upload.{" "}
                {RESOURCE_UPLOADS.redBull} of them are a red bull, and {RESOURCE_UPLOADS.sameFile} of those are the
                exact same file.
              </p>
              <ul className={s.links}>
                <li>
                  <a href="https://github.com/patriotsbreeze/hoohacksv2">the repo</a>
                </li>
              </ul>
            </div>
            <p className={s.prompt}>
              gemini has to put a price on everything. from the prompt,
              <code>DO NOT say &apos;Free&apos; or &apos;N/A&apos;</code>
            </p>
          </div>

          <div className={s.sheet}>
            {NIGHT.filter((c) => c.photos).map((c) => (
              <div key={c.at} className={s.group}>
                <h3>
                  {clock(c.at)}, <code>{c.msg}</code>
                </h3>
                <ul className={s.photos}>
                  {c.photos!.map((h, i) => (
                    <li key={i}>
                      <Image src={PHOTO[h]} alt={PHOTO_ALT[h]} sizes="(min-width: 900px) 220px, 30vw" />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p>
            {small} of the {NIGHT.length} commits are between midnight and 7 am. the photos stop at{" "}
            {clock(lastPhoto!.at)}, at “{lastPhoto!.msg}”.
          </p>

          <ol className={s.log} aria-label="every commit, oldest first">
            {NIGHT.map((c) => (
              <li key={c.at + c.msg}>
                <span>{clock(c.at)}</span>
                <code>{c.msg}</code>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${s.section} ${s.research}`} aria-labelledby="research">
          <h2 id="research" className={s.h2}>
            research
          </h2>
          <div className={s.positions}>
            {RESEARCH.map((r) => (
              <p key={r.what}>{r.site}</p>
            ))}
            <p>
              {icml.length} icml 2026 workshop posters, where i’m {icml
                .map((p) => p.me + 1)
                .sort((a, b) => a - b)
                .map(ordinal)
                .join(", ")
                .replace(/, ([^,]*)$/, " and $1")}{" "}
              of {icml[0].authors.length} authors. {ordinal(jcb.me + 1)} of {jcb.authors.length} on a journal of cell
              biology paper from the kuhn & liu lab at weill cornell. first of {viz.authors.length} on the vizweight
              paper.
            </p>
            <ul className={s.links}>
              <li>
                <Link href="/exp/resume">the full resume</Link>
              </li>
            </ul>
          </div>
          <ol className={s.pubs}>
            {PUBLICATIONS.map((p) => (
              <Pub key={p.title} p={p} />
            ))}
          </ol>
        </section>

        <section id="everything" className={`${s.section} ${s.ledger}`} aria-labelledby="everything-h">
          <div className={s.prose}>
            <h2 id="everything-h" className={s.h2}>
              everything else
            </h2>
            <p>
              {ROWS.length} things since sep 2020, newest first, the ones above included. private repos have no link.
            </p>
          </div>
          {years.map((y) => (
            <div key={y} className={s.year}>
              <h3>{y}</h3>
              <ul className={s.rows}>
                {ROWS.filter((r) => r.year === y).map((r) => (
                  <li key={r.name} className={s.row}>
                    <h4>{r.name}</h4>
                    <p>
                      {r.when}. {r.line}
                    </p>
                    {r.links ? (
                      <ul className={s.links}>
                        {r.links.map((l) =>
                          l.href.startsWith("/") ? (
                            <li key={l.href}>
                              <Link href={l.href}>{l.label}</Link>
                            </li>
                          ) : (
                            <li key={l.href}>
                              <a href={l.href}>{l.label}</a>
                            </li>
                          ),
                        )}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className={s.gap}>
            my github has nothing between {COMMITS.quietFrom} and {COMMITS.quietTo}, {COMMITS.quietDays.toLocaleString("en-US")}{" "}
            days.
          </p>
        </section>
      </main>

      <footer className={s.footer}>
        <ul className={s.links}>
          <li>
            <a href={`mailto:${EMAIL}`}>brendanlo [at] uchicago [dot] edu</a>
          </li>
          <li>
            <a href="https://github.com/patriotsbreeze">github</a>
          </li>
          <li>
            <a href="https://www.linkedin.com/in/brendan-lo-8b0b80247/">linkedin</a>
          </li>
          <li>
            <Link href="/exp/resume">resume</Link>
          </li>
        </ul>
        <p>
          i also rank restaurants on <a href="https://beliapp.co/app/brendanlo">beli</a>.
        </p>
        <p>
          {COMMITS.total.toLocaleString("en-US")} commits on github as of dec 17, 2026,{" "}
          {COMMITS.thisYear.toLocaleString("en-US")} of them in 2026. {COMMITS.busiestHour % 12 || 12} {COMMITS.busiestHour < 12 ? "am" : "pm"} is the busiest
          hour, with {COMMITS.busiestHourCount}, and {COMMITS.midnightToSix} came
          between midnight and 6 am.
        </p>
        <p>
          this is the december 2026 version. the plain one is at <Link href="/">brendanlo.dev</Link>, and there’s a 3d
          one at <Link href="/experimental">/experimental</Link>.
        </p>
        <p>
          set in archivo, which pickle-ai.app sets its headlines in, and atkinson hyperlegible next, the vizweight
          site’s body face. each section’s colors come from that project’s own app or code, and the css names the file
          each one came from.
        </p>
      </footer>
    </>
  );
}

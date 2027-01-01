import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import Clip from "./_components/Clip";
import Deck from "./_components/Deck";
import Device from "./_components/Device";
import { Facade, FacadeBox, FacadeLink } from "./_components/Facade";
import GlBox from "./_components/GlBox";
import g from "./_components/gl.module.css";
import Index from "./_components/Index";
import x from "./_components/index.module.css";
import { LiftProvider, Liftable } from "./_components/Lift";
import Pins from "./_components/Pins";
import Plate from "./_components/Plate";
import Stepper from "./_components/Stepper";
import StreetClock from "./_components/StreetClock";
import StreetMap, { RULES } from "./_components/StreetMap";
import Theater from "./_components/Theater";
import Versus from "./_components/Versus";
import commitsJson from "./_data/commits.json";
import { PROJECTS, TIER3, type Link as L, type Project } from "./_data/index";
import { STATUS_ORDER } from "./_lib/street";
import plateImg from "./_img/vizweight-plate-before-700.webp";
import s from "./page.module.css";

/* /exp: the switchboard. Every project is a row; its stage is the real app,
 * recording or data, and the page shows one at a time on desktop (Index.tsx).
 * All the copy and numbers come from _data/index.ts; this file lays them out.
 * Server-rendered, and it all works with JS off (index.module.css). */

const EMAIL = "brendanlo@uchicago.edu";

// the legend's labels, for the 3d city's hover readout, and what a sample
// cart's pin says after its name (sample-vendors.json meta.note: "Names,
// locations, goods, and prices are invented")
const STATUS_LABELS = {
  ...Object.fromEntries(STATUS_ORDER.map(({ s, label }) => [s, label])),
  cart: ", one of the app’s made-up sample carts.",
};

function A({ l }: { l: L }) {
  // no prefetch: most go to another root layout (a full page load anyway,
  // route-groups.md), and the warm-up only left "preloaded but not used"
  // warnings (round-5 review F9)
  return l.href.startsWith("/") ? (
    <Link href={l.href} prefetch={false}>
      {l.label}
    </Link>
  ) : (
    <a href={l.href}>{l.label}</a>
  );
}

/* One real commit under each tier-1 stage (spec-final 3.6.3), from
 * _data/commits.json, which scripts/exp-commits.mjs writes and checks:
 * patriotsbreeze's public repos, his commits. The time is the commit's own
 * wall clock, read off its iso string, so it is never moved into the
 * visitor's zone; the subject is literal machine text, in mono. The line
 * links to the commit on github (round-5 review R5: a bare time read as
 * status chrome). */
type Commit = { repo: string; sha: string; time: string; subject: string };
const COMMITS: Record<string, Commit> = commitsJson.commits;
function clock(iso: string) {
  const [, h, m] = /T(\d\d):(\d\d)/.exec(iso)!;
  const hr = Number(h);
  return `${hr % 12 || 12}:${m} ${hr < 12 ? "am" : "pm"}`;
}

function Bar({ p, extra }: { p: Project; extra?: ReactNode }) {
  const c = p.tier === 1 ? COMMITS[p.id] : undefined;
  return (
    <div className={x.bar}>
      {p.vs ? (
        // vizweight: the cal ai bars over its line, in the line's column
        <div className={x.line}>
          <Versus d={p.vs} />
          <p>{p.line}</p>
        </div>
      ) : (
        <p className={x.line}>{p.line}</p>
      )}
      <div className={x.links}>
        {extra}
        {p.links.map((l) => (
          <A key={l.href + l.label} l={l} />
        ))}
      </div>
      {p.sources ? (
        <details className={x.sources}>
          <summary>sources</summary>
          <p>{p.sources}</p>
        </details>
      ) : null}
      {c ? (
        <p className={x.commit}>
          {/* the commit itself, so a cold reader can see what the time is */}
          <a href={`https://github.com/${c.repo}/commit/${c.sha}`}>
            <time dateTime={c.time}>{clock(c.time)}</time> <code>{c.subject}</code>
          </a>
        </p>
      ) : null}
    </div>
  );
}

/** Text in backticks is literal code. */
function Code({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((t, k) => (t.startsWith("`") ? <code key={k}>{t.slice(1, -1)}</code> : t));
}

/* A landscape still or recording fills the stage's width, but no taller
 * than the room the stage leaves it (--room, index.module.css), and never
 * past its own size (a recording, 1.4x). --fit is that width; desktop only. */
const STILL = "(min-width: 960px) calc(100vw - 584px), 100vw";
function fit({ width, height, w, h }: { width?: number; height?: number; w?: number; h?: number }) {
  const W = (width ?? w)!;
  const H = (height ?? h)!;
  const cap = Math.round(w ? W * 1.4 : W);
  return { "--fit": `min(100cqi, calc(var(--room) * ${(W / H).toFixed(4)}), ${cap}px)` } as CSSProperties;
}

function Stage({ p }: { p: Project }) {
  const k = p.kind;
  switch (k.type) {
    case "device": {
      // A phone stage: the server markup (plate, CSS phone, pins) is the
      // whole thing with no JS or no WebGL; GlBox lays the 3d scene over it.
      const screens = k.steps.map((st) => ({ big: st.img.src, small: st.small.src }));
      const box = (
        <GlBox
          id={k.scene}
          className={g.box}
          cfg={
            k.scene === "vizweight"
              ? {
                  id: "vizweight",
                  start: k.start,
                  plate: plateImg.src,
                  screens,
                  hud: { big: k.hud!.img.src, small: k.hud!.small.src },
                }
              : k.scene === "pickle-ai"
                ? {
                    id: "pickle-ai",
                    start: k.start,
                    screens,
                    confirm: { big: k.confirm!.img.src, small: k.confirm!.small.src },
                  }
                : { id: "healthar", start: k.start, screens }
          }
        >
          {k.scene === "vizweight" ? <Plate /> : null}
          <Device name={p.id} steps={k.steps} start={k.start} />
          <Pins pins={k.pins} />
        </GlBox>
      );
      // healthar: "watch the demo here" swaps the whole box for the video;
      // nothing from the video's host loads before that click
      return k.video ? (
        <Facade href={k.video.href} embed={k.video.embed} title={k.video.title} preconnect={k.video.preconnect}>
          <FacadeBox className={x.vbox} frame={{ width: "100%", aspectRatio: "16 / 9", height: "auto" }}>
            {box}
          </FacadeBox>
          <Bar p={p} extra={<FacadeLink>watch the demo here</FacadeLink>} />
        </Facade>
      ) : (
        <>
          {box}
          <Bar p={p} />
        </>
      );
    }
    case "stepper": {
      const stepper = (extra?: ReactNode) => (
        <div className={x.media}>
          <Stepper name={p.id} steps={k.steps} layout={k.layout} start={k.start} video={Boolean(k.video)}>
            <Bar p={p} extra={extra} />
          </Stepper>
        </div>
      );
      // resource: "watch the demo here" swaps the frames for the video
      return k.video ? (
        <Facade href={k.video.href} embed={k.video.embed} title={k.video.title} preconnect={k.video.preconnect}>
          {stepper(<FacadeLink>watch the demo here</FacadeLink>)}
        </Facade>
      ) : (
        stepper()
      );
    }
    case "sidewalk": {
      // the svg map is the poster; GlBox lays the city tile over it
      const map = (
        <GlBox id="sidewalk" className={g.mapBox} cfg={{ id: "sidewalk", labels: STATUS_LABELS }}>
          <StreetMap />
        </GlBox>
      );
      // "watch the demo here" swaps the map for the video, and "back to the
      // map" puts it back; nothing from the video's host loads before that
      return (
        <div className={x.media}>
          {k.video ? (
            <Facade
              href={k.video.href}
              embed={k.video.embed}
              title={k.video.title}
              preconnect={k.video.preconnect}
              closable
            >
              <StreetClock
                rules={RULES}
                bar={<Bar p={p} extra={<FacadeLink back="back to the map">watch the demo here</FacadeLink>} />}
              >
                <FacadeBox className={x.vbox}>{map}</FacadeBox>
              </StreetClock>
            </Facade>
          ) : (
            <StreetClock rules={RULES} bar={<Bar p={p} />}>
              {map}
            </StreetClock>
          )}
        </div>
      );
    }
    case "deck":
      // zetamath: its trick cards, and "play a round" swaps in the round
      return (
        <>
          <div className={x.media}>
            <Deck cards={k.cards} />
          </div>
          <Bar p={p} />
        </>
      );
    case "paper":
      // a poster with no figure in hand: just its bar, on the page's paper
      return <Bar p={p} />;
    case "lift":
      return (
        <>
          <div className={x.media} style={fit(k.img)}>
            <Liftable full={k.full ?? k.img} alt={k.alt} className={x.liftable}>
              <Image src={k.img} alt={k.alt} className={x.still} sizes={STILL} />
            </Liftable>
          </div>
          <Bar p={p} />
        </>
      );
    case "clip":
      return (
        <>
          <div className={x.media} style={fit(k.clip)}>
            {k.caption ? (
              <figure className={x.clipFig}>
                <Clip stage={p.id} clip={k.clip} />
                <figcaption className={x.cap}>{k.caption}</figcaption>
              </figure>
            ) : (
              <Clip stage={p.id} clip={k.clip} />
            )}
          </div>
          <Bar p={p} />
        </>
      );
  }
}

export default function ExpPage() {
  const tier2Years = [...new Set(PROJECTS.filter((p) => p.tier === 2).map((p) => p.year))];
  // header + one grid row per project + one per year heading + the spacer
  // under the last row (index.module.css)
  const rows = 1 + PROJECTS.length + tier2Years.length + 1;
  // A year heading above the first tier-2 row of each year.
  const headed = (k: number) =>
    PROJECTS[k].tier === 2 && (PROJECTS[k - 1]?.tier !== 2 || PROJECTS[k - 1].year !== PROJECTS[k].year);

  return (
    <LiftProvider>
      <a className={s.skip} href="#everything">
        skip to everything else
      </a>
      <main>
        <Index rows={rows}>
          <Theater>
          <header className={s.head}>
            <h1 className={s.name}>brendan lo</h1>
            <p>
              18, cs + math @ uchicago. 3 workshop posters at the international conference on machine learning (icml), yc
              sus ’26, eagle scout, 2nd @ nyc hackathon, 1x journal of cell biology paper.
            </p>
            <nav aria-label="me elsewhere" className={s.headLinks}>
              {/* prefetched, unlike A's links: it shares this root layout, so
                  the click opens it at once */}
              <Link href="/exp/resume">resume</Link>
              <a href="https://github.com/patriotsbreeze">github</a>
              <a href="https://www.linkedin.com/in/brendan-lo-8b0b80247/">linkedin</a>
              {/* Same decoy-string + mailto pattern as the home page. */}
              <a href={`mailto:${EMAIL}`}>brendanlo [at] uchicago [dot] edu</a>
            </nav>
          </header>
          <nav aria-label="projects" className={x.nav}>
            {PROJECTS.map((p, k) => {
              const heading = headed(k);
              const vars = {
                "--f": p.f,
                "--i": p.i,
                ...(p.band ? { "--bf": p.band[0], "--bi": p.band[1] } : {}),
                // the scan line a switch to this stage draws (Index.tsx)
                ...(p.sc ? { "--sc": p.sc } : {}),
              } as CSSProperties;
              const whole = p.kind.type === "sidewalk" || p.kind.type === "stepper";
              return (
                <div key={p.id} className={x.item} data-id={p.id} data-tier={p.tier} style={vars}>
                  {heading ? <h2 className={x.year}>{p.year}</h2> : null}
                  <a className={x.row} id={`r-${p.id}`} href={`#p-${p.id}`} data-row={p.id}>
                    <span className={x.name}>{p.name}</span>{" "}
                    <span className={x.label}>
                      {p.label} {p.when}
                    </span>
                  </a>
                  <section
                    className={x.stage}
                    id={`p-${p.id}`}
                    aria-labelledby={`r-${p.id}`}
                    data-stage={p.id}
                    data-default={p.id === PROJECTS[0].id ? "" : undefined}
                    data-whole={whole ? "" : undefined}
                    data-device={p.kind.type === "device" ? "" : undefined}
                    data-gl={p.kind.type === "device" || p.kind.type === "sidewalk" ? "" : undefined}
                    data-arrange={p.arrange}
                    data-paper={p.kind.type === "paper" ? "" : undefined}
                  >
                    <Stage p={p} />
                  </section>
                </div>
              );
            })}
          </nav>
          </Theater>
        </Index>

        <section id="everything" className={s.everything} aria-labelledby="everything-h">
          <h2 id="everything-h" className={s.h2}>
            everything else
          </h2>
          <div className={s.cols}>
            {TIER3.map((g) => (
              <div key={g.year} className={s.group}>
                <h3 className={s.h3}>{g.year}</h3>
                {g.items.map((t) => (
                  <p key={t.name} className={s.t3} data-ping={t.ping ? "" : undefined}>
                    <b>{t.name}</b> <Code text={t.line} />
                    {t.links?.map((l) => (
                      <span key={l.href + l.label}>
                        {" "}
                        <A l={l} />
                      </span>
                    ))}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className={s.footer}>
        <p>
          other versions:{" "}
          <Link href="/" prefetch={false}>
            brendanlo.dev
          </Link>{" "}
          and{" "}
          <Link href="/experimental" prefetch={false}>
            /experimental
          </Link>
          .
        </p>
        <p>
          i enjoy going to hackathons (esp b/c free things + prizes). i also rank restaurants on{" "}
          <a href="https://beliapp.co/app/brendanlo">beli</a>.
        </p>
      </footer>
    </LiftProvider>
  );
}

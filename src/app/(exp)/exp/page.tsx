import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import Clip from "./_components/Clip";
import Device from "./_components/Device";
import { Facade, FacadeBox, FacadeLink } from "./_components/Facade";
import GlBox from "./_components/GlBox";
import g from "./_components/gl.module.css";
import Index from "./_components/Index";
import x from "./_components/index.module.css";
import { LiftProvider, Liftable } from "./_components/Lift";
import Night from "./_components/Night";
import Pins from "./_components/Pins";
import Plate from "./_components/Plate";
import Stepper from "./_components/Stepper";
import StreetClock from "./_components/StreetClock";
import StreetMap, { RULES } from "./_components/StreetMap";
import Theater from "./_components/Theater";
import ZetaRound from "./_components/ZetaRound";
import { PROJECTS, TIER3, type Link as L, type Project } from "./_data/index";
import { STATUS_ORDER } from "./_lib/street";
import plateImg from "./_img/vizweight-plate-before-700.webp";
import s from "./page.module.css";

/* /exp: the switchboard. Every project is a row; its stage is the real app,
 * recording or data, and the page shows one at a time on desktop (Index.tsx).
 * All the copy and numbers come from _data/index.ts; this file lays them out.
 * Server-rendered, and it all works with JS off (index.module.css). */

const EMAIL = "brendanlo@uchicago.edu";

// the legend's labels, for the 3d city's hover readout
const STATUS_LABELS = Object.fromEntries(STATUS_ORDER.map(({ s, label }) => [s, label]));

function A({ l }: { l: L }) {
  return l.href.startsWith("/") ? <Link href={l.href}>{l.label}</Link> : <a href={l.href}>{l.label}</a>;
}

function Bar({ p, extra }: { p: Project; extra?: ReactNode }) {
  return (
    <div className={x.bar}>
      <p className={x.line}>{p.line}</p>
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
    case "device":
      // A phone stage: the server markup (plate, CSS phone, pins) is the
      // whole thing with no JS or no WebGL; GlBox lays the 3d scene over it.
      return (
        <>
          <GlBox
            id={k.scene}
            className={g.box}
            cfg={
              k.scene === "vizweight"
                ? {
                    id: "vizweight",
                    start: k.start,
                    plate: plateImg.src,
                    screens: k.steps.map((st) => ({ big: st.img.src, small: st.small.src })),
                  }
                : {
                    id: "pickle-ai",
                    start: k.start,
                    screens: k.steps.map((st) => ({ big: st.img.src, small: st.small.src })),
                  }
            }
          >
            {k.scene === "vizweight" ? <Plate /> : null}
            <Device name={p.id} steps={k.steps} start={k.start} />
            <Pins pins={k.pins} />
          </GlBox>
          <Bar p={p} />
        </>
      );
    case "stepper":
      return (
        <div className={x.media}>
          <Stepper name={p.id} steps={k.steps} layout={k.layout} start={k.start}>
            <Bar p={p} />
          </Stepper>
        </div>
      );
    case "sidewalk":
      return (
        <div className={x.media}>
          <StreetClock rules={RULES} bar={<Bar p={p} />}>
            {/* the svg map is the poster; GlBox lays the city tile over it */}
            <GlBox id="sidewalk" className={g.mapBox} cfg={{ id: "sidewalk", labels: STATUS_LABELS }}>
              <StreetMap />
            </GlBox>
          </StreetClock>
        </div>
      );
    case "zeta":
      return (
        <>
          <div className={x.media}>
            <ZetaRound />
          </div>
          <Bar p={p} />
        </>
      );
    case "night":
      return (
        <Facade
          href="https://www.youtube.com/watch?v=wTmjsvxG6ok"
          embed="https://www.youtube-nocookie.com/embed/wTmjsvxG6ok?autoplay=1"
          title="resource, the hoohacks demo video"
          preconnect="https://www.youtube-nocookie.com"
        >
          <div className={x.media}>
            <Night />
          </div>
          <Bar p={p} extra={<FacadeLink>watch the demo here</FacadeLink>} />
        </Facade>
      );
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
    case "facade":
      return (
        <Facade href={k.live} title={`${p.name}, live`} preconnect="https://cdnjs.cloudflare.com">
          <FacadeBox className={x.media} style={fit(k.img)} frame={{ height: "var(--room)" }}>
            <FacadeLink className={x.facade} phoneOut>
              <Image src={k.img} alt={k.alt} className={x.still} sizes={STILL} />
              <span className={x.chips}>
                <span className={x.chip}>{k.chip}</span>
              </span>
            </FacadeLink>
          </FacadeBox>
          <Bar p={p} />
        </Facade>
      );
    case "jeopardy":
      return (
        <Facade href={k.live} title={`${p.name}, live`}>
          <FacadeBox
            className={x.media}
            style={fit(k.clip)}
            frame={{ width: "var(--fit)", height: "auto", aspectRatio: `${k.clip.w} / ${k.clip.h}` }}
          >
            <Clip
              stage={p.id}
              clip={k.clip}
              extra={
                <FacadeLink className={x.chip} phoneOut>
                  {k.chip}
                </FacadeLink>
              }
            />
          </FacadeBox>
          <Bar p={p} />
        </Facade>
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
              18, cs + math @ uchicago. 3x icml (workshop posters), yc sus ’26, eagle scout, 2nd @ nyc hackathon, 1x
              journal of cell biology paper.
            </p>
            <nav aria-label="me elsewhere" className={s.headLinks}>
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
                  <p key={t.name} className={s.t3}>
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
          other versions: <Link href="/">brendanlo.dev</Link> and <Link href="/experimental">/experimental</Link>.
        </p>
        <p>
          i enjoy going to hackathons (esp b/c free things + prizes). i also rank restaurants on{" "}
          <a href="https://beliapp.co/app/brendanlo">beli</a>.
        </p>
      </footer>
    </LiftProvider>
  );
}

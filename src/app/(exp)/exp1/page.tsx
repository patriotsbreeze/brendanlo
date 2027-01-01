import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { type CSSProperties, type ReactNode } from "react";
import Rest, { A, MapShot, Me } from "../_world/Rest";
import { rowsNear } from "../_world/street";
import PushPad from "../exp/_components/PushPad";
import { COURT, HEALTHAR, SIDEWALK, VIZ } from "../exp/_data/facts";
import { PROJECTS, type Project } from "../exp/_data/index";
import { RULES, SOURCE } from "../exp/_components/StreetMap";
import streets from "../exp/_data/sidewalk.json";
import Clock from "./_components/Clock";
import Pull from "./_components/Pull";
import x from "./_components/pull.module.css";
import s from "./page.module.css";

/* /exp1: "pull back". The five main projects in one world, smallest first;
 * scrolling zooms out from the plate to manhattan (scene.ts). Each is a
 * section with a placard, in document order, so the page reads the same
 * with no canvas: the placards then sit on their projects' colors with a
 * capture beside them. All words and numbers come from exp/_data. */

const DESCRIPTION = "brendan lo’s projects in one world, from a plate of fruit to manhattan. scroll to pull back.";

export const metadata: Metadata = {
  title: { absolute: "brendan lo" },
  description: DESCRIPTION,
  alternates: { canonical: "/exp1" },
  openGraph: { type: "website", url: "https://brendanlo.dev/exp1", title: "brendan lo", description: DESCRIPTION },
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#f29900", colorScheme: "light" };

const by = (id: string) => PROJECTS.find((p) => p.id === id)!;

function captures(p: Project): string[] {
  return p.kind.type === "device" ? p.kind.steps.map((t) => t.small.src) : [];
}

function Placard({ p, big, unit, what, children }: { p: Project; big: string; unit: string; what: string; children?: ReactNode }) {
  const video = "video" in p.kind ? p.kind.video : undefined;
  return (
    <div className={s.placard}>
      <h2 className={s.name}>{p.name}</h2>
      <p className={s.label}>
        {p.label} {p.when}
      </p>
      <p className={s.fig}>
        <b>
          {big} <span>{unit}</span>
        </b>
        {what}
      </p>
      <p>{p.line}</p>
      {children}
      <p className={s.links}>
        {video ? <A l={{ label: "demo video", href: video.href }} /> : null}
        {p.links.map((l) => (
          <A key={l.href + l.label} l={l} />
        ))}
      </p>
      {p.sources ? (
        <details className={s.sources}>
          <summary>sources</summary>
          <p>{p.sources}</p>
        </details>
      ) : null}
    </div>
  );
}

/** What a stop shows with no canvas: the app's own capture. */
function Still({ p }: { p: Project }) {
  const k = p.kind;
  if (k.type === "sidewalk")
    return (
      <div className={x.still} data-map="">
        {/* a file of its own (streets.svg/route.ts), asked for only where it shows */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/exp1/streets.svg"
          width={streets.frame.w}
          height={streets.frame.h}
          loading="lazy"
          decoding="async"
          alt="map of manhattan up to 86th street and downtown brooklyn, with each restricted street drawn in its status color"
        />
      </div>
    );
  if (k.type !== "device") return null;
  const st = k.steps[k.start];
  return (
    <div className={x.still}>
      <Image src={st.img} alt={st.alt} sizes="(min-width: 960px) 40vw, 80vw" />
    </div>
  );
}

const color = (p: Project) => ({ "--f": p.f, "--i": p.i }) as CSSProperties;

export default function Exp1Page() {
  const viz = by("vizweight");
  const har = by("healthar");
  const res = by("resource");
  const pk = by("pickle-ai");
  const sw = by("sidewalk");
  const near = rowsNear(SIDEWALK.nearbyM);
  const stop = (p: Project, shot: number, hold: number, body: ReactNode, id = p.id) => (
    <section className={x.stop} id={id} data-shot={shot} style={{ ...color(p), "--hold": hold } as CSSProperties} aria-label={p.name}>
      <div className={x.pin}>
        <div className={x.hold}>{body}</div>
        {id === p.id ? <Still p={p} /> : null}
      </div>
    </section>
  );

  return (
    <main>
      <Pull
        screens={{ vizweight: captures(viz), healthar: captures(har), "pickle-ai": captures(pk) }}
        near={near}
        rules={RULES}
        stops={[
          { id: "vizweight", name: viz.name },
          { id: "healthar", name: har.name },
          { id: "resource", name: res.name, small: true },
          { id: "pickle-ai", name: pk.name },
          { id: "sidewalk", name: sw.name },
          { id: "city", name: "manhattan", small: true },
        ]}
      >
        <header className={x.stop} id="top" data-shot={0} data-intro="" style={color(viz)}>
          <div className={x.pin}>
            <div className={x.hold}>
              <div className={s.intro}>
              <h1 className={s.me}>brendan lo</h1>
              <p>
                18, cs + math @ uchicago. 3 workshop posters at the international conference on machine learning (icml), yc
                sus ’26, eagle scout, 2nd @ nyc hackathon, 1x journal of cell biology paper.
              </p>
              <p className={s.links}>
                <Me />
              </p>
              <p className={s.hint}>scroll. it only ever pulls back.</p>
              </div>
            </div>
          </div>
        </header>

        {stop(
          viz,
          0,
          1.5,
          <Placard
            p={viz}
            big={`${VIZ.vizOff}`}
            unit="kcal"
            what={`off a meal, against cal ai’s ${VIZ.calAiOff}. our own test, ${VIZ.meals} meals, paper in submission.`}
          />,
        )}
        {stop(
          har,
          1,
          1.3,
          <Placard p={har} big={`${HEALTHAR.beat}`} unit="a minute" what="is the beat it keeps. press the chest in time with it.">
            <PushPad k={0} className={s.push} />
          </Placard>,
        )}
        {stop(
          res,
          2,
          0.5,
          <Placard p={res} big="uva" unit="" what="is where its real map is. this box of scrap is a stand-in.">
            <MapShot className={s.map} />
          </Placard>,
        )}
        {stop(
          pk,
          3,
          1.5,
          <Placard p={pk} big={`${COURT.lengthFt} × ${COURT.widthFt}`} unit="ft" what="of court, drawn to scale. the app grades the player you tap." />,
        )}
        {stop(
          sw,
          4,
          1.1,
          <Placard
            p={sw}
            big={`${SIDEWALK.nearbyM}`}
            unit="m"
            what={`round a food cart is what the app checks. ${near.length} rows of the city’s list run through this circle.`}
          />,
        )}
        {stop(
          sw,
          5,
          0.6,
          <div className={s.placard}>
            <h2 className={s.name}>{SOURCE.counts.rows} rows</h2>
            <p className={s.label}>every street on the city’s list. red ones are restricted at this minute.</p>
            <Clock rules={RULES} className={s.clock} />
          </div>,
          "city",
        )}
      </Pull>
      
        <p className={s.note}>
          the court, the {SIDEWALK.nearbyM} m circle and the city are to scale. the plate, the manikin, the players, the scrap,
          the cart and the pale buildings are stand-ins. nothing here is a real scan.
        </p>
        <Rest
          other={[
            { href: "/exp", label: "/exp" },
            { href: "/exp2", label: "/exp2" },
            { href: "/", label: "brendanlo.dev" },
          ]}
        />
      
    </main>
  );
}

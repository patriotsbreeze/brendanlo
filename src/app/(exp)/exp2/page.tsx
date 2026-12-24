import type { Metadata, Viewport } from "next";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import Rest, { A, MapShot, Me } from "../_world/Rest";
import PushPad from "../exp/_components/PushPad";
import StreetMap, { RULES } from "../exp/_components/StreetMap";
import { CAPTURED, HEALTHAR, SIDEWALK, VIZ } from "../exp/_data/facts";
import { PROJECTS, type Project } from "../exp/_data/index";
import figDva from "../exp/_img/fig-dva.webp";
import figMonops from "../exp/_img/fig-monops.webp";
import figRbac from "../exp/_img/fig-rbac.webp";
import Clock from "../exp1/_components/Clock";
import Point, { type Item } from "./_components/Point";
import x from "./_components/point.module.css";
import type { Id } from "./_components/scene";
import s from "./page.module.css";

/* /exp2: "point the phone". The things his apps look at, on one board, and a
 * phone that shows what each app sees in them (scene.ts). The words are
 * server-rendered articles, which are the whole page when there's no scene.
 * All words and numbers come from exp/_data. */

const DESCRIPTION = "brendan lo’s projects on one board. move the phone over them to see what each app sees.";

export const metadata: Metadata = {
  title: { absolute: "brendan lo" },
  description: DESCRIPTION,
  alternates: { canonical: "/exp2" },
  openGraph: { type: "website", url: "https://brendanlo.dev/exp2", title: "brendan lo", description: DESCRIPTION },
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

const by = (id: string) => PROJECTS.find((p) => p.id === id)!;
const ORDER = ["vizweight", "pickle-ai", "sidewalk", "healthar", "resource"] as const;

function item(p: Project): Item {
  const steps = p.kind.type === "device" ? p.kind.steps : [];
  return {
    id: p.id as Id,
    name: p.name,
    label: p.label,
    f: p.f,
    i: p.i,
    // the larger captures: docked, the phone is the thing to read
    screens: steps.map((t) => t.img.src),
    steps: steps.map((t) => t.label),
  };
}

function Still({ p }: { p: Project }) {
  const k = p.kind;
  if (k.type === "sidewalk")
    return (
      <div className={x.still} data-map="">
        <StreetMap />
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

function Article({ p, big, unit, what, children }: { p: Project; big: string; unit: string; what: string; children?: ReactNode }) {
  const video = "video" in p.kind ? p.kind.video : undefined;
  return (
    <article className={x.article} data-id={p.id} id={p.id} style={{ "--f": p.f, "--i": p.i } as CSSProperties}>
      <div className={x.body}>
        <h2 className={s.name} tabIndex={-1}>
          {p.name}
        </h2>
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
      <Still p={p} />
    </article>
  );
}

export default function Exp2Page() {
  const zeta = by("zetamath").kind;
  const card = zeta.type === "deck" ? zeta.cards[0].problem : "";
  const items: Item[] = [
    ...ORDER.map((id) => item(by(id))),
    { id: "small", name: "smaller things", label: "papers, drills and this site’s other versions.", f: "#e8ebef", i: "#121821", screens: [], steps: [] },
  ];
  return (
    <main>
      <Point
        items={items}
        figs={[figRbac.src, figDva.src, figMonops.src]}
        card={card}
        rules={RULES}
        head={
          <header className={`${s.top} ${x.intro}`}>
            <h1 className={s.me}>brendan lo</h1>
            <div className={s.about}>
              <p>
                18, cs + math @ uchicago. 3 workshop posters at the international conference on machine learning (icml), yc
                sus ’26, eagle scout, 2nd @ nyc hackathon, 1x journal of cell biology paper.
              </p>
              <p className={s.links}>
                <Me />
              </p>
            </div>
          </header>
        }
      >
        <Article
          p={by("vizweight")}
          big={`${VIZ.vizOff}`}
          unit="kcal"
          what={`off a meal, against cal ai’s ${VIZ.calAiOff}. our own test, ${VIZ.meals} meals, paper in submission.`}
        />
        <Article
          p={by("pickle-ai")}
          big={`${CAPTURED.pickleDetected}`}
          unit="swings"
          what={`detected in one game’s report, ${CAPTURED.pickleMeasured} measured, ${CAPTURED.pickleGraded} graded.`}
        />
        <Article p={by("sidewalk")} big={`${SIDEWALK.nearbyM}`} unit="m" what="round a spot is what the app checks. through the phone, red streets are restricted at this minute.">
          <Clock rules={RULES} className={s.clock} />
        </Article>
        <Article p={by("healthar")} big={`${HEALTHAR.beat}`} unit="a minute" what="is the beat it keeps. press the chest in time with it.">
          <PushPad k={0} className={s.push} />
        </Article>
        <Article p={by("resource")} big="uva" unit="" what="is where its map is. this box of scrap is a stand-in.">
          <MapShot className={s.map} />
        </Article>
      </Point>
      <p className={s.note}>
        the court is to scale and the streets are the city’s own list. the plate, the manikin, the players and the scrap are
        stand-ins. the marks on the phone are drawn to show the idea. nothing here is a real scan.
      </p>
      <Rest
        other={[
          { href: "/exp", label: "/exp" },
          { href: "/exp1", label: "/exp1" },
          { href: "/", label: "brendanlo.dev" },
        ]}
      />
    </main>
  );
}

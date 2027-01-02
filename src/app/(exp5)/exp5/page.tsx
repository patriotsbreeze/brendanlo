import Image, { getImageProps } from "next/image";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { ALSO, ME, SMALLER, STORIES, TAKES, VERSIONS, type Story } from "../../_worlds/content";
import { Links } from "../../_worlds/Links";
import Art from "./_components/Art";
import Hands from "./_components/Hands";
import Poster from "./_components/Poster";
import Run from "./_components/Run";
import s from "./_components/run.module.css";
import Screens from "./_components/Screens";
import TakeList from "./_components/TakeList";
import { LOOKS, RIGHT, type StopId } from "./_lib/look";

/* /exp5, the marble run: his projects as one long wooden toy. Every word is
 * here, from the server, in order; _components/Run puts the toy behind them,
 * and without it each stop is a sheet of its own color with a drawing. */

const look = (id: StopId) => ({ "--g": LOOKS[id].ground, "--i": LOOKS[id].ink, "--s": LOOKS[id].shade }) as CSSProperties;

/** A picture at the size of a card in a drawer, not of a page. */
const card = (p: { src: string; w: number; h: number }) => getImageProps({ src: p.src, width: 320, height: Math.round((320 * p.h) / p.w), alt: "" }).props.src;

/** An arrow made of two signs stays in one piece at the end of a line. */
const whole = (t: string) =>
  t.split(/(->)/).map((x, i) =>
    x === "->" ? (
      <span key={i} style={{ whiteSpace: "nowrap" }}>
        {x}
      </span>
    ) : (
      x
    ),
  );

function Stop({ id, flow, children }: { id: StopId; flow?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={s.stop} data-stop={id} data-flow={flow ? "" : undefined} data-side={RIGHT.has(id) ? "right" : undefined} style={look(id)}>
      {children}
    </section>
  );
}

function Tale({ p }: { p: Story }) {
  const shape = p.shape === "phone" ? "phone" : "wide";
  return (
    <Stop id={p.id}>
      <div className={s.words} data-words="">
        <h2>{p.name}</h2>
        <p className={s.line}>{p.line}</p>
        <Hands id={p.id} />
        {p.text.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <Links links={p.links} className={s.links} />
        {p.shots.length ? <Screens id={p.id} name={p.name} shape={shape} pics={p.shots.map(({ img, alt, label }) => ({ img, alt, label }))} /> : null}
      </div>
      <Art id={p.id} />
      {p.shots.length ? (
        <div className={s.row} data-shape={shape}>
          {p.shots.map((q) => (
            <figure key={q.label}>
              <div className={s.frame}>
                <Image src={q.img} alt={q.alt} sizes={shape === "phone" ? "(min-width: 900px) 260px, 60vw" : "(min-width: 900px) 640px, 88vw"} />
              </div>
              <figcaption>{q.label}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}
    </Stop>
  );
}

export default function Page() {
  return (
    <Run
      shots={Object.fromEntries([...STORIES.map((p) => [p.id, p.shots.map((x) => x.small.src)]), ["smaller", SMALLER.map((x) => (x.pic ? card(x.pic) : ""))], ["smaller-names", SMALLER.map((x) => x.name)]])}
      takes={TAKES.map((t) => t.text)}
      names={[...STORIES.map((p) => ({ id: p.id as StopId, name: p.name === "Zetamath and Trader" ? "Zetamath, Trader" : p.name })), { id: "smaller", name: "Smaller things" }, { id: "takes", name: "Takes" }]}
    >
      <main>
        <Stop id="top">
          <Poster narrow={false} />
          <Poster narrow />
          <div className={s.words} data-words="">
            <h1>{ME.name}</h1>
            <p>{ME.intro}</p>
            <Links links={ME.links} className={s.links} />
            <Hands id="top" />
          </div>
        </Stop>

        {STORIES.map((p) => (
          <Tale key={p.id} p={p} />
        ))}

        <Stop id="smaller" flow>
          <div className={s.words} data-words="">
            <h2>Smaller things</h2>
            <ul className={s.things}>
              {SMALLER.map((x, i) => (
                <li key={x.name} data-item={i}>
                  {x.pic ? <Image className={s.card} src={x.pic.src} width={x.pic.w} height={x.pic.h} alt={x.pic.alt} sizes="(min-width: 900px) 420px, 88vw" /> : null}
                  <h3>{x.name}</h3>
                  <p>{x.text}</p>
                  <Links links={x.links} className={s.links} />
                </li>
              ))}
            </ul>
            <ul className={s.also}>
              {ALSO.map((x) => (
                <li key={x.name}>
                  <b>{x.name}.</b> {x.text}
                  {x.links.map((l) => (
                    <span key={l.href}>
                      {" "}
                      <a href={l.href}>{l.label}</a>
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        </Stop>

        <Stop id="takes" flow>
          <div className={s.words} data-words="">
            <h2>My takes</h2>
            <Hands id="takes" />
            <TakeList>
              {TAKES.map((t) => (
                <Fragment key={t.text}>
                  <p className={s.take}>{whole(t.text)}</p>
                  {t.why.map((w) => (
                    <p key={w}>{w}</p>
                  ))}
                </Fragment>
              ))}
            </TakeList>
          </div>
        </Stop>

        <Stop id="end">
          <div className={s.words} data-words="">
            <h2>That’s the run</h2>
            <Hands id="end" />
            <Links links={ME.links} className={s.links} />
            <p className={s.quiet}>Other versions of this site</p>
            <ul className={s.versions}>
              {VERSIONS.map((v) => (
                <li key={v.href}>
                  <a href={v.href} aria-current={v.href === "/exp5" ? "page" : undefined}>
                    {v.label}
                  </a>{" "}
                  {v.what}
                </li>
              ))}
            </ul>
          </div>
          <Art id="end" />
        </Stop>
      </main>
    </Run>
  );
}

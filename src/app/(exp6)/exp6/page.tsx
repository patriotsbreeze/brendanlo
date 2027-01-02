import type { CSSProperties } from "react";
import { ALSO, ME, SMALLER, STORIES, TAKES, VERSIONS } from "../../_worlds/content";
import { Links } from "../../_worlds/Links";
import Mini from "./_components/Mini";
import Ribbon from "./_components/Ribbon";
import Story from "./_components/Story";
import { DYES, type Part } from "./_scene/palette";
import type { Data } from "./_scene/types";
import f from "./flat.module.css";
import x from "./words.module.css";

/* The page is whole without the scene: coloured fields with one long ribbon
 * folded down through them, drawn in CSS (flat.module.css). When the scene is
 * up, the same words become the captions beside the real ribbon
 * (words.module.css). Nothing is written twice. */

const dye = (p: Part) => {
  const d = DYES[p];
  return { "--field": d.field, "--shade": d.shade, "--ink": d.ink, "--front": d.front, "--print": d.print, "--back": d.back } as CSSProperties;
};

const DATA: Data = {
  stories: STORIES.map((s) => ({ id: s.id, name: s.name, shots: s.shots.map((h) => ({ small: h.small.src, big: h.img.src, aspect: h.small.width / h.small.height })) })),
  smaller: SMALLER.map((s) => ({ name: s.name, pic: s.pic?.src ?? null })),
  takes: TAKES.map((t) => t.text),
  mail: ME.links[2].label,
};

/** An arrow typed as -> would break after its hyphen. */
const whole = (text: string) => text.split("->").flatMap((s, i) => (i ? [<span key={i} className={x.whole}>{"->"}</span>, s] : [s]));

export default function Page() {
  return (
    <Ribbon data={DATA} nav={<Mini />}>
      <section id="start" data-stop="start" className={`${f.stretch} ${f.start} ${x.stop}`} style={dye("start")}>
        <div className={f.band} data-band>
          <h1 className={f.h1}>
            <span data-line>Brendan</span> <span data-line>Lo</span>
          </h1>
          <i className={f.roll} data-roll aria-hidden="true" />
        </div>
        <i className={f.fold} aria-hidden="true" />
        <div className={`${x.words} ${x.hello} ${f.hello}`}>
          <p>{ME.intro}</p>
          <Links links={ME.links} className={x.links} />
          <p className={`${x.hint} ${x.live}`}>Scroll, or grab the ribbon and pull.</p>
        </div>
      </section>

      {STORIES.map((s, i) => (
        <Story key={s.id} story={s} style={dye(s.id)} odd={i % 2 === 0} />
      ))}

      <section id="smaller" className={`${f.stretch} ${f.odd}`} style={dye("smaller")}>
        <h2 className={`${f.name} ${x.quiet}`} style={{ "--len": 6 } as CSSProperties}>
          Smaller things
        </h2>
        <i className={f.fold} aria-hidden="true" />
        <ol className={f.stamps}>
          {SMALLER.map((s, i) => (
            <li key={s.name} data-stop={`smaller-${i}`} className={x.stop}>
              {s.pic && (
                // eslint-disable-next-line @next/next/no-img-element -- one is a file in public, and all are small
                <img className={f.stamp} src={s.pic.src} width={s.pic.w} height={s.pic.h} alt={s.pic.alt} loading="lazy" />
              )}
              <div className={x.words}>
                <h3 className={x.small}>{s.name}</h3>
                <p>{s.text}</p>
                <Links links={s.links} className={x.links} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="takes" className={f.stretch} style={dye("takes")}>
        <h2 className={`${f.name} ${x.quiet}`} style={{ "--len": 4 } as CSSProperties}>
          My takes
        </h2>
        <i className={f.fold} aria-hidden="true" />
        <ol className={f.takes}>
          {TAKES.map((t, i) => (
            <li key={t.text} data-stop={`take-${i}`} className={x.stop}>
              <div className={`${x.words} ${x.take}`}>
                <p className={x.said}>{whole(t.text)}</p>
                {t.why.length > 0 && (
                  <details className={x.why}>
                    <summary>Why</summary>
                    <ul>
                      {t.why.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className={x.road} data-road aria-hidden="true" />

      <footer id="end" data-stop="end" className={`${f.stretch} ${f.odd} ${f.end}`} style={dye("end")}>
        <h2 className={`${f.name} ${x.endname}`} style={{ "--len": 3.4 } as CSSProperties}>
          Also
        </h2>
        <div className={`${x.end} ${f.last}`}>
          <ul className={x.also}>
            {ALSO.map((a) => (
              <li key={a.name}>
                <h3>{a.name}</h3>
                <p>{a.text}</p>
                <Links links={a.links} className={x.links} />
              </li>
            ))}
          </ul>
          <div className={x.last}>
            <Links links={ME.links} className={x.links} />
            <h3>Other versions of this site</h3>
            <ul className={x.versions}>
              {VERSIONS.map((v) => (
                <li key={v.href}>
                  <a href={v.href} aria-current={v.href === "/exp6" ? "page" : undefined}>
                    {v.label}
                  </a>{" "}
                  {v.what}
                </li>
              ))}
            </ul>
            <a href="#start" className={`${x.tag} ${x.again}`} data-go="start">
              Back to the start
            </a>
          </div>
        </div>
      </footer>
    </Ribbon>
  );
}

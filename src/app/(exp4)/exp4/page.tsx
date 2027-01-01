import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import type { Shot, Small, Story } from "../../_worlds/content";
import { ME, VERSIONS } from "../../_worlds/content";
import { Links } from "../../_worlds/Links";
import Box from "./_components/Box";
import Film from "./_components/Film";
import Page from "./_components/Page";
import Tv from "./_components/Tv";
import { ALSO, CHANNELS, PICS, SMALL_NAMES, SMALLER, STORIES, TAKES, type Channel } from "./_data";
import { DRAWN, ROOM, STILLS } from "./_stills";
import s from "./page.module.css";

/* /exp4: a basement full of televisions, one channel to a project. All the
 * words are here, in order, as an ordinary page. With a scene, Tv shows the
 * room and only the page of the channel that is on; without one, the room is
 * a picture and every channel follows it. */

/** How wide each name is in Dela Gothic One, in ems, so it can fill its line. */
const EMS: Record<string, number> = { vizweight: 6.05, sidewalk: 5.42, healthar: 5.74, "pickle-ai": 5.54, resource: 5.98, proteus: 6.4, trading: 6.67 };

const paint = (c: Channel) => ({ "--c": c.color, "--i": c.ink }) as CSSProperties;

function Screens({ shots, shape, name }: { shots: Shot[]; shape: Story["shape"]; name: string }) {
  return (
    <ul className={s.strip} data-strip="" data-shape={shape} data-n={shots.length} tabIndex={0} aria-label={`${name}, its screens`}>
      {shots.map((x) => (
        <li key={x.label}>
          <figure>
            <Image src={x.img} alt={x.alt} sizes={shape === "phone" ? "(min-width: 900px) 24vw, 72vw" : "(min-width: 900px) 46vw, 560px"} />
            <figcaption>{x.label}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

function Channel_({ story, c, next }: { story: Story; c: Channel; next: Channel }) {
  const drawn = DRAWN[story.id];
  return (
    <Page ch={c.ch} id={c.id} className={s.story} style={{ ...paint(c), "--em": EMS[c.id] } as CSSProperties}>
      <h2 className={s.name}>{story.name}</h2>
      <div className={s.set}>
        <Box ch={c.ch} name={story.name}>
          <Image src={STILLS[c.ch]} alt="" sizes="(min-width: 900px) 60vw, 92vw" />
        </Box>
      </div>
      <div className={s.words}>
        <p className={s.line}>{story.line}</p>
        <div className={s.text}>
          {story.text.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
        <Links className={s.links} links={story.links} />
      </div>
      {story.shots.length ? <Screens shots={story.shots} shape={story.shape} name={story.name} /> : null}
      {drawn ? (
        <ul className={s.strip} data-strip="" data-shape="drawn" data-n={drawn.length} tabIndex={0} aria-label={`${story.name}, how it works`}>
          {drawn.map((d) => (
            <li key={d.label}>
              <figure>
                <Image src={d.img} alt={d.alt} sizes="(min-width: 900px) 31vw, 78vw" />
                <figcaption>{d.label}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      ) : null}
      {story.video ? <Film {...story.video} /> : null}
      <Next c={next} />
    </Page>
  );
}

function Next({ c }: { c: Channel }) {
  return (
    <p className={s.next}>
      <a href={`#${c.id}`} style={paint(c)}>
        <span>Next, channel {c.ch}</span>
        <b>{c.name}</b>
      </a>
    </p>
  );
}

function Little({ x }: { x: Small }) {
  return (
    <li>
      <div className={s.tube} data-none={x.pic ? undefined : ""}>
        {x.pic ? (
          <Image src={x.pic.src} width={x.pic.w} height={x.pic.h} alt={x.pic.alt} sizes="(min-width: 900px) 30vw, 88vw" />
        ) : (
          <span aria-hidden="true">{"</>"}</span>
        )}
      </div>
      <h3>{x.name}</h3>
      <p>{x.text}</p>
      <Links className={s.links} links={x.links} />
    </li>
  );
}

export default function Exp4Page() {
  const [eight, nine] = [CHANNELS[7], CHANNELS[8]];
  return (
    <Tv
      channels={CHANNELS}
      pics={PICS}
      takes={TAKES}
      small={SMALL_NAMES}
      head={
        <>
          <h1>{ME.name}</h1>
          <Links links={ME.links} />
        </>
      }
      room={
        <>
          {(["wide", "tall"] as const).map((k) => (
            <div key={k} className={s.room} data-shape={k}>
              {/* lazy: with a scene coming it stays hidden and is never fetched */}
              <picture>
                <img {...getImageProps({ src: ROOM[k].img, alt: "", sizes: "100vw", loading: "lazy" }).props} alt="" />
              </picture>
              {ROOM[k].spots.map((o, i) => (
                <a key={i} href={`#${CHANNELS[o.ch - 1].id}`} tabIndex={-1} style={{ left: `${o.x}%`, top: `${o.y}%`, width: `${o.w}%`, height: `${o.h}%` }} />
              ))}
            </div>
          ))}
        </>
      }
    >
      <Page ch={0} className={s.guide}>
        <h2>What’s on</h2>
        <p className={s.intro}>{ME.intro}</p>
        <ol>
          {CHANNELS.map((c) => (
            <li key={c.id}>
              <a href={`#${c.id}`} style={paint(c)}>
                <b aria-hidden="true">{c.ch}</b>
                <strong>{c.name}</strong>
                <span>{c.line}</span>
              </a>
            </li>
          ))}
        </ol>
      </Page>

      {STORIES.map((x, i) => (
        <Channel_ key={x.id} story={x} c={CHANNELS[i]} next={CHANNELS[i + 1]} />
      ))}

      <Page ch={8} id={eight.id} className={s.smaller} style={paint(eight)}>
        <h2>Smaller things</h2>
        <ul className={s.little}>
          {SMALLER.map((x) => (
            <Little key={x.name} x={x} />
          ))}
        </ul>
        <ul className={s.also}>
          {ALSO.map((x) => (
            <li key={x.name}>
              <h3>{x.name}</h3>
              <p>{x.text}</p>
              <Links className={s.links} links={x.links} />
            </li>
          ))}
        </ul>
        <Next c={nine} />
      </Page>

      <Page ch={9} id={nine.id} className={s.takes} style={paint(nine)}>
        <h2>Takes</h2>
        <ul>
          {TAKES.map((t) => (
            <li key={t.text}>
              <p>{t.text}</p>
              {t.why.length ? (
                <ul>
                  {t.why.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
        <Next c={CHANNELS[0]} />
      </Page>

      <Page ch={0} className={s.end}>
        <div className={s.bars} aria-hidden="true" />
        <h2>{ME.name}</h2>
        <Links className={s.links} links={ME.links} />
        <h3>Other versions of this site</h3>
        <ul className={s.versions}>
          {VERSIONS.map((v) => (
            <li key={v.href}>
              {v.href === "/exp4" ? <span aria-current="page">{v.label}</span> : <a href={v.href}>{v.label}</a>} {v.what}
            </li>
          ))}
        </ul>
      </Page>
    </Tv>
  );
}

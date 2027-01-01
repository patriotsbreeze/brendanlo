import { ALSO, ME, SMALLER, STORIES, TAKES, VERSIONS, type Story } from "../../_worlds/content";
import { Links } from "../../_worlds/Links";
import Course from "./_components/Course";
import Opening from "./_components/Opening";
import Pocket from "./_components/Pocket";
import Shots from "./_components/Shots";
import Store from "./_components/Store";
import Video from "./_components/Video";
import s from "./_components/page.module.css";
import type { Data } from "./_scene";

/* Everything the course says, written out on the server. Course decides
 * whether these are the parts of an ordinary page or the sheets of the game. */

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** What the scene paints on its phones, signs and postcards. */
const data: Data = {
  shots: Object.fromEntries(STORIES.map((t) => [t.id, t.shots.map((x) => x.small.src)])),
  takes: TAKES.map((t) => t.text),
  cards: SMALLER.map((x) => ({ id: slug(x.name), name: x.name, src: x.pic?.src ?? null })),
};

function Sheet({ t }: { t: Story }) {
  return (
    <>
      <h2 tabIndex={-1}>{t.name}</h2>
      <p className={s.line}>{t.line}</p>
      <div className={s.body} data-draw={t.id === "sidewalk" ? "phone" : t.id === "proteus" ? "wide" : undefined}>
        <div className={s.show}>
          {t.id === "sidewalk" ? (
            <Store />
          ) : t.id === "proteus" ? (
            <Pocket />
          ) : (
            <Shots shape={t.shape === "wide" ? "wide" : "phone"} name={t.name} shots={t.shots.map(({ img, alt, label }) => ({ img, alt, label }))} />
          )}
        </div>
        <div className={s.words}>
          {t.text.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <Links links={t.links} className={s.links} />
          {t.video && <Video {...t.video} />}
        </div>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Course
      data={JSON.stringify(data)}
      stories={STORIES.map((t) => ({ id: t.id, name: t.name, line: t.line, sheet: <Sheet t={t} /> }))}
      opening={<Opening />}
      intro={
        <>
          <h1>{ME.name}</h1>
          <p className={s.intro}>{ME.intro}</p>
          <Links links={ME.links} className={s.me} />
        </>
      }
      takes={TAKES.map((t) => ({
        text: t.text,
        body: (
          <>
            <p className={s.take}>{t.text}</p>
            {t.why.length > 0 && (
              <ul className={s.why}>
                {t.why.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </>
        ),
      }))}
      smaller={
        <>
          <h2 tabIndex={-1}>Smaller things</h2>
          <ul className={s.cards}>
            {SMALLER.map((x) => (
              <li key={x.name} id={slug(x.name)} tabIndex={-1}>
                {x.pic ? (
                  // the scene's postcards use the same file
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={x.pic.src} width={x.pic.w} height={x.pic.h} alt={x.pic.alt} loading="lazy" decoding="async" />
                ) : (
                  <div className={s.blank} aria-hidden="true">
                    <span>{x.name}</span>
                  </div>
                )}
                <h3>{x.name}</h3>
                <p>{x.text}</p>
                <Links links={x.links} className={s.links} />
              </li>
            ))}
          </ul>
          <h2>Also</h2>
          <ul className={s.also}>
            {ALSO.map((x) => (
              <li key={x.name}>
                <h3>{x.name}</h3>
                <p>{x.text}</p>
                <Links links={x.links} className={s.links} />
              </li>
            ))}
          </ul>
          <h2>Other versions of this site</h2>
          <ul className={s.versions}>
            {VERSIONS.filter((v) => v.href !== "/exp7").map((v) => (
              <li key={v.href}>
                <a href={v.href}>{v.label}</a> <span>{v.what}</span>
              </li>
            ))}
          </ul>
        </>
      }
    />
  );
}

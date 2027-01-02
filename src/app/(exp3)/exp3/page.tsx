import type { StaticImageData } from "next/image";
import { ALSO, ME, SMALLER, STORIES, TAKES, VERSIONS } from "../../_worlds/content";
import { Links } from "../../_worlds/Links";
import Block from "./_components/Block";
import { Controls, Screens } from "./_components/Controls";
import { Posters, Takes } from "./_components/Lists";
import Stop from "./_components/Stop";
import type { Pack, StopId } from "./_components/talk";
import { STILLS } from "./_img";
import s from "./_components/block.module.css";

/* Everything there is to read is here, in order, as ordinary sections. The
 * street (scene.ts) stands behind them once it has loaded. */

/** What the last letters of a version's address look like on a subway sign. */
const short = (href: string) => ({ "/": "home", "/experimental": "pins", "/exp": "exp" })[href] ?? href.replace(/\D/g, "");

const pack: Pack = {
  shots: Object.fromEntries(STORIES.filter((x) => x.shots.length).map((x) => [x.id, x.shots.map((q) => (x.shape === "wide" ? q.img.src : q.small.src))])),
  posters: SMALLER.map((x) => ({ name: x.name, pic: x.pic?.src ?? null })),
  takes: TAKES.map((t) => t.text),
  name: ME.name,
  versions: VERSIONS.map((v) => ({ href: v.href, short: short(v.href) })),
};
const stops: { id: StopId; name: string }[] = [
  { id: "start", name: ME.name },
  ...STORIES.map((x) => ({ id: x.id, name: x.name })),
  { id: "posters", name: "Smaller things" },
  { id: "takes", name: "My takes" },
  { id: "end", name: "Links" },
];
const still = (id: StopId): StaticImageData | undefined => STILLS[id];

export default function Page() {
  return (
    <Block pack={pack} stops={stops}>
      <section id="start" data-stop="start" className={s.start}>
        <div className={s.front}>
          <div className={s.intro}>
            <p>{ME.intro}</p>
            <Links links={ME.links} className={s.tags} />
            <a href="#vizweight" className={s.go}>
              Start walking
            </a>
          </div>
        </div>
      </section>

      {STORIES.map((x) => (
        <Stop key={x.id} id={x.id} name={x.name} still={still(x.id)}>
          <p className={s.line}>{x.line}</p>
          {x.text.map((t) => (
            <p key={t}>{t}</p>
          ))}
          <Controls id={x.id} />
          {x.shots.length > 0 && (
            <Screens id={x.id} name={x.name} wide={x.shape === "wide"} shots={x.shots.map((q) => ({ src: q.small.src, w: q.small.width, h: q.small.height, full: q.img.src, alt: q.alt, label: q.label }))} />
          )}
          <Links links={x.links} className={s.tags} />
        </Stop>
      ))}

      <Stop id="posters" name="Smaller things" still={still("posters")}>
        <Posters items={SMALLER.map((x) => ({ name: x.name, text: x.text, links: x.links, pic: x.pic }))} />
      </Stop>

      <Stop id="takes" name="My takes" still={still("takes")}>
        <Takes takes={TAKES} />
      </Stop>

      <Stop id="end" name="That’s the block" still={still("end")} long>
        <p>Say hello, or take another line.</p>
        <Links links={ME.links} className={s.tags} />
        <h3>Also</h3>
        <ul className={s.also}>
          {ALSO.map((x) => (
            <li key={x.name}>
              <b>{x.name}.</b> {x.text}{" "}
              {x.links.map((l) => (
                <a key={l.href} href={l.href}>
                  {l.label}
                </a>
              ))}
            </li>
          ))}
        </ul>
        <h3>Other versions of this site</h3>
        <ul className={s.versions}>
          {VERSIONS.map((v) => (
            <li key={v.href}>
              <a href={v.href} aria-current={v.href === "/exp3" ? "page" : undefined}>
                <b>{v.label}</b> {v.what}
              </a>
            </li>
          ))}
        </ul>
      </Stop>
    </Block>
  );
}

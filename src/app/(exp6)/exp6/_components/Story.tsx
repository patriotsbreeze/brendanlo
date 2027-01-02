import Image from "next/image";
import type { CSSProperties } from "react";
import type { Story as Told } from "../../../_worlds/content";
import { Links } from "../../../_worlds/Links";
import f from "../flat.module.css";
import x from "../words.module.css";
import { Drawn } from "./Drawn";
import { PLAYS } from "./Plays";

/** How long each name is, in ems of its own type, to size it to the ribbon. */
const LEN: Record<string, number> = { vizweight: 3.95, sidewalk: 3.5, healthar: 3.65, "pickle-ai": 3.45, resource: 3.8, proteus: 3.85, trading: 7.9 };

export default function Story({ story: s, style, odd }: { story: Told; style: CSSProperties; odd: boolean }) {
  const play = PLAYS[s.id];
  const sheets = [play.tab, ...(play.sheets ?? s.shots.map((h) => h.label))];
  return (
    <section id={s.id} data-stop={s.id} className={`${f.stretch} ${f.story} ${x.stop} ${odd ? f.odd : ""}`} style={style}>
      <i className={f.fold} aria-hidden="true" />
      <div className={x.slot} data-slot aria-hidden="true" />
      <div className={`${x.words} ${f.words}`} data-words>
        <h2 className={`${f.name} ${x.name}`} style={{ "--len": LEN[s.id] } as CSSProperties}>
          {s.name}
        </h2>
        <p className={`${x.line} ${f.line}`}>{s.line}</p>
        <button type="button" className={`${x.tag} ${x.live} ${x.open}`} data-open-story={s.id} aria-expanded="false" aria-controls={`${s.id}-more`}>
          {play.open}
        </button>
        <div className={`${x.more} ${f.more}`} id={`${s.id}-more`} data-more tabIndex={-1}>
          <button type="button" className={`${x.tag} ${x.live} ${x.close}`} data-close>
            Back to the ribbon
          </button>
          <div className={`${x.play} ${x.live}`} data-play-of={s.id}>
            {play.controls}
          </div>
          {sheets.length > 1 && (
            <div className={`${x.sheets} ${x.live}`} role="group" aria-label="What is on the sheet">
              {sheets.map((label, i) => (
                <button key={label} type="button" data-sheet={i} aria-pressed={i === 0}>
                  {label}
                </button>
              ))}
            </div>
          )}
          {s.text.map((t) => (
            <p key={t}>{t}</p>
          ))}
          <Links links={s.links} className={x.links} />
        </div>
      </div>
      <div className={`${f.shots} ${s.shape === "wide" ? f.wide : ""}`}>
        {s.shape === "drawn" ? <Drawn id={s.id} /> : s.shots.map((h) => <Image key={h.label} src={h.img} alt={h.alt} sizes={s.shape === "wide" ? "(max-width: 767px) 88vw, 560px" : "(max-width: 767px) 44vw, 240px"} />)}
      </div>
      <p className={x.alt} data-alt aria-live="polite" {...Object.fromEntries(s.shots.map((h, i) => [`data-a${i + 1}`, h.alt]))} />
    </section>
  );
}

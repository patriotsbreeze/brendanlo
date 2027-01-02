"use client";

import { Links } from "../../../_worlds/Links";
import { Buttons } from "./Controls";
import { useStreet } from "./street";
import s from "./block.module.css";

/* Two signs that say one thing at a time while the street is up, and all of
 * it when it isn't: the posters on the hoarding, and what is on the marquee. */

type Item = { name: string; text: string; links: { label: string; href: string }[]; pic?: { src: string; w: number; h: number; alt: string } };

export function Posters({ items }: { items: Item[] }) {
  const { said, act } = useStreet();
  const at = said.posters?.n ?? -1;
  return (
    <ul className={s.posters}>
      {items.map((x, i) => (
        <li key={x.name} data-on={at === i || undefined}>
          <h3>
            <button type="button" className={s.pick} aria-expanded={at === i} onClick={() => act("posters", at === i ? "back" : "show", i)}>
              {x.name}
            </button>
            <span className={s.plain}>{x.name}</span>
          </h3>
          <div className={s.about}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.pic && <img src={x.pic.src} width={x.pic.w} height={x.pic.h} alt={x.pic.alt} loading="lazy" decoding="async" />}
            <p>{x.text}</p>
            <Links links={x.links} className={s.tags} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Takes({ takes }: { takes: { text: string; why: string[] }[] }) {
  const { said } = useStreet();
  const at = said.takes?.n ?? 0;
  return (
    <>
      <ol className={s.takes}>
        {takes.map((t, i) => (
          <li key={t.text} data-on={at === i || undefined}>
            <p className={s.line}>{t.text}</p>
            {t.why.length > 0 && (
              <ul>
                {t.why.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      <div className={s.controls}>
        <Buttons
          id="takes"
          acts={[
            { label: "Next take", what: "next", main: true },
            { label: "Previous take", what: "last" },
          ]}
        />
      </div>
    </>
  );
}

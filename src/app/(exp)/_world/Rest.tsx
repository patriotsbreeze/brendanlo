import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import figDva from "../exp/_img/fig-dva.webp";
import figMonops from "../exp/_img/fig-monops.webp";
import figRbac from "../exp/_img/fig-rbac.webp";
import zeta from "../exp/_img/zeta-mid.webp";
import blog from "../exp/_img/blog-2020-top.webp";
import exitplan from "../exp/_img/exitplan-register.webp";
import force from "../exp/_img/force-home.webp";
import { PROJECTS, TIER3, type Link as L } from "../exp/_data/index";
import s from "./rest.module.css";

/* Everything that isn't one of the main projects, for /exp1 and /exp2: the
 * smaller ones as rows with a picture, then one line each for the rest. The
 * words are /exp's (_data/index.ts). Server-rendered. */

export const EMAIL = "brendanlo@uchicago.edu";

const PICS: Record<string, { img: StaticImageData; alt: string } | { src: string; w: number; h: number; alt: string }> = {
  trader: { src: "/exp/v/trader-80in8.poster.webp", w: 800, h: 440, alt: "trader’s 80 in 8 simulator" },
  zetamath: { img: zeta, alt: "a zetamath round, one problem on the screen" },
  experimental: { src: "/exp/v/experimental.poster.webp", w: 960, h: 600, alt: "/experimental, this site as 3d pins" },
  exitplan: { img: exitplan, alt: "exitplan’s register of a fictional bank’s vendors" },
  "rbac-hnsw": { img: figRbac, alt: "the paper’s figure: search routing through denied nodes to allowed ones" },
  "dva-mcts": { img: figDva, alt: "the paper’s figure: verifier calls against search budget" },
  "monops-eq": { img: figMonops, alt: "the paper’s figure: a trade network, whole, then split in two blocs" },
  "force-network": { img: force, alt: "force network’s home page" },
  blog: { img: blog, alt: "patriots breeze’s blog, 2020" },
};

export function A({ l }: { l: L }) {
  return l.href.startsWith("/") ? (
    <Link href={l.href} prefetch={false}>
      {l.label}
    </Link>
  ) : (
    <a href={l.href}>{l.label}</a>
  );
}

/** resource's own map screen, its real capture. */
export function MapShot({ className }: { className: string }) {
  const k = PROJECTS.find((p) => p.id === "resource")!.kind;
  if (k.type !== "stepper") return null;
  const st = k.steps[k.start ?? 0];
  return <Image src={st.img} alt={st.alt} className={className} sizes="(min-width: 960px) 480px, 92vw" />;
}

export function Me() {
  return (
    <>
      <Link href="/exp/resume" prefetch={false}>
        resume
      </Link>
      <a href="https://github.com/patriotsbreeze">github</a>
      <a href="https://www.linkedin.com/in/brendan-lo-8b0b80247/">linkedin</a>
      <a href={`mailto:${EMAIL}`}>brendanlo [at] uchicago [dot] edu</a>
    </>
  );
}

function Code({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((t, k) => (t.startsWith("`") ? <code key={k}>{t.slice(1, -1)}</code> : t));
}

export default function Rest({ other }: { other: { href: string; label: string }[] }) {
  return (
    <div className={s.rest} id="more">
      <section aria-labelledby="smaller-h">
        <h2 id="smaller-h" className={s.h2}>
          smaller things
        </h2>
        <ul className={s.rows}>
          {PROJECTS.filter((p) => p.tier === 2).map((p) => {
            const pic = PICS[p.id];
            return (
              <li key={p.id} className={s.row}>
                <div className={s.pic}>
                  {pic ? (
                    "img" in pic ? (
                      <Image src={pic.img} alt={pic.alt} sizes="(min-width: 960px) 300px, 34vw" />
                    ) : (
                      <Image src={pic.src} width={pic.w} height={pic.h} alt={pic.alt} sizes="(min-width: 960px) 300px, 34vw" />
                    )
                  ) : null}
                </div>
                <div className={s.words}>
                  <h3 className={s.h3}>{p.name}</h3>
                  <p className={s.label}>
                    {p.label} {p.when} {p.year}
                  </p>
                  <p>{p.line}</p>
                  <p className={s.links}>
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
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="else-h">
        <h2 id="else-h" className={s.h2}>
          and since 2020
        </h2>
        <div className={s.cols}>
          {TIER3.flatMap((g) =>
            g.items.map((t) => (
              <p key={t.name} className={s.t3}>
                <b>{t.name}</b> <Code text={t.line} /> <span className={s.year}>{g.year}</span>
                {t.links?.map((l) => (
                  <span key={l.href + l.label}>
                    {" "}
                    <A l={l} />
                  </span>
                ))}
              </p>
            )),
          )}
        </div>
      </section>

      <footer className={s.footer}>
        <p className={s.links}>
          <Me />
        </p>
        <p>
          other versions:{" "}
          {other.map((o, i) => (
            <span key={o.href}>
              {i ? ", " : ""}
              <Link href={o.href} prefetch={false}>
                {o.label}
              </Link>
            </span>
          ))}
          .
        </p>
      </footer>
    </div>
  );
}

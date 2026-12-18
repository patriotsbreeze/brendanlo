import type { Metadata } from "next";
import Link from "next/link";
import {
  AWARDS,
  CONTACT,
  EDUCATION,
  LEADERSHIP,
  PUBLICATIONS,
  RESEARCH,
  RESUME_PROJECTS,
  SKILLS,
  type Entry,
} from "../_data/resume";
import s from "./resume.module.css";

/* The resume as a page. scripts/exp-resume-pdf.mjs prints this page to
 * public/exp/brendan-lo-resume.pdf, so the pdf and the page are the same
 * text. No GPA, no phone number, no street address. */

export const metadata: Metadata = {
  title: { absolute: "brendan lo, resume" },
  description: "brendan lo's resume: research, leadership, projects, publications.",
  alternates: { canonical: "/exp/resume" },
  // Nested metadata objects replace the layout's instead of merging, so both
  // are given in full; otherwise a shared link previews as /exp.
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://brendanlo.dev/exp/resume",
    title: "brendan lo, resume",
    description: "brendan lo's resume: research, leadership, projects, publications.",
    siteName: "brendan lo",
  },
  twitter: {
    card: "summary",
    title: "brendan lo, resume",
    description: "brendan lo's resume: research, leadership, projects, publications.",
    creator: "@patriotsbreeze",
  },
};

function Item({ e }: { e: Entry }) {
  return (
    <li className={s.item}>
      <div className={s.line}>
        <h3>
          {e.what}
          {e.where ? <span className={s.where}>, {e.where}</span> : null}
        </h3>
        <p className={s.when}>{e.when}</p>
      </div>
      {e.lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </li>
  );
}

export default function ResumePage() {
  return (
    <main className={s.page}>
      <header className={s.head}>
        <h1>Brendan Lo</h1>
        <ul className={s.contact}>
          <li>{CONTACT.place}</li>
          <li>
            <a href={`mailto:${CONTACT.email}`}>brendanlo [at] uchicago [dot] edu</a>
          </li>
          <li>
            <a href={`https://${CONTACT.github}`}>{CONTACT.github}</a>
          </li>
          <li>
            <a href={CONTACT.linkedin}>{CONTACT.linkedin.replace("https://www.", "").replace(/\/$/, "")}</a>
          </li>
          <li>
            <a href={`https://${CONTACT.site}/exp`}>{CONTACT.site}</a>
          </li>
        </ul>
        <ul className={s.tools}>
          <li>
            <Link href="/exp">back to the projects</Link>
          </li>
          <li>
            <a href="/exp/brendan-lo-resume.pdf">pdf</a>
          </li>
        </ul>
      </header>

      <section>
        <h2>Education</h2>
        <ul>
          <Item e={EDUCATION} />
        </ul>
      </section>

      <section>
        <h2>Research Experience</h2>
        <ul>
          {RESEARCH.map((e) => (
            <Item key={e.what} e={e} />
          ))}
        </ul>
      </section>

      <section>
        <h2>Engineering &amp; Leadership</h2>
        <ul>
          {LEADERSHIP.map((e) => (
            <Item key={e.what} e={e} />
          ))}
        </ul>
      </section>

      <section>
        <h2>Projects</h2>
        <ul>
          {RESUME_PROJECTS.map((e) => (
            <Item key={e.what} e={e} />
          ))}
        </ul>
      </section>

      <section>
        <h2>Publications &amp; Presentations</h2>
        <ol className={s.pubs}>
          {PUBLICATIONS.map((p) => (
            <li key={p.title}>
              {p.etAl ? (
                <>
                  {p.authors[0]}, et al., including <b>{p.authors[p.me]}</b>{" "}
                </>
              ) : (
                p.authors.map((a, i) => (
                  <span key={i}>
                    {i === p.me ? <b>{a}</b> : a}
                    {i < p.authors.length - 1 ? ", " : " "}
                  </span>
                ))
              )}
              {p.year ? `(${p.year}). ` : ""}
              {p.title} <i>{p.venue}</i>
              {p.note && !p.note.startsWith("doi:") ? `, ${p.note}` : ""}.
              {p.href ? (
                <>
                  {" "}
                  <a href={p.href}>{p.href.replace("https://", "")}</a>
                </>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>Technical Skills</h2>
        <dl className={s.skills}>
          {SKILLS.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>Awards &amp; Honors</h2>
        <ul className={s.awards}>
          {AWARDS.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}

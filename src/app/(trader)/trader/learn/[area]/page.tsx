import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TLink } from "../../_components/TLink";
import { LESSONS, lessonOf } from "../../_content/lessons";
import { focusDrill } from "../../_lib/drills";
import { AREAS, skillOf, type Area } from "../../_lib/skills";

type Props = { params: Promise<{ area: string }> };

const find = (area: string) => (area in AREAS ? lessonOf(area as Area) : null);

/** A description of at most 160 characters, cut at a word. */
function short(text: string): string {
  if (text.length <= 160) return text;
  const cut = text.slice(0, 159);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s.,;:(]+$/, "")}…`;
}

export function generateStaticParams() {
  return LESSONS.map((l) => ({ area: l.area }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = find((await params).area);
  return lesson
    ? {
        title: lesson.title,
        description: short(lesson.why),
        alternates: { canonical: `/trader/learn/${lesson.area}` },
      }
    : {};
}

export default async function LessonPage({ params }: Props) {
  const lesson = find((await params).area);
  if (!lesson) notFound();
  return (
    <article>
      <p className="kicker">
        <TLink href="/trader/learn">learn</TLink> / {AREAS[lesson.area].name}
      </p>
      <h1>{lesson.title}</h1>
      <p className="lede">{lesson.why}</p>

      <section className="section">
        <h2>tactics, in order of payoff</h2>
        <ol className="steps-list">
          {lesson.tactics.map((t) => (
            <li key={t.title}>
              <h3>{t.title}</h3>
              <p>{t.body}</p>
              {t.example && <p className="mono note">{t.example}</p>}
            </li>
          ))}
        </ol>
      </section>

      <section className="section">
        <h2>every kind of question</h2>
        {lesson.skills.map((s) => {
          const drill = focusDrill(s.skill);
          return (
            <div key={s.skill} id={s.skill} className="skillLesson">
              <h3>{skillOf(s.skill)?.name ?? s.skill}</h3>
              <p>
                <strong>the idea:</strong> {s.idea}
              </p>
              <ol>
                {s.method.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ol>
              {s.examples.map((e) => (
                <div key={e.q} className="callout">
                  <p>{e.q}</p>
                  <p className="note">
                    <strong>{e.a}</strong>. {e.how}
                  </p>
                </div>
              ))}
              {s.traps.length > 0 && (
                <p className="note">
                  <strong>traps:</strong> {s.traps.join(" · ")}
                </p>
              )}
              {drill && (
                <p>
                  <TLink href={`/trader/drills/${drill.id}`}>drill {skillOf(s.skill)?.name ?? s.skill} →</TLink>
                </p>
              )}
            </div>
          );
        })}
      </section>

      {lesson.benchmarks.length > 0 && (
        <section className="section">
          <h2>what good looks like</h2>
          <ul>
            {lesson.benchmarks.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
      )}

      {lesson.routine.length > 0 && (
        <section className="section">
          <h2>a routine</h2>
          <ol>
            {lesson.routine.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </section>
      )}

      {lesson.resources.length > 0 && (
        <section className="section">
          <h2>more</h2>
          <ul>
            {lesson.resources.map((r) => (
              <li key={r.url}>
                <a href={r.url} rel="noopener noreferrer">
                  {r.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

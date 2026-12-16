import { lessonOf } from "../_content/lessons";
import type { Area } from "../_lib/skills";
import { TLink } from "./TLink";

/* On a drill page: the three tactics that matter most for it, and a link to
 * the whole lesson. */
export function Lesson({ area, compact = false }: { area: Area; compact?: boolean }) {
  const lesson = lessonOf(area);
  if (!lesson) return null;
  const tactics = compact ? lesson.tactics.slice(0, 3) : lesson.tactics;
  return (
    <details className="more lessonBox" open={!compact}>
      <summary>how to be fast at {lesson.title.toLowerCase()}</summary>
      <ol className="steps-list">
        {tactics.map((t) => (
          <li key={t.title}>
            <h3>{t.title}</h3>
            <p>{t.body}</p>
            {t.example && <p className="mono note">{t.example}</p>}
          </li>
        ))}
      </ol>
      <p className="note">
        <TLink href={`/trader/learn/${area}`}>the whole lesson</TLink>: every kind of question, worked examples, traps
        and a routine.
      </p>
    </details>
  );
}

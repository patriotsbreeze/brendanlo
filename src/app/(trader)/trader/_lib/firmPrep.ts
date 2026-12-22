import { FIRMS, type FirmGuide } from "../_content/firms/index.ts";
import type { FirmPrep } from "./breakdown.ts";
import { ALL_DRILLS, drillsOfFirm, focusDrill, type DrillSpec } from "./drills.ts";
import { ENGINES } from "./engines/index.ts";
import { rng } from "./questions.ts";
import { SKILLS, skillsIn } from "./skills.ts";

/* What each firm's stats cover, worked out when the pages are built: the
 * firm's own simulators, every other drill its guide names (a plan that says
 * "focus-prob.cond until 11 of 12" sends you to that drill), and the skills
 * all of those test. A guide that names no drill by id but names focus drills
 * by their skill, in quotes, gets those. Server only: it reads the guides and
 * runs the engines. */

/** Every skill a drill asks, read off its questions for 40 seeds: a skill a
 * mixed test asks once in a while is missed by three or four. */
export function drillSkills(drill: DrillSpec): string[] {
  if (drill.engine === "market") return skillsIn("mm").map((s) => s.id);
  if (drill.firm === null && drill.options.skills?.length) return [...drill.options.skills];
  const seen = new Set<string>();
  for (let seed = 1; seed <= 40; seed++) {
    const r = rng(seed);
    for (let i = 0; i < drill.questions; i++) {
      try {
        seen.add(ENGINES[drill.engine].make(r, i, drill.options).skill);
      } catch {
        // An engine that throws here is caught by its own checks; skip it.
      }
    }
  }
  return SKILLS.filter((s) => seen.has(s.id)).map((s) => s.id);
}

/** Every string in a guide, for finding what it names. */
function textOf(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(textOf);
  if (v && typeof v === "object") return Object.values(v).flatMap(textOf);
  return [];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function prepOf(firm: FirmGuide): FirmPrep {
  const own = drillsOfFirm(firm.slug);
  const text = textOf(firm).join("\n");
  const named = ALL_DRILLS().filter(
    (d) => d.firm !== firm.slug && new RegExp(`(^|[^a-z0-9.-])${escape(d.id)}(?![a-z0-9-])`).test(text),
  );
  const prep =
    named.length > 0
      ? named
      : SKILLS.filter((s) => new RegExp(`['"‘“]${escape(s.name)}['"’”]`).test(text))
          .map((s) => focusDrill(s.id))
          .filter((d): d is DrillSpec => d !== null);
  const skills = new Set([...own, ...prep].flatMap(drillSkills));
  return {
    slug: firm.slug,
    name: firm.name,
    own: own.map((d) => d.id),
    prep: prep.map((d) => d.id),
    skills: SKILLS.filter((s) => skills.has(s.id)).map((s) => s.id),
  };
}

let cache: FirmPrep[] | null = null;

/** Every firm's, in the firms page's order. */
export function firmPreps(): FirmPrep[] {
  return (cache ??= FIRMS.map(prepOf));
}

export const firmPrepOf = (slug: string) => firmPreps().find((p) => p.slug === slug) ?? null;

import type { Area } from "../../_lib/skills.ts";

/* How to get very good at one kind of question: the learn tab's pages, and the
 * few tactics a drill page shows before you start. One file per area in this
 * folder, listed in index.ts. In our own words. */

export type Tactic = {
  title: string;
  /** A short paragraph. */
  body: string;
  /** A worked line, e.g. "47 × 53 = 50² − 3² = 2491". */
  example?: string;
};

export type SkillLesson = {
  /** A skill id from _lib/skills.ts in this area. */
  skill: string;
  /** The one idea that makes it fast. */
  idea: string;
  /** The method, step by step. */
  method: string[];
  examples: { q: string; a: string; how: string }[];
  traps: string[];
};

export type Lesson = {
  area: Area;
  title: string;
  /** What the firms' tests are looking for here, and where it shows up. */
  why: string;
  /** Ordered by payoff: the first three show on drill pages. */
  tactics: Tactic[];
  skills: SkillLesson[];
  /** Speeds and scores to aim for, e.g. "zetamath 2-minute score of 60+". */
  benchmarks: string[];
  /** A practice routine, day by day or week by week. */
  routine: string[];
  resources: { label: string; url: string }[];
};

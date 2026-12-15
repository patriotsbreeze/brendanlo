import type { Area } from "../../_lib/skills.ts";
import { arbLesson } from "./arb.ts";
import { cogLesson } from "./cog.ts";
import { estLesson } from "./est.ts";
import { mathLesson } from "./math.ts";
import { mmLesson } from "./mm.ts";
import { probLesson } from "./prob.ts";
import { rankLesson } from "./rank.ts";
import { seqLesson } from "./seq.ts";
import type { Lesson } from "./types.ts";

/* Every area's lesson, in the order the learn tab lists them. */
export const LESSONS: readonly Lesson[] = [
  mathLesson,
  seqLesson,
  probLesson,
  estLesson,
  arbLesson,
  rankLesson,
  mmLesson,
  cogLesson,
];

export const lessonOf = (area: Area) => LESSONS.find((l) => l.area === area) ?? null;
export type { Lesson } from "./types.ts";

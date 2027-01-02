import { useMemo } from "react";
import type { BedId } from "../_tensors/beds.ts";
import { lab, useLab, type LabState } from "./store.ts";
import { kindOf, picksOf, type Picks } from "./views.ts";

/** What this bed shows, and the same object until that changes: a bed is
 * rebuilt for its own controls, not for another bed's. Fields the shown
 * tensor never reads keep their first values. */
export function usePicks(bed: BedId): Picks {
  const kind = (s: LabState) => kindOf(bed, s);
  const first = picksOf(lab.initial());
  const preview = useLab((s) => (bed === "healthar" ? s.preview : first.preview));
  const swag = useLab((s) => (bed === "healthar" ? s.swag : first.swag));
  const step = useLab((s) => (kind(s) === "healthar" ? s.health.step : first.step));
  const offline = useLab((s) => (kind(s) === "healthar" ? s.health.offline : first.offline));
  const rule = useLab((s) => (kind(s) === "sidewalk" ? s.sidewalk.rule : first.rule));
  const log2k = useLab((s) => (bed === "rlvr" ? s.rlvr.log2k : first.log2k));
  const grader = useLab((s) => (bed === "rlvr" ? s.rlvr.grader : first.grader));
  const food = useLab((s) => (kind(s) === "meal" ? s.meal.food : first.food));
  return useMemo(
    () => ({ preview, swag, step, offline, rule, log2k, grader, food }),
    [preview, swag, step, offline, rule, log2k, grader, food],
  );
}

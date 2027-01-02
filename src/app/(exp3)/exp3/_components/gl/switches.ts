import { shared } from "./paint";
import { damp } from "../../../../_worlds/kit/motion";

/* The shops' lights. Each is off until you get near, then comes on the way
 * old tubes do: twice too early, then for good. They stay on behind you. */

export function switches(reduced: boolean) {
  const lit = shared.uLit.value as Float32Array;
  lit.fill(0);
  lit[0] = lit[1] = 1;
  const on = new Map<number, number>();
  const flick = (t: number) => (t > 0.62 ? 1 : t > 0.5 ? 0.25 : t > 0.34 ? 0.85 : t > 0.2 ? 0.05 : t > 0.08 ? 0.6 : 0);
  return {
    turn(lamp: number) {
      if (on.has(lamp)) return false;
      on.set(lamp, reduced ? 1 : 0);
      if (reduced) lit[lamp] = 1;
      return true;
    },
    step(dt: number) {
      let live = false;
      for (const [i, t] of on) {
        if (t >= 1.1) continue;
        const n = t + dt * 1.15;
        on.set(i, n);
        lit[i] = n >= 1.1 ? 1 : damp(lit[i], flick(n), 26, dt);
        live = true;
      }
      return live;
    },
  };
}

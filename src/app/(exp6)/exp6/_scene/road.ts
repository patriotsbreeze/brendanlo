import { clamp, lerp, smooth, span } from "../../../_worlds/kit/motion";
import type { Shape } from "./frames";
import type { Part } from "./palette";
import type { StopId } from "./types";

/* The page's scroll, as a road with stops. At a stop the ribbon keeps its
 * shape and creeps a little, so a scroll always moves something. Between two
 * stops it is pulled through to the next stretch while it changes shape. */

export type Stop = {
  id: StopId;
  part: Part;
  shape: Shape;
  /** a shape to pass through on the way here */
  way?: Shape;
  /** the place on the ribbon that stands at the anchor */
  u: number;
  creep: number;
  /** screens of scroll spent here, and on the way to the next */
  hold: number;
  go: number;
};

export type Where = {
  travel: number;
  a: Shape;
  b: Shape;
  k: number;
  /** the nearest stop */
  i: number;
  /** 0 at a stop, up to 1 half way to another */
  away: number;
  /** the wipe of the backdrop from one part to the next, 0..1 */
  from: Part;
  to: Part;
  wipe: number;
};

export function makeRoad(stops: Stop[]) {
  const starts: number[] = [];
  let y = 0;
  for (const s of stops) {
    starts.push(y);
    y += s.hold + s.go;
  }
  const last = stops.length - 1;
  const parts = [...new Set(stops.map((s) => s.part))];
  const length = starts[last] + stops[last].hold;

  function at(y: number): Where {
    const t = clamp(y, 0, length);
    let i = last;
    while (i > 0 && starts[i] > t) i--;
    const s = stops[i];
    const into = t - starts[i];
    if (into <= s.hold || i === last) {
      const c = i === 0 ? smooth(into / s.hold) * s.creep : lerp(-s.creep, s.creep, into / s.hold);
      return { travel: s.u + c, a: s.shape, b: s.shape, k: 0, i, away: 0, from: s.part, to: s.part, wipe: 0 };
    }
    const n = stops[i + 1];
    const g = (into - s.hold) / s.go;
    const e = lerp(g, smooth(g), 0.75);
    const way = n.way;
    return {
      travel: lerp(s.u + s.creep, n.u - n.creep, e),
      a: way && g >= 0.5 ? way : s.shape,
      b: way && g < 0.5 ? way : n.shape,
      k: way ? smooth(g < 0.5 ? g * 2 : g * 2 - 1) : smooth(g),
      i: g < 0.5 ? i : i + 1,
      away: 1 - Math.abs(g - 0.5) * 2,
      from: s.part,
      to: n.part,
      wipe: s.part === n.part ? 0 : span(g, 0.18, 0.82),
    };
  }

  return {
    stops,
    length,
    at,
    /** Where to scroll to see a stop at its best. The last one has the foot of
     * the page coming up under it. */
    rest: (i: number) => (i === 0 ? 0 : i === last ? length - 0.05 : starts[i] + stops[i].hold / 2),
    /** The same place counted in stops: 2.5 is half way from the third to the fourth. */
    along(y: number) {
      let i = last;
      while (i > 0 && starts[i] > y) i--;
      return i + span(y, starts[i] + stops[i].hold, starts[i] + stops[i].hold + stops[i].go);
    },
    /** And counted in stretches: the smaller things are one, the takes another. */
    stretch(along: number) {
      const i = Math.min(last, Math.floor(along));
      const of = (k: number) => {
        const j = Math.min(last, k);
        const n = parts.indexOf(stops[j].part);
        const mine = stops.filter((s) => s.part === stops[j].part);
        return n + (mine.length > 1 ? mine.indexOf(stops[j]) / (mine.length - 1) - 0.5 : 0) * 0.7;
      };
      return lerp(of(i), of(i + 1), along - i);
    },
    index: (id: StopId) => stops.findIndex((s) => s.id === id),
    /** How much ribbon goes by for a screen of scroll here. */
    pull(y: number) {
      const h = 0.02;
      return (at(y + h).travel - at(y - h).travel) / (h * 2);
    },
  };
}
export type Road = ReturnType<typeof makeRoad>;

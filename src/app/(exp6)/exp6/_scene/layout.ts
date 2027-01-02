import { STORY_IDS, type StoryId } from "../../../_worlds/ids";
import { DYES, type Part } from "./palette";
import { blob, tight } from "./art";
import type { Stop } from "./road";
import type { Shapes } from "./shapes";
import { row, V, words, breakLines, type Ctx, type Play, type Spec, type Stretch, type Tools } from "./spec";
import type { Data, StopId } from "./types";
import { W } from "./shapes";
import * as vizweight from "./pieces/vizweight";
import * as sidewalk from "./pieces/sidewalk";
import * as healthar from "./pieces/healthar";
import * as pickle from "./pieces/pickle";
import * as resource from "./pieces/resource";
import * as proteus from "./pieces/proteus";
import * as trading from "./pieces/trading";

/* What is printed where, from one end of the ribbon to the other. */

export const PIECES: Record<StoryId, { stretch(c: Ctx): Stretch; make(t: Tools): Play }> = {
  vizweight,
  sidewalk,
  healthar,
  "pickle-ai": pickle,
  resource,
  proteus,
  trading,
};

export type Placed = Spec & { u: number; stop: StopId; part: Part };

/** One of the smaller things, as a stamp. */
const SW = 4.1;
const SH = 2.9;
const INKS = ["#e0479b", "#2456d6", "#1c5a41", "#b3202c", "#4a3fb5"];
function stamp(s: Data["smaller"][number], i: number, family: string): Spec {
  const paper = "#fff4e2";
  return {
    s: -SW / 2,
    w: SW,
    v: [-SH / W, SH / W],
    look: { bites: SW / 13, sheen: 0.45 },
    link: `smaller-${i}`,
    draw: {
      px: [900, Math.round((900 * SH) / SW)],
      pics: s.pic ? [s.pic] : [],
      fn(g, w, h, [pic]) {
        const m = 46;
        const low = 142;
        const ink = INKS[i % INKS.length];
        g.fillStyle = paper;
        g.fillRect(0, 0, w, h);
        g.fillStyle = ink;
        g.fillRect(m, m, w - m * 2, h - m * 2);
        g.save();
        g.beginPath();
        g.rect(m, m, w - m * 2, h - m * 2 - low);
        g.clip();
        if (pic) {
          // whole across, its top showing
          const [bw, bh] = [w - m * 2, h - m * 2 - low];
          const k = Math.max(bw / pic.width, bh / pic.height);
          const tall = pic.height * k;
          g.fillStyle = "#ffffff";
          g.fillRect(m, m, bw, bh);
          g.drawImage(pic, m + (bw - pic.width * k) / 2, m + (tall > bh * 1.4 ? 0 : (bh - tall) * 0.2), pic.width * k, tall);
        } else {
          // no picture of it: the pages a club makes, stacked
          ["#ffd84d", "#8ccdf5", "#ff9482"].forEach((c, k) => {
            const [x, y] = [150 + k * 150, 96 + k * 74];
            blob(g, x + 14, y + 16, 380, 300, 12, "rgb(80 10 50 / 0.35)");
            blob(g, x, y, 380, 300, 12, paper);
            blob(g, x + 14, y + 50, 352, 236, 4, c);
            for (let q = 0; q < 3; q++) blob(g, x + 18 + q * 26, y + 17, 16, 16, 8, ink);
            blob(g, x + 34, y + 76, 190, 26, 4, paper);
            blob(g, x + 34, y + 116, 130, 26, 4, paper);
          });
        }
        g.restore();
        g.fillStyle = paper;
        const room = w - m * 2 - 60;
        const fit = Math.min(112, (112 * room) / tight(g, s.name, 0, 0, 112, family, { draw: false }));
        tight(g, s.name, m + 28, h - m - low / 2 + fit * 0.3, fit, family);
      },
    },
  };
}

export function layout(o: { data: Data; shapes: Shapes; family: string; narrow: boolean; vw: number; name: Spec[] }) {
  const { data, shapes, family, narrow, vw } = o;
  const stops: Stop[] = [];
  const prints: Placed[] = [];
  const cuts: number[] = [];
  const parts: Part[] = [];
  let u = 0; // where the last stretch ended

  const put = (id: StopId, part: Part, st: Stretch, shape: Stop["shape"], pace: { hold: number; go: number; creep: number }) => {
    const at = u - st.a;
    if (parts.at(-1) !== part) {
      if (parts.length) cuts.push(u);
      parts.push(part);
    }
    st.specs.forEach((s) => prints.push({ ...s, u: at + s.s, stop: id, part }));
    stops.push({ id, part, shape, u: at, ...pace });
    u = at + st.b;
  };

  const half = vw / 2;
  put("start", "start", { a: -half - 2.4, b: half + 5, specs: o.name }, shapes.start, { hold: 0.35, go: 1.1, creep: 1.4 });
  const start = stops[0].u - half - 2.4;

  for (const id of STORY_IDS) {
    const story = data.stories.find((s) => s.id === id)!;
    const c: Ctx = { narrow, vw, family, dye: DYES[id], story, gap: id === "vizweight" || id === "sidewalk" ? shapes.gaps[id] : 0 };
    put(id, id, PIECES[id].stretch(c), shapes[id], { hold: 0.6, go: 1.15, creep: narrow ? 1.1 : 0.9 });
  }

  // the smaller things: a run of stamps
  data.smaller.forEach((s, i) => {
    const last = i === data.smaller.length - 1;
    const specs: Spec[] = [stamp(s, i, family)];
    if (i === 0) specs.push(words({ family }, ["Smaller things"], -SW / 2 - 0.8, 2.9, DYES.smaller.print, { side: "right" }));
    const near = SW / 2 + 0.22;
    put(`smaller-${i}`, "smaller", { a: i === 0 ? -20 : -near, b: last ? 7 : near, specs }, shapes.smaller, { hold: 0.3, go: last ? 1.1 : 0.4, creep: 0.4 });
  });

  // the takes: folded so that each front run is a line
  data.takes.forEach((t, i) => {
    const dye = DYES.takes;
    const specs: Spec[] = [];
    let a = 0;
    let b = 0;
    if (narrow) {
      // two long lines, that go by like the news
      const size = 1.5;
      let wide = 9;
      while (breakLines({ family }, t, wide, size).length > 2) wide += 0.5;
      const lines = breakLines({ family }, t, wide, size);
      const s = words({ family }, lines, 0, size, dye.print, { side: "left", lead: 0.7 });
      s.s = -1.9;
      specs.push(s);
      a = -5;
      b = s.w + 1.5;
    } else {
      // as many runs as it needs, two lines of type on each
      const run = 13.2;
      const size = 1.68;
      const all = breakLines({ family }, t, run, size);
      const runs: string[][] = [];
      for (let k = 0; k < all.length; k += 2) runs.push(all.slice(k, k + 2));
      const mid = runs.length > 2 ? 1 : 0;
      runs.forEach((lines, k) => specs.push(words({ family }, lines, (k - mid) * shapes.gaps.takes - run / 2, size, dye.print, { side: "left", lead: 0.74 })));
      a = -mid * shapes.gaps.takes - 11;
      b = (runs.length - 1 - mid) * shapes.gaps.takes + 11;
    }
    put(`take-${i}`, "takes", { a, b, specs }, shapes.takes, { hold: narrow ? Math.max(0.9, b / 16) : 0.6, go: 1, creep: narrow ? Math.max(1, (b - 6) / 2) : 0.5 });
    if (narrow) stops.at(-1)!.u += (b - 6) / 2;
  });

  // where to write, on the end that hangs free
  const bits = data.mail.split(" ");
  const said = narrow ? [bits.slice(0, 2).join(" "), bits[2], bits.slice(3).join(" ")] : [bits.slice(0, 2).join(" "), bits.slice(2).join(" ")];
  const mail = words({ family }, said, narrow ? -0.1 : -0.8, narrow ? 0.8 : 1.5, DYES.end.print, { lead: 0.8 });
  put("end", "end", { a: -22, b: narrow ? 4.6 : 6.6, specs: [{ ...mail, link: "end" }] }, shapes.end, { hold: 0.8, go: 0, creep: 0.3 });

  return { stops, prints, cuts, parts, ends: [start, u] as [number, number] };
}
export { row, V };

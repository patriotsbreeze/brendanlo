import type { StopId } from "../_lib/look";
import { monotone } from "./curve";

/* Scroll is the clock. The page is measured where its words are: while a
 * stop's words are up its machine plays its part, and the drum is hit in the
 * gap after they have gone. */

export type Stop = { id: StopId; enter: number; play: [number, number]; best: number; drum: number; beats?: number[] };

export function clockwork(root: HTMLElement, stops: Stop[], narrow: boolean) {
  const vh = window.innerHeight;
  const xs: number[] = [];
  const ts: number[] = [];
  const at: Record<string, number> = {};
  const max = document.documentElement.scrollHeight - vh;
  const put = (x: number, t: number) => {
    if (xs.length && x <= xs[xs.length - 1] + 1) x = xs[xs.length - 1] + 1;
    if (ts.length && t <= ts[ts.length - 1]) t = ts[ts.length - 1] + 0.001;
    xs.push(x);
    ts.push(t);
  };
  const boxes = stops.map((s) => {
    const sec = root.querySelector<HTMLElement>(`[data-stop="${s.id}"]`)!;
    const words = sec.querySelector<HTMLElement>("[data-words]")!;
    const r = sec.getBoundingClientRect();
    const top = r.top + window.scrollY;
    const pad = parseFloat(getComputedStyle(sec).paddingTop) || 0;
    const h = words.offsetHeight;
    words.style.setProperty("--tall", `${h}px`);
    const sticky = getComputedStyle(words).position === "sticky";
    const rest = sticky ? parseFloat(getComputedStyle(words).top) || 0 : narrow ? vh * 0.54 : vh * 0.18;
    const end = r.bottom + window.scrollY - (parseFloat(getComputedStyle(sec).paddingBottom) || 0);
    const arrive = top + pad - rest;
    // the last line is still readable when the marble goes
    const leave = sticky ? end - h - rest : top + pad + h - vh * (narrow ? 0.8 : 0.72);
    if (s.id === "takes") {
      // these stay put and change places: the same share of the way for each
      const n = s.beats!.length;
      return { arrive, leave, h, rest, items: s.beats!.map((_, k) => arrive + ((leave - arrive) * (k + 0.35)) / n) };
    }
    // a long list: each thing is up when its middle crosses the reading line
    const line = narrow ? vh * 0.72 : vh * 0.42;
    const items = [...sec.querySelectorAll<HTMLElement>("[data-item]")].map((e) => {
      const q = e.getBoundingClientRect();
      return q.top + window.scrollY + Math.min(q.height / 2, vh * 0.22) - line;
    });
    return { arrive, leave: Math.max(leave, arrive + vh * 0.35), h, rest, items };
  });
  stops.forEach((s, i) => {
    const b = boxes[i];
    const next = boxes[i + 1];
    if (i === 0) {
      put(0, s.play[0]);
      put(vh * (narrow ? 0.5 : 0.95), s.play[1]);
    } else {
      put(b.arrive, s.enter + s.play[0]);
      if (s.beats) b.items.forEach((x, n) => x > b.arrive && x < b.leave && s.beats![n] !== undefined && put(x, s.enter + s.beats![n]));
      if (next) put(b.leave, s.enter + s.play[1]);
      else put(Math.max(max, b.arrive + 2), s.enter + s.play[1]);
    }
    at[s.id] = i ? Math.min(max, b.arrive + (b.leave - b.arrive) * (s.beats ? 0.005 : narrow ? 0.02 : 0.35)) : 0;
    if (next) {
      const gone = i ? b.leave + b.rest + b.h : vh * (narrow ? 0.55 : 1);
      const come = next.arrive - (vh - next.rest);
      // early, so the color is past the words' place before the next ones rise
      const x = gone + (come - gone) * 0.15;
      put(Math.min(Math.max(x, xs[xs.length - 1] + vh * 0.2), next.arrive - vh * 0.5), s.drum);
    }
  });
  return { time: monotone(xs, ts), scroll: monotone(ts, xs), at, max };
}
export type Clockwork = ReturnType<typeof clockwork>;

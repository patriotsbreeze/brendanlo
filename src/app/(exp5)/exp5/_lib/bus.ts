import type { StopId } from "./look";

/* What the scene tells the page (where the marble is, what the machines
 * show) and the pictures the page gives the scene. One page, one bus. */

export type Said = Record<string, string | number | boolean>;
export type News = { at: StopId; rolling: boolean; said: Partial<Record<StopId, Said>> };

const first: News = { at: "top", rolling: false, said: {} };
let news = first;
const ears = new Set<() => void>();

export const bus = {
  shots: {} as Record<string, string[]>,
  takes: [] as string[],
  get: () => news,
  server: () => first,
  hear(f: () => void) {
    ears.add(f);
    return () => void ears.delete(f);
  },
  set(next: Partial<News>) {
    news = { ...news, ...next };
    ears.forEach((f) => f());
  },
  say(id: StopId, what: Said) {
    const was = news.said[id] ?? {};
    if (Object.keys(what).every((k) => was[k] === what[k])) return;
    bus.set({ said: { ...news.said, [id]: { ...was, ...what } } });
  },
};

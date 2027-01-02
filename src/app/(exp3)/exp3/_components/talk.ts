import type { StoryId } from "../../../_worlds/ids";

/* What the page and the scene say to each other. */

export type StopId = "start" | StoryId | "posters" | "takes" | "end";

/** What a shop tells its sign: a line to read out, and how far it has got. */
export type Said = { text?: string; step?: string; n?: number };

/** Everything the scene needs from content.ts: addresses and words. */
export type Pack = {
  shots: Partial<Record<StopId, string[]>>;
  posters: { name: string; pic: string | null }[];
  takes: string[];
  /** The name on the subway sign, and the lines on it. */
  name: string;
  versions: { href: string; short: string }[];
};

/** What the scene tells the page. */
export type Talk = {
  say(id: StopId, said: Said): void;
  /** You have come to this stop. */
  here(id: StopId): void;
  /** The phone is held up, with this screen on it (-1: the live one). */
  phone(up: boolean, shot: number): void;
  /** Leave for another page. */
  go(href: string): void;
};

/** What the page can ask of the scene. */
export type Street = {
  dispose(): void;
  /** Press one of a shop's buttons. */
  act(stop: StopId, what: string, arg?: number): void;
  /** Hold the phone up with this screen on it, or -1 for what the shop is showing. */
  show(stop: StopId, shot: number): void;
  /** Put the phone down and step back. */
  down(): void;
  sound(on: boolean): void;
};

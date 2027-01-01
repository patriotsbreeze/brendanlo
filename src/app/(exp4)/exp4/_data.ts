import { ALSO, SMALLER, STORIES, TAKES } from "../../_worlds/content";

/* The channels, in order, and what the scene and the remote need to know of
 * each: no more than that goes to the browser as data. */

export type Channel = { ch: number; id: string; name: string; line: string; color: string; ink: string };

export const CHANNELS: Channel[] = [
  ...STORIES.map((s, i) => ({ ch: i + 1, id: s.id as string, name: s.name, line: s.line, color: s.color, ink: s.ink })),
  { ch: 8, id: "smaller", name: "Smaller things", line: `${SMALLER[0].name}, ${SMALLER[1].name}, ${SMALLER[2].name} and more.`, color: "#1b7370", ink: "#fbf1da" },
  { ch: 9, id: "takes", name: "Takes", line: "What I think, one page at a time.", color: "#0f3a37", ink: "#ffd36a" },
];

const KEY: Record<string, string> = { vizweight: "vizweight", healthar: "healthar", "pickle-ai": "pickle", resource: "resource" };

/** Pictures the shows draw with, small ones. */
export const PICS: Record<string, string> = Object.fromEntries([
  ...STORIES.flatMap((s) => (KEY[s.id] ? s.shots.map((x, i) => [`${KEY[s.id]}${i}`, x.small.src]) : [])),
  ...SMALLER.flatMap((s, i) => (s.pic ? [[`small${i}`, s.pic.src]] : [])),
]);
export const SMALL_NAMES = SMALLER.map((s) => s.name);
export { ALSO, SMALLER, STORIES, TAKES };

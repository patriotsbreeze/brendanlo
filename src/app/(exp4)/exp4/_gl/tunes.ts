import type { makeSound } from "../../../_worlds/kit/sound";

/* A few notes for each channel, played on whatever the kit's knock sounds
 * like: enough to tell them apart with your eyes shut. */

type Sound = ReturnType<typeof makeSound>;
const N = (n: number) => 220 * 2 ** (n / 12);
const JINGLE: Record<number, [number, number][]> = {
  1: [[12, 0], [16, 0.12], [19, 0.24], [24, 0.4]],
  2: [[7, 0], [7, 0.1], [14, 0.24], [12, 0.4]],
  3: [[0, 0], [0, 0.545], [0, 1.09]],
  4: [[19, 0], [12, 0.16], [19, 0.32], [24, 0.46]],
  5: [[12, 0], [9, 0.12], [16, 0.24], [21, 0.36]],
  6: [[3, 0], [10, 0.24], [14, 0.5]],
  7: [[12, 0], [12, 0.1], [17, 0.2], [21, 0.3], [24, 0.42]],
  8: [[14, 0], [18, 0.12], [21, 0.24]],
  9: [[5, 0], [0, 0.35]],
};

export function tune(s: Sound, ch: number, vel = 0.5) {
  if (!s.on) return;
  for (const [n, at] of JINGLE[ch] ?? []) setTimeout(() => s.knock(N(n), vel, 0.35), at * 1000);
}
/** Static, then the channel comes through it. */
export function tuneIn(s: Sound, ch: number) {
  if (!s.on) return;
  s.puff(2400, 0.3, 0.12, 0.6);
  setTimeout(() => tune(s, ch, 0.28), 90);
}

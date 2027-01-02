import { makeSound } from "../../../_worlds/kit/sound";

/** What cloth sounds like, once the visitor turns sound on. */
export function makePress() {
  const s = makeSound();
  return {
    sound: (on: boolean) => s.set(on),
    brush: (v: number) => s.puff(900, 0.25 * v, 0.16, 0.4),
    peel: () => {
      s.puff(2400, 0.22, 0.22, 0.5);
      s.puff(700, 0.2, 0.3, 0.4);
    },
    tear: () => {
      for (let i = 0; i < 7; i++) setTimeout(() => s.puff(3200 + i * 180, 0.4, 0.02, 1.4), i * 26);
    },
    beat: () => s.knock(82, 1, 0.16),
    tick: (hz = 900) => s.knock(hz, 0.35, 0.04),
    dispose: () => s.dispose(),
  };
}
export type Press = ReturnType<typeof makePress>;

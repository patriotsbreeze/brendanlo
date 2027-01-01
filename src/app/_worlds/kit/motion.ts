/* Numbers that move. Everything takes seconds, so a slow frame moves further
 * instead of slower. */

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Where x sits between a and b, held to 0..1. */
export const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
/** Ease in and out, 0..1. */
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Move toward a target; rate is how many times a second it closes most of the gap. */
export const damp = (x: number, to: number, rate: number, dt: number) => lerp(x, to, 1 - Math.exp(-rate * dt));
export const dampAngle = (x: number, to: number, rate: number, dt: number) => {
  const d = ((((to - x) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return x + d * (1 - Math.exp(-rate * dt));
};

/** A spring on one number. freq in Hz; damping 1 settles without passing the
 * target, lower bounces. step() says whether it is still moving. */
export class Spring {
  x: number;
  v = 0;
  to: number;
  constructor(
    x = 0,
    readonly freq = 3,
    readonly damping = 1,
  ) {
    this.x = x;
    this.to = x;
  }
  set(x: number) {
    this.x = this.to = x;
    this.v = 0;
  }
  step(dt: number): boolean {
    const w = this.freq * Math.PI * 2;
    // semi-implicit, in steps small enough that a stiff spring can't blow up
    const n = Math.max(1, Math.ceil((dt * w) / 0.5));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (w * w * (this.to - this.x) - 2 * this.damping * w * this.v) * h;
      this.x += this.v * h;
    }
    if (Math.abs(this.to - this.x) < 1e-4 && Math.abs(this.v) < 1e-3) {
      this.set(this.to);
      return false;
    }
    return true;
  }
}

/** The same scatter every time: a page must look the same on each visit. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

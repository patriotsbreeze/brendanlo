import { CatmullRomCurve3, Curve, Quaternion, Vector3 } from "three";
import { R } from "./marble";

/* Where the marble is at every moment. Each machine adds its stretch: rolls
 * down a line (gravity along the slope, less a little for rubbing), flights,
 * rests, and moves a machine makes for it. The whole run is then baked to a
 * table, so scrolling back plays the very same thing the other way. */

export const G = 22;
const RATE = 90;

export type Knock = { t: number; name: string; vel: number; at: Vector3 };
type Leg = { t0: number; dur: number; f: (t: number, out: Vector3) => void; spin: number };

export const line = (...p: [number, number, number][]) => new CatmullRomCurve3(p.map((q) => new Vector3(...q)), false, "centripetal");

/** A throw from a to b that rises h over the higher of the two. */
export function thrown(a: Vector3, b: Vector3, h: number) {
  const top = Math.max(a.y, b.y) + h;
  const up = Math.sqrt(2 * G * Math.max(0, top - a.y));
  const dur = up / G + Math.sqrt((2 * Math.max(0, top - b.y)) / G);
  return {
    dur,
    at: (t: number, o: Vector3) => o.set(a.x + ((b.x - a.x) * t) / dur, a.y + up * t - (G * t * t) / 2, a.z + ((b.z - a.z) * t) / dur),
  };
}

export class Path {
  t = 0;
  /** Everything a machine gives is measured from here. */
  readonly origin = new Vector3();
  readonly end = new Vector3();
  private speed = 0;
  private legs: Leg[] = [];
  readonly knocks: Knock[] = [];

  private add(dur: number, f: Leg["f"], spin: number) {
    const o = this.origin.clone();
    this.legs.push({
      t0: this.t,
      dur,
      f: (t, out) => {
        f(t, out);
        out.add(o);
      },
      spin,
    });
    this.t += dur;
    f(dur, this.end);
    this.end.add(o);
  }
  private from() {
    return this.end.clone().sub(this.origin);
  }
  /** Something is touched now: a sound, and whatever the machine does. */
  knock(name: string, vel = 1, t = this.t) {
    this.knocks.push({ t, name, vel, at: this.end.clone() });
    return t;
  }
  /** When it first gets past x, between t and now. Its own floor's x. */
  passes(x: number, t: number) {
    const p = new Vector3();
    for (const leg of this.legs)
      for (let u = 0; u < leg.dur; u += 1 / RATE) {
        if (leg.t0 + u < t) continue;
        leg.f(u, p);
        if (p.x - this.origin.x >= x) return leg.t0 + u;
      }
    return this.t;
  }
  start(x: number, y: number, z: number) {
    this.end.set(x, y, z).add(this.origin);
  }
  rest(dur: number) {
    const p = this.from();
    this.speed = 0;
    this.add(dur, (_, o) => void o.copy(p), 0);
    return this.t;
  }
  /** Thrown to a point, to rise h over the higher end on the way. */
  hop(x: number, y: number, z: number, h: number) {
    const a = this.from();
    const f = thrown(a, new Vector3(x, y, z), h);
    this.add(f.dur, (t, o) => void f.at(t, o), 0.45);
    this.speed = Math.hypot(x - a.x, z - a.z) / f.dur;
    return f.dur;
  }
  /** Roll along a line of the marble's middle. */
  roll(c: Curve<Vector3>, o: { v?: number; drag?: number; min?: number; max?: number } = {}) {
    const L = c.getLength();
    const s: number[] = [0];
    let v = o.v ?? Math.max(this.speed * 0.7, 0.6);
    let x = 0;
    const h = 1 / RATE;
    const tan = new Vector3();
    while (x < L && s.length < RATE * 30) {
      c.getTangentAt(Math.min(1, x / L), tan);
      v += (-tan.y * G * (5 / 7) - (o.drag ?? 0.35) * v) * h;
      v = Math.min(o.max ?? 12, Math.max(o.min ?? 0.8, v));
      x += v * h;
      s.push(Math.min(x, L));
    }
    const dur = (s.length - 1) * h;
    this.add(
      dur,
      (t, out) => {
        const f = Math.min(t / h, s.length - 1);
        const i = Math.min(Math.floor(f), s.length - 2);
        c.getPointAt(Math.min(1, (s[i] + (s[i + 1] - s[i]) * (f - i)) / L), out);
      },
      1,
    );
    this.speed = v;
    return dur;
  }
  /** Carried by a machine part. u runs 0..1. */
  carry(dur: number, f: (u: number, out: Vector3) => void, spin = 0) {
    this.speed = 0;
    this.add(dur, (t, o) => f(dur ? Math.min(1, t / dur) : 1, o), spin);
    return this.t;
  }

  bake() {
    const n = Math.ceil(this.t * RATE) + 2;
    const P = new Float32Array(n * 3);
    const Q = new Float32Array(n * 4);
    const p = new Vector3();
    const was = new Vector3();
    const d = new Vector3();
    const up = new Vector3(0, 1, 0);
    const q = new Quaternion().setFromAxisAngle(new Vector3(0.3, 0.2, 1).normalize(), 0.7);
    const turn = new Quaternion();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const t = Math.min(this.t, i / RATE);
      while (k < this.legs.length - 1 && t >= this.legs[k].t0 + this.legs[k].dur) k++;
      const leg = this.legs[k];
      leg.f(Math.max(0, t - leg.t0), p);
      if (i) {
        d.subVectors(p, was);
        const far = d.length();
        if (far > 1e-6 && leg.spin) {
          const axis = d.clone().cross(up).negate();
          if (axis.lengthSq() < 1e-12) axis.set(1, 0, 0);
          turn.setFromAxisAngle(axis.normalize(), (far / R) * leg.spin);
          q.premultiply(turn).normalize();
        }
      }
      was.copy(p);
      p.toArray(P, i * 3);
      q.toArray(Q, i * 4);
    }
    const a = new Quaternion();
    return {
      length: this.t,
      at(t: number, pos: Vector3, rot?: Quaternion) {
        const f = Math.min(n - 1.001, Math.max(0, t * RATE));
        const i = Math.floor(f);
        const u = f - i;
        pos.set(
          P[i * 3] + (P[i * 3 + 3] - P[i * 3]) * u,
          P[i * 3 + 1] + (P[i * 3 + 4] - P[i * 3 + 1]) * u,
          P[i * 3 + 2] + (P[i * 3 + 5] - P[i * 3 + 2]) * u,
        );
        if (rot) rot.fromArray(Q, i * 4).slerp(a.fromArray(Q, i * 4 + 4), u);
      },
    };
  }
}
export type Baked = ReturnType<Path["bake"]>;

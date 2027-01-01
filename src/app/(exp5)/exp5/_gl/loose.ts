import { Quaternion, Vector3 } from "three";
import { nudge, type Bench } from "./bench";
import { MARBLES, R } from "./marble";

/* Marbles somebody dropped. Real ones: they fall, bounce, knock each other
 * and run down the same rails, whose edges are rows of rounded sticks here. */

type Ball = { p: Vector3; v: Vector3; q: Quaternion; age: number; size: number; still: number };
const G = 22;
const d = new Vector3();
const ab = new Vector3();
const c = new Vector3();
const n = new Vector3();
const axis = new Vector3();
const turn = new Quaternion();

export class Loose {
  readonly balls: Ball[] = [];
  held: Ball | null = null;
  constructor(readonly knock: (hz: number, v: number) => void) {}
  drop(at: Vector3, v?: Vector3) {
    if (this.balls.length >= MARBLES - 1) this.balls.shift();
    const b: Ball = { p: at.clone(), v: v?.clone() ?? new Vector3(), q: new Quaternion().random(), age: 0, size: 0.2, still: 0 };
    this.balls.push(b);
    return b;
  }
  clear() {
    this.balls.length = 0;
  }
  /** The runner knocks them about too. */
  step(dt: number, bench: Bench | null, runner: Vector3 | null): boolean {
    if (!this.balls.length) return false;
    const N = 4;
    const h = dt / N;
    for (let k = 0; k < N; k++) {
      for (const b of this.balls) {
        if (b === this.held) continue;
        b.v.y -= G * h;
        b.p.addScaledVector(b.v, h);
        if (b.p.y < R) {
          b.p.y = R;
          if (b.v.y < -1.2) this.knock(190, -b.v.y / 14);
          b.v.y = b.v.y < -0.9 ? -b.v.y * 0.5 : 0;
          const f = Math.exp(-0.55 * h);
          b.v.x *= f;
          b.v.z *= f;
        }
        if (bench)
          for (const s of bench.sticks) {
            if (s.part && s.part.pop.position.y < -0.2) continue;
            ab.subVectors(s.b, s.a);
            const L = ab.lengthSq();
            const u = L ? Math.min(1, Math.max(0, d.subVectors(b.p, s.a).dot(ab) / L)) : 0;
            this.touch(b, c.copy(s.a).addScaledVector(ab, u), s.r, 0.42, s.part);
          }
        if (runner) this.touch(b, runner, R, 0.6);
      }
      for (let i = 0; i < this.balls.length; i++)
        for (let j = i + 1; j < this.balls.length; j++) {
          const a = this.balls[i];
          const b = this.balls[j];
          d.subVectors(b.p, a.p);
          const far = d.length();
          if (far >= 2 * R || far < 1e-5) continue;
          d.divideScalar(far);
          const over = (2 * R - far) / 2;
          if (a !== this.held) a.p.addScaledVector(d, -over);
          if (b !== this.held) b.p.addScaledVector(d, over);
          const rel = c.subVectors(b.v, a.v).dot(d);
          if (rel < 0) {
            a.v.addScaledVector(d, rel * 0.92);
            b.v.addScaledVector(d, -rel * 0.92);
            if (rel < -1.2) this.knock(1700, -rel / 10);
          }
        }
    }
    let more = false;
    for (const b of this.balls) {
      const v = Math.hypot(b.v.x, b.v.z);
      if (v > 0.01) {
        axis.set(b.v.z / v, 0, -b.v.x / v);
        b.q.premultiply(turn.setFromAxisAngle(axis, (v * dt) / R)).normalize();
      }
      b.age += dt;
      b.still = b === this.held || b.v.length() > 0.12 ? 0 : b.still + dt;
      const going = b.age > 26 || b.still > 7;
      const to = going ? 0 : 1;
      if (Math.abs(b.size - to) > 0.002) b.size += (to - b.size) * (1 - Math.exp(-9 * dt));
      more = true;
    }
    for (let i = this.balls.length - 1; i >= 0; i--) if (this.balls[i].size < 0.02 || this.balls[i].p.y < -5) this.balls.splice(i, 1);
    return more;
  }
  private touch(b: Ball, at: Vector3, r: number, bounce: number, part?: Bench["parts"][number]) {
    n.subVectors(b.p, at);
    const far = n.length();
    if (far >= r + R || far < 1e-5) return;
    n.divideScalar(far);
    b.p.addScaledVector(n, r + R - far);
    const into = b.v.dot(n);
    if (into < 0) {
      b.v.addScaledVector(n, -into * (1 + (into < -0.8 ? bounce : 0)));
      if (into < -1.5) {
        this.knock(320, -into / 14);
        nudge(part, Math.min(12, -into * 1.6));
      }
    }
  }
}

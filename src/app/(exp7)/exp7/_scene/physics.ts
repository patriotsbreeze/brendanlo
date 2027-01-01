import { slope, type Sdf } from "./shape";

/* The ball. A sphere stepped 240 times a second over a turf that may rise,
 * fall and move, between walls given as one signed distance, round posts and
 * bars, and into a cup whose lip is a real edge: a ball that catches it
 * swings round and may come out again. No three.js here, so a green can be
 * tested by playing it thousands of times without drawing anything. */

export const R = 0.14;
export const CUP = 0.31;
/** The plaza, below the turf. */
export const FLOOR = -0.3;
export const KERB = 0.2;
const G = 15;
const H = 1 / 240;
/** The hardest putt. */
export const MAX = 10.5;
/** Rolling slows by this much a second on turf. */
const DRAG = 2.5;

export type Ball = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ground: boolean;
  /** Below the lip. */
  in: boolean;
};

/** Something round that turns the ball away. e: how much speed it gives back,
 * over 1 for a bumper. turn: its own spin, in radians a second. */
export type Post = {
  x: number;
  z: number;
  r: number;
  e?: number;
  vx?: number;
  vz?: number;
  turn?: number;
  /** It stands to this height; a ball above passes. */
  top?: number;
  off?: boolean;
  hit?(speed: number, b: Ball): void;
};
export type Bar = { ax: number; az: number; bx: number; bz: number; r: number } & Omit<Post, "x" | "z" | "r">;
/** Something loose that the ball can knock. mass is against the ball's 1. */
export type Loose = { x: number; z: number; vx: number; vz: number; r: number; mass: number; drag: number; off?: boolean; hit?(speed: number): void };

export type Field = {
  wall: Sdf;
  /** The turf's height, if it isn't flat. It may move: t is the hole's clock. */
  height?(x: number, z: number): number;
  /** How fast it is rising there. */
  rise?(x: number, z: number): number;
  /** Times the turf's drag: ice under 1, sand over. */
  drag?(x: number, z: number): number;
  posts: Post[];
  bars: Bar[];
  loose: Loose[];
  cups: { x: number; z: number }[];
  /** Anything else that acts on the ball. */
  push?(b: Ball, h: number): void;
  /** Moves its parts on by h seconds. */
  move?(h: number): void;
};

export type Events = {
  knock?(speed: number, x: number, z: number, what: "wall" | "post"): void;
  land?(speed: number): void;
  lip?(speed: number): void;
  sink?(cup: number): void;
  out?(): void;
};

export const newBall = (x: number, z: number, y = R): Ball => ({ x, y, z, vx: 0, vy: 0, vz: 0, ground: y <= R, in: false });
export const speed = (b: Ball) => Math.hypot(b.vx, b.vz);

/** Turn b away from a surface with normal n moving at (sx, sz). */
function bounce(b: { vx: number; vz: number }, nx: number, nz: number, e: number, sx = 0, sz = 0): number {
  const v = (b.vx - sx) * nx + (b.vz - sz) * nz;
  if (v >= 0) return 0;
  b.vx -= (1 + e) * v * nx;
  b.vz -= (1 + e) * v * nz;
  return -v;
}

export function solver(f: Field, on: Events = {}) {
  let left = 0;

  function step(b: Ball) {
    const h = H;
    f.move?.(h);
    for (const l of f.loose) if (!l.off) roll(l, h);
    if (b.in && b.y < FLOOR) return; // at the bottom of the cup

    f.push?.(b, h);
    let gx = 0;
    let gz = 0;
    let gy = 0;
    if (f.height) {
      const e = 0.02;
      gy = f.height(b.x, b.z);
      gx = (f.height(b.x + e, b.z) - f.height(b.x - e, b.z)) / (2 * e);
      gz = (f.height(b.x, b.z + e) - f.height(b.x, b.z - e)) / (2 * e);
    }
    if (b.ground) {
      b.vx -= G * 0.714 * gx * h;
      b.vz -= G * 0.714 * gz * h;
      const v = speed(b);
      const slow = DRAG * (f.drag?.(b.x, b.z) ?? 1) * h * (v < 0.6 ? 1.3 : 1);
      if (v <= slow && Math.hypot(gx, gz) < 0.16) b.vx = b.vz = 0;
      else {
        const k = Math.max(0, 1 - slow / Math.max(v, 1e-6)) * (1 - 0.1 * h);
        b.vx *= k;
        b.vz *= k;
      }
    } else b.vy -= G * h;
    b.x += b.vx * h;
    b.y += b.vy * h;
    b.z += b.vz * h;

    // the nearest cup
    let cup = -1;
    let cd = 9;
    f.cups.forEach((c, i) => {
      const d = Math.hypot(b.x - c.x, b.z - c.z);
      if (d < cd) [cd, cup] = [d, i];
    });
    if (cup >= 0 && cd < CUP) {
      const c = f.cups[cup];
      const nx = cd ? (b.x - c.x) / cd : 1;
      const nz = cd ? (b.z - c.z) / cd : 0;
      b.ground = false;
      // the hole pulls harder than the world does: a firm putt may still drop
      b.vy -= G * 0.7 * h;
      if (b.y > gy - 0.02) {
        // over the hole: only its edge can hold the ball up
        const dr = cd - CUP; // toward the middle is negative
        const dy = b.y - gy;
        const d = Math.hypot(dr, dy);
        if (d < R) {
          const mr = dr / d;
          const my = dy / d;
          const out = R - d;
          b.x += nx * mr * out;
          b.z += nz * mr * out;
          b.y += my * out;
          const v = (b.vx * nx + b.vz * nz) * mr + b.vy * my;
          if (v < 0) {
            const e = v < -1.2 ? 0.3 : 0;
            b.vx -= (1 + e) * v * nx * mr;
            b.vz -= (1 + e) * v * nz * mr;
            b.vy -= (1 + e) * v * my;
            if (v < -1) on.lip?.(-v);
          }
        }
      } else {
        if (!b.in) {
          b.in = true;
          on.sink?.(cup);
        }
        if (cd > CUP - R) {
          b.x = c.x + nx * (CUP - R);
          b.z = c.z + nz * (CUP - R);
          bounce(b, -nx, -nz, 0.3);
        }
        b.vx *= 1 - 4 * h;
        b.vz *= 1 - 4 * h;
      }
      if (b.in) return;
    } else {
      // turf, or the plaza once it has jumped the kerb
      const inside = f.wall(b.x, b.z) < 0;
      const floor = (inside ? gy : FLOOR) + R;
      const up = inside ? (f.rise?.(b.x, b.z) ?? 0) + gx * b.vx + gz * b.vz : 0;
      const stick = b.ground ? 0.012 + 0.004 * speed(b) : 0;
      if (b.y <= floor + stick && b.vy <= up + 0.4) {
        const v = up - b.vy;
        if (!b.ground && v > 1.4) {
          b.y = floor;
          b.vy = up + v * 0.34;
          on.land?.(v);
        } else {
          b.y = floor;
          b.vy = up;
          b.ground = true;
        }
      } else {
        if (b.ground) b.vy = Math.max(b.vy, 0);
        b.ground = false;
        if (b.y < floor) b.y = floor;
      }
      // a slow ball near the cup is drawn in a little: turf wears that way
      if (b.ground && cup >= 0 && cd < CUP * 2.1 && speed(b) < 2.6) {
        const c = f.cups[cup];
        b.vx -= ((b.x - c.x) / cd) * 1.5 * h;
        b.vz -= ((b.z - c.z) / cd) * 1.5 * h;
      }
      if (!inside && b.y < 0.02) return on.out?.();
    }

    const d = f.wall(b.x, b.z);
    if (d > -R && b.y < gy + KERB + 0.32) {
      const g = slope(f.wall, b.x, b.z);
      if (d < 0.05) {
        b.x -= g.x * (d + R);
        b.z -= g.z * (d + R);
      }
      const v = bounce(b, -g.x, -g.z, 0.62);
      if (v > 0.25) on.knock?.(v, b.x + g.x * R, b.z + g.z * R, "wall");
    }
    for (const p of f.posts) if (!p.off && b.y < (p.top ?? 9)) meet(b, p.x, p.z, p.r, p);
    for (const p of f.bars)
      if (!p.off && b.y < (p.top ?? 9)) {
        const dx = p.bx - p.ax;
        const dz = p.bz - p.az;
        const t = Math.min(1, Math.max(0, ((b.x - p.ax) * dx + (b.z - p.az) * dz) / (dx * dx + dz * dz)));
        meet(b, p.ax + dx * t, p.az + dz * t, p.r, p);
      }
    for (const l of f.loose) {
      if (l.off) continue;
      const dx = l.x - b.x;
      const dz = l.z - b.z;
      const far = Math.hypot(dx, dz);
      const min = l.r + R;
      if (far >= min || far === 0 || b.y > l.r * 2) continue;
      const nx = dx / far;
      const nz = dz / far;
      const push = min - far;
      b.x -= nx * push * 0.5;
      b.z -= nz * push * 0.5;
      l.x += nx * push * 0.5;
      l.z += nz * push * 0.5;
      const v = (b.vx - l.vx) * nx + (b.vz - l.vz) * nz;
      if (v <= 0) continue;
      const j = (1.62 * v) / (1 + 1 / l.mass);
      b.vx -= j * nx;
      b.vz -= j * nz;
      l.vx += (j / l.mass) * nx;
      l.vz += (j / l.mass) * nz;
      l.hit?.(v);
      on.knock?.(v, b.x + nx * R, b.z + nz * R, "post");
    }
  }

  function meet(b: Ball, x: number, z: number, r: number, p: Omit<Post, "x" | "z" | "r">) {
    const dx = b.x - x;
    const dz = b.z - z;
    const d = Math.hypot(dx, dz);
    if (d >= r + R || d === 0) return;
    const nx = dx / d;
    const nz = dz / d;
    b.x = x + nx * (r + R);
    b.z = z + nz * (r + R);
    const v = bounce(b, nx, nz, p.e ?? 0.6, p.vx, p.vz);
    if (p.turn) {
      // it carries the ball round with it
      const s = p.turn * r;
      b.vx += (nz * s - b.vx) * 0.12;
      b.vz += (-nx * s - b.vz) * 0.12;
    }
    if (v > 0.2) {
      p.hit?.(v, b);
      on.knock?.(v, b.x - nx * R, b.z - nz * R, "post");
    }
  }

  function roll(l: Loose, h: number) {
    const v = Math.hypot(l.vx, l.vz);
    if (v < 0.02) {
      l.vx = l.vz = 0;
      return;
    }
    const k = Math.max(0, 1 - (l.drag * h) / v);
    l.vx *= k;
    l.vz *= k;
    l.x += l.vx * h;
    l.z += l.vz * h;
    const d = f.wall(l.x, l.z);
    if (d > -l.r) {
      const g = slope(f.wall, l.x, l.z);
      l.x -= g.x * (d + l.r);
      l.z -= g.z * (d + l.r);
      bounce(l, -g.x, -g.z, 0.5);
    }
    for (const m of f.loose) {
      if (m === l || m.off) continue;
      const dx = m.x - l.x;
      const dz = m.z - l.z;
      const far = Math.hypot(dx, dz);
      if (far >= l.r + m.r || far === 0) continue;
      const nx = dx / far;
      const nz = dz / far;
      const w = (l.vx - m.vx) * nx + (l.vz - m.vz) * nz;
      if (w <= 0) continue;
      l.vx -= w * 0.8 * nx;
      l.vz -= w * 0.8 * nz;
      m.vx += w * 0.8 * nx;
      m.vz += w * 0.8 * nz;
    }
  }

  return {
    /** On by dt seconds, in even steps whatever the screen's rate. */
    run(b: Ball, dt: number) {
      left += dt;
      let n = 0;
      while (left >= H && n++ < 24) {
        step(b);
        left -= H;
      }
      if (n >= 24) left = 0;
    },
    step,
  };
}

/** Where a putt would go, up to its second bounce, with every moving part
 * standing still. */
export function foresee(f: Field, from: Ball, vx: number, vz: number, far: number): { x: number; y: number; z: number }[] {
  const b = { ...from, vx, vz };
  let hits = 0;
  const still: Field = { ...f, move: undefined, rise: undefined, loose: [], posts: f.posts.map((p) => ({ ...p, hit: undefined })), bars: f.bars.map((p) => ({ ...p, hit: undefined })) };
  const s = solver(still, { knock: () => hits++, sink: () => (hits = 9) });
  const out: { x: number; y: number; z: number }[] = [];
  let gone = 0;
  let next = 0.42;
  for (let i = 0; i < 700 && gone < far && hits < 2; i++) {
    const { x, z } = b;
    s.step(b);
    gone += Math.hypot(b.x - x, b.z - z);
    if (gone >= next) {
      out.push({ x: b.x, y: b.y, z: b.z });
      next += 0.34;
    }
    if (speed(b) < 0.05) break;
  }
  return out;
}

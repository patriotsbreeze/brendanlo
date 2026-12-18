/* The grab (spec-final 3.3): a drag on a live 3d box turns what is in it,
 * and letting go hands it to one critically damped spring that brings it
 * back to its authored pose. Pure math with no three, its own lazy chunk:
 * show.ts loads it with the engine and feeds the scene's point(nx, ny)
 * with what it gives. n = 1 is the scene's full range (viz.ts, court.ts,
 * cpr.ts, city.ts each say what that is in degrees).
 *
 * The spring's numbers are a copy of _lib/hand.ts's (the page's Deck and
 * Attractor), not an import, so the engine never pulls in the page chunk. */

/** px of drag for the full range: 1:1, about what keeps a point on a
 * 300 px phone under the finger as it turns 30 degrees */
const PX = 240;
/** past the range the drag gives a quarter, up to 1.25 (no hard stop) */
const OVER = 0.25;
/** ω of the settle: within 1% of rest in about 550 ms with no fling */
const OMEGA = 12;
/** the release velocity: the mean over the last 80 ms of the drag */
const WINDOW_MS = 80;
/** a fling is projected 0.12 s ahead (WWDC18 "designing fluid interfaces")
 * and capped so that point stays inside the stretch */
const HORIZON_S = 0.12;
/** at rest by then whatever the fling (the last of it is under 0.5 degrees) */
const SETTLE_S = 0.6;

const soft = (n: number) => {
  const a = Math.abs(n);
  if (a <= 1) return n;
  const e = a - 1;
  return Math.sign(n) * (1 + (OVER * e) / (e + OVER));
};

/** One step of a critically damped spring toward 0, exact for any dt. */
function crit(x: number, v: number, dt: number): [number, number] {
  const e = Math.exp(-OMEGA * dt);
  const j = v + OMEGA * x;
  return [(x + j * dt) * e, (v - OMEGA * j * dt) * e];
}

export type Hand = {
  /** pressed: it is caught where it is (mid-settle too) */
  press(): void;
  /** the drag so far (px from the press) at time t (ms); the new offset */
  drag(dx: number, dy: number, t: number): [number, number];
  /** let go at time t (ms): the settle starts with the drag's velocity */
  release(t: number): void;
  /** the settle, dt seconds on; null once at rest (offset 0) */
  step(dt: number): [number, number] | null;
};

export function createHand(): Hand {
  let x = 0;
  let y = 0;
  let vx = 0;
  let vy = 0;
  let bx = 0;
  let by = 0;
  let t = 0;
  const trail: [number, number, number][] = [];

  const cap = (p: number, v: number) => {
    const max = 1 + OVER;
    const to = Math.max(-max, Math.min(max, p + v * HORIZON_S));
    return (to - p) / HORIZON_S;
  };

  return {
    press() {
      bx = x;
      by = y;
      vx = 0;
      vy = 0;
      trail.length = 0;
    },
    drag(dx, dy, now) {
      x = soft(bx + dx / PX);
      y = soft(by + dy / PX);
      trail.push([now, x, y]);
      while (trail.length > 2 && now - trail[0][0] > WINDOW_MS) trail.shift();
      return [x, y];
    },
    release(now) {
      // a pause before letting go is no fling
      const a = trail[0];
      const b = trail[trail.length - 1];
      const span = b && a ? (b[0] - a[0]) / 1000 : 0;
      const fresh = b && now - b[0] < WINDOW_MS;
      vx = fresh && span > 0.008 ? cap(x, (b[1] - a[1]) / span) : 0;
      vy = fresh && span > 0.008 ? cap(y, (b[2] - a[2]) / span) : 0;
      trail.length = 0;
      t = 0;
    },
    step(dt) {
      t += dt;
      [x, vx] = crit(x, vx, dt);
      [y, vy] = crit(y, vy, dt);
      if (t >= SETTLE_S || (Math.abs(x) < 1e-3 && Math.abs(y) < 1e-3 && Math.abs(vx) < 0.02 && Math.abs(vy) < 0.02)) {
        x = y = vx = vy = 0;
        return null;
      }
      return [x, y];
    },
  };
}

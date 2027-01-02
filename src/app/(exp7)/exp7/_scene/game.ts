import { Group, Vector3 } from "three";
import { clamp } from "../../../_worlds/kit/motion";
import { makeAim } from "./aim";
import { makeBall } from "./ball";
import type { Hole, Kit } from "./hole";
import { C } from "./look";
import { FLOOR, foresee, MAX, newBall, R, solver, speed, type Ball } from "./physics";

/* One ball on one hole at a time: aiming, the stroke, the roll, and what
 * happens at the end of it. */

export type Say =
  | { type: "stroke"; hole: string; strokes: number }
  | { type: "rest"; hole: string }
  | { type: "out"; hole: string }
  | { type: "sink"; hole: string; strokes: number };

/** This long a pull, in units of the ground, is a full putt. */
const PULL = 3.3;

export function makeGame(kit: Kit, say: (s: Say) => void) {
  const group = new Group();
  const ball = makeBall();
  const aim = makeAim(kit.look);
  group.add(ball.mesh, aim.group);
  ball.mesh.visible = false;

  let hole: Hole | null = null;
  let b: Ball = newBall(0, 0);
  let run = solver({ wall: () => -1, posts: [], bars: [], loose: [], cups: [] });
  let phase: "away" | "drop" | "wait" | "swing" | "roll" | "in" = "away";
  let strokes = 0;
  let spot = { x: 0, z: 0 };
  let still = 0;
  let rolling = 0;
  let after = 0;
  let angle = Math.PI; // the way the ball will go, from +z round to +x
  let power = 0;
  let hold = 0; // seconds the putt button has been down
  let holding = false;
  let keys = false;
  let ringing = false;
  const { fx, sound } = kit;
  const at = new Vector3();

  const world = (x: number, y: number, z: number) => at.set(x + (hole?.group.position.x ?? 0), y, z + (hole?.group.position.z ?? 0));

  function drop(x: number, z: number, high = 3.4) {
    b = newBall(x, z, (hole?.field.height?.(x, z) ?? 0) + R + (kit.reduced ? 0 : high));
    b.ground = kit.reduced;
    phase = "drop";
    still = 0;
    ball.mesh.visible = true;
  }

  function play(h: Hole | null, wait = 0) {
    aim.cancel();
    holding = false;
    hole = h;
    if (!h) {
      phase = "away";
      ball.mesh.visible = false;
      aim.ready(0, 0, 0, false);
      return;
    }
    strokes = 0;
    h.reset?.();
    spot = { ...h.tee };
    face();
    run = solver(h.field, {
      knock(v, x, z, what) {
        const w = world(x, R, z);
        if (v > 0.8) {
          fx.puff(w.x, w.y, w.z, Math.min(7, Math.ceil(v * 1.3)), 0.35 + v * 0.12);
          ball.squash(x - b.x, 0, z - b.z, v * 0.8);
        }
        sound.knock(what === "wall" ? 290 : 520, clamp(v / 6, 0.1, 1), 0.09);
      },
      land(v) {
        const w = world(b.x, b.y - R + 0.03, b.z);
        fx.puff(w.x, w.y, w.z, Math.min(8, Math.ceil(v)), 0.4 + v * 0.1);
        ball.squash(0, 1, 0, v * 0.9);
        sound.knock(200, clamp(v / 7, 0.1, 1), 0.08);
      },
      lip(v) {
        sound.knock(900, clamp(v / 5, 0.15, 0.7), 0.06);
      },
      sink(cup) {
        if (phase === "in") return;
        phase = "in";
        after = 0;
        const c = h.field.cups[cup] ?? h.cup;
        h.sink?.(cup);
        const w = world(c.x, 0.05, c.z).clone();
        sound.knock(240, 0.9, 0.16);
        setTimeout(() => sound.knock(180, 0.7, 0.2), 90);
        fx.ring(w, 1.5, C.white, 0.8);
        setTimeout(() => {
          if (hole !== h) return;
          fx.burst(h.bits(), w);
          fx.ring(w, 2.6, C.yellow, 0.9);
          sound.knock(660, 0.6, 0.3);
          setTimeout(() => sound.knock(990, 0.5, 0.4), 90);
          kit.stage.wake();
        }, 160);
        say({ type: "sink", hole: h.id, strokes });
      },
      out() {
        if (phase !== "roll") return;
        phase = "away";
        after = 0;
        const w = world(b.x, FLOOR + 0.05, b.z);
        fx.puff(w.x, w.y, w.z, 9, 0.9);
        say({ type: "out", hole: h.id });
      },
    });
    phase = "away";
    after = -1 - wait;
    ball.mesh.visible = false;
    aim.ready(0, 0, 0, false);
  }

  /** Point at the cup to begin with. */
  function face() {
    if (hole) angle = Math.atan2(hole.cup.x - spot.x, hole.cup.z - spot.z);
  }

  const force = (p: number) => MAX * p;
  function show() {
    if (!hole || phase !== "wait") return;
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    const v = force(power);
    const path = foresee(hole.field, b, dx * v, dz * v, 7.5).map((p) => ({ x: p.x + hole!.group.position.x, y: p.y, z: p.z + hole!.group.position.z }));
    const w = world(b.x, b.y, b.z);
    aim.show(w.x, w.y, w.z, dx, dz, power, path);
    kit.stage.wake();
  }

  function putt() {
    if (phase !== "wait" || !hole) return;
    if (power < 0.05) return aim.cancel();
    phase = "swing";
    const v = force(power);
    const p = power;
    aim.strike(() => {
      b.vx = Math.sin(angle) * v;
      b.vz = Math.cos(angle) * v;
      b.ground = true;
      phase = "roll";
      still = rolling = 0;
      strokes++;
      ball.squash(Math.sin(angle), 0, Math.cos(angle), 2 + p * 5);
      sound.knock(430, 0.35 + p * 0.65, 0.07);
      const w = world(b.x, 0.05, b.z);
      if (p > 0.45) fx.puff(w.x, w.y, w.z, Math.ceil(p * 6), 0.5);
      say({ type: "stroke", hole: hole!.id, strokes });
    }, kit.reduced);
    power = 0;
    kit.stage.wake();
  }

  return {
    group,
    play,
    ball: () => (phase === "away" ? null : b),
    get phase() {
      return phase;
    },
    get hole() {
      return hole;
    },
    get aiming() {
      return aim.club.visible;
    },
    get strokes() {
      return strokes;
    },
    /** Pulled back by (x, z) units of ground; null lets go of it. */
    pull(x: number, z: number) {
      const l = Math.hypot(x, z);
      power = clamp((l - 0.12) / PULL);
      if (l > 0.05) angle = Math.atan2(-x, -z);
      if (power > 0) show();
      else aim.cancel();
    },
    putt,
    cancel() {
      power = 0;
      aim.cancel();
    },
    /** The putt button: it has focus, so show where it would go. */
    keys(on: boolean) {
      keys = on;
      if (on && phase === "wait") {
        power = 0.45;
        show();
        power = 0;
      } else if (!on && !holding && phase === "wait") aim.cancel();
    },
    turn(d: number) {
      if (phase !== "wait") return;
      angle -= d;
      const p = power;
      power = Math.max(power, 0.45);
      show();
      if (!holding) power = p;
    },
    hold(on: boolean) {
      if (on && phase === "wait" && !holding) {
        holding = true;
        hold = 0;
        kit.stage.wake();
      } else if (!on && holding) {
        holding = false;
        putt();
      }
    },
    /** Back to the tee with a clean count. */
    again() {
      if (hole) play(hole);
      kit.stage.wake();
    },
    /** For tests: hit it now. */
    hit(a: number, p: number) {
      angle = a;
      power = p;
      putt();
    },
    step(dt: number, moving: boolean): boolean {
      let busy = false;
      if (hole) {
        after += dt;
        if (phase === "away" && ((after < 0 && after + dt >= 0) || (after >= 0.45 && after < 5))) {
          drop(spot.x, spot.z, after < 0.2 ? 3.4 : 1.2);
          after = 9;
        }
        if (phase === "drop" || phase === "roll") {
          run.run(b, dt);
          busy = true;
          still = b.ground && speed(b) < 0.02 ? still + dt : 0;
          rolling += dt;
          if (still > 0.12 || rolling > 16) {
            const first = phase === "drop";
            phase = "wait";
            b.vx = b.vz = 0;
            spot = { x: b.x, z: b.z };
            if (!first) {
              face();
              say({ type: "rest", hole: hole.id });
            }
            if (keys) this.keys(true);
          }
        } else if (phase === "in") {
          run.run(b, dt);
          if (after < 1.2) busy = true;
        } else if (phase === "wait") {
          // parts that move can still touch a ball that waits
          if (moving) run.run(b, dt);
          if (speed(b) > 0.1) {
            phase = "roll";
            rolling = 0;
            aim.cancel();
          }
        } else if (moving) hole.field.move?.(dt);
        if (holding && phase === "wait") {
          hold += dt;
          const k = (hold / 1.25) % 2;
          power = 0.06 + 0.94 * (k < 1 ? k : 2 - k);
          show();
          busy = true;
        }
        if (phase !== "away" && ball.show(b, hole.group.position.x, hole.group.position.z, dt)) busy = true;
        if (phase === "in" && after > 0.5) ball.mesh.visible = false;
        const w = world(b.x, b.y, b.z);
        ringing = phase === "wait" && !aim.club.visible;
        aim.ready(w.x, w.y, w.z, ringing);
      }
      if (aim.step(dt, !kit.reduced && moving)) busy = true;
      return busy || (phase === "away" && after < 5 && Boolean(hole));
    },
  };
}

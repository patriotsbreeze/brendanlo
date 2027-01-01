import { clamp, damp, Spring } from "../../../_worlds/kit/motion";
import { none4 } from "./light";

/* What moves the cloth off its path: the wind of being pulled, fingers, and
 * the pushes that run down it. The numbers here, the shape in glsl.ts. */

type Dent = { s: number; v: number; reach: number; deep: Spring; free: boolean };
type Pulse = { s: number; way: number; h: number; t: number };

export function makeCloth() {
  const dents = none4(4);
  const pulses = none4(6);
  const uniforms = {
    uTime: { value: 0 },
    uFlutter: { value: 0 },
    uDents: { value: dents },
    uPulses: { value: pulses },
  };
  const live: Dent[] = [];
  const running: Pulse[] = [];
  let held: Dent | null = null;
  const mouse: Dent = { s: 0, v: 0, reach: 1.5, deep: new Spring(0, 1.6, 0.6), free: true };
  const goal = { s: 0, v: 0 };
  let wind = 0;

  return {
    uniforms,
    /** A finger goes down on it: it gives there. */
    press(s: number, v: number) {
      held = { s, v, reach: 1.25, deep: new Spring(0, 3.4, 0.55), free: false };
      held.deep.to = 0.8;
      live.push(held);
      if (live.length > 3) live.shift();
    },
    follow(s: number, v: number) {
      if (!held) return;
      held.s = s;
      held.v = v;
    },
    release() {
      if (!held) return;
      held.free = true;
      // springs back past flat a few times
      const d = held.deep;
      held.deep = Object.assign(new Spring(d.x, 2.6, 0.13), { v: d.v, to: 0 });
      held = null;
    },
    /** The mouse passing over it, pressing hardly at all. */
    hover(at: { s: number; v: number } | null) {
      mouse.deep.to = at && !held ? 0.2 : 0;
      if (at) {
        if (mouse.deep.x < 0.01) {
          mouse.s = at.s;
          mouse.v = at.v;
        }
        goal.s = at.s;
        goal.v = at.v;
      }
    },
    /** A push that runs both ways from s. */
    pulse(s: number, h: number) {
      running.push({ s, way: 1, h, t: 0 }, { s, way: -1, h, t: 0 });
      while (running.length > 6) running.shift();
    },
    /** v: how fast the ribbon is being pulled, in units a second. */
    step(dt: number, v: number): boolean {
      const blow = clamp(Math.abs(v) / 90) ** 0.8 * 0.2;
      wind = damp(wind, blow, blow > wind ? 7 : 1.5, dt);
      if (wind < 0.0015) wind = 0;
      uniforms.uFlutter.value = wind;
      uniforms.uTime.value += dt;
      let moving = wind > 0;
      mouse.s = damp(mouse.s, goal.s, 9, dt);
      mouse.v = damp(mouse.v, goal.v, 9, dt);
      if (mouse.deep.step(dt) || (mouse.deep.to > 0 && Math.abs(mouse.s - goal.s) + Math.abs(mouse.v - goal.v) > 0.01)) moving = true;
      dents[0].set(mouse.s, mouse.v, mouse.deep.x, mouse.reach);
      for (let i = 0; i < 3; i++) {
        const d = live[i];
        if (!d) {
          dents[i + 1].set(0, 0, 0, 1);
          continue;
        }
        if (d.deep.step(dt)) moving = true;
        dents[i + 1].set(d.s, d.v, d.deep.x, d.reach);
      }
      for (let i = live.length - 1; i >= 0; i--) if (live[i].free && live[i].deep.x === 0) live.splice(i, 1);
      for (const p of running) {
        p.t += dt;
        p.s += p.way * 24 * dt;
      }
      while (running.length && running[0].t > 1.7) running.shift();
      for (let i = 0; i < 6; i++) {
        const p = running[i];
        if (p) pulses[i].set(p.s, p.h * Math.exp(-p.t * 0.9), 0.95, 0);
        else pulses[i].set(0, 0, 1, 0);
      }
      return moving || running.length > 0;
    },
  };
}

export type Cloth = ReturnType<typeof makeCloth>;

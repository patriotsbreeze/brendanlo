import { Color, DirectionalLight, Group, HemisphereLight, NeutralToneMapping, Object3D, Plane, Quaternion, Vector3, type Raycaster } from "three";
import { clamp, damp, easeInOut, seeded } from "../../../_worlds/kit/motion";
import { pointer } from "../../../_worlds/kit/pointer";
import { makeSound } from "../../../_worlds/kit/sound";
import { makeStage } from "../../../_worlds/kit/stage";
import { font } from "../../../_worlds/kit/textures";
import type { World, WorldEnv } from "../../../_worlds/kit/useWorld";
import { bus } from "../_lib/bus";
import { poster } from "../_lib/letters";
import { LOOKS, STOPS, type StopId } from "../_lib/look";
import { veil } from "../_lib/veil";
import { Bench, flood, nudge, reach, type Build, type Machine, type Shared, type Tap } from "./bench";
import { makeGround } from "./ground";
import { Loose } from "./loose";
import { machines } from "./machines";
import type { Letters } from "./machines/letters";
import type { Lift } from "./machines/lift";
import { makeMarbles, R } from "./marble";
import { brassMaterial, studio, toyMaterial } from "./materials";
import { Path } from "./path";
import { clockwork, type Clockwork, type Stop } from "./scroll";
import { aim, blend, filmed, fitted, outline, type Key, type Pose } from "./view";

/* The run: builds the machines one after another along the marble's path,
 * then plays them all from one number, the clock, which is where the page is
 * scrolled to. */

export type Run = World & {
  go(id: StopId): void;
  act(id: StopId, name: string, value?: number): void;
  drop(): void;
  roll(on: boolean): void;
  sound(on: boolean): void;
  again(): void;
};

const NEXT = 19; // from one machine to the next, toward the viewer
const SUN = new Vector3(-6.4, 7.4, 7.2).normalize();
const OPEN = 2.5; // the poster tipping over, in seconds

type Placed = { id: StopId; m: Machine; b: Bench; enter: number; drum: number; from: Vector3; /** how much faster its color must run to be everywhere before its words are read */ rush: number };

export async function create(env: WorldEnv): Promise<Run> {
  const { narrow, reduced, root } = env;
  const stage = makeStage(env, { room: false, tone: NeutralToneMapping, exposure: 1 });
  const { scene, camera, renderer } = stage;
  const off: (() => void)[] = [];
  const sound = makeSound();
  const mark = (name: string, from: number) => process.env.NODE_ENV !== "production" && performance.measure(`x5 ${name}`, { start: from, end: performance.now() });
  try {
    let t0 = performance.now();
    scene.environment = studio(renderer);
    scene.environmentIntensity = 0.62;
    const family = await font(root, "--jost", 700);

    mark("light", t0);
    const ground = makeGround();
    const marbles = makeMarbles(env.tier, SUN);
    const sun = new DirectionalLight(new Color("#FFF2DD"), 3.1);
    sun.castShadow = renderer.shadowMap.enabled;
    sun.shadow.mapSize.setScalar(env.tier === "high" ? 2048 : 1024);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 1.2;
    const box = sun.shadow.camera;
    box.near = 1;
    box.far = 70;
    const hemi = new HemisphereLight(new Color("#FFFFFF"), new Color(), 0.85);
    const world = new Group();
    scene.add(ground.mesh, marbles.mesh, sun, sun.target, hemi, world);

    const toy = toyMaterial(env.tier);
    const brass = brassMaterial();
    const shared: Shared = { stage, toy, brass, sound, narrow, reduced, font: family, shots: bus.shots, say: bus.say };

    // the machines, each starting where the last one's drum threw the marble
    const path = new Path();
    const placed: Placed[] = [];
    let drumAt: Vector3 | null = null;
    STOPS.forEach((id, i) => {
      t0 = performance.now();
      path.origin.set(0, 0, i * NEXT);
      const b = new Bench(shared, id, path, drumAt);
      const enter = path.t;
      const m = (machines[id] as Build)(b);
      world.add(b.group);
      const drum = path.t;
      placed.push({ id, m, b, enter, drum, from: drumAt ?? new Vector3(), rush: Math.max(1, reach(69) / Math.max(0.5, m.play[0] - 0.08)) });
      drumAt = path.end.clone().setY(0);
      mark(id, t0);
    });
    const run = path.bake();
    const stops: Stop[] = placed.map((p) => ({ id: p.id, enter: p.enter, play: p.m.play, best: p.m.best, beats: p.m.beats, drum: p.drum }));
    const last = placed.length - 1;

    // the film: each machine's shots, joined by one of the drum that was hit
    const keys: Key[] = [];
    placed.forEach((p, i) => {
      p.m.update(p.m.best, 0);
      p.b.outline = outline(p.b);
      if (i) {
        const was = placed[i - 1].b;
        const f = p.m.views[0];
        const hit = was.outline.drum;
        const by = (x: number, y: number, z: number) => p.from.clone().add(new Vector3(x, y, z));
        keys.push({ t: p.enter + 0.03, az: keys[keys.length - 1].az * 0.6, el: 28, bench: was, at: [...hit, by(-4, 0, 0), by(4, 0, 0), by(0, 5, -1), by(0, 0, 2.5)] });
        // then up and over with it, to meet the machine as it comes out of the floor
        keys.push({ ...f, t: p.enter + 0.75, el: 30, bench: p.b, at: [...hit, ...p.b.outline.machine], zoom: narrow ? 0.95 : 0.9 });
      }
      for (const v of p.m.views) keys.push({ ...v, t: v.t + p.enter, bench: p.b, wide: i ? 0 : 1 });
      // it holds still until the words have gone, then goes after the marble
      const end = keys[keys.length - 1];
      if (i < last) keys.push({ ...end, t: end.t + (p.drum - end.t) * 0.62, az: end.az * 0.9 });
    });
    let film = (t: number): Pose => fitted({ ...keys[0], t }, stage.size.w, stage.size.h, narrow);

    /* ---- time ---- */
    let clock: Clockwork | null = null;
    let T = 0;
    let k = 0; // which machine the marble is in
    let rolling = false;
    let opened = reduced || env.root.dataset.skip !== undefined || window.scrollY > 40;
    let opening = 0;
    let jump: { to: number; t: number; cut: boolean; from: StopId; x: number; z: number } | null = null;
    let shown: StopId | null = null;
    let rising = false;
    const at = (t: number) => {
      let i = 0;
      while (i < last && t >= placed[i].drum) i++;
      return i;
    };
    const wanted = () => {
      const t = clock!.time(window.scrollY);
      if (!reduced) return t;
      const p = placed[at(t)];
      return p.enter + p.m.best;
    };

    const loose = new Loose((hz, v) => sound.knock(hz, Math.min(1, v), 0.12));
    const pos = new Vector3();
    const rot = new Quaternion();
    const target = new Vector3();
    const bounce = new Color();
    const rnd = seeded(5);

    const measure = () => {
      clock = clockwork(root, stops, narrow);
    };

    const paper = (() => {
      const el = root.querySelector<SVGSVGElement>("[data-poster]");
      const p = poster(narrow);
      return (): Pose | null => {
        const r = el?.getBoundingClientRect();
        if (!r?.width) return null;
        return { x: 0, y: p.h / 2, z: 0, az: 0, el: 0, ppu: r.width / p.w, sx: r.left + r.width / 2, sy: r.top + r.height / 2, fov: 2.5 };
      };
    })();

    const show = (id: StopId) => {
      if (shown === id) return;
      shown = id;
      const l = LOOKS[id];
      root.dataset.at = id;
      root.style.setProperty("--ground", l.ground);
      root.style.setProperty("--ink", l.ink);
      root.style.setProperty("--shade", l.shade);
      document.body.style.backgroundColor = l.ground;
      bus.set({ at: id });
      if (reduced) env.canvas.animate([{ opacity: 0.25 }, { opacity: 1 }], 220);
    };

    /** Everything on the screen at clock T. Returns true while it moves by itself. */
    const play = (dt: number): boolean => {
      let more = false;
      const now = at(T);
      if (now !== k) {
        placed[k].m.reset?.();
        k = now;
      }
      const p = placed[k];
      const t = T - p.enter;
      const wave = jump?.cut ? flood(jump.t * 1.6) : p.b.drum ? flood(t * p.rush) : 999;
      const under = jump?.cut ? jump.from : k ? placed[k - 1].id : p.id;
      const cx = jump?.cut ? jump.x : p.from.x;
      const cz = jump?.cut ? jump.z : p.from.z;
      if (jump && !jump.cut) ground.paint(p.id, p.id, 0, 0, 0);
      else ground.paint(wave > 68 ? p.id : under, p.id, cx, cz, wave > 68 ? 0 : wave);
      const over = clamp(wave / 16);
      ground.bounce(bounce, wave > 68 ? p.id : under, p.id, over);
      hemi.groundColor.copy(bounce);
      marbles.floor.copy(bounce);
      scene.background = null;
      renderer.setClearColor(wave > 68 ? LOOKS[p.id].ground : LOOKS[under].ground);
      // the ink changes once the new color is under about half of the words
      show(wave > 16 ? p.id : under);

      placed.forEach((q, i) => {
        const tq = T - q.enter;
        const out = i === last ? -1 : T - q.drum;
        const on = tq > 0 - (i ? 0 : 1) && out < 1.3 && (!jump?.cut || i === k);
        q.b.group.visible = on;
        if (!on) return;
        const sinks = i === last ? q.from : placed[i + 1].from;
        q.b.popAll(tq, out, sinks, jump && i === k ? (jump.cut ? jump.t : -jump.t) : undefined);
        if (q.m.update(tq, dt)) more = true;
        if (q.b.sway(dt)) more = true;
      });

      run.at(T, pos, rot);
      p.m.nudgeMarble?.(t, pos);
      let size = 1;
      if (!opened) {
        // it comes down onto the O as the letters land
        const s = opening - 1.45;
        const fall = 0.62;
        const y = s < 0 ? 40 : s < fall ? 9 * (1 - (s / fall) ** 2) : 0.75 * Math.abs(Math.sin((s - fall) * 9)) * Math.exp(-(s - fall) * 6);
        pos.y += y;
      } else if (jump) size = jump.cut ? clamp((jump.t - 0.45) / 0.25) : clamp(1 - jump.t / 0.16);
      marbles.set(0, pos, rot, size);
      loose.balls.forEach((b, i) => marbles.set(i + 1, b.p, b.q, b.size));
      marbles.mesh.count = loose.balls.length + 1;

      // sunlight through the runner, where its shadow falls
      const u = ground.uniforms;
      const down = pos.y / SUN.y;
      (u.glint.value as Vector3).set(pos.x - SUN.x * down, pos.z - SUN.z * down, size * clamp(1.3 - pos.y / 1.5));
      u.glintR.value = R * 0.95;
      const beat = p.m.beat?.(t);
      u.beatR.value = beat ? beat.r : -1;
      if (beat) (u.beat.value as Vector3).set(p.b.group.position.x + beat.x, p.b.group.position.z + beat.z, beat.fade);
      return more;
    };

    const look = () => {
      const { w: W, h: H } = stage.size;
      let q = film(T);
      if (!opened) {
        const a = paper();
        if (a) q = blend(a, q, easeInOut(clamp((opening - 0.12) / 1.75)));
      }
      aim(camera, q, W, H, target);
      // the sun's shadow follows, in whole texels so that edges don't crawl
      const reachR = Math.min(19, Math.max(10, (Math.hypot(W, H) / q.ppu) * 0.42));
      const s = Math.round(reachR);
      if (box.right !== s) {
        box.left = box.bottom = -s;
        box.right = box.top = s;
        box.updateProjectionMatrix();
      }
      const px = (2 * s) / sun.shadow.mapSize.x;
      const snap = (n: number) => Math.round(n / (px * 8)) * px * 8;
      sun.target.position.set(snap(target.x + 1), 0, snap(target.z - 1));
      sun.position.copy(sun.target.position).addScaledVector(SUN, 34);
    };

    const knocks = path.knocks;
    const heard = (a: number, b: number) => {
      if (Math.abs(b - a) > 1.2) return;
      for (const n of knocks) {
        if (!(b > a ? n.t > a && n.t <= b : n.t <= a && n.t > b)) continue;
        const p = placed[Math.min(at(n.t - 0.001), last)];
        if (n.name === "drum") sound.knock(98, 1, 0.42);
        p.m.knock?.(n.name, n.vel);
      }
    };

    stage.frame((dt) => {
      if (!clock) return false;
      if (rising && ((placed[last].m as Lift).risen || k !== last)) {
        rising = false;
        top();
      }
      let more = false;
      const was = T;
      if (jump) {
        jump.t += dt;
        more = true;
        if (!jump.cut && jump.t > 0.2) {
          const from = placed[k].id;
          placed[k].m.reset?.();
          T = jump.to;
          k = at(T);
          const v = film(T);
          jump = { ...jump, t: 0, cut: true, from, x: v.x, z: v.z + 2 };
          loose.clear();
        } else if (jump.cut && jump.t > 1.5) jump = null;
      } else if (rolling) {
        T = Math.min(run.length, T + dt);
        const y = clock.scroll(T);
        window.scrollTo({ top: y, behavior: "instant" });
        more = true;
        if (T >= run.length - 0.01 || y >= clock.max - 1) roll(false);
      } else {
        const to = wanted();
        if (reduced) T = to;
        else if (Math.abs(to - T) > 13) go(to);
        else T = Math.abs(to - T) < 0.0006 ? to : damp(T, to, 8.5, dt);
        if (T !== to) more = true;
      }
      if (!opened) {
        opening += dt;
        if (window.scrollY > 24) opening += dt * 3;
        (placed[0].m as Letters).settle(opening);
        more = true;
        if (opening >= OPEN) {
          opened = true;
          (placed[0].m as Letters).settle(99);
          root.dataset.open = "";
        }
      }
      heard(was, T);
      if (loose.step(dt, placed[k].b, opened && !jump ? pos : null)) more = true;
      if (play(dt)) more = true;
      look();
      return more;
    });

    const go = (t: number) => {
      if (reduced) {
        stage.wake();
        return;
      }
      jump = { to: t, t: 0, cut: false, from: placed[k].id, x: 0, z: 0 };
      stage.wake();
    };
    const roll = (on: boolean) => {
      if (reduced) on = false;
      rolling = on;
      if (on) opened = true;
      bus.set({ rolling: on });
      stage.wake();
    };
    const goTo = (id: StopId) => {
      if (!clock) return;
      roll(false);
      skip();
      const y = clock.at[id];
      window.scrollTo({ top: y, behavior: "instant" });
      const to = wanted();
      if (Math.abs(to - T) > 0.8) go(to);
      stage.wake();
    };
    function skip() {
      if (opened) return;
      opening = Math.max(opening, OPEN - 0.01);
      stage.wake();
    }

    /* ---- hands ---- */
    const floor = new Plane(new Vector3(0, 1, 0), 0);
    const spot = new Vector3();
    type What = { tap?: Tap; ball?: (typeof loose.balls)[number]; floor?: true };
    const same: What = {};
    let over: Tap | null = null;
    const find = (ray: Raycaster): { what: What; point: Vector3 } | null => {
      for (const b of loose.balls) {
        const far = ray.ray.distanceSqToPoint(b.p);
        if (far < R * R * 1.5) return { what: { ball: b }, point: b.p.clone() };
      }
      const b = placed[k].b;
      const hit = ray.intersectObject(b.group, true)[0];
      if (hit) {
        for (let o: Object3D | null = hit.object; o; o = o.parent) {
          const tap = b.taps.find((x) => x.o === o);
          if (tap) return { what: tap === over ? hover : (hover = { tap }), point: hit.point };
        }
        return null;
      }
      return ray.ray.intersectPlane(floor, spot) ? { what: same, point: spot.clone() } : null;
    };
    let hover: What = {};
    const flick = new Vector3();
    const lift = new Plane();
    off.push(
      pointer<What>(stage, {
        find,
        cursor: (w) => (w.ball || w.tap?.drag ? "grab" : w.tap?.tap ? "pointer" : "default"),
        hover(w) {
          over = w?.tap ?? null;
          if (over?.part && !reduced) nudge(over.part, 5);
        },
        tap(w, p) {
          skip();
          if (w.tap) {
            if (w.tap.tap) w.tap.tap(p);
            else {
              nudge(w.tap.part);
              sound.knock(300, 0.7);
            }
          } else if (!w.ball) loose.drop(p.clone().setY(8.5 + rnd()), new Vector3(rnd() - 0.5, 0, rnd() - 0.5));
        },
        grab(w, p) {
          if (w.tap?.drag) return w.tap.drag.grab(p);
          if (w.ball) {
            loose.held = w.ball;
            flick.set(0, 0, 0);
            lift.setFromNormalAndCoplanarPoint(camera.getWorldDirection(spot).negate(), w.ball.p);
            return true;
          }
          return false;
        },
        drag(w, m) {
          if (w.tap?.drag) w.tap.drag.move(m.ray, m.dx, m.dy);
          else if (w.ball && m.ray.ray.intersectPlane(lift, spot)) {
            spot.y = Math.max(R, spot.y);
            flick.lerp(spot.clone().sub(w.ball.p).multiplyScalar(26), 0.4);
            w.ball.p.copy(spot);
            w.ball.age = 0;
          }
        },
        drop(w) {
          if (w.tap?.drag) w.tap.drag.drop();
          else if (w.ball) {
            w.ball.v.copy(flick).clampLength(0, 22);
            loose.held = null;
          }
        },
      }),
    );

    const words = veil(root, env.canvas, narrow);
    const onScroll = () => {
      words.update();
      stage.wake();
    };
    const stopRoll = () => rolling && roll(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", stopRoll, { passive: true });
    window.addEventListener("touchstart", stopRoll, { passive: true });
    const seen = new ResizeObserver(() => {
      measure();
      words.update();
      stage.wake();
    });
    seen.observe(document.body);
    off.push(() => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", stopRoll);
      window.removeEventListener("touchstart", stopRoll);
      seen.disconnect();
      words.clear();
      document.body.style.backgroundColor = "";
    });

    // first light: the poster, exactly where the page drew it
    const fit = (w: number, h: number) => {
      if (w < 2) return;
      film = filmed(keys, w, h, narrow);
      measure();
      look();
    };
    measure();
    fit(stage.size.w, stage.size.h);
    stage.onResize(fit);
    T = opened ? wanted() : 0;
    k = at(T);
    if (!opened) (placed[0].m as Letters).settle(0);
    else root.dataset.open = "";
    play(0);
    look();
    placed.forEach((p, i) => (p.b.group.visible = i === k));
    t0 = performance.now();
    await stage.start();
    mark("compile", t0);
    void Promise.all(placed.map((p) => p.m.load?.())).catch((e) => console.error(e));

    /** Back at the top: the marble comes down out of the sky once more. */
    const top = () => {
      if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
      window.scrollTo({ top: 0, behavior: "instant" });
      T = 0;
      placed[k].m.reset?.();
      k = 0;
      loose.clear();
      opened = false;
      opening = 1.35;
      delete root.dataset.open;
      stage.wake();
    };
    const send = () => api.again();
    window.addEventListener("exp5:again", send);
    off.push(() => window.removeEventListener("exp5:again", send));

    const api: Run = {
      go: goTo,
      act(id, name, value) {
        skip();
        placed.find((p) => p.id === id)?.m.act?.(name, value);
        stage.wake();
      },
      drop() {
        skip();
        const b = placed[k].b;
        const g = b.group.position;
        const e = placed[k].m.feed ?? [0, 9, 0];
        loose.drop(new Vector3(e[0] + g.x + (rnd() - 0.5) * 0.3, e[1] + 1.2, e[2] + g.z + (rnd() - 0.5) * 0.12), new Vector3(0.4, 0, 0));
        sound.puff(1800, 0.3, 0.05);
        stage.wake();
      },
      roll,
      sound: (on) => sound.set(on),
      again() {
        roll(false);
        if (reduced) {
          window.scrollTo({ top: 0, behavior: "instant" });
          return void stage.wake();
        }
        if (k !== last) return top();
        rising = true;
        (placed[last].m as Lift).up();
        stage.wake();
      },
      dispose() {
        off.forEach((f) => f());
        placed.forEach((p) => p.m.dispose?.());
        sound.dispose();
        toy.dispose();
        brass.dispose();
        stage.dispose();
      },
    };
    if (process.env.NODE_ENV !== "production")
      Object.assign(window, {
        __world: {
          stage,
          stops,
          info: () => renderer.info.render,
          /** Hold the clock at a machine's own second. */
          set(id: StopId, sec?: number) {
            const p = placed.find((q) => q.id === id)!;
            opened = true;
            root.dataset.open = "";
            jump = null;
            (placed[0].m as Letters).settle(99);
            const t = p.enter + (sec ?? p.m.best);
            window.scrollTo({ top: clock!.scroll(t), behavior: "instant" });
            T = t;
            stage.wake();
          },
        },
      });
    return api;
  } catch (e) {
    off.forEach((f) => f());
    sound.dispose();
    stage.dispose();
    throw e;
  }
}

import { Group, NeutralToneMapping, Vector2, type Raycaster, type Vector3 } from "three";
import { pointer } from "../../../_worlds/kit/pointer";
import { makeSound } from "../../../_worlds/kit/sound";
import { makeStage } from "../../../_worlds/kit/stage";
import { drawn, font } from "../../../_worlds/kit/textures";
import type { WorldEnv } from "../../../_worlds/kit/useWorld";
import { damp } from "../../../_worlds/kit/motion";
import { letter } from "../_art/wall";
import { makeShow } from "../_shows/index";
import type { Box, Ctx } from "../_shows/types";
import { dust, halos } from "./air";
import { car } from "./car";
import { carpet } from "./carpet";
import { cat } from "./cat";
import type { Shared } from "./crt";
import { director } from "./director";
import { heap, type Turn, type TvSet } from "./heap";
import { PLACES, SETS } from "./layout";
import { makeGlow, surface } from "./light";
import { clutter } from "./props";
import { FLOOR, panelling, reflections, shades, window_ } from "./room";
import { Screen } from "./screen";
import { sitter } from "./sitter";
import { tune, tuneIn } from "./tunes";
import { walnut } from "./wood";

/* The basement. It knows nothing of the page but what it is given: pictures,
 * takes and names to draw, where the page keeps things clear, and who to tell. */

export type Options = {
  pics: Record<string, string>;
  takes: Ctx["takes"];
  small: string[];
  /** Start here, without the opening. 0 is the couch. */
  start: { ch: number; item?: number } | null;
  free(): Box;
  card(): { turn: number; sweep: number };
  over(ch: number | null, item?: number): void;
  pick(ch: number, item?: number): void;
  said(say: string, ok: string | null): void;
  /** The sitter pressed power, or the opening is over. */
  opened(): void;
};

export type World = Awaited<ReturnType<typeof create>>;

type Thing = { set: TvSet } | { knob: Turn } | { who: "sitter" | "cat" | "corn" | "window" } | { show: true };

export async function create(env: WorldEnv, o: Options) {
  const stage = makeStage(env, { fov: 30, near: 0.02, far: 40, room: false, shadows: false, tone: NeutralToneMapping, exposure: 1 });
  const { scene, camera, size } = stage;
  size.w = env.canvas.clientWidth;
  size.h = env.canvas.clientHeight;
  // which way the heap is stacked is settled once: turning a phone keeps it
  const wide = size.w / size.h > 0.95;
  const place = PLACES[wide ? "wide" : "tall"];
  const low = env.tier === "low";
  const still = env.reduced;
  const fonts = { big: await font(env.root, "--big"), text: await font(env.root, "--text", 700) };
  const sound = makeSound();
  const ctx: Ctx = { fonts, pics: {}, sfx: sound, still, takes: o.takes, small: o.small };

  const glow = makeGlow();
  const wood = walnut(stage);
  const freeEnv = reflections(stage);
  const things = surface(glow, wood);
  const soft = surface(glow, wood, { env: 0.45, spill: 0.2, bounce: 0.5, rim: 2.4 });
  const walls = surface(glow, wood, { spill: 0.3, env: 0.25, bounce: 0.3 });
  const letters = SETS.map((p, i) => letter(i, (wide ? p.letter?.[0] : p.letter?.[1]) ?? " "));
  const name = drawn(stage, 1024, 1024, (g) => letters.forEach((l) => l.draw(g, fonts.big)));
  const shared: Shared = {
    uT: { value: 0 },
    uRes: { value: new Vector2(1, 1) },
    uWall: { value: name.texture },
    uFull: { value: name.texture },
  };
  stage.onResize((w, h) => shared.uRes.value.set(w, h).multiplyScalar(stage.renderer.getPixelRatio()));

  const tvs = heap(stage, glow, things, shared, ctx, wide, letters);
  const rest = new Group();
  const who = sitter(soft, !low);
  who.group.position.set(place.sitter.x, 0.02, place.sitter.z);
  who.group.rotation.y = place.sitter.ry;
  who.group.scale.setScalar(place.sitter.s);
  who.look(null);
  const puss = cat(soft, !low);
  puss.group.position.set(place.cat.x, place.cat.y, place.cat.z);
  puss.group.rotation.y = place.cat.ry;
  puss.group.scale.setScalar(place.cat.s);
  const mess = clutter(things, wide, place.sitter);
  const shade = shades(
    stage,
    tvs.sets.map((s) => ({ at: wide ? s.plan.wide : s.plan.tall, built: s.built })),
    [
      { x: place.sitter.x, z: place.sitter.z, w: 0.9 * place.sitter.s, d: 0.95 * place.sitter.s },
      { x: mess.bowl.x, z: mess.bowl.z, w: 0.22, d: 0.2 },
    ],
  );
  const rug = carpet(glow, shade.floor, FLOOR, low ? 9 : 12);
  rug.sitter.set(place.sitter.x, 0, place.sitter.z);
  const win = window_(stage, walls);
  win.group.position.set(place.window.x, place.window.y, -0.09);
  const lights = car(stage, glow, place.window, wide ? 5.4 : 2.4);
  const air = halos(tvs.sets);
  air.place();
  const motes = dust(tvs.sets, wide);
  rest.add(panelling(walls, wide), shade.wall, rug.mesh, win.group, lights.mesh, who.group, puss.group, mess.things, mess.corn, air.mesh, motes.pts);
  scene.add(tvs.group, rest);
  stage.onResize((w, h) => (motes.mat.uniforms.uSize.value = (h * stage.renderer.getPixelRatio()) / 30));

  const dir = director({
    stage,
    sets: tvs.sets,
    shared,
    rest,
    wide: () => wide,
    free: o.free,
    still,
    card: o.card,
    static_: (k) => sound.puff(2600, k * 0.5, 0.05 + k * 0.4, 0.5),
  });

  // the app's screens and the pictures, in the order they are needed
  const load = Object.entries(o.pics).map(async ([k, url]) => {
    const r = await fetch(url);
    if (r.ok) ctx.pics[k] = await createImageBitmap(await r.blob());
    if (still) wake(0.2);
  });
  void Promise.allSettled(load);

  let until = 0;
  let now = 0;
  /** Reduced motion draws only while something was just done. */
  function wake(s = 1) {
    until = Math.max(until, now + s);
    stage.wake();
  }
  let hot: TvSet | null = null;
  const point = (s: TvSet | null) => {
    if (hot === s) return;
    if (hot) hot.hotTo = 0;
    hot = s;
    if (s && dir.mode === "couch") {
      s.hotTo = 1;
      if (!still) s.snow = 0.35;
      who.look(s.at);
      tuneIn(sound, s.plan.ch);
    } else who.look(null);
    wake();
  };
  let words = "";
  const tell = () => {
    const show = dir.full?.show;
    if (dir.mode !== "channel" || !show) {
      words = "";
      return;
    }
    const say = show.say();
    const ok = show.ok();
    if (say + ok === words) return;
    words = say + ok;
    o.said(say, ok);
  };
  const setFor = (ch: number, item?: number) => tvs.sets.find((s) => s.plan.ch === ch && (item === undefined || s.plan.item === item)) ?? tvs.sets[0];

  let lit = 0;
  const frame = (dt: number, t: number) => {
    now = t;
    shared.uT.value = still ? 1 : t;
    dir.step(dt);
    if (dir.mode === "channel") {
      dir.full?.paint(t);
      dir.at.step(dt, still);
      tell();
      return !still || t < until;
    }
    tvs.sets.forEach((s) => s.step(dt, still));
    tvs.paint(t, dt, still);
    tvs.light();
    air.step();
    who.step(dt, t, still);
    puss.step(dt, t, still);
    mess.step(dt);
    lights.step(t, still);
    if (!still) motes.step(t);
    let r = 0;
    let g = 0;
    let b = 0;
    for (const s of glow.slots) {
      const a = s.half.x * s.half.y;
      r += s.color.r * a;
      g += s.color.g * a;
      b += s.color.b * a;
    }
    // what the lit rug and the room give back, warm whatever is on
    glow.uniforms.uBounce.value.setRGB(r * 0.62 + g * 0.12, g * 0.42 + r * 0.06, b * 0.3 + g * 0.05);
    lit = damp(lit, Math.min(1, (r + g + b) * 0.9), still ? 60 : 8, dt);
    scene.environmentIntensity = 0.07 + lit * 0.55;
    camera.updateMatrixWorld();
    glow.look(camera);
    return !still || t < until;
  };
  stage.frame(frame);

  // the pointer's place on the canvas, for shows, which are flat
  const p = { x: 0, y: 0 };
  const track = (e: PointerEvent) => {
    const r = env.canvas.getBoundingClientRect();
    p.x = e.clientX - r.left;
    p.y = e.clientY - r.top;
  };
  env.canvas.addEventListener("pointermove", track);
  env.canvas.addEventListener("pointerdown", track);

  const up = (n: { parent: unknown } | null, is: unknown): boolean => {
    for (let q = n; q; q = q.parent as typeof n) if (q === is) return true;
    return false;
  };
  const find = (ray: Raycaster): { what: Thing; point: Vector3 } | null => {
    if (dir.mode === "channel") {
      const show = dir.full?.show;
      const f = dir.full?.frame;
      return show && f ? { what: SHOW, point: ray.ray.origin } : null;
    }
    if (dir.mode !== "couch") return null;
    const hits = ray.intersectObjects([tvs.group, who.group, puss.group, mess.corn, mess.things, win.group], true);
    for (const h of hits) {
      if (up(h.object, who.group)) return { what: WHO.sitter, point: h.point };
      if (up(h.object, puss.group)) return { what: WHO.cat, point: h.point };
      if (h.object === mess.corn) return { what: WHO.corn, point: h.point };
      if (h.object === mess.things) {
        if (Math.hypot(h.point.x - mess.bowl.x, h.point.z - mess.bowl.z) < 0.16) return { what: WHO.corn, point: h.point };
        continue;
      }
      if (up(h.object, win.group)) return null;
      for (const s of tvs.sets) {
        if (h.object.parent !== s.group) continue;
        for (const k of s.knobs) if (h.object === k.mesh || Math.hypot(h.point.x - k.mesh.getWorldPosition(V).x, h.point.y - V.y) < k.knob.r * s.group.scale.x) return { what: knobOf(k), point: h.point };
        return { what: setOf(s), point: h.point };
      }
    }
    return null;
  };
  // one object for each thing, so the same thing is the same hover
  const SHOW: Thing = { show: true };
  const WHO = { sitter: { who: "sitter" }, cat: { who: "cat" }, corn: { who: "corn" } } as const;
  const V = who.group.position.clone();
  const memo = new Map<object, Thing>();
  const setOf = (s: TvSet) => memo.get(s) ?? (memo.set(s, { set: s }), memo.get(s)!);
  const knobOf = (k: Turn) => memo.get(k) ?? (memo.set(k, { knob: k }), memo.get(k)!);

  let turning: { k: Turn; a: number; cx: number; cy: number } | null = null;
  const offPointer = pointer<Thing>(stage, {
    find,
    look: (x, y) => !still && dir.lean(x, y),
    cursor: (w) => {
      if ("show" in w) return dir.full?.show.hover?.(p.x, p.y, dir.full.frame) ? "pointer" : "default";
      return "knob" in w ? "grab" : "pointer";
    },
    hover(w) {
      const s = w && "set" in w ? w.set : w && "knob" in w ? w.knob.set : null;
      point(s);
      o.over(s ? s.plan.ch : null, s?.plan.item);
    },
    tap(w) {
      if ("set" in w) {
        if (dir.on) o.pick(w.set.plan.ch, w.set.plan.item);
        else {
          dir.power(true);
          o.opened();
        }
      } else if ("who" in w) {
        if (w.who === "cat") {
          puss.poke();
          sound.knock(620, 0.25, 0.2);
        } else if (w.who === "corn") {
          mess.pop();
          sound.puff(1800, 0.6, 0.1);
        } else if (w.who === "sitter") {
          who.click();
          if (dir.on) dir.name();
          else {
            dir.power(true);
            o.opened();
          }
        }
      }
      wake(4);
    },
    grab(w) {
      if ("show" in w) {
        const f = dir.full;
        const took = !!f?.show.press?.(p.x, p.y, f.frame);
        if (took) wake(1.5);
        return took;
      }
      if (!("knob" in w)) return false;
      const c = w.knob.mesh.getWorldPosition(V).project(camera);
      turning = { k: w.knob, a: 0, cx: (c.x * 0.5 + 0.5) * size.w, cy: (0.5 - c.y * 0.5) * size.h };
      turning.a = Math.atan2(p.y - turning.cy, p.x - turning.cx);
      return true;
    },
    drag(w) {
      wake(1);
      if ("show" in w) return void dir.full?.show.drag?.(p.x, p.y, dir.full.frame);
      if (!turning) return;
      const a = Math.atan2(p.y - turning.cy, p.x - turning.cx);
      let da = a - turning.a;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      turning.a = a;
      const s = turning.k.angle;
      const was = Math.round(s.x / (Math.PI / 4));
      s.set(s.x + da);
      if (Math.round(s.x / (Math.PI / 4)) !== was) sound.knock(900, 0.4, 0.03);
      else if (turning.k.knob.does === "tune") sound.puff(2200 + Math.sin(s.x * 3) * 900, 0.15, 0.08);
    },
    drop(w) {
      wake(1.5);
      if ("show" in w) return void dir.full?.show.release?.();
      if (!turning) return;
      const s = turning.k.angle;
      // it settles on a channel, never between two
      s.to = turning.k.knob.does === "tune" ? Math.round(s.x / (Math.PI / 4)) * (Math.PI / 4) : s.x;
      turning = null;
    },
  });

  // channel 8 starts on a thing there is a picture of
  const shown = o.small.findIndex((_, i) => `small${i}` in o.pics);
  const go = (ch: number, item = ch === 8 && shown > 0 ? shown : undefined, cut = false) => {
    const s = setFor(ch, item);
    point(null);
    dir.go(s, makeShow(ch, ctx, { auto: false, item }), cut, () => new Screen(stage, s.show, 16, 16), () => {
      words = "";
      tell();
      tune(sound, ch);
    });
    wake(2);
  };

  if (o.start) {
    dir.begin();
    dir.sit();
    if (o.start.ch) go(o.start.ch, o.start.item, true);
  } else dir.begin();
  tvs.paint(0, 0, true);
  await stage.start();

  const world = {
    open: () => dir.mode === "card" && (dir.open(o.opened), wake(5)),
    skip: () => (dir.skip(), wake(2)),
    go,
    /** The channel that fills the view, 0 on the couch. */
    at: () => (dir.mode === "channel" || dir.mode === "in" ? dir.at.plan.ch : 0),
    back: () => (dir.back(() => (words = "")), wake(2)),
    power: (on: boolean) => (dir.power(on), sound.puff(on ? 1200 : 400, 0.7, 0.2), wake(2)),
    point: (ch: number | null) => dir.mode === "couch" && point(ch === null ? null : setFor(ch)),
    name: () => (dir.name(), wake(4)),
    act: () => (dir.full?.show.act?.(), wake(2)),
    key: (n: number) => (wake(2), dir.mode === "channel" && !!dir.full?.show.key?.(n)),
    sound: (on: boolean) => sound.set(on),
    refit: () => (dir.refit(), wake(1)),
    dispose() {
      offPointer();
      env.canvas.removeEventListener("pointermove", track);
      env.canvas.removeEventListener("pointerdown", track);
      sound.dispose();
      freeEnv();
      wood.dispose();
      name.texture.dispose();
      dir.dispose();
      dir.full?.dispose();
      Object.values(ctx.pics).forEach((b) => b?.close());
      stage.dispose();
    },
  };
  if (process.env.NODE_ENV === "development") {
    /** Run on without drawing, for stills. */
    const ff = (s: number) => {
      for (let i = 0; i < s * 30; i++) frame(1 / 30, now + 1 / 30);
    };
    Object.assign(window, { __world: { ...world, stage, tvs, dir, ctx, ff } });
  }
  return world;
}

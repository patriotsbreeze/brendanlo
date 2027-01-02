import { Color, NoToneMapping, type Raycaster } from "three";
import { clamp, damp, easeInOut, Spring } from "../../../_worlds/kit/motion";
import { makeStage } from "../../../_worlds/kit/stage";
import { font } from "../../../_worlds/kit/textures";
import type { WorldEnv } from "../../../_worlds/kit/useWorld";
import { makeCloth } from "./cloth";
import { makeFrames } from "./frames";
import { hand } from "./hand";
import { layout } from "./layout";
import { makeLight, SUN } from "./light";
import { makeOpening, nameOnBand } from "./opening";
import { DYES } from "./palette";
import { pickRibbon } from "./pick";
import { makePress } from "./press";
import { makePrints } from "./prints";
import { makeRoad } from "./road";
import { makeSatin } from "./satin";
import { shapes as makeShapes, W } from "./shapes";
import { makeSheets } from "./sheets";
import type { Data, StopId, Tell } from "./types";
import type { StoryId } from "../../../_worlds/ids";
import { makeWall } from "./wall";

/* The scene: one ribbon, one light, one backdrop. The page's own scroll is
 * the only thing that says how far the ribbon has been pulled; a drag, a
 * flick, a key and the little ribbon all just move the scroll. */

const FOV = 34;
/** The camera's distance: 10 units fill the height at z = 0. */
const FAR = 5 / Math.tan((FOV / 2) * (Math.PI / 180));

export const NARROW = "(max-width: 767px), (max-aspect-ratio: 4/5)";

export async function create(env: WorldEnv, data: Data, tell: Tell) {
  const stage = makeStage(env, { fov: FOV, near: 0.5, far: 90, room: false, shadows: false, tone: NoToneMapping });
  const { camera, scene, renderer } = stage;
  camera.position.z = FAR;
  const narrow = window.matchMedia(NARROW).matches;
  const family = await font(env.root, "--dark", 900);
  const size = () => ({ w: Math.max(1, env.canvas.clientWidth), h: Math.max(1, env.canvas.clientHeight) });
  const vwNow = () => (10 * size().w) / size().h;

  let set = makeShapes({ narrow, vw: vwNow() });
  const name = nameOnBand(env.root, size());
  const plan = layout({ data, shapes: set, family, narrow, vw: vwNow(), name: name ? [name(family, DYES.start.print)] : [] });
  const road = makeRoad(plan.stops);

  const light = makeLight({ low: 512, mid: 768, high: 1024 }[env.tier]);
  const frames = makeFrames();
  const field = new Color();
  const cloth = makeCloth();
  const shared = {
    uFrames: { value: frames.texture },
    uWidth: { value: W },
    uTravel: { value: 0 },
    ...cloth.uniforms,
    uSun: { value: SUN },
    uSunView: { value: light.view },
    uSunMap: { value: light.target?.texture ?? null },
    uField: { value: field },
  };
  const wall = makeWall(shared, light);
  const satin = makeSatin(shared, light, {
    cuts: plan.cuts,
    fronts: plan.parts.map((p) => new Color(DYES[p].front)),
    backs: plan.parts.map((p) => new Color(DYES[p].back)),
    ends: plan.ends,
    every: env.tier === "low" ? 2 : 1,
  });
  scene.add(wall.mesh, satin.mesh);
  const press = makePress();
  const sheets = makeSheets({ stage, frames, prints: makePrints(shared, light), plan, family, data, tell, cloth, press, far: FAR, reduced: env.reduced, light });

  const screen = () => size().h;
  const scrolled = () => window.scrollY / screen();
  const scrollTo = (v: number) => window.scrollTo(0, v * screen());

  // where we are
  const y = new Spring(0, 2.1, 0.86);
  let travel = NaN;
  const opening = makeOpening(env.root, size, FAR);
  if (env.reduced || scrolled() > 0.3) opening.skip();
  let told: StopId | null | undefined;
  let inked = "";
  let gone = false; // at the end, where the ordinary page comes up
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  let flick = 0; // screens of scroll a second
  let jump: { from: number; to: number; t: number; d: number } | null = null;


  const fit = () => {
    const vw = vwNow();
    set = makeShapes({ narrow, vw });
    for (const s of plan.stops) s.shape = set[s.part];
    light.fit(vw * 1.55, 15.5);
  };
  stage.onResize(fit);

  env.root.style.setProperty("--road", road.length.toFixed(3));

  y.set(scrolled());

  stage.frame((dt) => {
    let moving = false;
    if (jump) {
      jump.t = Math.min(1, jump.t + dt / jump.d);
      scrollTo(jump.from + (jump.to - jump.from) * easeInOut(jump.t));
      if (jump.t >= 1) jump = null;
      moving = true;
    } else if (Math.abs(flick) > 0.01) {
      scrollTo(scrolled() + flick * dt);
      flick *= Math.exp(-3.2 * dt);
      moving = true;
    }
    y.to = scrolled();
    if (env.reduced) y.set(y.to);
    else if (y.step(dt)) moving = true;
    if (!opening.done) {
      opening.step(dt);
      moving = true;
    }

    const w = road.at(y.x);
    const v = Number.isNaN(travel) ? 0 : (w.travel - travel) / dt;
    travel = w.travel;
    shared.uTravel.value = travel;
    if (cloth.step(dt, env.reduced ? 0 : v)) moving = true;
    if (sheets.step(dt, travel)) moving = true;

    if (!opening.done) frames.blend(w.a, w.b, w.k, opening.flat(), 1 - opening.let);
    else frames.blend(w.a, w.b, w.k, set.aside, sheets.open.x);

    // the backdrop, pulled across behind the ribbon
    const [A, B] = [DYES[w.from], DYES[w.to]];
    wall.u.uA.value.set(A.field);
    wall.u.uB.value.set(B.field);
    wall.u.uShadeA.value.set(A.shade);
    wall.u.uShadeB.value.set(B.shade);
    const reach = (vwNow() * 0.5 * (FAR + 9)) / FAR + 4.4;
    wall.u.uEdge.value = w.wipe > 0 ? reach - w.wipe * reach * 2 : 999;
    field.set(w.wipe > 0.5 ? B.field : A.field);
    wall.u.uCalm.value = clamp(sheets.open.x);
    if (light.target) light.draw(renderer);

    look.x = damp(look.x, look.tx, 4, dt);
    look.y = damp(look.y, look.ty, 4, dt);
    if (Math.abs(look.x - look.tx) + Math.abs(look.y - look.ty) > 0.002) moving = true;
    // past the end of the road the page is an ordinary one, and the ribbon scrolls away with it
    const past = Math.max(0, scrolled() - road.length) * 10;
    // and the little ribbon makes way for it a moment before
    const foot = scrolled() > road.length - 0.25;
    if (foot !== gone) env.root.toggleAttribute("data-past", (gone = foot));
    camera.position.set(look.x * 0.9, look.y * 0.55 - past, FAR);
    camera.lookAt(0, -past, 0);

    const here = road.stops[w.i].id;
    const at = w.away < 0.28 && (opening.done || opening.late || opening.let > 0.35) ? here : null;
    if (at !== told) tell.at((told = at));
    const ink = w.wipe > 0.5 ? w.to : w.from;
    if (ink !== inked) tell.field((inked = ink));
    const along = road.along(y.x);
    tell.along(along, road.stretch(along));
    return moving;
  });

  // ------------------------------------------------------------- the hand
  let pulling = false;
  const ribbon = (a: { ray: Raycaster }) =>
    pickRibbon(a.ray.ray, frames, plan.ends[0] - travel, plan.ends[1] - travel);

  const off = hand(stage, {
    down(a) {
      flick = 0;
      jump = null;
      pulling = false;
      if (sheets.down(a.ray.ray)) return true;
      const r = ribbon(a);
      if (r) {
        cloth.press(r.s, r.v);
        press.brush(0.4);
      }
      pulling = Boolean(r);
      return false;
    },
    move(a, pulled) {
      if (sheets.drag(a.ray.ray)) return;
      if (!pulling || !pulled || sheets.open.to > 0) return;
      // the ribbon stays under the finger
      const unit = (size().h / 10) * 1.05;
      const slope = Math.max(6, Math.abs(road.pull(scrolled())));
      scrollTo(scrolled() - a.dx / unit / slope);
      const r = ribbon(a);
      if (r) cloth.follow(r.s, r.v);
    },
    up(a, tapped, speed) {
      cloth.release();
      if (sheets.up()) return;
      if (tapped) {
        const r = ribbon(a);
        if (r?.front) sheets.tap(r.s + travel, r.v);
      } else if (pulling && !env.reduced) flick = clamp((-speed * 1000) / size().w, -3, 3) * 0.9;
      pulling = false;
    },
    hover(a) {
      if (!a) {
        cloth.hover(null);
        sheets.hover(null);
        return "";
      }
      const on = sheets.over(a.ray.ray);
      if (on) return on;
      const r = ribbon(a);
      cloth.hover(r && !env.reduced ? r : null);
      return sheets.hover(r?.front ? { u: r.s + travel, v: r.v } : null) ? "pointer" : r ? "grab" : "";
    },
    look(x, yy) {
      if (env.reduced) return;
      look.tx = x;
      look.ty = yy;
    },
  });

  const scroll = () => {
    if (!jump) flick *= Math.abs(flick) > 0.01 ? 1 : 0;
    stage.wake();
  };
  const stop = () => {
    jump = null;
    flick = 0;
  };
  window.addEventListener("scroll", scroll, { passive: true });
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });

  await sheets.first(road.at(y.x).travel);
  await stage.start();

  const world = {
    road,
    /** Pull the ribbon to a stop. */
    go(id: StopId, now = false) {
      const i = road.index(id);
      if (i < 0) return;
      const to = road.rest(i);
      const from = scrolled();
      if (now || env.reduced || Math.abs(to - from) < 0.02) {
        jump = null;
        scrollTo(to);
        if (now) y.set(to);
      } else jump = { from, to, t: 0, d: clamp(0.7 + Math.abs(to - from) * 0.16, 0.9, 2.6) };
      stage.wake();
    },
    /** One stop along, or back. */
    next(way: number) {
      const near = Math.round(road.along(jump ? jump.to : scrolled()));
      world.go(road.stops[clamp(near + way, 0, road.stops.length - 1)].id);
    },
    skip: () => opening.skip(),
    open: (story: StoryId, n: number) => sheets.show(story, n),
    close: () => sheets.show(null, 0),
    set: (name: string, value: number | string) => sheets.set(name, value),
    sound: (on: boolean) => press.sound(on),
    dispose() {
      off();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      sheets.dispose();
      press.dispose();
      frames.dispose();
      light.casters.traverse((o) => (o as { material?: { dispose(): void } }).material?.dispose());
      light.dispose();
      // the next scene may get this same context, and takes these to be as new
      const gl = renderer.getContext();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      stage.dispose();
    },
  };
  if (process.env.NODE_ENV === "development")
    Object.assign(window, {
      __world: {
        ...world,
        stage,
        sheets,
        cloth,
        /** jump to a scroll, in screens, with everything settled */
        put(v: number, open = 0) {
          opening.skip();
          stop();
          scrollTo(v);
          y.set(v);
          sheets.open.set(open);
          stage.wake();
        },
      },
    });
  return world;
}
export type RibbonWorld = Awaited<ReturnType<typeof create>>;

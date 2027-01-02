import { AmbientLight, BackSide, Fog, Mesh, MeshBasicMaterial, NeutralToneMapping, Plane, Raycaster, SphereGeometry, Vector3 } from "three";
import { STORY_IDS, type StoryId } from "../../../_worlds/ids";
import { clamp, damp, easeOut } from "../../../_worlds/kit/motion";
import { pointer } from "../../../_worlds/kit/pointer";
import { makeSound } from "../../../_worlds/kit/sound";
import { makeStage } from "../../../_worlds/kit/stage";
import { font } from "../../../_worlds/kit/textures";
import type { WorldEnv } from "../../../_worlds/kit/useWorld";
import { rig, type Rect, type Shot } from "./camera";
import { makeFx } from "./fx";
import { makeGame, type Say } from "./game";
import { COAT } from "../_components/theme";
import { makeGround } from "./ground";
import type { Hole, HoleId, Kit, Stop, Tap } from "./hole";
import { makeLook, wind } from "./look";
import { FLOOR } from "./physics";
import { home } from "./holes/home";

/* The whole course, put together. The page tells it where to be (go) and
 * passes on the buttons; it tells the page what happened as "golf" events on
 * the root. */

export type View = { hole: HoleId; open: boolean } | { stop: "takes"; n: number } | { stop: "club"; open: boolean };
export type Data = { shots: Record<string, string[]>; takes: string[]; cards: { id: string; name: string; src: string | null }[] };
export type Told = Say | { type: "swipe"; by: 1 | -1 } | { type: "card"; id: string } | { type: "go"; hole: HoleId };

/** Where each hole stands on the plaza. */
const PLOT: Record<HoleId, [number, number]> = {
  home: [0, 0],
  vizweight: [-9, -24],
  sidewalk: [8, -30],
  healthar: [27, -26],
  "pickle-ai": [16, -52],
  resource: [-8, -52],
  proteus: [34, -58],
  trading: [4, -82],
};
const STOPS: Record<"takes" | "club", [number, number]> = { takes: [44, -92], club: [78, -34] };
const MAKERS: Partial<Record<HoleId, () => Promise<(k: Kit) => Hole>>> = {
  vizweight: () => import("./holes/vizweight").then((m) => m.vizweight),
  sidewalk: () => import("./holes/sidewalk").then((m) => m.sidewalk),
  healthar: () => import("./holes/healthar").then((m) => m.healthar),
  "pickle-ai": () => import("./holes/pickle").then((m) => m.pickle),
  resource: () => import("./holes/resource").then((m) => m.resource),
  proteus: () => import("./holes/proteus").then((m) => m.proteus),
  trading: () => import("./holes/trading").then((m) => m.trading),
};

/** How far something has risen from the plaza, 0 to 1, and where to. */
type Rise = { up: number; to: number; delay: number };
type Built = { hole: Hole } & Rise;

export async function create(env: WorldEnv) {
  const stage = makeStage(env, { fov: 21, tone: NeutralToneMapping, exposure: 1, shadows: true, room: false });
  const { scene, camera, canvas } = { ...stage, canvas: env.canvas };
  const { reduced } = env;
  const look = makeLook(stage);
  // far off, the plaza fades into a wall of the same haze
  const fog = (scene.fog = new Fog("#f79bab", 60, 150));
  const haze = new Mesh(new SphereGeometry(20, 12, 8), new MeshBasicMaterial({ side: BackSide, fog: false, depthTest: false, depthWrite: false }));
  haze.renderOrder = -10;
  haze.frustumCulled = false;
  haze.onBeforeRender = () => {
    haze.position.copy(camera.position);
    haze.updateMatrixWorld();
  };
  scene.add(haze);
  scene.add(new AmbientLight("#ffc9d8", 0.35));
  const plaza = makeGround(stage, fog, haze.material);
  const data = JSON.parse(env.root.dataset.golf ?? "{}") as Data;
  const [club, cabin] = await Promise.all([font(env.root, "--club"), font(env.root, "--cabin", 600)]);
  const fx = makeFx(look, reduced);
  const sound = makeSound();
  const kit: Kit = { stage, look, fx, sound, club, cabin, shots: data.shots ?? {}, reduced };
  const tell = (t: Told) => env.root.dispatchEvent(new CustomEvent<Told>("golf", { detail: t }));

  const cam = rig(camera, reduced);
  const game = makeGame(kit, tell);
  scene.add(fx.group, game.group);

  const built = new Map<HoleId, Built>();
  const stops = new Map<"takes" | "club", { stop: Stop } & Rise>();
  let view: View = { hole: "home", open: false };
  let painted: HoleId | "takes" | "club" = "home";
  let live = false;
  let touched = 0;
  let clock = 0;

  function add(id: HoleId, make: (k: Kit) => Hole) {
    const hole = make(kit);
    const [x, z] = PLOT[id];
    hole.group.position.set(x, 0, z);
    hole.group.visible = false;
    scene.add(hole.group);
    built.set(id, { hole, up: 0, to: 0, delay: 0 });
    return hole;
  }

  function addStop(id: "takes" | "club", stop: Stop) {
    const [x, z] = STOPS[id];
    stop.group.position.set(x, 0, z);
    stop.group.visible = false;
    scene.add(stop.group);
    stops.set(id, { stop, up: 0, to: 0, delay: 0 });
    return stop;
  }

  // ---------------------------------------------------------------- framing

  const wide = () => stage.size.w > 820 && stage.size.w > stage.size.h * 0.95;
  /** The part of the screen the page has left empty for the view it shows. */
  function room(name: string): Rect {
    const el = env.root.querySelector<HTMLElement>(`[data-free="${name}"]`);
    const cv = canvas.getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    if (!r || r.width < 40 || r.height < 40) return { x0: 20, y0: 20, x1: stage.size.w - 20, y1: stage.size.h - 20 };
    return { x0: r.left - cv.left, y0: r.top - cv.top, x1: r.right - cv.left, y1: r.bottom - cv.top };
  }
  // where they stand, not where they are while still rising
  const placed = (g: { position: Vector3 }, pts: Vector3[]) => pts.map((p) => p.clone().setX(p.x + g.position.x).setZ(p.z + g.position.z));

  function shot(v: View): Shot {
    const w = wide();
    if ("hole" in v) {
      const h = built.get(v.hole)?.hole;
      const rect = room(v.open ? "open" : v.hole === "home" ? "home" : "hole");
      const strip = !w && Boolean(h?.low) && rect.y1 - rect.y0 < 260;
      h?.strip?.(strip);
      if (h)
        return {
          pts: placed(h.group, v.open ? h.close : w ? h.frame : ((strip ? h.low : h.tall) ?? h.frame)),
          yaw: v.hole === "home" ? (w ? 0.62 : 0.42) : w ? (h.yaw ?? 0.66) : 0.2,
          pitch: v.hole === "home" ? (w ? 0.55 : 0.6) : w ? 0.74 : 0.92,
          rect,
        };
    }
    else {
      const t = stops.get(v.stop)?.stop;
      if (t) return { pts: placed(t.group, t.frame("n" in v ? v.n : 0, w)), yaw: t.yaw[w ? 0 : 1], pitch: t.pitch[w ? 0 : 1], rect: room("open" in v && v.open ? "open" : v.stop) };
    }
    // not built yet: look at the bare plaza where it will be
    const [x, z] = "hole" in v ? PLOT[v.hole] : STOPS[v.stop];
    return { pts: [new Vector3(x - 5, 0, z + 5), new Vector3(x + 5, 0, z - 5)], yaw: 0.6, pitch: 0.7, rect: room("hole") };
  }

  const v3 = new Vector3();
  function light(s: Shot, cut: boolean) {
    // the sun follows the picture, so its shadows stay sharp
    let r = 5;
    const mid = s.pts.reduce((a, p) => a.add(p), new Vector3()).multiplyScalar(1 / s.pts.length);
    for (const p of s.pts) r = Math.max(r, p.distanceTo(mid));
    sunTo.at.copy(mid).setY(0);
    sunTo.r = r * 1.25 + 3;
    if (cut) {
      sunAt.at.copy(sunTo.at);
      sunAt.r = sunTo.r;
    }
  }
  const sunTo = { at: new Vector3(), r: 14 };
  const sunAt = { at: new Vector3(), r: 14 };
  function sun(dt: number): boolean {
    const d = sunAt.at.distanceTo(sunTo.at) + Math.abs(sunAt.r - sunTo.r);
    sunAt.at.lerp(sunTo.at, 1 - Math.exp(-3.4 * dt));
    sunAt.r = damp(sunAt.r, sunTo.r, 3.4, dt);
    const cs = look.sun.shadow.camera;
    look.sun.target.position.copy(sunAt.at);
    look.sun.position.copy(sunAt.at).add(v3.set(-0.62, 0.7, 0.46).multiplyScalar(40));
    cs.left = cs.bottom = -sunAt.r;
    cs.right = cs.top = sunAt.r;
    cs.near = 1;
    cs.far = 90;
    cs.updateProjectionMatrix();
    return d > 0.01;
  }

  /** Holes near the picture stand up; one under the words lies down flat. */
  function stand(now: boolean) {
    const s = shot(view);
    const here = "hole" in view ? view.hole : null;
    let n = 0;
    for (const [id, b] of built) {
      const want = id === here || (here !== null && wide() && near(id, here) && !covers(b.hole, s));
      if (want !== b.to > 0.5) {
        b.to = want ? 1 : 0;
        b.delay = want && !now ? n++ * 0.07 : 0;
      }
      if (now) b.up = b.to;
    }
    for (const [id, b] of stops) {
      b.to = "stop" in view && view.stop === id ? 1 : 0;
      b.delay = 0;
      if (now) b.up = b.to;
    }
  }
  const near = (id: HoleId, here: HoleId) => Math.hypot(PLOT[id][0] - PLOT[here][0], PLOT[id][1] - PLOT[here][1]) < (here === "home" ? 34 : 30);
  function covers(h: Hole, s: Shot): boolean {
    // roughly: is it to the left of the free part, where the words are
    const right = new Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw));
    const mine = h.group.position.dot(right);
    const least = Math.min(...s.pts.map((p) => p.dot(right)));
    return mine - 3.4 < least - 1.5;
  }

  function go(v: View, cut = false) {
    const was = view;
    view = v;
    touched = clock;
    if (!live) return;
    if ("stop" in v) stops.get(v.stop)?.stop.turn("n" in v ? v.n : 0, wide(), cut || reduced || !("stop" in was && was.stop === v.stop));
    const s = shot(v);
    low = s.rect.y1;
    cam.lean(1);
    cam.go(s, cut);
    light(s, cut);
    stand(cut || reduced);
    const h = "hole" in v ? (built.get(v.hole)?.hole ?? null) : null;
    const spot = "hole" in v ? v.hole : v.stop;
    if (spot !== painted) {
      const [x, z] = spot === "takes" || spot === "club" ? STOPS[spot] : PLOT[spot];
      plaza.paint(COAT[spot] ?? "pink", x, z, cut || reduced);
      painted = spot;
    }
    const same = "hole" in was && "hole" in v && was.hole === v.hole;
    // back from a project whose hole is done: a new ball
    const done = game.phase === "in" && "open" in v && !v.open;
    if (!same || game.hole !== h || done) game.play(h, reduced ? 0 : 0.35);
    stage.wake();
  }

  // ---------------------------------------------------------------- touching

  const floor = new Plane(new Vector3(0, 1, 0), 0);
  const ground = (ray: Raycaster, out: Vector3) => ray.ray.intersectPlane(floor, out);
  const from = new Vector3();
  const to = new Vector3();
  const eye = new Vector3();
  let start = { x: 0, y: 0 };
  let far = 0;
  type Thing = Tap | "ground";
  const tapAt = (ray: Raycaster): Tap | null => {
    const h = "hole" in view ? built.get(view.hole)?.hole : stops.get(view.stop)?.stop;
    let best: Tap | null = null;
    let near = 1e9;
    for (const t of h?.taps ?? []) {
      v3.copy(t.at).add(h!.group.position);
      const d = ray.ray.distanceSqToPoint(v3);
      const k = v3.distanceTo(ray.ray.origin);
      if (d < t.r * t.r && k < near) {
        near = k;
        best = t;
      }
    }
    return best;
  };
  const off = pointer<Thing>(stage, {
    find(ray) {
      const p = new Vector3();
      if (!ground(ray, p)) return null;
      return { what: tapAt(ray) ?? "ground", point: p };
    },
    look(x, y) {
      touched = clock;
      cam.look(x, y);
      if (ground(new Raycaster(camera.position, v3.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize()), eye)) {
        const h = built.get("home")?.hole.group;
        if (h) h.userData.eye = eye.setY(1.2);
      }
      stage.wake();
    },
    hover: (what) => {
      if ("stop" in view) stops.get(view.stop)?.stop.over?.(what === "ground" ? null : what);
    },
    cursor: (what) => (what === "ground" ? (game.phase === "wait" && "hole" in view && !view.open ? "grab" : "default") : "pointer"),
    grab(_what, p, m) {
      touched = clock;
      from.copy(p);
      start = { x: m.x, y: m.y };
      far = 0;
      return true;
    },
    drag(_what, m) {
      touched = clock;
      far = Math.max(far, Math.hypot(m.x - start.x, m.y - start.y));
      if (!("hole" in view) || view.open || game.phase !== "wait" || far < 8) return;
      if (ground(m.ray, to)) game.pull(to.x - from.x, to.z - from.z);
    },
    drop(what, m) {
      const dx = m.x - start.x;
      if (far < 8) {
        game.cancel();
        if (what !== "ground") {
          what.go(from.clone());
        }
        return;
      }
      if ("hole" in view && !view.open) {
        if (m.event.type === "pointercancel") game.cancel();
        else game.putt();
      } else if (Math.abs(dx) > 50) tell({ type: "swipe", by: dx < 0 ? 1 : -1 });
    },
  });

  // ---------------------------------------------------------------- the loop

  const frame = (dt: number, t: number) => {
    clock = t;
    let busy = cam.step(dt);
    if (sun(dt)) busy = true;
    if (plaza.step(dt)) busy = true;
    // the motors rest when nobody has touched anything for a while
    const idle = t - touched > 45;
    const play = game.phase === "roll" || game.phase === "swing" || game.phase === "drop";
    const run = !idle && !(("open" in view) && view.open && !wide()) && (!reduced || play);
    if (run && !reduced) wind.value += dt;
    if (game.step(dt, run)) busy = true;
    const ball = game.ball();
    /** Up out of the ground with a bounce, or back into it. True while moving. */
    const rise = (b: Rise, g: { visible: boolean; scale: Vector3; position: Vector3 }): boolean => {
      if (b.delay > 0) {
        b.delay -= dt;
        return true;
      }
      const moving = b.up !== b.to;
      if (moving) b.up = clamp(b.up + (dt / (b.to ? 0.62 : 0.28)) * (b.to ? 1 : -1));
      g.visible = b.up > 0.001;
      const k = b.to ? 1 + 2.7 * (b.up - 1) ** 3 + 1.7 * (b.up - 1) ** 2 : easeOut(b.up);
      g.scale.set(0.94 + 0.06 * k, Math.max(0.001, k), 0.94 + 0.06 * k);
      g.position.y = FLOOR * (1 - k);
      return moving;
    };
    for (const [id, b] of built) {
      if (rise(b, b.hole.group)) busy = true;
      if (b.hole.group.visible && b.hole.draw(dt, t, id === game.hole?.id ? ball : null, run)) busy = true;
    }
    for (const b of stops.values()) {
      if (rise(b, b.stop.group)) busy = true;
      if (b.stop.group.visible && b.stop.draw(dt, t, run)) busy = true;
    }
    if (ball && game.hole && "hole" in view && !view.open) {
      const d = Math.min(...game.hole.field.cups.map((c) => Math.hypot(ball.x - c.x, ball.z - c.z)));
      cam.lean(game.phase === "in" || (game.phase === "roll" && d < 1.6) ? 0.9 : 1);
    }
    hint();
    return busy || run;
  };
  stage.frame(frame);

  // "Drag back, let go" sits by the ball until the first putt
  const note = env.root.getElementsByClassName("hint-by-ball");
  let low = 1e4; // the foot of the free part
  function hint() {
    const el = note[0] as HTMLElement | undefined;
    if (!el) return;
    const on = game.phase === "wait" && (!game.aiming || env.root.dataset.keyed !== undefined) && "hole" in view && !view.open;
    const b = game.ball();
    if (on && b && game.hole) {
      v3.set(b.x + game.hole.group.position.x, b.y, b.z + game.hole.group.position.z).project(camera);
      const x = clamp(((v3.x + 1) / 2) * stage.size.w - el.offsetWidth / 2, 12, stage.size.w - el.offsetWidth - 12);
      // under the ball, but never over the buttons below the picture
      const y = Math.min(((1 - v3.y) / 2) * stage.size.h + (wide() ? 74 : 22), low - el.offsetHeight);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    el.style.opacity = on ? "1" : "0";
  }
  const unsize = stage.onResize((w, h) => {
    cam.resize(w, h);
    if (live) {
      const s = shot(view);
      low = s.rect.y1;
      cam.go(s, true);
      light(s, true);
      stand(true);
    }
  });

  // ---------------------------------------------------------------- opening

  add("home", home);
  live = true;
  cam.resize(canvas.clientWidth, canvas.clientHeight);
  {
    const s = shot(view);
    low = s.rect.y1;
    cam.go(s, true);
    light(s, true);
    sun(1);
    stand(false);
    built.get("home")!.hole.group.visible = true;
  }
  await stage.start();
  game.play(built.get("home")!.hole, 1.1);

  let dead = false;
  void (async () => {
    for (const id of STORY_IDS) {
      const m = MAKERS[id as StoryId];
      if (!m || dead) continue;
      const make = await m();
      if (dead) return;
      const h = add(id, make);
      h.group.visible = true;
      await stage.renderer.compileAsync(h.group, camera, scene);
      h.group.visible = false;
      if (dead) return;
      if ("hole" in view && view.hole === id) go(view);
      else stand(false);
      stage.wake();
    }
    const [{ takes }, { shop }] = await Promise.all([import("./takes"), import("./shop")]);
    if (dead) return;
    for (const [id, stop] of [
      ["takes", takes(kit, data.takes ?? [])],
      ["club", shop(kit, data.cards ?? [], (card) => tell({ type: "card", id: card }))],
    ] as const) {
      addStop(id, stop).group.visible = true;
      await stage.renderer.compileAsync(stop.group, camera, scene);
      stop.group.visible = false;
      if (dead) return;
      if ("stop" in view && view.stop === id) go(view, true);
    }
    env.root.dataset.built = "";
  })();

  const api = {
    go,
    game,
    sound,
    touch() {
      touched = clock;
      stage.wake();
    },
    dispose() {
      dead = true;
      off();
      unsize();
      sound.dispose();
      look.env.dispose();
      stage.dispose();
    },
  };
  if (process.env.NODE_ENV === "development") {
    // for tests on a machine too slow to wait: run on n frames without drawing
    const skip = (n: number) => {
      for (let i = 0; i < n; i++) frame(1 / 30, clock + 1 / 30);
      stage.wake();
    };
    Object.assign(window, { __world: { go, game, stage, built, stops, cam, skip } });
  }
  return api;
}
export type Golf = Awaited<ReturnType<typeof create>>;

import { DirectionalLight, Group, NoToneMapping, Vector3, type InstancedMesh, type Mesh, type Raycaster } from "three";
import { pointer } from "../../../_worlds/kit/pointer";
import { makeSound } from "../../../_worlds/kit/sound";
import { makeStage } from "../../../_worlds/kit/stage";
import { picture } from "../../../_worlds/kit/textures";
import type { WorldEnv } from "../../../_worlds/kit/useWorld";
import { TALL } from "./arch";
import { feast, strings } from "./gl/feast";
import { face } from "./gl/fonts";
import { ground, mirror } from "./gl/ground";
import { critters } from "./gl/critters";
import { makeHand } from "./gl/hand";
import { bulbs, lamps } from "./gl/lights";
import type { Kit, Pane } from "./gl/lot";
import { brush, paint, shared, SUN } from "./gl/paint";
import { frame } from "./gl/framing";
import type { Shop, Tools } from "./gl/shop";
import { SHOPS } from "./gl/shops/index";
import { sky } from "./gl/sky";
import { street } from "./gl/street";
import { switches } from "./gl/switches";
import { trees } from "./gl/trees";
import { makeWalk, type Stop } from "./gl/walk";
import { windows } from "./gl/windows";
import type { Pack, StopId, Street, Talk } from "./talk";

/* The block: puts the street together, walks it, and passes presses on. */

/** After this long with nobody touching anything the wind drops and drawing stops. */
const RESTLESS = 25;

/** Frames this long mean there is no graphics card behind them, or none to speak of. */
const CRAWL = 200;
/** A turn for the page between two big pieces of work, so the opening keeps moving and a press gets through. */
const breathe = () => new Promise<void>((f) => setTimeout(f));

type Thing = { shop: Shop; key: string; n: number } | { pane: Pane } | { poke: number } | { phone: true };

export async function create(env: WorldEnv, pack: Pack, talk: Talk): Promise<Street> {
  const stage = makeStage(env, { fov: 40, near: 0.15, far: 420, tone: NoToneMapping, shadows: env.tier !== "low", room: 0.55 });
  const { scene, renderer, camera } = stage;
  // drawn by the processor: start with the light version, not after a minute of waiting
  const gl = renderer.getContext();
  const card = gl.getExtension("WEBGL_debug_renderer_info");
  const patient = /[?&]backoff=off\b/.test(window.location.search);
  let plain = !patient && /swiftshader|llvmpipe|software|basic render/i.test(card ? String(gl.getParameter(card.UNMASKED_RENDERER_WEBGL)) : "");
  const low = env.tier === "low" || plain;
  if (low) renderer.shadowMap.enabled = false;
  const [sign, fat, deco, round, hand] = await Promise.all([face(env.root, "--sign", 800), face(env.root, "--fat", 400), face(env.root, "--deco", 400), face(env.root, "--round", 400), face(env.root, "--hand", 400)]);
  shared.uBrush.value = brush();
  shared.uWind.value = env.reduced ? 0 : 1;
  const root = new Group();
  scene.add(root, camera);
  const kit: Kit = { stage, street: root, skin: paint(), bulbs: [], glows: [], panes: [], fonts: { sign, fat, deco, round, hand }, low };

  // ---- the street
  root.add(sky());
  const road = ground(kit);
  const shape = window.innerWidth / window.innerHeight < TALL ? "tall" : "wide";
  feast(kit, shape);
  strings(kit);
  street(kit);
  trees(kit);

  // ---- what you carry, and the shops
  const sound = makeSound();
  const phone = makeHand(stage, { reduced: env.reduced, shots: pack.shots, wide: ["resource", "trading"], ...frame, change: talk.phone });
  const tools: Tools = {
    kit,
    pack,
    reduced: env.reduced,
    sound,
    camera,
    say: talk.say,
    screen: phone.screen,
    glance: phone.glance,
    phoneAt: phone.where,
    picture: (url) => picture(stage, url),
    zoom: (s) => walk.zoom(s),
    go: talk.go,
  };
  const shops: (Shop & { lamp: number })[] = [];
  for (const { make, lamp } of SHOPS) {
    await breathe();
    shops.push(Object.assign(await make(tools), { lamp }));
  }
  bulbs(kit, kit.skin);
  const panes = windows(kit);
  const others = critters(kit, { reduced: env.reduced, sound });
  const light = switches(env.reduced);

  // ---- the last of the sun
  const sun = new DirectionalLight(0xffffff, 1);
  sun.castShadow = !low;
  sun.shadow.mapSize.set(2048, 1024);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -4, near: 1, far: 90 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  renderer.shadowMap.autoUpdate = false;
  let shadeAt = 1e3;

  // ---- the walk
  const start: Stop = { id: "start", at: [0, 0, 0], w: 1, h: 1, yaw: 0 };
  const stops = [start, ...shops.map((s) => s.stop)];
  const seen = new Set<number>();
  let here = -1;
  const cut = () => {
    if (!env.reduced) return;
    env.canvas.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
  };
  const walk = makeWalk(stage, {
    stops,
    shape,
    free: frame.shop,
    holds: () =>
      stops.map((s) => {
        const el = env.root.querySelector<HTMLElement>(`[data-stop="${s.id}"]`);
        if (!el) return { from: 0, to: 0 };
        const r = el.getBoundingClientRect();
        const top = r.top + window.scrollY;
        const vh = window.innerHeight;
        return { from: top, to: Math.max(top + 1, top + r.height - vh * (stage.size.w < 768 ? 0.95 : 1)) };
      }),
    reduced: env.reduced,
    cut,
    arrive(i) {
      shops[here - 1]?.leave?.();
      here = i;
      const id = stops[i].id as StopId;
      phone.arrive(id);
      shops[i - 1]?.arrive?.(!seen.has(i));
      seen.add(i);
      talk.here(id);
    },
  });

  // ---- presses
  const find = (ray: Raycaster) => {
    if (phone.shown && ray.intersectObjects(phone.hits, false)[0]) return { what: { phone: true } as Thing, point: camera.position };
    if (phone.up) return null;
    const shop = shops[here - 1];
    const h = shop && ray.intersectObjects(shop.hits.filter((o) => !o.userData.off), false)[0];
    if (h) return { what: { shop, key: h.object.userData.key as string, n: h.object.userData.n as number } as Thing, point: h.point };
    const c = ray.intersectObjects(others.hits, false)[0];
    if (c && c.distance < 16) return { what: { poke: c.object.userData.n as number } as Thing, point: c.point };
    const w = panes.find(ray.ray);
    return w ? { what: { pane: w.pane } as Thing, point: w.at } : null;
  };
  let hovered: Shop | null = null;
  const unpoint = pointer<Thing>(stage, {
    find,
    look(x, y) {
      walk.look(x, y);
      phone.look(x, y);
      stage.wake();
    },
    hover(t) {
      const s = t && "shop" in t ? t : null;
      if (hovered && hovered !== s?.shop) hovered.hover?.(null, 0);
      hovered = s?.shop ?? null;
      s?.shop.hover?.(s.key, s.n);
    },
    tap(t, at) {
      if ("phone" in t) return phone.up ? phone.down() : phone.show(stops[here].id as StopId, -1);
      if ("pane" in t) {
        panes.flip(t.pane);
        sound.puff(1500, 0.4, 0.02);
      } else if ("poke" in t) others.press(t.poke);
      else t.shop.tap?.(t.key, t.n, at);
    },
    grab: (t, at, m) => ("shop" in t ? (t.shop.grab?.(t.key, t.n, at, m) ?? false) : false),
    drag: (t, m) => "shop" in t && t.shop.drag?.(m),
    drop: (t, m) => "shop" in t && t.shop.drop?.(m),
    cursor: (t) => ("shop" in t && t.shop.grip?.(t.key, t.n) ? "grab" : "pointer"),
  });
  // dragging the street itself walks along it (a finger already scrolls)
  let from: { x: number; y: number } | null = null;
  const stroll = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (e.type === "pointerdown") {
      if (e.button || env.canvas.style.cursor) return;
      if (phone.up) phone.down();
      from = { x: e.clientX, y: e.clientY };
      env.canvas.setPointerCapture(e.pointerId);
      env.canvas.style.cursor = "grabbing";
    } else if (e.type === "pointermove" && from) {
      const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
      window.scrollBy({ top: -(Math.abs(dx) > Math.abs(dy) ? dx : dy) * 2.4, behavior: "instant" });
      from = { x: e.clientX, y: e.clientY };
    } else if (from && e.type !== "pointermove") {
      from = null;
      env.canvas.style.cursor = "";
    }
  };
  const kinds = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
  for (const k of kinds) env.canvas.addEventListener(k, stroll);
  let still = 0;
  const stir = () => {
    still = 0;
    stage.wake();
  };
  const stirs = ["pointermove", "pointerdown", "keydown", "scroll"] as const;
  for (const k of stirs) window.addEventListener(k, stir, { passive: true });

  // ---- each frame
  const near = lamps(kit);
  const glass = low ? null : mirror(stage, [road]);
  glass?.compile();
  // fewer pixels and no reflections where frames crawl: the kit only counts
  // frames that are slow, not ones slower than that
  const lighten = () => renderer.setPixelRatio(window.innerWidth < 768 ? 1 : 0.6);
  const unsize = stage.onResize(() => plain && lighten());
  let crawled = 0;
  let before = 0;
  let going = false;
  const pace = () => {
    if (plain || patient) return;
    const now = performance.now();
    const ms = now - before;
    before = now;
    // (the first frames also load every picture, a hidden tab is not a slow one, and
    // after a rest there is no frame to count from)
    if (!going || renderer.info.render.frame < 8 || ms > 4000) return;
    crawled = ms > CRAWL ? crawled + 1 : 0;
    if (crawled < 3) return;
    plain = true;
    shared.uMirrorOn.value = 0;
    lighten();
  };
  const v = new Vector3();
  let free: null | (() => void) = null;
  stage.frame((dt, t) => {
    pace();
    still += dt;
    if (!env.reduced) shared.uWind.value = Math.max(0, Math.min(1, (RESTLESS - still) / 4));
    shared.uTime.value = t;
    let live = !env.reduced && still < RESTLESS;
    live = walk.step(dt) || live;
    free?.();
    camera.updateMatrixWorld();
    const place = walk.place;
    shops.forEach((s, i) => {
      if (place > i + 0.42) light.turn(s.lamp);
    });
    live = light.step(dt) || live;
    let moved = false;
    shops.forEach((s, i) => {
      if (Math.abs(place - i - 1) < 1.1) moved = (s.step?.(dt, t, Math.round(place) === i + 1) ?? false) || moved;
    });
    moved = others.step(dt, t, camera.position) || moved;
    live = phone.step(dt) || moved || live;
    camera.getWorldDirection(v).multiplyScalar(6).add(camera.position);
    near(v);
    // the shadow map is only drawn again when its ground or something in it moved
    const z = Math.round((v.z - 6) / 3) * 3;
    if (z !== shadeAt || moved) {
      shadeAt = z;
      sun.target.position.set(0, 0, z);
      sun.position.copy(sun.target.position).addScaledVector(SUN, 55);
      renderer.shadowMap.needsUpdate = true;
    }
    going = live && still < RESTLESS * 3;
    return going;
  });
  let bare = false;
  stage.drawWith(() => {
    // the phone is in your hand, not in the puddles
    const held = phone.root.visible;
    phone.root.visible = false;
    if (!plain) glass?.draw();
    phone.root.visible = held && !bare;
    renderer.render(scene, camera);
  });

  if (process.env.NODE_ENV === "development")
    Object.assign(window, {
      __world: {
        cam(x: number, y: number, z: number, yaw: number, pitch = 0, fov = 40) {
          free = () => {
            camera.clearViewOffset();
            camera.position.set(x, y, z);
            camera.rotation.set((pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0, "YXZ");
            camera.fov = fov;
            camera.updateProjectionMatrix();
          };
          stage.wake();
        },
        loose() {
          free = null;
          stage.wake();
        },
        /** Stand at a stop at once, its lights on. */
        stand(id: string) {
          free = null;
          const i = stops.findIndex((q) => q.id === id);
          const el = env.root.querySelector<HTMLElement>(`[data-stop="${id}"]`);
          if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
          walk.go(i);
          stage.wake();
        },
        /** Put the phone away, for a picture of the shop alone. */
        bare() {
          bare = true;
          stage.wake();
        },
        all: () => shops.forEach((s) => light.turn(s.lamp)),
        /** The heaviest meshes, to see where the triangles go. */
        tally() {
          const out: [string, number][] = [];
          scene.traverse((o) => {
            const m = o as Mesh;
            if (!m.isMesh) return;
            const g = m.geometry;
            const n = ((g.index?.count ?? g.attributes.position.count) / 3) * ((m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).count : 1);
            g.computeBoundingSphere();
            const c = g.boundingSphere!.center;
            out.push([`${g.type} ${m.parent?.position.z.toFixed(0)} ${c.x.toFixed(0)},${c.y.toFixed(0)},${c.z.toFixed(0)} r${g.boundingSphere!.radius.toFixed(1)}`, Math.round(n)]);
          });
          return out.sort((a, b) => b[1] - a[1]).slice(0, 34);
        },
        info: () => ({ ...renderer.info.render, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }),
      },
    });
  await stage.start();

  const index = (id: StopId) => stops.findIndex((s) => s.id === id);
  return {
    act(id, what, arg = -1) {
      shops[index(id) - 1]?.act?.(what, arg);
      stir();
    },
    show(id, shot) {
      phone.show(id, shot);
      stir();
    },
    down() {
      phone.down();
      walk.zoom(null);
      stir();
    },
    sound: (on) => sound.set(on),
    dispose() {
      for (const k of kinds) env.canvas.removeEventListener(k, stroll);
      for (const k of stirs) window.removeEventListener(k, stir);
      unpoint();
      unsize();
      walk.dispose();
      glass?.dispose();
      phone.dispose();
      sound.dispose();
      stage.dispose();
    },
  };
}

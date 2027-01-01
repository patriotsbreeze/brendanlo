import { Color, CylinderGeometry, Group, Mesh, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, Vector2, Vector3 } from "three";
import { HEALTHAR, SIDEWALK } from "../../exp/_data/facts";
import { makeBlocks, makeCity, makeRing } from "../../_world/city";
import { HUE, bin, lit, makeBody, makeCart, makeCourt, makePlate, makeScrap, shadows, span } from "../../_world/props";
import { daylight, makePhone, makeRenderer, screens, type StageOpts } from "../../_world/stage";
import { GRID } from "../../_world/street";


/* /exp1: one world, five sizes. The plate is on a cafe table, the table is by
 * a pickleball court, the court is on a lot off 47th street, and the lot is
 * in manhattan. The page scrolls and the camera only ever pulls back, from
 * about 50 cm across to about 20 km.
 *
 * Everything is in metres. 40,000 to one is too much for one camera, so the
 * camera stays a unit from what it looks at and the world is scaled by
 * 1 / distance instead; light, shadows and the near plane then never change.
 * Distance eases in log space, and the point looked at moves in step with
 * the distance itself, which is what makes it read as one straight pull.
 *
 * The phone is not in the world: it keeps its size while the world shrinks
 * behind it, and shows the app of whatever is in front of you. */

export type Shot = {
  id: string;
  /** what the camera looks at (metres), and from how far */
  at: [number, number, number];
  d: number;
  yaw: number;
  pitch: number;
  /** the app's captures, in order, for the phone */
  screens: string[];
};

export const SHOTS: Omit<Shot, "screens">[] = [
  { id: "vizweight", at: [-3.45, 0.77, 5.3], d: 1.02, yaw: 8, pitch: 44 },
  { id: "healthar", at: [-0.9, 0.1, 5.85], d: 4.6, yaw: 10, pitch: 46 },
  { id: "resource", at: [2.6, 0.45, 5.7], d: 4.6, yaw: -16, pitch: 32 },
  { id: "pickle-ai", at: [0, 0.3, 0.5], d: 23, yaw: -14, pitch: 33 },
  { id: "sidewalk", at: [GRID.cart[0], 0, GRID.cart[2]], d: 640, yaw: 18, pitch: 42 },
  { id: "city", at: [-1500, 0, 2700], d: 25500, yaw: 0, pitch: 60 },
];

export type View = {
  /** the page's first screen, his name over the plate */
  intro: boolean;
  /** which shot, how far through its hold (0..1), how far to the next (0..1) */
  i: number;
  hold: number;
  go: number;
};

export type Pull = {
  set(v: View): void;
  point(x: number, y: number): void;
  press(down: boolean): void;
  statuses(s: string[]): void;
  /** Is this client point on the manikin's chest? */
  onChest(x: number, y: number): boolean;
  dispose(): void;
};

const FOV = 30;
const D = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createPull(
  canvas: HTMLCanvasElement,
  o: StageOpts & { shots: Shot[]; near: number[]; onWidth(m: number): void; onReady(): void },
): Pull {
  const { renderer, env, pace, dispose: drop } = makeRenderer(canvas, o);
  const { own, dispose } = bin();
  const scene = new Scene();
  scene.background = new Color(HUE.city);
  const camera = new PerspectiveCamera(FOV, 1, 0.03, 60);
  const { sun } = daylight(scene, 1.15, o.tier === "high" ? 2048 : 1024);
  const root = new Group();
  scene.add(root);

  // ---- the lot
  const lot = new Group();
  root.add(lot);
  const pad = new Mesh(own(new PlaneGeometry(58, 62)), own(lit(HUE.pickle)));
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = -0.005;
  pad.receiveShadow = true;
  lot.add(pad);
  const court = makeCourt();
  lot.add(court.group, court.app);

  // the table: vizweight's orange, on a post
  const table = new Group();
  const top = new Mesh(own(new CylinderGeometry(0.86, 0.86, 0.035, 96)), own(lit(HUE.viz)));
  top.position.y = 0.74;
  const post = new Mesh(own(new CylinderGeometry(0.035, 0.035, 0.72, 16)), own(lit("#20262b")));
  post.position.y = 0.36;
  const base = new Mesh(own(new CylinderGeometry(0.27, 0.3, 0.03, 40)), post.material);
  base.position.y = 0.015;
  table.add(top, post, base);
  shadows(table);
  table.position.set(-3.45, 0, 5.3);
  const plate = makePlate(env);
  plate.group.position.y = plate.app.position.y = 0.7575;
  table.add(plate.group, plate.app);
  lot.add(table);

  // the mat and the manikin
  const mat = new Mesh(own(new PlaneGeometry(2.7, 1.25)), own(lit(HUE.har)));
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(-0.85, 0.004, 5.8);
  mat.receiveShadow = true;
  lot.add(mat);
  const body = makeBody();
  for (const g of [body.group, body.app]) {
    g.position.set(-0.85, 0.005, 5.8);
    lot.add(g);
  }

  const scrap = makeScrap();
  for (const g of [scrap.group, scrap.app]) {
    g.position.set(2.65, 0, 5.75);
    g.rotation.y = -0.22;
    lot.add(g);
  }
  const cart = makeCart();
  cart.group.position.set(...GRID.cart);
  cart.group.rotation.y = 0.4;
  lot.add(cart.group);

  // ---- the city
  const blocks = makeBlocks(29);
  root.add(blocks.group);
  const city = makeCity({ at: new Vector3(...GRID.cart) });
  root.add(city.group);
  const ring = makeRing(SIDEWALK.nearbyM);
  ring.mesh.position.set(GRID.cart[0], 0.3, GRID.cart[2]);
  root.add(ring.mesh);
  const water = new Mesh(own(new PlaneGeometry(400000, 400000)), own(lit(HUE.city)));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -90;
  water.receiveShadow = false;
  root.add(water);
  const near = new Set(o.near);

  // ---- the phone, drawn after the world and over it
  const front = new Scene();
  front.environment = env;
  const lens = new PerspectiveCamera(20, 1, 0.1, 50);
  const phone = makePhone({ aspect: 942 / 2048 });
  own(phone);
  const rig = new Group();
  rig.add(phone.group);
  front.add(rig);
  const shots = screens(renderer, wake);

  // ---- state
  let view: View = { intro: true, i: 0, hold: 0, go: 0 };
  let w = 0;
  let h = 0;
  let wide = true;
  const P = { x: 0, y: 0, tx: 0, ty: 0 };
  // where along the pull the camera is (shot + go), damped toward the page's
  let T = 0;
  let U = 0; // the hold, damped
  let press = 0;
  let pressT = 0;
  let showing = "";
  let leftK = 0;
  let phoneK = 0; // 0 away, 1 in view
  let clock = 0;
  let ready = false;
  let lastW = 0;
  const focus = new Vector3();

  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

  /** The camera at T: distance, focus and angles. */
  function pose(t: number) {
    const i = Math.min(SHOTS.length - 1, Math.floor(t));
    const a = o.shots[i];
    const b = o.shots[Math.min(o.shots.length - 1, i + 1)];
    const e = ease(t - i);
    const d = Math.exp(mix(Math.log(a.d), Math.log(b.d), e));
    const f = Math.abs(b.d - a.d) < 1e-6 ? e : (d - a.d) / (b.d - a.d);
    // two shots close in size (the mat to the skip) pan instead
    const g = b.d / a.d < 2 ? e : f;
    focus.set(mix(a.at[0], b.at[0], g), mix(a.at[1], b.at[1], g), mix(a.at[2], b.at[2], g));
    return { d, yaw: mix(a.yaw, b.yaw, e), pitch: mix(a.pitch, b.pitch, e) };
  }

  function layout() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    w = r.width;
    h = r.height;
    wide = w >= 960;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // the subject sits between the placard and the phone; above the placard
    // on a phone
    if (wide) camera.setViewOffset(w, h, -w * 0.015, h * 0.01, w, h);
    else camera.setViewOffset(w, h, w * leftK, h * 0.2, w, h);
    camera.fov = wide ? FOV : FOV * Math.min(1.75, Math.max(1, 0.98 / (w / h)));
    camera.updateProjectionMatrix();
    lens.aspect = w / h;
    lens.updateProjectionMatrix();
    wake();
  }

  // ---- the loop: only while something moves
  let raf = 0;
  let last = 0;
  let dead = false;
  let built = false;
  function wake() {
    if (!raf && !dead && built && document.visibilityState === "visible") raf = requestAnimationFrame(tick);
  }

  function tick(now: number) {
    raf = 0;
    if (!w) return;
    const run = last !== 0;
    const ms = now - last;
    const dt = run ? Math.min(0.05, ms / 1000) : 1 / 60;
    last = now;
    if (run) pace(ms, layout);
    const damp = (a: number, b: number, l: number, eps: number) => {
      const x = o.reduced ? b : a + (b - a) * (1 - Math.exp(-l * dt));
      return Math.abs(b - x) < eps ? b : x;
    };
    // reduced motion: cut from shot to shot, never travel
    const goal = o.reduced ? view.i + (view.go > 0.5 ? 1 : 0) : view.i + view.go;
    T = damp(T, goal, 9, 0.0004);
    U = damp(U, view.hold, 9, 0.001);
    P.x = damp(P.x, P.tx, 5, 0.002);
    P.y = damp(P.y, P.ty, 5, 0.002);
    press = damp(press, pressT, 26, 0.01);

    // on a phone the subject stands aside for the app's screen
    if (!wide) {
      const x = 0.13 * phoneK;
      if (Math.abs(x - leftK) > 0.001 || (x === 0.13) !== (leftK === 0.13)) {
        leftK = x;
        camera.setViewOffset(w, h, w * leftK, h * 0.2, w, h);
      }
    }

    const { d, yaw, pitch } = pose(T);
    const at = Math.min(SHOTS.length - 1, Math.floor(T + 1e-6));
    const local = T - at;
    /** How far through shot i the page is: 0 before it, 1 once it's passed. */
    const through = (id: string) => {
      const i = SHOTS.findIndex((s) => s.id === id);
      return at > i ? 1 : at < i ? 0 : local > 0 ? 1 : view.i === i ? U : 1;
    };

    // ---- what the apps draw
    plate.reveal(o.reduced && at === 0 ? 1 : span(through("vizweight"), 0.04, 0.5));
    body.reveal(o.reduced && at === 1 ? 1 : span(through("healthar"), 0.02, 0.6));
    body.press(press);
    scrap.reveal(o.reduced && at === 2 ? 1 : span(through("resource"), 0.02, 0.4));
    const pk = through("pickle-ai");
    court.reveal(o.reduced && at === 3 ? 1 : pk);
    const sq = o.reduced && at === 4 ? 1 : through("sidewalk");
    ring.sweep(at === 4 ? span(sq, 0.05, 0.45) * (1 - span(local, 0.1, 0.4)) : 0);

    // idle life, only where it's in view: the rally, and the app's beat
    let alive = false;
    if (!o.reduced) {
      clock += dt;
      if (T > 2.35 && T < 3.6) {
        court.rally(clock * 0.95);
        alive = true;
      }
      const bodyOn = T > 0.8 && T < 1.4;
      if (bodyOn) {
        body.beat((clock * HEALTHAR.beat) / 60 - Math.floor((clock * HEALTHAR.beat) / 60));
        alive = true;
      } else body.beat(0);
    }

    // ---- which parts of the world this distance needs
    blocks.grow(span(Math.log(d), Math.log(42), Math.log(330)) * (1 - span(Math.log(d), Math.log(1500), Math.log(5200))));
    blocks.group.visible = d < 5200;
    lot.visible = d < 2600;
    city.land.visible = d >= 1500;
    blocks.group.children[0].visible = d < 1500;
    city.mesh.visible = d > 30;
    water.visible = d > 1500;
    city.walls.size(Math.max(60, d));
    city.walls.only(d < 6000 ? near : null, at === 4 && local === 0 ? span(sq, 0.35, 0.8) : at < 4 ? 0 : 1);
    const risen = city.walls.update(o.reduced ? 0 : dt);

    root.scale.setScalar(1 / d);
    root.position.copy(focus).multiplyScalar(-1 / d);
    const az = (yaw + P.x * 5) * D;
    const el = (pitch + P.y * 3.5) * D;
    camera.position.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    camera.lookAt(0, 0, 0);
    sun.target.position.set(0, 0, 0);
    renderer.shadowMap.needsUpdate = true;

    // ---- the phone
    const shot = o.shots[view.go > 0.5 ? Math.min(o.shots.length - 1, view.i + 1) : view.i];
    const n = shot.screens.length;
    // a narrow screen has no room for it beside his name
    const wantPhone = n > 0 && (wide || !view.intro) ? 1 : 0;
    phoneK = damp(phoneK, wantPhone, 7, 0.002);
    if (n) {
      const hold = view.go > 0.5 ? 0 : view.hold;
      const url = shot.screens[Math.min(n - 1, Math.floor(hold * n * 0.999))];
      const tex = shots.get(url);
      if (tex && url !== showing) {
        phone.setScreen(tex);
        showing = url;
      }
      // the next one, ahead of time
      const k = shot.screens.indexOf(url);
      if (shot.screens[k + 1]) shots.get(shot.screens[k + 1]);
    }
    const z = 10;
    const vh = 2 * z * Math.tan((lens.fov / 2) * D);
    const tall = wide ? Math.min(0.66, (w * 0.235 * phone.H) / h) : 0.33;
    const s = (vh * tall) / phone.H;
    const px = wide ? w - (tall * h) / phone.H / 2 - Math.max(56, w * 0.075) : w - (tall * h) / phone.H / 2 - 20;
    const py = wide ? h * 0.5 : h * 0.09 + (tall * h) / 2;
    rig.scale.setScalar(s);
    rig.position.set(((px - w / 2) / h) * vh, ((h / 2 - py) / h) * vh - (1 - phoneK) * vh * 1.1, -z);
    // it swings a little as the camera travels
    const tilt = o.reduced ? 0 : Math.sin(Math.min(1, local) * Math.PI) * 0.35;
    rig.rotation.set(-0.05 + P.y * 0.08, -0.24 - P.x * 0.12 - tilt, 0.015);
    rig.visible = phoneK > 0.003;

    renderer.autoClear = true;
    renderer.render(scene, camera);
    if (rig.visible) {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(front, lens);
    }

    const across = 2 * d * Math.tan((camera.fov / 2) * D) * camera.aspect;
    if (Math.abs(across - lastW) / across > 0.002) {
      lastW = across;
      o.onWidth(across);
    }
    if (!ready && (showing || !n)) {
      ready = true;
      o.onReady();
    }
    const moving =
      T !== goal || U !== view.hold || P.x !== P.tx || P.y !== P.ty || press !== pressT || phoneK !== wantPhone || risen || alive;
    if (moving) wake();
    else last = 0;
  }

  // setSize empties the canvas, so a resize is drawn at once and never
  // flashes bare; before the first picture there is nothing to keep
  const ro = new ResizeObserver(() => {
    layout();
    if (!ready || dead) return;
    cancelAnimationFrame(raf);
    last = 0;
    tick(performance.now());
  });
  ro.observe(canvas);
  // Off screen (the page scrolled on to the smaller projects) the pointer
  // moves nothing. A move of the camera already under way still finishes, so
  // scrolling back never replays it. This only gates the pointer; it is no
  // scroll reveal.
  let seen = true;
  const eye = new IntersectionObserver((es) => (seen = es[es.length - 1].isIntersecting));
  eye.observe(canvas);
  const vis = () => {
    last = 0;
    wake();
  };
  document.addEventListener("visibilitychange", vis);
  const lost = (e: Event) => {
    e.preventDefault();
    o.onFail();
  };
  canvas.addEventListener("webglcontextlost", lost);
  layout();
  const start = () => {
    built = true;
    wake();
  };
  Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(front, lens)]).then(start, start);

  const ray = new Raycaster();
  const chestAt = new Vector3();
  return {
    set(v) {
      // the same view again (scrolling past the last shot) asks for no frame
      if (v.intro === view.intro && v.i === view.i && v.hold === view.hold && v.go === view.go) return;
      view = v;
      wake();
    },
    point(x, y) {
      if (o.reduced || !seen) return;
      P.tx = x;
      P.ty = y;
      wake();
    },
    press(down) {
      pressT = down ? 1 : 0;
      wake();
    },
    statuses(s) {
      city.walls.statuses(s);
      wake();
    },
    onChest(x, y) {
      if (T < 0.7 || T > 1.4) return false;
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), camera);
      body.group.localToWorld(chestAt.copy(body.chest));
      return ray.ray.distanceToPoint(chestAt) < 0.05;
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      eye.disconnect();
      document.removeEventListener("visibilitychange", vis);
      canvas.removeEventListener("webglcontextlost", lost);
      for (const x of [court, plate, body, scrap, cart, blocks, city, ring, shots]) x.dispose();
      dispose();
      drop();
    },
  };
}



import type { BufferGeometry, Vector3 } from "three";
import { COURT } from "../_data/facts";
import { arrival } from "./carry";
import type { Bounds } from "./fit";
import type * as Kit from "./kit";
import type { SceneBase } from "./later";
import type { Tap } from "./tap";
import type { Bleed, FrameInfo, GlScene, SceneCfg, SceneCtx } from "./types";

/* pickle-ai: a court (44 x 20 ft, kitchen 7 ft, 2 in lines, the net 34 in at
 * the centre; COURT in _data/facts.ts) on the stage's green, and the phone
 * where pickle-ai.app's own court diagram says to put it: just off the near
 * sideline, level with the middle of your half, facing across. Seen from
 * the camera's side of the phone, so the net and the lines recede past it,
 * and the screen shows the real measuring, fix, drill and home captures.
 *
 * The phone is a model, drawn about one unit (3.3 ft) wide so its screen
 * reads, as the store cards do; the copy only ever claims its position.
 *
 * Units: 0.3 a foot, the phone 1 wide. Poses from the judge's pk-b2
 * (920 x 900) and the concept prototype's portrait (390 x 520). Lit by the
 * room environment the engine bakes; the ground, the lines and the screen
 * are unlit and not tone mapped, so the green is the stage's exact field.
 * Nothing moves at rest.
 *
 * The first step is the app's "tap yourself" screen: a stand-in player and
 * the phone's own view of it (tap.ts, loaded with the first screen). */

type Cfg = Extract<SceneCfg, { id: "pickle-ai" }>;

const FT = 0.3;
const CL = COURT.lengthFt * FT;
const CW = COURT.widthFt * FT;
const HX = CL / 2;
const HZ = CW / 2;
const K = COURT.kitchenFt * FT;
const LW = (COURT.lineIn / 12) * FT;
const NET_H = (COURT.netIn / 12) * FT;
const POST_H = (COURT.postIn / 12) * FT;
const TOP = 0.12; // the slab's top

// the stage's field (_data/index.ts), so the ground meets the html with no seam
const FIELD = "#2d6a4f";
// pickle-ai.app's court, web-only.css:34 (slab), :36 (lines), :32 (net)
const SLAB = "#1e4235";
const LINE = "#e8f4ec";
const NET = "#0a0d10";

type Pose = {
  at: Vector3; // relative to SPOT
  yaw: number;
  pitch: number;
  target: number; // phone height, as a fraction of the box's height
  net: boolean; // keep the net's near end in frame
  centre: boolean; // centre the phone in the box (as far as the bounds let it)
  rig: number; // the phone's own turn, degrees
  // where the stand-in stands (tap.ts): at the net in this half, a step
  // into the kitchen as for a dink, in the phone's view and clear of the
  // phone in the picture
  player: Vector3;
  // the phone's extra turn on the tap step (degrees), so its screen reads
  tap: number;
};

// the portrait phone's extra turn toward the camera on the tap step,
// degrees (Pose.tap; positive turns toward the camera, as rig does)
const TAP_TURN = 24;

// three comes from kit (later.ts) at run time, so the places are made per scene
function posesOf(Vector3: typeof Kit.Vector3) {
  // level with the middle of your half, just off the near sideline (CourtDiagram.astro)
  const SPOT = new Vector3(HX / 2, TOP, HZ + 0.55);

  const LANDSCAPE: Pose = {
    at: new Vector3(-1.3, 0.78, -1.95),
    yaw: 22,
    pitch: 14,
    target: 0.62,
    net: true,
    centre: false,
    rig: 10,
    player: new Vector3(1.1, TOP, 0.85),
    tap: 0,
  };
  // Portrait swings round to look along the near sideline toward the net, so
  // the net crosses behind the phone and stays in frame (without it the court
  // could be any court), and the phone turns 22 degrees toward the camera so
  // its screen still reads (its back still faces across the court, near
  // enough). The phone is 0.62 of the box, not the concept's 0.48, which left
  // a phone's box half empty; the net's near end in frame comes first.
  const PORTRAIT: Pose = {
    at: new Vector3(-0.2, 0.78, -0.95),
    yaw: 62,
    pitch: 24,
    target: 0.62,
    net: true,
    centre: true,
    rig: 16,
    player: new Vector3(1.2, TOP, -0.35),
    // on a phone the tap screen faced away enough to blur: turned to face
    // the camera more (its own camera still aims at the player)
    tap: TAP_TURN,
  };
  return { SPOT, LANDSCAPE, PORTRAIT };
}

const BOUNDS: Bounds = { x: 0.97, y: 0.95 };

/** The court's lines as flat quads in one geometry. */
function linesGeometry({ BufferGeometry, Float32BufferAttribute }: typeof Kit): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const y = TOP + 0.002;
  const line = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    // along and across, each end run out by half a line so corners close
    const ax = (x1 - x0) / len;
    const az = (z1 - z0) / len;
    const h = LW / 2;
    const [sx, sz, ex, ez] = [x0 - ax * h, z0 - az * h, x1 + ax * h, z1 + az * h];
    const nx = -az * h;
    const nz = ax * h;
    const a = [sx + nx, y, sz + nz];
    const b = [ex + nx, y, ez + nz];
    const c = [ex - nx, y, ez - nz];
    const d = [sx - nx, y, sz - nz];
    // wound to face up
    for (const p of [a, b, c, a, c, d]) {
      pos.push(...p);
      nor.push(0, 1, 0);
    }
  };
  line(-HX, -HZ, HX, -HZ); // sidelines
  line(-HX, HZ, HX, HZ);
  line(-HX, -HZ, -HX, HZ); // baselines
  line(HX, -HZ, HX, HZ);
  line(-K, -HZ, -K, HZ); // kitchen lines
  line(K, -HZ, K, HZ);
  line(-HX, 0, -K, 0); // centre lines, kitchen to baseline
  line(K, 0, HX, 0);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  return g;
}

export function createCourt(kit: typeof Kit, ctx: SceneCtx, cfg: Cfg, { scene, camera }: SceneBase): GlScene {
  const {
    BoxGeometry,
    CanvasTexture,
    Color,
    CylinderGeometry,
    DoubleSide,
    Group,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    PlaneGeometry,
    RepeatWrapping,
    Vector3,
    makePhone,
    merge,
    boxProjector,
    clearOf,
    rectOf,
    fitDist,
    frameView,
    offsets,
    place,
    shift,
    makeBlobs,
    shadowPlane,
  } = kit;
  const D = MathUtils.degToRad;
  const damp = MathUtils.damp;
  const { SPOT, LANDSCAPE, PORTRAIT } = posesOf(Vector3);
  scene.environment = ctx.env;
  Object.assign(camera, { fov: 26, near: 0.1, far: 200 }).updateProjectionMatrix();
  const blobs = makeBlobs();
  const disposables: { dispose(): void }[] = [blobs];
  const own = <T extends { dispose(): void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  // ---- ground
  const ground = new Mesh(
    own(new PlaneGeometry(400, 400)),
    own(new MeshBasicMaterial({ color: new Color(FIELD), toneMapped: false })),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // ---- the court
  const slab = new Mesh(
    own(new BoxGeometry(CL + 1.2, TOP, CW + 1.2)),
    own(new MeshStandardMaterial({ color: new Color(SLAB), roughness: 0.85 })),
  );
  slab.position.y = TOP / 2;
  scene.add(slab);

  const lineMat = own(new MeshBasicMaterial({ color: new Color(LINE), toneMapped: false }));
  scene.add(new Mesh(own(linesGeometry(kit)), lineMat));

  // The net is a mesh, not a panel: a 16 px tile with 1 px cords (alpha 1)
  // around open cells (alpha 0.12), repeated along the net as an alpha map
  // and cut at alphaTest, so the court shows through. Still one draw call.
  const mesh = document.createElement("canvas");
  mesh.width = mesh.height = 16;
  const mc = mesh.getContext("2d")!;
  mc.fillStyle = "rgb(31 31 31)"; // 0.12 of white: the cells
  mc.fillRect(0, 0, 16, 16);
  mc.fillStyle = "#fff"; // the cords
  mc.fillRect(0, 0, 16, 1);
  mc.fillRect(0, 0, 1, 16);
  const meshTex = own(new CanvasTexture(mesh));
  meshTex.wrapS = meshTex.wrapT = RepeatWrapping;
  meshTex.repeat.set(CW * 10, 3);
  const netMat = own(
    new MeshStandardMaterial({
      color: new Color(NET),
      roughness: 0.7,
      alphaMap: meshTex,
      alphaTest: 0.05,
      transparent: true,
      side: DoubleSide,
    }),
  );
  // a plane across the court (its face toward the baselines), not a box
  const netGeo = own(new PlaneGeometry(CW + 0.6, NET_H));
  netGeo.rotateY(Math.PI / 2);
  const net = new Mesh(netGeo, netMat);
  net.position.set(0, TOP + NET_H / 2, 0);
  scene.add(net);

  const tape = new Mesh(
    own(new BoxGeometry(0.05, 0.05, CW + 0.6)),
    own(new MeshStandardMaterial({ color: new Color(LINE), roughness: 0.6 })),
  );
  tape.position.set(0, TOP + NET_H, 0);
  scene.add(tape);

  const postParts = [-1, 1].map((s) => {
    const c = new CylinderGeometry(0.04, 0.04, POST_H, 16);
    c.translate(0, TOP + POST_H / 2, s * (HZ + 0.3));
    return c;
  });
  const posts = new Mesh(
    own(merge(postParts)),
    own(new MeshStandardMaterial({ color: new Color(NET), metalness: 0.6, roughness: 0.4 })),
  );
  postParts.forEach((p) => p.dispose());
  scene.add(posts);

  // ---- the phone: a rig at the spot, a lean back against a stand, the phone on its bottom edge
  const phone = makePhone({ aspect: 942 / 2048 });
  own(phone);
  const rig = new Group();
  const lean = new Group();
  rig.position.copy(SPOT);
  lean.rotation.x = -D(12);
  phone.group.position.y = phone.H / 2 + 0.02;
  lean.add(phone.group);
  rig.add(lean);
  // the carry (carry.ts) moves this, round the rig; identity at rest
  const carry = new Group();
  carry.add(rig);
  scene.add(carry);

  // ---- contact shadows
  const courtShadow = shadowPlane(blobs.square, CL + 3.2, CW + 3.2, 0.25, 0.25, 0.45);
  const footShadow = shadowPlane(blobs.round, 1.6, 0.6, SPOT.x, SPOT.z, 0.5, D(-14));
  footShadow.position.y = TOP + 0.004;
  for (const s of [courtShadow, footShadow]) {
    own(s.geometry);
    own(s.material);
    scene.add(s);
  }

  // ---- state
  let pose = LANDSCAPE;
  let dist = 9.5;
  let w = 0;
  let h = 0;
  const proj = boxProjector(camera);
  const S = {
    // pointer: phone (λ 8) and camera (λ 6)
    ry: 0, ryT: 0, rp: 0, rpT: 0,
    cy: 0, cyT: 0, cp: 0, cpT: 0,
    // scroll turn (phones), λ 10
    sy: 0, syT: 0,
    // step flick
    fy: 0, fyT: 0, fT: 0,
    // the tap step's turn (Pose.tap), λ 8
    ty: 0,
    // arrival
    am: 1, ay: 0, ap: 0,
  };
  let flicking = false;

  // ---- the tap step (tap.ts), its own chunk as only this scene draws it;
  // the scene is ready once it is here (or failed: the step's still shows)
  let tap: Tap | null = null;
  let gone = false;
  const tapP = import("./tap")
    .then(({ createTap }) => {
      if (gone) return;
      tap = createTap(kit, {
        ctx,
        scene,
        phone,
        hide: [rig, footShadow, courtShadow, ground],
        single: netMat,
        shadow: blobs.round,
        ft: FT,
        top: TOP,
        field: FIELD,
        body: LINE,
        paddle: NET,
        confirm: ctx.narrow || ctx.tier !== "high" ? cfg.confirm.small : cfg.confirm.big,
      });
      tap.stand(pose.player);
      if (shownK === 0) tap.show(true);
    })
    .catch(() => {});

  let k = cfg.start;
  let shownK = -1;
  let shownUrl = "";
  let pendingUrl = "";
  const urlOf = (i: number) => (ctx.narrow || ctx.tier !== "high" ? cfg.screens[i].small : cfg.screens[i].big);
  const has = (i: number) => Boolean(ctx.peek(urlOf(i)));

  function showScreen(i: number) {
    const t = ctx.peek(urlOf(i));
    if (!t) return;
    phone.setScreen(t);
    shownK = i;
    shownUrl = urlOf(i);
    tap?.show(!i);
  }

  function loadScreen(i: number): Promise<void> {
    const url = urlOf(i);
    pendingUrl = url;
    return ctx.screen(url).then(() => {
      if (i === k && !flicking) showScreen(i);
      ctx.invalidate();
    });
  }

  const netEnd = new Vector3(0, TOP, HZ);
  const tmp = new Vector3();

  function layout(nw: number, nh: number, bleed: Bleed) {
    if (nw < 2 || nh < 2) return;
    w = nw;
    h = nh;
    camera.aspect = w / h;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    proj.set(w, h, bleed);
    pose = w / h >= 0.9 ? LANDSCAPE : PORTRAIT;
    S.ty = k === 0 ? pose.tap : 0;
    tap?.stand(pose.player);
    rig.rotation.y = D(pose.rig);
    lean.rotation.x = -D(12);
    // the foot's shadow turns with the phone (8 degrees past it, as cast)
    footShadow.rotation.z = D(pose.rig - 8);
    scene.updateMatrixWorld(true);
    const corners = phone.corners().map((c) => phone.group.localToWorld(c));
    const bounds = BOUNDS;
    const keep = [{ pts: corners, bounds }];
    if (pose.net) keep.push({ pts: [netEnd], bounds });
    // On desktop the step list at the box's top left (bleed.keep) stays
    // clear of the phone: the picture slides right and down, as little as
    // it can, before the camera backs off (see viz.ts).
    const orbit = { at: at(), yaw: pose.yaw, pitch: pose.pitch };
    shift(camera, w, h, 0, 0);
    const open = fitDist(camera, orbit, corners, pose.target, keep);
    let best = { d: open, dx: 0, dy: 0 };
    if (bleed.keep) {
      best = { d: Infinity, dx: 0, dy: 0 };
      for (const [dx, dy] of offsets(w, h)) {
        shift(camera, w, h, dx, dy);
        const d = fitDist(camera, orbit, corners, pose.target, keep, () =>
          clearOf(camera, w, h, [corners], bleed.keep),
        );
        if (d < best.d - 1e-3) best = { d, dx, dy };
        if (d <= open * 1.001) break;
      }
    }
    shift(camera, w, h, best.dx, best.dy);
    dist = best.d;
    apply();
    // Portrait: move the picture so the phone sits at the box's middle, as
    // far as the phone and the net's near end stay inside their bounds.
    let dy = best.dy;
    if (pose.centre && !bleed.keep) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const q of corners) {
        const y = tmp.copy(q).project(camera).y;
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      let top = -Infinity;
      let bot = Infinity;
      for (const q of [...corners, ...(pose.net ? [netEnd] : [])]) {
        const y = tmp.copy(q).project(camera).y;
        top = Math.max(top, y);
        bot = Math.min(bot, y);
      }
      // the shift down, in NDC, that centres the phone, kept inside the bounds
      const want = (hi + lo) / 2;
      const s = Math.min(Math.max(want, top - bounds.y), bot + (bounds.bottom ?? bounds.y));
      dy = s * (h / 2);
    }
    frameView(camera, w, h, bleed, dy, best.dx);
  }

  const atV = new Vector3();
  const at = () => atV.copy(SPOT).add(pose.at);

  function apply() {
    rig.rotation.y = D(pose.rig + S.ry + S.sy + S.fy + S.ty);
    lean.rotation.x = -D(12) + D(S.rp);
    place(camera, {
      at: at(),
      yaw: pose.yaw + S.cy + S.ay,
      pitch: pose.pitch + S.cp + S.ap,
      dist: dist * S.am,
    });
    scene.updateMatrixWorld();
  }

  function step(next: number, animate: boolean) {
    animate &&= !ctx.reduced;
    const prev = k;
    k = Math.max(0, Math.min(cfg.screens.length - 1, next));
    if (k !== shownK) {
      if (animate && shownK >= 0 && prev !== k) {
        flicking = true;
        S.fT = 0;
        S.fyT = k > prev ? 22 : -22;
      } else {
        flicking = false;
        S.fyT = 0;
      }
      if (has(k)) {
        if (!flicking) showScreen(k);
      } else void loadScreen(k);
    }
    ctx.invalidate();
  }

  let readyP: Promise<void> | null = null;
  function ready() {
    readyP ??= Promise.all([tapP, has(k) || loadScreen(k)]).then(() => {
      if (shownK !== k && has(k)) showScreen(k);
      const idle = (fn: () => void) =>
        typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 3000 }) : window.setTimeout(fn, 400);
      idle(() => {
        for (const n of [k - 1, k + 1])
          if (n >= 0 && n < cfg.screens.length && !has(n)) ctx.screen(urlOf(n)).catch(() => {});
      });
    });
    return readyP;
  }

  function update(dt: number): boolean {
    let moving = false;
    const go = (key: keyof typeof S, tgt: number, lambda: number, eps = 0.006) => {
      const x = S[key];
      if (Math.abs(x - tgt) < eps) {
        S[key] = tgt;
        return;
      }
      S[key] = damp(x, tgt, lambda, dt);
      moving = true;
    };
    go("ry", S.ryT, 8);
    go("rp", S.rpT, 8);
    go("cy", S.cyT, 6);
    go("cp", S.cpT, 6);
    go("sy", S.syT, 10);
    if (flicking) {
      S.fT += dt;
      go("fy", S.fyT, 14);
      if ((Math.abs(S.fy) > 16 || S.fT > 0.16) && has(k)) {
        showScreen(k);
        flicking = false;
        S.fyT = 0;
      }
      moving = true;
    } else go("fy", 0, 10);
    go("ty", k === 0 ? pose.tap : 0, 8);
    // arrival: the carry, or the plain settle scaled by q
    if (arr.update(dt)) moving = true;
    const q = arr.q();
    S.am = 1 + 0.1 * q;
    S.ay = 5 * q;
    S.ap = 3 * q;
    apply();
    if (tap?.update(dt)) moving = true;
    return moving;
  }

  const toBox = (p: Vector3) => proj.at(p);
  // on the court in front of the phone's base
  const spotPin = new Vector3(SPOT.x - 1.2, TOP + 0.01, SPOT.z - 0.9);
  const sp = new Vector3();

  /** The box's rect round a part of the phone's screen (u, v from its top left). */
  const onScreen = (u0: number, v0: number, u1: number, v1: number) =>
    rectOf(
      [u0, u1].flatMap((u) => [v0, v1].map((v) => toBox(phone.group.localToWorld(phone.screenPoint(u, v, sp))))),
    );

  // the carry's two ends: the phone's screen rect and its middle, now
  const arr = arrival(carry);
  const screenRect = () => {
    apply();
    return onScreen(0, 0, 1, 1);
  };
  const screenMid = () => phone.group.localToWorld(phone.screenPoint(0.5, 0.5, new Vector3()));

  function frame(): FrameInfo {
    const pins: Record<string, { x: number; y: number }> = { spot: toBox(spotPin) };
    return { id: "pickle-ai", pins, hit: onScreen(0, 0, 1, 1), ...tap?.frame(pins, toBox, onScreen) };
  }

  return {
    id: "pickle-ai",
    scene,
    camera,
    act: () => tap?.act() ?? Promise.resolve(false),
    leave() {
      tap?.show(false);
      // shown again from the start when the canvas comes back
      shownK = -1;
    },
    ready,
    layout,
    // the grab (hands.ts): n = 1 is 30 degrees of yaw and 8 of pitch for
    // the phone on its stand, and a little of the camera with it. Set, not
    // sprung: the hand is the spring.
    point(nx, ny) {
      if (ctx.reduced) return;
      const x = nx ?? 0;
      const y = ny ?? 0;
      if (S.ryT === x * 30 && S.rpT === y * 8) return;
      S.ry = S.ryT = x * 30;
      S.rp = S.rpT = y * 8;
      S.cy = S.cyT = x * 6;
      S.cp = S.cpT = -y * 2;
      ctx.invalidate();
    },
    scroll(p) {
      if (ctx.reduced) return;
      S.syT = MathUtils.lerp(-12, 12, p);
      ctx.invalidate();
    },
    step,
    arrive(from) {
      if (ctx.reduced) return;
      arr.start(from && w > 1 ? { from, to: screenRect(), at: screenMid(), camera, toBox, tmp: [tmp, sp] } : undefined);
      ctx.invalidate();
    },
    update,
    frame,
    showing: () => [shownUrl, pendingUrl, ...(tap?.showing() ?? [])].filter(Boolean),
    dispose() {
      gone = true;
      tap?.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

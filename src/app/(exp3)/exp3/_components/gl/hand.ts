import { Group, Quaternion, Euler, Texture, Vector3 } from "three";
import { makePhone, type Phone } from "../../../../(exp)/exp/_gl/device";
import { damp, easeInOut } from "../../../../_worlds/kit/motion";
import type { Stage } from "../../../../_worlds/kit/stage";
import { drawn, picture } from "../../../../_worlds/kit/textures";
import type { StopId } from "../talk";
import type { Draw } from "./shop";
import { target } from "./shop";
import type { Rect } from "./walk";

/* Your own phone, in your hand as you walk: low at the side while you look
 * at a shop, up in front of you when you want to read it. A tablet takes its
 * place for the two projects that are websites. Both hang from the camera. */

const DIST = 1.5;
type Screen = { live: Texture | null; urls: string[]; shots: Map<number, Texture>; wide: boolean };

export function makeHand(stage: Stage, o: { reduced: boolean; shots: Partial<Record<StopId, string[]>>; wide: StopId[]; free(id: string, w: number, h: number): Rect; full(w: number, h: number): Rect; change(up: boolean, shot: number): void }) {
  const phone = makePhone({ aspect: 471 / 1024, frame: "#3b3346" });
  const tablet = makePhone({ aspect: 1.44, frame: "#8b8796" });
  const root = new Group();
  stage.camera.add(root);
  root.add(phone.group, tablet.group);
  const hits = [target(phone.group, phone.W, phone.H, 0.12, [0, 0, 0], "phone"), target(tablet.group, tablet.W, tablet.H, 0.12, [0, 0, 0], "phone")];
  const screens = new Map<StopId, Screen>();
  for (const [id, urls] of Object.entries(o.shots)) screens.set(id as StopId, { live: null, urls: urls ?? [], shots: new Map(), wide: o.wide.includes(id as StopId) });

  let at: StopId | null = null;
  let up = false;
  let shot = -1;
  let glance = 0;
  let k = 0; // up
  let out = 1; // put away under the picture's edge
  let shown: StopId | null = null;
  let nudge = 0;
  const look = { x: 0, y: 0 };
  let dead = false;

  /** Whose picture is on each. */
  const on = new Map<Phone, StopId>();
  const dev = (id: StopId | null): Phone => (id && screens.get(id)?.wide ? tablet : phone);
  function put() {
    if (!shown) return;
    const s = screens.get(shown);
    if (!s) return;
    const d = dev(shown);
    const tex = shot >= 0 ? s.shots.get(shot) : (s.live ?? s.shots.get(0));
    if (tex) {
      d.setScreen(tex);
      on.set(d, shown);
    }
    // out of sight while it still has the last shop's picture on it
    phone.group.visible = d === phone && on.get(d) === shown;
    tablet.group.visible = d === tablet && on.get(d) === shown;
  }
  async function fetchShot(id: StopId, n: number) {
    const s = screens.get(id);
    if (!s || s.shots.has(n) || !s.urls[n]) return;
    const t = await picture(stage, s.urls[n], { top: true }).catch(() => null);
    if (!t) return;
    if (dead) return t.dispose();
    s.shots.set(n, t);
    put();
    stage.wake();
  }

  /** A place on the page as a place in front of the camera. */
  const px = (cx: number, cy: number, high: number, H: number) => {
    const { w, h } = stage.size;
    const c = stage.camera;
    const f = h / 2 / Math.tan((c.fov * Math.PI) / 360);
    const v = c.view;
    const ox = v ? -v.offsetX : 0;
    const oy = v ? -v.offsetY : 0;
    return { x: ((cx - w / 2 - ox) * DIST) / f, y: (-(cy - h / 2 - oy) * DIST) / f, s: (high * DIST) / f / H };
  };
  const q1 = new Quaternion();
  const q2 = new Quaternion();
  const e = new Euler();

  function down() {
    if (!up) return;
    up = false;
    glance = 0;
    if (shot !== -1 && at && screens.get(at)?.live) shot = -1;
    put();
    o.change(false, shot);
    stage.wake();
  }

  return {
    root,
    hits,
    /** The shop's own live screen. */
    screen(id: StopId, draw: Draw, wide = false) {
      const s = screens.get(id) ?? { live: null, urls: [], shots: new Map(), wide };
      const d = drawn(stage, wide ? 1024 : 471, wide ? 711 : 1024, draw);
      d.texture.flipY = false;
      d.texture.needsUpdate = true;
      s.live = d.texture;
      screens.set(id, s);
      put();
      return d;
    },
    arrive(id: StopId) {
      at = screens.has(id) ? id : null;
      if (up) down();
      glance = 0;
      if (at) void fetchShot(at, 0);
      stage.wake();
    },
    has: (id: StopId) => screens.has(id),
    show(id: StopId, n: number) {
      if (!screens.has(id)) return;
      at = shown = id;
      shot = n;
      up = true;
      put();
      if (n >= 0) void fetchShot(id, n);
      const len = screens.get(id)!.urls.length;
      if (n + 1 < len) void fetchShot(id, n + 1);
      o.change(true, n);
      stage.wake();
    },
    down,
    glance(id: StopId) {
      if (id !== at || up) return;
      shot = -1;
      put();
      glance = 2.6;
      nudge = 1;
      stage.wake();
    },
    /** Out where it can be pressed. */
    get shown() {
      return root.visible;
    },
    get up() {
      return up;
    },
    get shot() {
      return shot;
    },
    look(x: number, y: number) {
      look.x = x;
      look.y = y;
    },
    where(v: Vector3) {
      return dev(shown).group.getWorldPosition(v);
    },
    step(dt: number): boolean {
      const { w, h } = stage.size;
      let live = false;
      if (at !== shown && out > 0.98) {
        shown = at;
        shot = -1;
        put();
      }
      const goOut = at && at === shown ? 0 : 1;
      const move = (x: number, to: number, r: number) => (o.reduced ? to : Math.abs(x - to) < 8e-4 ? to : damp(x, to, r, dt));
      const o2 = move(out, goOut, 7);
      if (o2 !== out) live = true;
      out = o2;
      if (glance > 0) {
        glance -= dt;
        live = true;
      }
      const narrow = w < 768;
      const want = up ? 1 : glance > 0 ? (narrow ? 0.62 : 0.3) : 0;
      const k2 = move(k, want, 8);
      if (k2 !== k) live = true;
      k = k2;
      nudge = Math.max(0, nudge - dt * 1.6);
      if (nudge > 0) live = true;
      root.visible = out < 0.995 && Boolean(shown);
      if (!root.visible || !shown) return live;
      const d = dev(shown);
      const wide = d === tablet;
      const r = o.free(shown, w, h);
      const full = o.full(w, h);
      const ratio = d.W / d.H;
      const restH = wide ? Math.min(r.h * 0.34, narrow ? 104 : 250) : Math.min(r.h * (narrow ? 0.5 : 0.6), narrow ? 220 : 470);
      const edge = narrow ? 12 : 26;
      const right = r.x + r.w;
      const cx = right - (restH * ratio) / 2 - edge;
      // the tablet is wide, so it is held low enough to see over
      const cy = r.y + r.h - restH / 2 - (narrow ? 4 : 6) + (wide && !narrow ? restH * 0.42 : 0);
      const upH = Math.min(full.h, full.w / ratio, wide ? 720 : 860);
      const a = px(cx, cy + out * (restH + 160), restH, d.H);
      const b = px(full.x + full.w / 2, full.y + full.h / 2, upH, d.H);
      const m = easeInOut(Math.min(1, Math.max(0, k)));
      root.position.set(a.x + (b.x - a.x) * m, a.y + (b.y - a.y) * m + (o.reduced ? 0 : Math.sin(nudge * 9) * nudge * 0.012), -DIST);
      root.scale.setScalar(a.s + (b.s - a.s) * m);
      q1.setFromEuler(e.set(-0.1 + look.y * 0.05, -0.34 + look.x * 0.08, 0.07));
      q2.setFromEuler(e.set(look.y * -0.05, look.x * 0.09, 0));
      root.quaternion.slerpQuaternions(q1, q2, m);
      return live;
    },
    dispose() {
      dead = true;
      for (const s of screens.values()) {
        s.shots.forEach((x) => x.dispose());
        s.live?.dispose();
      }
      phone.dispose();
      tablet.dispose();
    },
  };
}
export type Hand = ReturnType<typeof makeHand>;

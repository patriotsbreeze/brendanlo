import { Color, Matrix4, Plane, Quaternion, SRGBColorSpace, Texture, Vector3, type Ray } from "three";
import type { StoryId } from "../../../_worlds/ids";
import { clamp, damp, Spring } from "../../../_worlds/kit/motion";
import type { Stage } from "../../../_worlds/kit/stage";
import { drawn } from "../../../_worlds/kit/textures";
import type { Cloth } from "./cloth";
import type { Frames } from "./frames";
import type { layout, Placed } from "./layout";
import { PIECES } from "./layout";
import type { Light } from "./light";
import { DYES } from "./palette";
import type { Press } from "./press";
import type { makePrints, Print } from "./prints";
import { W } from "./shapes";
import type { Part, Play } from "./spec";
import type { Data, Tell } from "./types";

/* Everything printed: loaded as it comes near, and, for the pictures, taken
 * off the ribbon and hung in front. Where a sheet hangs and how big is the
 * page's to say: it leaves an empty box for it ([data-slot]). */

/** How near the camera a sheet hangs. */
const Z = 5.5;
/** How far ahead along the ribbon to have things ready. */
const AHEAD = 46;

type Item = {
  spec: Placed;
  print: Print;
  asked: boolean;
  have: boolean;
  peel: Spring;
  play: Play | null;
  redraw: (() => void) | null;
  pos: Vector3;
  rot: Quaternion;
  w: number;
  big: Texture | null;
  small: Texture | null;
  part: Part | null;
};

export function makeSheets(o: {
  stage: Stage;
  frames: Frames;
  prints: ReturnType<typeof makePrints>;
  plan: ReturnType<typeof layout>;
  family: string;
  data: Data;
  tell: Tell;
  cloth: Cloth;
  press: Press;
  far: number;
  reduced: boolean;
  light: Light;
}) {
  const { stage, frames, prints, plan, family, data, tell, cloth, press, far, reduced } = o;
  const open = new Spring(0, 1.3, 1);
  let up: Item | null = null; // the sheet that is off the ribbon
  let warm: Item | null = null; // the picture under the mouse
  let holding = false;
  let travel = 0;
  let dead = false;
  let busy = 0;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const m = new Matrix4();
  const loose = new Matrix4();
  const one = new Vector3(1, 1, 1);
  const at = { p: new Vector3(), q: new Quaternion() };
  const goal = { p: new Vector3(), q: new Quaternion(), w: 1 };

  const items: Item[] = plan.prints.map((spec) => {
    const print = prints.add(
      { u0: spec.u, u1: spec.u + spec.w, v0: spec.v?.[0] ?? -1, v1: spec.v?.[1] ?? 1 },
      { ...spec.look, back: new Color(DYES[spec.part].back) },
    );
    stage.scene.add(print.mesh);
    return { spec, print, asked: false, have: false, peel: new Spring(0, 1.4, 0.94), play: null, redraw: null, pos: new Vector3(), rot: new Quaternion(), w: 0, big: null, small: null, part: spec.loose === undefined ? null : { x: 0.5, y: 0.5, z: 0.03, turn: 0, curl: 0, size: 1 } };
  });

  // the first sheet of each story is something to play with
  for (const it of items) {
    if (it.spec.sheet !== 0) continue;
    const story = it.spec.stop as StoryId;
    it.play = PIECES[story].make({
      family,
      reduced,
      wake: stage.wake,
      redraw: () => it.redraw?.(),
      print: () => it.print,
      pulse: (h) => cloth.pulse(it.spec.u + it.spec.w / 2 - travel, h),
      tell: (name, value) => tell.play(story, name, value),
      press,
      story: data.stories.find((s) => s.id === story)!,
      parts: items.filter((i) => i.spec.stop === story && i.part).map((i) => i.part!),
    });
  }

  async function load(url: string, px: number): Promise<Texture> {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    const blob = await r.blob();
    let bmp = await createImageBitmap(blob);
    if (bmp.width > px * 1.1) {
      const small = await createImageBitmap(bmp, { resizeWidth: px, resizeHeight: Math.round((bmp.height * px) / bmp.width), resizeQuality: "high" });
      bmp.close();
      bmp = small;
    }
    const t = new Texture(bmp);
    t.flipY = false;
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
    t.addEventListener("dispose", () => bmp.close());
    t.needsUpdate = true;
    return t;
  }

  async function fetchArt(it: Item) {
    it.asked = true;
    busy++;
    try {
      if (it.play) {
        const p = it.play;
        await p.ready?.();
        if (dead) return;
        const d = drawn(stage, p.px[0], p.px[1], (g, w, h) => p.draw(g, w, h));
        d.texture.premultiplyAlpha = true;
        it.small = d.texture;
        it.redraw = () => d.redraw();
        it.print.map(d.texture, false);
      } else if (it.spec.draw) {
        const { px, fn, pics = [] } = it.spec.draw;
        const got = await Promise.all(pics.map(async (url) => createImageBitmap(await (await fetch(url)).blob())));
        if (dead) return got.forEach((b) => b.close());
        const d = drawn(stage, px[0], px[1], (g, w, h) => fn(g, w, h, got));
        got.forEach((b) => b.close());
        d.texture.premultiplyAlpha = true;
        it.small = d.texture;
        it.print.map(d.texture, false);
      } else if (it.spec.pic) {
        const t = await load(it.spec.pic.url, it.spec.pic.px);
        if (dead) return t.dispose();
        it.small = t;
        if (!it.big) it.print.map(t, true);
      }
      it.have = true;
      stage.wake();
    } catch {
      // a picture that won't come leaves the dye showing, nothing worse
    } finally {
      busy--;
    }
  }

  /** The full-size screen, for reading, once it is off the ribbon. */
  async function sharpen(it: Item) {
    const story = data.stories.find((s) => s.id === it.spec.stop);
    const shot = story?.shots[(it.spec.sheet ?? 0) - 1];
    if (!shot || it.big || shot.big === shot.small) return;
    const t = await load(shot.big, 942).catch(() => null);
    if (!t) return;
    if (dead || up !== it) return t.dispose();
    it.big = t;
    it.print.map(t, true);
    stage.wake();
  }

  const slot = () => stage.env.root.querySelector<HTMLElement>("[data-open] [data-slot]")?.getBoundingClientRect();
  const aspect = (it: Item) => {
    const s = it.spec;
    return s.w / ((((s.v?.[1] ?? 1) - (s.v?.[0] ?? -1)) * W) / 2);
  };
  /** Where this sheet hangs, in the scene. */
  function hang(it: Item) {
    const r = slot();
    const k = (10 * (far - Z)) / far / stage.size.h; // units to a px, there
    if (!r || !r.width) return void (goal.w = 4);
    const a = aspect(it);
    const w = Math.min(r.width, r.height * a);
    goal.w = w * k;
    goal.p.set((r.left + r.width / 2 - stage.size.w / 2) * k, -(r.top + r.height / 2 - stage.size.h / 2) * k, Z);
  }
  /** A corner lifting off the ribbon, under the mouse. */
  function lifted(it: Item) {
    const s = it.spec;
    frames.at(s.u + s.w / 2 - travel, ((s.v?.[0] ?? -1) + (s.v?.[1] ?? 1)) / 2, W, at);
    goal.q.copy(at.q);
    goal.p.set(0.5, 0, 2.2).applyQuaternion(at.q).add(at.p);
    goal.w = s.w;
  }

  const plane = new Plane();
  const hit = new Vector3();
  /** Where a ray meets the sheet that is up, 0..1 from its top left. */
  function onSheet(ray: Ray) {
    if (!up || up.peel.x < 0.9) return null;
    plane.setFromNormalAndCoplanarPoint(new Vector3(0, 0, 1).applyQuaternion(up.rot), up.pos);
    if (!ray.intersectPlane(plane, hit)) return null;
    hit.sub(up.pos).applyQuaternion(up.rot.clone().invert());
    const h = up.w / aspect(up);
    const u = hit.x / up.w + 0.5;
    const v = 0.5 - hit.y / h;
    return { u, v, on: u > 0 && u < 1 && v > 0 && v < 1 };
  }

  const under = (u: number, v: number) => {
    let best: Item | null = null;
    for (const it of items) {
      const s = it.spec;
      if (!it.have || (s.sheet === undefined && !s.link)) continue;
      if (u > s.u && u < s.u + s.w && v > (s.v?.[0] ?? -1) && v < (s.v?.[1] ?? 1)) best = it;
    }
    return best;
  };

  return {
    open,
    items,
    /** Wait for what the first view needs. */
    async first(t: number) {
      travel = t;
      await Promise.all(items.filter((i) => Math.abs(i.spec.u + i.spec.w / 2 - t) < i.spec.w / 2 + 9).map(fetchArt));
      for (const i of items) if (i.have) i.print.u.uHave.value = 1;
    },
    step(dt: number, now: number): boolean {
      travel = now;
      let moving = false;
      if (reduced) open.set(open.to);
      else if (open.step(dt)) moving = true;

      // what is coming, nearest first, one thing at a time
      if (busy < 2) {
        let next: Item | null = null;
        let near = AHEAD;
        for (const i of items) {
          const d = Math.max(0, Math.abs(i.spec.u + i.spec.w / 2 - travel) - i.spec.w / 2);
          if (!i.asked && d < near) [near, next] = [d, i];
        }
        if (next) {
          void fetchArt(next);
          moving = true;
        }
      }

      tilt.x = damp(tilt.x, tilt.tx, 5, dt);
      tilt.y = damp(tilt.y, tilt.ty, 5, dt);
      if (up && Math.abs(tilt.x - tilt.tx) + Math.abs(tilt.y - tilt.ty) > 0.002) moving = true;

      for (const it of items) {
        const { print, spec } = it;
        const have = print.u.uHave;
        if (it.have && have.value < 1) {
          have.value = Math.min(1, have.value + dt * 5);
          moving = true;
        }
        if (it.part) continue; // its sheet moves it
        const p = it.peel;
        p.to = it === up ? 1 : it === warm && !up && !reduced ? 0.13 : 0;
        const went = p.x;
        if (reduced) p.set(p.to);
        else if (p.step(dt)) moving = true;
        const peel = clamp(p.x);
        print.u.uPeel.value = peel;
        const inView = spec.u + spec.w > travel - 41 && spec.u < travel + 40;
        print.mesh.visible = it.have && (inView || peel > 0);
        print.cast.visible = print.mesh.visible && peel > 0.02;
        if (peel <= 0) {
          if (it.big && went <= 0) {
            print.map(it.small, true);
            it.big.dispose();
            it.big = null;
          }
          it.w = 0;
          continue;
        }
        if (it === up || (went > 0.4 && it !== warm)) {
          hang(it);
          goal.q.set(tilt.y * 0.09, tilt.x * 0.13, 0, 1).normalize();
        } else lifted(it);
        if (it === up || it === warm) {
          const k = it.w === 0 || reduced ? 1 : 1 - Math.exp(-10 * dt);
          it.pos.lerp(goal.p, k);
          it.rot.slerp(goal.q, k);
          it.w += (goal.w - it.w) * k;
          if (it.pos.distanceTo(goal.p) > 0.004) moving = true;
        }
        m.compose(it.pos, it.rot, one);
        print.u.uSheet.value.copy(m);
        print.u.uSize.value.set(it.w, it.w / aspect(it));
        print.u.uCurl.value = (1 - peel) * 0.6 + 0.03;
        print.mesh.renderOrder = it === up ? 3 : 1;
        if (it.play?.frame?.(dt)) moving = true;
      }
      for (const it of items) {
        if (!it.part) continue;
        const { print, spec, part } = it;
        const on = items.find((i) => i.spec.stop === spec.stop && i.spec.sheet === 0)!;
        const peel = on.print.u.uPeel.value as number;
        print.u.uPeel.value = peel;
        print.mesh.visible = it.have && (on.print.mesh.visible || peel > 0);
        print.cast.visible = false;
        if (peel <= 0) {
          print.flat(false);
          continue;
        }
        const h = on.w / aspect(on);
        const w = (spec.w / on.spec.w) * on.w * (part.size || 1);
        loose.makeRotationZ(-part.turn).setPosition((part.x - 0.5) * on.w, (0.5 - part.y) * h, part.z);
        print.u.uSheet.value.multiplyMatrices(on.print.u.uSheet.value as Matrix4, loose);
        print.u.uSize.value.set(w, w / aspect(it));
        print.u.uCurl.value = -part.curl;
        print.mesh.renderOrder = on.print.mesh.renderOrder + 1 + (part.z > 0.2 ? 1 : 0);
        // nothing hangs nearer than a sheet, so its pieces need no depth to lie on it
        print.flat(peel > 0);
      }
      return moving;
    },
    /** Take a sheet off the ribbon, or put them all back. */
    show(story: StoryId | null, n: number) {
      const next = story ? (items.find((i) => i.spec.stop === story && i.spec.sheet === n) ?? null) : null;
      if (next === up) return;
      up?.play?.close?.();
      if (next) {
        if (!next.asked) void fetchArt(next);
        if (next !== warm) next.w = 0;
        void sharpen(next);
        next.play?.open?.();
      }
      press.peel();
      up = next;
      warm = null;
      open.to = next ? 1 : 0;
      stage.wake();
    },
    set(name: string, value: number | string) {
      if (up?.play) up.play.set?.(name, value);
      stage.wake();
    },
    // the hand, on the sheet that is up
    down(ray: Ray) {
      const h = onSheet(ray);
      if (!h?.on) return false;
      holding = true;
      up?.play?.press?.(h.u, h.v, true);
      return true;
    },
    drag(ray: Ray) {
      if (!holding) return false;
      const h = onSheet(ray);
      if (h) up?.play?.press?.(clamp(h.u), clamp(h.v), false);
      return true;
    },
    up() {
      if (!holding) return false;
      holding = false;
      up?.play?.release?.();
      return true;
    },
    over(ray: Ray): string {
      const h = onSheet(ray);
      tilt.tx = h ? clamp(h.u * 2 - 1, -1, 1) : 0;
      tilt.ty = h ? clamp(h.v * 2 - 1, -1, 1) : 0;
      if (!h?.on) return "";
      return up?.play ? (up.play.cursor ?? "grab") : "default";
    },
    // the hand, on the ribbon
    hover(p: { u: number; v: number } | null) {
      const next = p && !up ? under(p.u, p.v) : null;
      if (next !== warm) {
        if (warm) warm.peel.to = 0;
        warm = next?.spec.sheet !== undefined ? next : null;
        stage.wake();
      }
      return Boolean(next);
    },
    tap(u: number, v: number) {
      if (up) return;
      const it = under(u, v);
      if (!it) return;
      if (it.spec.link) tell.follow(it.spec.link);
      else tell.want(it.spec.stop as StoryId, it.spec.sheet!);
    },
    dispose() {
      dead = true;
      for (const it of items) {
        it.small?.dispose();
        it.big?.dispose();
        it.play?.dispose?.();
      }
    },
  };
}
export type Sheets = ReturnType<typeof makeSheets>;

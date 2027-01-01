import { CanvasTexture, Quaternion, SRGBColorSpace, Vector3, type Group, type Mesh } from "three";
import type { Stage } from "../../../_worlds/kit/stage";
import { clamp, damp, easeInOut, smooth, span } from "../../../_worlds/kit/motion";
import { drawCard, midScale } from "../_art/card";
import type { Box, Show } from "../_shows/types";
import { apply, between, glassView, roomView, type View } from "./camera";
import type { Shared } from "./crt";
import type { TvSet } from "./heap";
import { Screen } from "./screen";

/* What is happening: the opening, the couch, on the way into a set, on a
 * channel, and back. It owns the camera and the switches. */

export type Mode = "card" | "opening" | "couch" | "in" | "channel" | "out";

type Deps = {
  stage: Stage;
  sets: TvSet[];
  shared: Shared;
  /** Everything but the heap, hidden once the camera is behind the glass. */
  rest: Group;
  wide(): boolean;
  free(): Box;
  still: boolean;
  /** Turn of the card's rays and hand, read off the page's own card. */
  card(): { turn: number; sweep: number };
  static_(k: number): void;
};

export function director(d: Deps) {
  const { stage, sets, shared, still } = d;
  const { camera, size } = stage;
  let mode: Mode = "card";
  let home: View;
  let from: View;
  let to: View;
  let t = 0;
  let dur = 1;
  let at: TvSet = sets.find((s) => s.plan.ch === 1)!;
  let power = true;
  let after: (() => void) | null = null;
  let full: Screen | null = null;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const turn0 = { turn: 0, sweep: 0 };
  let queue: { at: number; f: () => void }[] = [];
  let clock = 0;
  const later = (s: number, f: () => void) => queue.push({ at: clock + s, f });

  // the card, on the big set; and the name across all of them
  const card = document.createElement("canvas");
  card.width = 1024;
  card.height = 768;
  const cardTexture = new CanvasTexture(card);
  cardTexture.colorSpace = SRGBColorSpace;
  const first = at;
  const own = first.screen;

  const aspect = () => size.w / size.h;
  const paintCard = (tex: CanvasTexture, dt: number) => {
    turn0.turn += dt * 6;
    turn0.sweep += dt * 150;
    const g = (tex.image as HTMLCanvasElement).getContext("2d")!;
    drawCard(g, tex.image.width, tex.image.height, turn0.turn, turn0.sweep, midScale(aspect()), 0.96);
    tex.needsUpdate = true;
  };

  function views() {
    const w = size.w;
    const h = size.h;
    home = d.wide()
      ? roomView(camera, size, { x: 0.26, y: 1.49, z: 0.8, w: 4.14, h: 3.16 }, { x: w * 0.345, y: h * 0.035, w: w * 0.65, h: h * 0.8 }, 0.095)
      : roomView(camera, size, { x: 0.03, y: 1.74, z: 0.8, w: 2.6, h: 3.6 }, { x: 5, y: 142, w: w - 10, h: Math.max(200, h - 142 - 240) }, 0.05);
  }
  const near = (s: TvSet, k = 1) => glassView(size, { at: s.at, out: s.out, up: s.up, w: s.size.x, h: s.size.y, bulge: s.built.glass.bulge * s.group.scale.x }, k);

  function look() {
    if (mode === "channel" || mode === "card") apply(camera, size, near(at));
    else if (mode === "couch") apply(camera, size, swayed(home));
    else apply(camera, size, between(from, to, 0));
  }
  const q = new Quaternion();
  const e = new Vector3();
  /** On the couch the view leans a little after the mouse. */
  function swayed(v: View): View {
    if (still || (!lean.x && !lean.y)) return v;
    e.set(0, 1, 0);
    q.setFromAxisAngle(e, -lean.x * 0.012);
    return { ...v, at: v.at.clone().add(e.set(lean.x * 0.16, lean.y * 0.07, 0)), turn: v.turn.clone().multiply(q) };
  }
  stage.onResize(() => {
    views();
    if (mode === "in" || mode === "opening" || mode === "out") {
      if (mode === "in") to = near(at);
      else to = home;
    } else look();
    if (full) fit();
  });

  const only = (s: TvSet | null) => {
    d.rest.visible = !s;
    for (const o of sets) {
      o.group.visible = !s || o === s;
      if (o.group.visible) o.group.children.forEach((c) => (c.visible = !s || c === (s.tube as Mesh)));
    }
  };
  const switchOn = (wait: number, gap: number, but?: TvSet) => {
    // up from the floor, as somebody would go along them
    const order = [...sets].sort((a, b) => a.at.y + Math.abs(a.at.x) * 0.3 - (b.at.y + Math.abs(b.at.x) * 0.3));
    order.forEach((s, i) => {
      if (s === but) return;
      later(wait + i * gap, () => {
        s.onTo = 1;
        s.snow = 0.7;
        d.static_(0.12);
      });
    });
  };
  const setWall = (k: number) => sets.forEach((s) => (s.wall = k));

  function fit() {
    if (!full) return;
    const most = 2_100_000;
    const r = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(most / (size.w * size.h)));
    full.fit(size.w, size.h, Math.max(0.75, r), d.free());
  }
  function tween(a: View, b: View, s: number, m: Mode, done: () => void) {
    from = a;
    to = b;
    t = 0;
    dur = s;
    mode = m;
    after = done;
  }
  const here = (): View => ({ at: camera.position.clone(), turn: camera.quaternion.clone(), ox: camera.view?.offsetX ?? 0, oy: camera.view?.offsetY ?? 0 });

  const api = {
    get mode() {
      return mode;
    },
    get on() {
      return power;
    },
    get at() {
      return at;
    },
    get full() {
      return full;
    },
    /** First frame: nose against the big set, with the card on it. */
    begin() {
      Object.assign(turn0, d.card());
      first.tube.material.uniforms.uTex.value = cardTexture;
      first.on = first.onTo = 1;
      first.tube.material.uniforms.uNear.value = 1;
      paintCard(cardTexture, 0);
      views();
      mode = "card";
      look();
    },
    open(done: () => void) {
      Object.assign(turn0, d.card());
      if (still) {
        first.tube.material.uniforms.uTex.value = own.texture;
        first.tube.material.uniforms.uNear.value = 0;
        sets.forEach((s) => (s.on = s.onTo = 1));
        mode = "couch";
        look();
        done();
        return;
      }
      setWall(1);
      first.wall = 0;
      switchOn(0.5, 0.075, first);
      later(1.9, () => {
        // the big set joins in with its piece of the name
        first.snow = 1;
        first.tube.material.uniforms.uTex.value = own.texture;
        first.wall = 1;
        d.static_(0.2);
      });
      later(3.5, () => {
        sets.forEach((s, i) =>
          later(i * 0.035, () => {
            s.snow = 1;
            s.wall = 0;
          }),
        );
        d.static_(0.5);
      });
      tween(near(first), home, 2.7, "opening", () => {
        mode = "couch";
        done();
      });
    },
    /** On the couch with everything on, no opening. */
    sit() {
      api.skip();
      sets.forEach((s) => (s.on = s.onTo = 1));
      mode = "couch";
      look();
    },
    /** Straight to the end of the opening. */
    skip() {
      if (mode !== "opening" && mode !== "card") return;
      queue = [];
      first.tube.material.uniforms.uTex.value = own.texture;
      first.tube.material.uniforms.uNear.value = 0;
      setWall(0);
      sets.forEach((s) => (s.onTo = 1));
      if (mode === "opening") {
        const f = after;
        after = null;
        tween(here(), home, 0.5, "opening", () => {
          mode = "couch";
          f?.();
        });
      }
    },
    /** All the sets as one, with the name on it. */
    name() {
      if (mode !== "couch" || !power) return;
      queue = [];
      sets.forEach((s) => ((s.snow = still ? 0 : 1), (s.wall = 1)));
      d.static_(0.4);
      later(2.6, () => {
        sets.forEach((s) => ((s.snow = still ? 0 : 1), (s.wall = 0)));
        d.static_(0.4);
      });
    },
    power(on: boolean) {
      if (power === on) return;
      power = on;
      queue = [];
      if (mode === "opening") setWall(0);
      if (on) switchOn(0, still ? 0 : 0.07);
      else sets.forEach((s, i) => later(still ? 0 : ((i * 7) % sets.length) * 0.028, () => (s.onTo = 0)));
    },
    /** Into a set. cut: no travelling (a deep link, reduced motion, or hopping
     * from another channel, which is only static and a new picture). */
    go(s: TvSet, show: Show, cut: boolean, make: () => Screen, done: () => void) {
      queue = [];
      setWall(0);
      if (first.tube.material.uniforms.uTex.value !== own.texture) first.tube.material.uniforms.uTex.value = own.texture;
      if (!power) {
        power = true;
        sets.forEach((o) => (o.onTo = 1));
      }
      const hop = mode === "channel";
      if (hop) at.tube.material.uniforms.uFullMix.value = 0;
      full ??= make();
      full.show = show;
      fit();
      full.paint(clock);
      shared.uFull.value = full.texture;
      if (hop || cut || still) {
        only(null);
        at.tube.material.uniforms.uNear.value = 0;
        at = s;
        only(s);
        s.on = s.onTo = 1;
        s.snow = still ? 0 : 1;
        s.tube.material.uniforms.uFullMix.value = 1;
        s.tube.material.uniforms.uNear.value = 1;
        mode = "channel";
        look();
        d.static_(0.35);
        done();
        return;
      }
      at = s;
      s.hotTo = 1;
      tween(here(), near(s), 1.15, "in", () => {
        only(s);
        s.hotTo = 0;
        s.hot = 0;
        s.tube.material.uniforms.uFullMix.value = 1;
        mode = "channel";
        done();
      });
      d.static_(0.7);
    },
    back(done: () => void) {
      if (mode !== "channel" && mode !== "in") return;
      only(null);
      if (still) {
        at.tube.material.uniforms.uFullMix.value = 0;
        at.tube.material.uniforms.uNear.value = 0;
        mode = "couch";
        look();
        done();
        return;
      }
      if (mode === "channel") at.snow = 0.9;
      d.static_(0.3);
      tween(here(), home, 1.05, "out", () => {
        mode = "couch";
        at.tube.material.uniforms.uFullMix.value = 0;
        at.tube.material.uniforms.uNear.value = 0;
        done();
      });
    },
    refit: fit,
    lean(x: number, y: number) {
      lean.tx = x;
      lean.ty = y;
    },
    step(dt: number) {
      clock += dt;
      const due = queue.filter((x) => x.at <= clock);
      if (due.length) {
        queue = queue.filter((x) => x.at > clock);
        due.forEach((x) => x.f());
      }
      if (first.tube.material.uniforms.uTex.value === cardTexture) paintCard(cardTexture, dt);
      if (mode === "couch") {
        lean.x = damp(lean.x, lean.tx, 3, dt);
        lean.y = damp(lean.y, lean.ty, 3, dt);
        apply(camera, size, swayed(home));
      } else if (mode === "in" || mode === "out" || mode === "opening") {
        t += dt / dur;
        const u = at.tube.material.uniforms;
        const k = mode === "in" ? smooth(clamp(t)) ** 1.35 : mode === "out" ? 1 - (1 - smooth(clamp(t))) ** 1.35 : easeInOut(clamp(t * 0.985 + 0.015));
        const v = between(from, to, k);
        // nothing swings: distance closes at a steady rate, as a dolly does
        apply(camera, size, v);
        if (mode === "in") {
          u.uNear.value = span(t, 0.45, 1);
          u.uFullMix.value = smooth(span(t, 0.8, 0.97));
          at.snow = Math.max(at.snow, Math.sin(span(t, 0.55, 1) * Math.PI) ** 0.6);
        } else if (mode === "out") {
          u.uNear.value = 1 - span(t, 0.0, 0.5);
          u.uFullMix.value = 1 - smooth(span(t, 0.02, 0.2));
        } else {
          first.tube.material.uniforms.uNear.value = 1 - span(t, 0.05, 0.5);
        }
        if (t >= 1) {
          const f = after;
          after = null;
          f?.();
        }
      }
    },
    dispose: () => cardTexture.dispose(),
  };
  return api;
}
export type Director = ReturnType<typeof director>;

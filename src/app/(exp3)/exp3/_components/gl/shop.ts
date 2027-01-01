import { BoxGeometry, Mesh, MeshBasicMaterial, Vector3, type Object3D, type Raycaster, type Texture } from "three";
import type { Moved } from "../../../../_worlds/kit/pointer";
import { clamp } from "../../../../_worlds/kit/motion";
import type { makeSound } from "../../../../_worlds/kit/sound";
import type { Pack, Said, StopId } from "../talk";
import type { Kit, Lot } from "./lot";
import type { Stop } from "./walk";

/* What every shop is to the scene: a stop on the walk, things that can be
 * pressed or dragged, buttons on its sign that do the same, and what it puts
 * on the phone in your hand. */

export type Hit = { shop: Shop; key: string; n: number };

export type Shop = {
  id: StopId;
  stop: Stop;
  /** Things a ray can find. userData.key and n say what they are. */
  hits: Object3D[];
  tap?(key: string, n: number, at: Vector3): void;
  grab?(key: string, n: number, at: Vector3, m: Moved): boolean;
  drag?(m: Moved): void;
  drop?(m: Moved): void;
  hover?(key: string | null, n: number): void;
  act?(what: string, arg: number): void;
  /** Whether this one is dragged rather than pressed, for the cursor. */
  grip?(key: string, n: number): boolean;
  /** Runs while the shop is near. here: you are standing at it. */
  step?(dt: number, t: number, here: boolean): boolean;
  arrive?(first: boolean): void;
  leave?(): void;
};

/** What the scene hands each shop. */
export type Tools = {
  kit: Kit;
  pack: Pack;
  reduced: boolean;
  sound: ReturnType<typeof makeSound>;
  say(id: StopId, said: Said): void;
  /** The phone's own screen for a shop, drawn as the app would. */
  screen(id: StopId, draw: Draw, wide?: boolean): { redraw(d?: Draw): void };
  /** Lift the phone up for a moment, so what just happened on it is seen. */
  glance(id: StopId): void;
  /** Where the phone is, in the world. */
  phoneAt(out: Vector3): Vector3;
  picture(url: string): Promise<Texture>;
  /** Step up to something; null steps back. */
  zoom(s: Stop | null): void;
  go(href: string): void;
  camera: Object3D;
};
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

const unseen = new MeshBasicMaterial();
/** An unseen box that is easier to hit than the thing inside it. */
export function target(into: Object3D, w: number, h: number, d: number, at: [number, number, number], key: string, n = 0) {
  const m = new Mesh(new BoxGeometry(w, h, d), unseen);
  m.visible = false;
  m.position.set(...at);
  m.userData = { key, n };
  into.add(m);
  return m;
}

/** Things that happen over a set time, one after another or at once. */
export function clockwork() {
  type Job = { t: number; time: number; wait: number; f: (k: number) => void; end?: () => void };
  let jobs: Job[] = [];
  return {
    run(time: number, f: (k: number) => void, o: { wait?: number; end?: () => void } = {}) {
      jobs.push({ t: 0, time: Math.max(1e-3, time), wait: o.wait ?? 0, f, end: o.end });
    },
    clear() {
      jobs = [];
    },
    step(dt: number) {
      if (!jobs.length) return false;
      const now = jobs;
      const kept: Job[] = [];
      jobs = [];
      for (const j of now) {
        if (j.wait > 0) {
          j.wait -= dt;
          kept.push(j);
          continue;
        }
        j.t += dt;
        const k = clamp(j.t / j.time);
        j.f(k);
        if (k < 1) kept.push(j);
        else j.end?.();
      }
      jobs = [...kept, ...jobs];
      return true;
    },
  };
}

/** Where a ray meets the plane through a point, facing the camera. */
export function onPlane(ray: Raycaster, through: Vector3, normal: Vector3, out: Vector3) {
  const d = ray.ray.direction.dot(normal);
  if (Math.abs(d) < 1e-4) return out.copy(through);
  const t = out.copy(through).sub(ray.ray.origin).dot(normal) / d;
  return out.copy(ray.ray.direction).multiplyScalar(t).add(ray.ray.origin);
}

export type Make = (tools: Tools) => Shop | Promise<Shop>;
export type { Lot };

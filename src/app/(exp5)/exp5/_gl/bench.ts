import { Group, Mesh, Object3D, Vector3, type Material } from "three";
import { clamp, Spring } from "../../../_worlds/kit/motion";
import type { makeSound } from "../../../_worlds/kit/sound";
import type { Stage } from "../../../_worlds/kit/stage";
import type { StopId } from "../_lib/look";
import type { Path } from "./path";
import { join, type Geo } from "./shapes";
import type { Shot } from "./view";

/* What every machine is built on: a place on the floor, parts that pop up out
 * of it and give a little when touched, things to press, and rails that loose
 * marbles can run on. */

export type Said = Record<string, string | number | boolean>;
export type Shared = {
  stage: Stage;
  toy: Material;
  brass: Material;
  sound: ReturnType<typeof makeSound>;
  narrow: boolean;
  reduced: boolean;
  /** The family name of the page's font, for drawing with. */
  font: string;
  /** This machine's pictures, by name. */
  shots: Record<string, string[]>;
  say(id: StopId, what: Said): void;
};

/** One rounded stick (or ball, when a = b) that loose marbles bounce off. */
export type Stick = { a: Vector3; b: Vector3; r: number; part?: Part };

export type Role = "machine" | "screen" | "drum";
export type Part = {
  role: Role;
  pop: Group;
  sway: Group;
  body: Group;
  /** How far down it goes when it is away. */
  h: number;
  far: number;
  late: number;
  spring: Spring;
  hop: Spring;
  axis: "x" | "z";
};
export type Tap = {
  o: Object3D;
  part?: Part;
  tap?(p: Vector3): void;
  /** Held and pulled. Return true from grab to take it. */
  drag?: { grab(p: Vector3): boolean; move(ray: import("three").Raycaster, dy: number, dx: number): void; drop(): void };
};

/** The flood: its radius some seconds after the drum is hit, and back. */
export const flood = (t: number) => (t <= 0 ? 0 : 40 * (t / 1.3) ** 1.45);
export const reach = (r: number) => 1.3 * (r / 40) ** (1 / 1.45);
const back = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;

export class Bench {
  readonly group = new Group();
  readonly parts: Part[] = [];
  readonly taps: Tap[] = [];
  readonly sticks: Stick[] = [];
  /** Seconds after the last drum that this machine is all there. */
  constructor(
    readonly s: Shared,
    readonly id: StopId,
    readonly path: Path,
    readonly drum: Vector3 | null,
  ) {
    this.group.position.copy(path.origin);
    this.t0 = path.t;
  }
  readonly t0: number;
  /** Where its parts are, for the camera to fit. Filled once it is built. */
  outline: Record<Role, Vector3[]> = { machine: [], screen: [], drum: [] };
  /** Now, on this machine's own clock. */
  get now() {
    return this.path.t - this.t0;
  }
  /** On a phone: how far up a part may be now (0 to 1), so that a picture
   * holds whole things only. */
  room?: (role: Role, t: number) => number;
  /** Keeps the dark under its feet in step. */
  feet?: () => void;
  say(what: Said) {
    this.s.say(this.id, what);
  }

  /** A thing that stands on the floor. h is its height, for sinking it. */
  part(geos: Geo[], o: { x?: number; y?: number; z?: number; ry?: number; h: number; late?: number; axis?: "x" | "z"; tap?: (p: Vector3) => void; role?: Role } = { h: 8 }): Part {
    const pop = new Group();
    const sway = new Group();
    const body = new Group();
    sway.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    body.rotation.y = o.ry ?? 0;
    pop.add(sway);
    sway.add(body);
    this.group.add(pop);
    const at = sway.position.clone().add(this.group.position);
    const p: Part = {
      role: o.role ?? "machine",
      pop,
      sway,
      body,
      h: o.h + 0.6,
      far: this.drum ? at.setY(0).distanceTo(this.drum.clone().setY(0)) : 0,
      late: o.late ?? 0,
      spring: new Spring(0, 3.2, 0.16),
      hop: new Spring(0, 2.6, 0.3),
      axis: o.axis ?? "z",
    };
    this.parts.push(p);
    this.fit(geos, body);
    this.taps.push({ o: body, part: p, tap: o.tap });
    return p;
  }
  /** Something that moves inside a part. */
  piece(geos: Geo[], into: Object3D, x = 0, y = 0, z = 0): Group {
    const g = new Group();
    g.position.set(x, y, z);
    into.add(g);
    this.fit(geos, g);
    return g;
  }
  fit(geos: Geo[], into: Object3D) {
    for (const kind of ["toy", "brass"] as const) {
      const mine = geos.filter((g) => g.of === kind).map((g) => g.g);
      if (!mine.length) continue;
      const m = new Mesh(join(mine), kind === "toy" ? this.s.toy : this.s.brass);
      m.castShadow = m.receiveShadow = true;
      into.add(m);
    }
  }
  press(o: Object3D, part: Part | undefined, tap?: Tap["tap"], drag?: Tap["drag"]) {
    // the newest first: a part's own pieces are asked before the part is
    this.taps.unshift({ o, part, tap, drag });
  }
  stick(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, part?: Part) {
    const g = this.group.position;
    this.sticks.push({ a: new Vector3(ax, ay, az).add(g), b: new Vector3(bx, by, bz).add(g), r, part });
  }
  /** Both edges of a trough, for loose marbles. */
  railing(line: import("three").Curve<Vector3>, half = 0.5, down = 0.12, n = 14) {
    const pts = line.getSpacedPoints(n);
    const up = new Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const s = pts[i + 1].clone().sub(pts[i]).cross(up).normalize();
      for (const k of [-1, 1]) {
        const a = pts[i].clone().addScaledVector(s, half * k);
        const b = pts[i + 1].clone().addScaledVector(s, half * k);
        this.stick(a.x, a.y - down, a.z, b.x, b.y - down, b.z, 0.1);
      }
      this.stick(pts[i].x, pts[i].y - 0.62, pts[i].z, pts[i + 1].x, pts[i + 1].y - 0.62, pts[i + 1].z, 0.2);
    }
  }

  /** Up out of the floor as the color reaches it; down again once the next
   * drum is hit. t is seconds since the last drum, out seconds since our own. */
  popAll(t: number, out: number, sinks: Vector3, jump?: number) {
    for (const p of this.parts) {
      const at = p.sway.position;
      // a jump brings it in (or, below zero, sends it away) on its own time
      const late = p.late + Math.abs(at.x) * 0.02;
      const born = jump !== undefined ? (jump > 0 ? clamp((jump - 0.12 - late) / 0.62) : 1) : this.drum ? clamp((t - reach(p.far) + 0.05 - p.late) / 0.62) : 1;
      const from = Math.hypot(at.x + this.group.position.x - sinks.x, at.z + this.group.position.z - sinks.z);
      const gone = jump !== undefined && jump <= 0 ? clamp(-jump / 0.18) : clamp((out - 0.08 - reach(from) * 0.38 - p.late * 0.5) / 0.32);
      const y = -p.h * (1 - (born < 1 ? back(born) : 1)) - p.h * gone * gone;
      const room = this.room?.(p.role, t) ?? 1;
      p.pop.position.y = Math.min(y, p.h * 0.06) - p.h * (1 - room) ** 2;
      p.pop.visible = born > 0.001 && gone < 1 && room > 0;
    }
    this.feet?.();
  }
  sway(dt: number): boolean {
    let more = false;
    for (const p of this.parts) {
      if (p.spring.step(dt)) more = true;
      if (p.hop.step(dt)) more = true;
      p.sway.rotation[p.axis] = p.spring.x * 0.05;
      const k = clamp(p.hop.x, -1.5, 1.5);
      p.sway.scale.set(1 - k * 0.05, 1 + k * 0.1, 1 - k * 0.05);
    }
    return more;
  }
}

/** Give a part a push. */
export const nudge = (p: Part | undefined, v = 14) => {
  if (p) p.spring.v += p.spring.v > 0 ? v : -v;
};
export const squash = (p: Part | undefined, v = -14) => {
  if (p) p.hop.v += v;
};

export type Machine = {
  bench: Bench;
  /** t: seconds on its own clock. True while something is still settling. */
  update(t: number, dt: number): boolean;
  /** What the page's buttons can ask for. */
  act?(name: string, value?: number): void;
  /** Hit by the marble that runs, while the clock moves. */
  knock?(name: string, vel: number): void;
  /** Its best moment, on its own clock: where a jump lands. */
  best: number;
  /** The stretch played while its words are read. */
  play: [number, number];
  /** Where the camera stands, on its own clock and floor. */
  views: Shot[];
  /** Where a dropped marble starts, on its own floor. */
  feed?: [number, number, number];
  /** A ring on the floor: its middle, its radius, how far gone it is. */
  beat?(t: number): { x: number; z: number; r: number; fade: number } | null;
  /** Pictures that can wait until the page is up. */
  load?(): Promise<void>;
  /** When each of a long list's things is up, for lining up with the words. */
  beats?: number[];
  /** Move the running marble itself, when the machine is played by hand. */
  nudgeMarble?(t: number, p: Vector3): void;
  /** Called when the machine leaves, to forget what hands did. */
  reset?(): void;
  dispose?(): void;
};
export type Build = (b: Bench) => Machine;

/** A push on a thing that then rings down, as a sum anyone can work out at any
 * moment: 0 before, 1 long after. */
export const settle = (t: number, k = 5, w = 13) => (t <= 0 ? 0 : 1 - Math.exp(-k * t) * Math.cos(w * t));
/** A dip that comes back: 0, -1-ish, 0. */
export const dip = (t: number, k = 6, w = 18) => (t <= 0 ? 0 : -Math.exp(-k * t) * Math.sin(w * t));

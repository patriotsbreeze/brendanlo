import type { BufferGeometry, Group, Vector3 } from "three";
import type { StoryId } from "../../../_worlds/ids";
import type { makeSound } from "../../../_worlds/kit/sound";
import type { Stage } from "../../../_worlds/kit/stage";
import type { makeFx } from "./fx";
import type { Look } from "./look";
import type { Ball, Field } from "./physics";
import type { Pt } from "./shape";

export type HoleId = "home" | StoryId;

/** What a hole is given to build itself with. */
export type Kit = {
  stage: Stage;
  look: Look;
  fx: ReturnType<typeof makeFx>;
  sound: ReturnType<typeof makeSound>;
  /** The families behind the page's two fonts. */
  club: string;
  cabin: string;
  /** Addresses of the project's screens, small. */
  shots: Record<string, string[]>;
  reduced: boolean;
};

/** Something in the scene that answers a tap: a ball around it, in the hole's
 * own space. */
export type Tap = { at: Vector3; r: number; go(at: Vector3): void };

export type Hole = {
  id: HoleId;
  group: Group;
  field: Field;
  tee: Pt;
  /** Where the flag is, and where the ball bursts out. */
  cup: Pt;
  /** Points that must be in the picture when playing, and beside the open sheet. */
  frame: Vector3[];
  close: Vector3[];
  /** Instead of frame, on a phone. */
  tall?: Vector3[];
  /** When a phone leaves only a strip for it. */
  low?: Vector3[];
  /** Framed like that or not: what stands behind would be in the words. */
  strip?: (on: boolean) => void;
  /** How far round to look from on a wide screen, if not as the others. */
  yaw?: number;
  taps: Tap[];
  bits(): BufferGeometry[];
  /** Draws the hole as its parts now stand. run: its own motors are on. True
   * while something still moves. */
  draw(dt: number, t: number, ball: Ball | null, run: boolean): boolean;
  /** A new try at it. */
  reset?(): void;
  /** The ball is in this cup (one of field.cups). */
  sink?(cup: number): void;
};

/** A place on the course with no ball: the signs, the clubhouse. */
export type Stop = {
  group: Group;
  yaw: [wide: number, tall: number];
  pitch: [wide: number, tall: number];
  frame(n: number, wide: boolean): Vector3[];
  taps: Tap[];
  /** Which of its parts is being looked at, and which is under the mouse. */
  turn(n: number, wide: boolean, now: boolean): void;
  over?(t: Tap | null): void;
  draw(dt: number, t: number, run: boolean): boolean;
};

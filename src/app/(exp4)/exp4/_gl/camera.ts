import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from "three";
import { clamp, lerp } from "../../../_worlds/kit/motion";

/* Where the camera is. The room is framed by a box in the world that must
 * land on a box on the screen, so the heap has its place beside the words at
 * any size; a set is framed so that its glass just covers the view. */

export type View = { at: Vector3; turn: Quaternion; ox: number; oy: number };
type Rect = { x: number; y: number; w: number; h: number };

const FOV = 30;

export function roomView(cam: PerspectiveCamera, size: { w: number; h: number }, world: { x: number; y: number; z: number; w: number; h: number }, screen: Rect, tilt: number): View {
  const tan = Math.tan((FOV * Math.PI) / 360);
  const perPx = Math.max(world.w / screen.w, world.h / screen.h);
  const dist = (perPx * size.h) / (2 * tan);
  const at = new Vector3(world.x, world.y + Math.sin(tilt) * dist, world.z + Math.cos(tilt) * dist);
  const turn = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -tilt);
  cam.fov = FOV;
  return { at, turn, ox: size.w / 2 - (screen.x + screen.w / 2), oy: size.h / 2 - (screen.y + screen.h / 2) };
}

/** k above 1 stands back from the glass, below 1 goes through it. */
export function glassView(size: { w: number; h: number }, g: { at: Vector3; out: Vector3; up: Vector3; w: number; h: number; bulge: number }, k = 1): View {
  const tan = Math.tan((FOV * Math.PI) / 360);
  const aspect = size.w / size.h;
  const d = Math.min(g.h / (2 * tan), g.w / (2 * tan * aspect)) * 0.88 * k;
  const at = g.at.clone().addScaledVector(g.out, d + g.bulge);
  const z = g.out.clone();
  const x = g.up.clone().cross(z).normalize();
  const y = z.clone().cross(x);
  const turn = new Quaternion().setFromRotationMatrix(BASIS.makeBasis(x, y, z));
  return { at, turn, ox: 0, oy: 0 };
}
const BASIS = new Matrix4();

export function apply(cam: PerspectiveCamera, size: { w: number; h: number }, v: View) {
  cam.position.copy(v.at);
  cam.quaternion.copy(v.turn);
  cam.setViewOffset(size.w, size.h, v.ox, v.oy, size.w, size.h);
}

/** Between two views. The way in is straight at the glass, so the picture
 * grows about its own middle and nothing swings. */
export function between(a: View, b: View, t: number): View {
  const k = clamp(t);
  return {
    at: a.at.clone().lerp(b.at, k),
    turn: a.turn.clone().slerp(b.turn, Math.min(1, k * 1.15)),
    ox: lerp(a.ox, b.ox, k),
    oy: lerp(a.oy, b.oy, k),
  };
}

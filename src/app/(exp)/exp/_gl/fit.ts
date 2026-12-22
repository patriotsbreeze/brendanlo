import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { Bleed, Rect } from "./types";

/* Camera poses as an orbit around a point, and the fit that picks the orbit
 * distance for a box's size. Angles in degrees. */

export type Orbit = { at: Vector3; yaw: number; pitch: number; dist: number };

const v = new Vector3();

/** pos = at + dist * (sin yaw cos pitch, sin pitch, cos yaw cos pitch), looking at `at`. */
export function place(cam: PerspectiveCamera, o: Orbit) {
  const y = MathUtils.degToRad(o.yaw);
  const p = MathUtils.degToRad(o.pitch);
  cam.position.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(o.dist).add(o.at);
  cam.lookAt(o.at);
  cam.updateMatrixWorld();
}

/** Projected height of the points, as a fraction of the box's height. */
export function heightFraction(cam: PerspectiveCamera, pts: Vector3[]): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    const y = v.copy(p).project(cam).y;
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return (hi - lo) / 2;
}

/** NDC limits: ±x, ±y, and optionally a wider left or a higher bottom. */
export type Bounds = { x: number; y: number; left?: number; bottom?: number };

function inside(cam: PerspectiveCamera, pts: Vector3[], b: Bounds): boolean {
  for (const p of pts) {
    const q = v.copy(p).project(cam);
    if (q.x < -(b.left ?? b.x) || q.x > b.x || q.y < -(b.bottom ?? b.y) || q.y > b.y || q.z > 1) return false;
  }
  return true;
}

/**
 * Bisect the orbit distance in [4, 30], 24 times, until `size` (the phone's
 * outline) projects to `target` of the box's height. Then back off until
 * every group of points is inside its NDC bounds.
 */
export function fitDist(
  cam: PerspectiveCamera,
  o: Omit<Orbit, "dist">,
  size: Vector3[],
  target: number,
  keep: { pts: Vector3[]; bounds: Bounds }[],
  ok: () => boolean = () => true,
): number {
  let lo = 4;
  let hi = 30;
  const pose: Orbit = { ...o, dist: 0 };
  for (let i = 0; i < 24; i++) {
    pose.dist = (lo + hi) / 2;
    place(cam, pose);
    // nearer is bigger
    if (heightFraction(cam, size) > target) lo = pose.dist;
    else hi = pose.dist;
  }
  pose.dist = (lo + hi) / 2;
  for (let i = 0; i < 80; i++) {
    place(cam, pose);
    if (keep.every((k) => inside(cam, k.pts, k.bounds)) && ok()) break;
    pose.dist *= 1.02;
  }
  return pose.dist;
}

/** Move the picture right by dx and down by dy box px (a view offset),
 * for fitting in a w x h box; frameView then draws the canvas around it. */
export function shift(cam: PerspectiveCamera, w: number, h: number, dx: number, dy: number) {
  if (dx || dy) cam.setViewOffset(w, h, -dx, -dy, w, h);
  else cam.clearViewOffset();
}

/** True if no point projects into the rect (box px, grown by m). Points
 * come in groups; a group of four or fewer (the phone's outline) is taken
 * as its whole bounding rect. */
export function clearOf(cam: PerspectiveCamera, w: number, h: number, groups: Vector3[][], r: Rect | null | undefined, m = 12) {
  if (!r) return true;
  const x0 = r.x - m;
  const y0 = r.y - m;
  const x1 = r.x + r.w + m;
  const y1 = r.y + r.h + m;
  for (const pts of groups) {
    let a = Infinity;
    let b = Infinity;
    let c = -Infinity;
    let d = -Infinity;
    for (const p of pts) {
      const q = v.copy(p).project(cam);
      const x = (q.x * 0.5 + 0.5) * w;
      const y = (-q.y * 0.5 + 0.5) * h;
      if (pts.length > 4 && x > x0 && x < x1 && y > y0 && y < y1) return false;
      a = Math.min(a, x);
      b = Math.min(b, y);
      c = Math.max(c, x);
      d = Math.max(d, y);
    }
    if (pts.length <= 4 && a < x1 && c > x0 && b < y1 && d > y0) return false;
  }
  return true;
}

/** View offsets to try, nearest first: right and down, away from a step
 * list at the box's top left. */
export function offsets(w: number, h: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= 5; i++) for (let j = 0; j <= 3; j++) out.push([i * 0.05 * w, j * 0.05 * h]);
  return out.sort((p, q) => Math.hypot(p[0] / w, p[1] / h) - Math.hypot(q[0] / w, q[1] / h));
}

/**
 * Compose for a w x h box and draw the canvas around it (the box plus the
 * bleed): the frustum is widened by a view offset, so what the box shows is
 * unchanged. dy moves the picture down by that many box px.
 */
export function frameView(cam: PerspectiveCamera, w: number, h: number, b: Bleed, dy = 0, dx = 0) {
  if (!b.l && !b.t && !b.r && !b.b && !dy && !dx) cam.clearViewOffset();
  else cam.setViewOffset(w, h, -b.l - dx, -b.t - dy, w + b.l + b.r, h + b.t + b.b);
  cam.updateMatrixWorld();
}

/** A projector from world to box px, for a camera framed by frameView. */
export function boxProjector(cam: PerspectiveCamera) {
  const t = new Vector3();
  let W = 1;
  let H = 1;
  let ox = 0;
  let oy = 0;
  return {
    set(w: number, h: number, b: Bleed) {
      W = w + b.l + b.r;
      H = h + b.t + b.b;
      ox = b.l;
      oy = b.t;
    },
    /** A fresh {x, y} in box px. */
    at(p: Vector3) {
      t.copy(p).project(cam);
      return { x: (t.x * 0.5 + 0.5) * W - ox, y: (-t.y * 0.5 + 0.5) * H - oy };
    },
  };
}

/** The rect round some points. */
export function rectOf(pts: { x: number; y: number }[]): Rect {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

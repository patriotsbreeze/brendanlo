import { Raycaster, Vector2 } from "three";
import type { Stage } from "../../../_worlds/kit/stage";

/* The hand on the ribbon. The kit's pointer decides at the press whether it
 * is a drag; here a finger may be about to scroll the page (up and down, the
 * browser's own), pull the ribbon (sideways, ours) or just tap, and which one
 * is only known once it moves. The canvas has touch-action: pan-y, so an up
 * and down swipe ends here with pointercancel. */

export type At = { x: number; y: number; dx: number; dy: number; ray: Raycaster; touch: boolean };

export function hand(
  stage: Stage,
  o: {
    /** Returns true to keep the press for itself: nothing scrolls. */
    down(a: At): boolean;
    /** A press being moved. pulled: it has gone far enough to be no tap. */
    move(a: At, pulled: boolean): void;
    up(a: At, tapped: boolean, speed: number): void;
    hover(a: At | null): string;
    look(x: number, y: number): void;
  },
) {
  const cv = stage.env.canvas;
  const ray = new Raycaster();
  const ndc = new Vector2();
  let id = -1;
  let x0 = 0;
  let y0 = 0;
  let px = 0;
  let py = 0;
  let t0 = 0;
  let pt = 0;
  let speed = 0;
  let pulled = false;
  let kept = false;

  const at = (e: PointerEvent): At => {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(ndc, stage.camera);
    const a = { x: e.clientX - r.left, y: e.clientY - r.top, dx: e.clientX - px, dy: e.clientY - py, ray, touch: e.pointerType !== "mouse" };
    px = e.clientX;
    py = e.clientY;
    return a;
  };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button) return;
    id = e.pointerId;
    px = x0 = e.clientX;
    py = y0 = e.clientY;
    t0 = pt = e.timeStamp;
    speed = 0;
    pulled = false;
    kept = o.down(at(e));
    if (kept || e.pointerType === "mouse") cv.setPointerCapture(id);
    if (e.pointerType === "mouse") cv.style.cursor = "grabbing";
    stage.wake();
  };
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    const a = at(e);
    if (id === e.pointerId) {
      const far = Math.hypot(e.clientX - x0, e.clientY - y0);
      if (!pulled && far > (a.touch ? 10 : 5)) {
        pulled = true;
        cv.setPointerCapture(id);
      }
      const dt = Math.max(1, e.timeStamp - pt);
      pt = e.timeStamp;
      speed = speed * 0.6 + (a.dx / dt) * 0.4;
      o.move(a, pulled);
      stage.wake();
    } else if (!a.touch) {
      o.look(ndc.x, ndc.y);
      cv.style.cursor = o.hover(a);
      stage.wake();
    }
  };
  const up = (e: PointerEvent) => {
    if (id !== e.pointerId) return;
    id = -1;
    const still = e.timeStamp - pt > 90;
    o.up(at(e), !pulled && e.type === "pointerup" && e.timeStamp - t0 < 1200, still || e.type !== "pointerup" ? 0 : speed);
    cv.style.cursor = "";
    stage.wake();
  };
  const leave = () => {
    if (id < 0) {
      o.hover(null);
      stage.wake();
    }
  };
  const touch = (e: TouchEvent) => kept && id >= 0 && e.cancelable && e.preventDefault();

  cv.addEventListener("pointerdown", down);
  cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  cv.addEventListener("pointerleave", leave);
  cv.addEventListener("touchmove", touch, { passive: false });
  return () => {
    cv.removeEventListener("pointerdown", down);
    cv.removeEventListener("pointermove", move);
    cv.removeEventListener("pointerup", up);
    cv.removeEventListener("pointercancel", up);
    cv.removeEventListener("pointerleave", leave);
    cv.removeEventListener("touchmove", touch);
    cv.style.cursor = "";
  };
}

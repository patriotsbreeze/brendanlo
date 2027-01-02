import { Raycaster, Vector2, type Vector3 } from "three";
import type { Stage } from "./stage";

/* Hover, tap and drag on things in the scene, for mouse, pen and finger.
 *
 * find says what is under a ray. A press on something grab() accepts is a
 * drag from the start (and keeps the page from scrolling under a finger);
 * any other press that hardly moves is a tap. Every action here also needs a
 * real button or link on the page: a canvas has no keyboard or screen reader. */

export type Hit<T> = { what: T; point: Vector3 } | null;
export type Moved = { x: number; y: number; dx: number; dy: number; ray: Raycaster; event: PointerEvent };

export function pointer<T>(
  stage: Stage,
  o: {
    find(ray: Raycaster): Hit<T>;
    hover?(what: T | null, point: Vector3 | null): void;
    tap?(what: T, point: Vector3): void;
    grab?(what: T, point: Vector3, at: Moved): boolean;
    drag?(what: T, at: Moved): void;
    drop?(what: T, at: Moved): void;
    /** Any mouse move over the canvas, -1..1 from its middle, y up. */
    look?(x: number, y: number): void;
    cursor?(what: T): string;
  },
) {
  const cv = stage.env.canvas;
  const ray = new Raycaster();
  const ndc = new Vector2();
  let held: { what: T; id: number } | null = null;
  let pressed: { hit: NonNullable<Hit<T>>; id: number; x: number; y: number; t: number } | null = null;
  let over: T | null = null;
  let px = 0;
  let py = 0;

  const aim = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(ndc, stage.camera);
  };
  const at = (e: PointerEvent): Moved => {
    const m = { x: e.clientX, y: e.clientY, dx: e.clientX - px, dy: e.clientY - py, ray, event: e };
    px = e.clientX;
    py = e.clientY;
    return m;
  };
  const setOver = (hit: Hit<T>) => {
    const what = hit?.what ?? null;
    cv.style.cursor = what === null ? "" : (o.cursor?.(what) ?? "pointer");
    if (what === over) return;
    over = what;
    o.hover?.(what, hit?.point ?? null);
    stage.wake();
  };

  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button) return;
    aim(e);
    const hit = o.find(ray);
    if (!hit) return;
    const m = at(e);
    if (o.grab?.(hit.what, hit.point, m)) {
      held = { what: hit.what, id: e.pointerId };
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = "grabbing";
      stage.wake();
      return;
    }
    pressed = { hit, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
  };
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    aim(e);
    if (held?.id === e.pointerId) {
      o.drag?.(held.what, at(e));
      stage.wake();
      return;
    }
    if (e.pointerType !== "mouse") return;
    o.look?.(ndc.x, ndc.y);
    if (!e.buttons) setOver(o.find(ray));
  };
  const up = (e: PointerEvent) => {
    if (held?.id === e.pointerId) {
      aim(e);
      const h = held;
      held = null;
      cv.style.cursor = "";
      o.drop?.(h.what, at(e));
      stage.wake();
      return;
    }
    const p = pressed;
    pressed = null;
    if (!p || p.id !== e.pointerId || e.type === "pointercancel") return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < (e.pointerType === "mouse" ? 6 : 12) && e.timeStamp - p.t < 700) {
      o.tap?.(p.hit.what, p.hit.point);
      stage.wake();
    }
  };
  const leave = () => !held && setOver(null);
  // a finger that starts on something held must not scroll the page
  const touch = (e: TouchEvent) => held && e.cancelable && e.preventDefault();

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

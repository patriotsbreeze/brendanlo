import { clamp, easeInOut, span } from "../../../_worlds/kit/motion";
import { Vector3 } from "three";
import { N, MID, shape, S_MIN, DS, type Shape } from "./frames";
import { tight } from "./art";
import { W } from "./shapes";
import type { Spec } from "./spec";

/* From the page's own opening to the scene. The page draws a flat band with
 * the name on it and a roll running along it (page.module.css). The scene
 * starts from exactly that picture: the same band in the same place, the roll
 * where it had got to. Only then does the band stop being flat. */

const UP = new Vector3(0, 1, 0);
type Size = { w: number; h: number };

const bandOf = (root: HTMLElement) => root.querySelector<HTMLElement>("[data-band]");

/** The name, printed where the page's own letters stand. */
export function nameOnBand(root: HTMLElement, size: Size): ((family: string, ink: string) => Spec) | null {
  const band = bandOf(root);
  const lines = [...root.querySelectorAll<HTMLElement>("[data-band] [data-line]")];
  if (!band || !lines.length) return null;
  const b = band.getBoundingClientRect();
  if (!b.height) return null;
  const px = b.height / W; // px in a unit
  const at = lines.map((l) => {
    const r = l.getBoundingClientRect();
    const f = parseFloat(getComputedStyle(l).fontSize);
    // the box of an inline line of type is its ascent and descent, 1.06 and 0.296 of its size
    return { text: l.textContent ?? "", x: r.left, w: r.width, f, base: r.top - b.top + (r.height - 1.356 * f) / 2 + 1.06 * f };
  });
  const x0 = Math.min(...at.map((l) => l.x)) - at[0].f * 0.05;
  const x1 = Math.max(...at.map((l) => l.x + l.w)) + at[0].f * 0.05;
  return (family, ink) => {
    const scale = Math.min(150 / px, 2048 / (x1 - x0));
    return {
      s: (x0 - size.w / 2) / px,
      w: (x1 - x0) / px,
      v: [-1, 1],
      draw: {
        px: [Math.round((x1 - x0) * scale), Math.round(b.height * scale)],
        fn(g) {
          g.fillStyle = ink;
          for (const l of at) tight(g, l.text, (l.x - x0) * scale, l.base * scale, l.f * scale, family);
        },
      },
    };
  };
}

/** The unopened roll, curled toward us from s on. */
function roll(from: number): (s: number) => number {
  const r0 = 0.62;
  return (s) => {
    if (s < from) return 0;
    const r = Math.sqrt(Math.max(0.09, r0 * r0 - (0.05 * (s - from)) / Math.PI));
    return -clamp((s - from) / 0.5) / r;
  };
}

export function makeOpening(root: HTMLElement, size: () => Size, far: number) {
  const flat = shape({ pos: [0, 0, 0], runs: [] });
  let from = 0; // where the roll is now, along the ribbon
  let start = NaN;
  let late = false; // the page's own opening was over before the scene was here
  let t = 0;
  const LEN = 1.1; // the roll's way across, all of it

  const pose = () => {
    const band = bandOf(root)?.getBoundingClientRect();
    const { w, h } = size();
    if (!band?.height) return;
    const view = (W * h) / band.height; // units in the canvas's height at the band
    flat.pos.set(0, -((band.top + window.scrollY + band.height / 2) / h - 0.5) * view, far * (1 - view / 10));
    const right = ((w / h) * view) / 2 + 1.6;
    if (Number.isNaN(start)) {
      const r = root.querySelector<HTMLElement>("[data-roll]")?.getBoundingClientRect();
      start = r?.width ? ((r.left + r.width / 2 - w / 2) / h) * view : right;
      from = start;
      late = !r?.width || r.left > w;
    }
    from = Math.max(from, start + (right - start) * easeInOut(clamp(t / LEN)));
    const bend = roll(from);
    for (let i = 0; i < N; i++) flat.w[i * 3] = bend(S_MIN + (i + 0.5) * DS) * DS;
    // The path is worked out from its middle, and until the roll is past the
    // middle that is somewhere inside the roll: find where.
    let turn = 0;
    let [x, z] = [0, 0];
    for (let i = Math.max(0, Math.floor((from - S_MIN) / DS)); i < MID; i++) {
      const b = flat.w[i * 3];
      x += DS * (Math.cos(turn + b / 2) - 1);
      z -= DS * Math.sin(turn + b / 2);
      turn += b;
    }
    flat.pos.x = x;
    flat.pos.z += z;
    flat.rot.setFromAxisAngle(UP, turn);
  };

  return {
    /** 0: still the page's flat band. 1: cloth. */
    get let() {
      return easeInOut(span(t, LEN * 0.62, LEN * 0.62 + 1.7));
    },
    get late() {
      return late;
    },
    get done() {
      return t > LEN * 0.62 + 1.7;
    },
    step: (dt: number) => void (t += dt),
    skip: () => void (t = 99),
    flat(): Shape {
      pose();
      return flat;
    },
  };
}

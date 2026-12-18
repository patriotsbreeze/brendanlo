import type { Pin } from "../_data/index";
import g from "./gl.module.css";

/* Labels pinned to a phone stage. Without the 3d scene they stack in flow
 * under the plate (or under the step chips on a phone); once it is live and
 * the box is wide enough, GlBox moves each one next to the point it names
 * and draws its leader line into the svg. Each shows only on its steps
 * (gl.module.css), and a `gl` pin only when the 3d scene is live: it points
 * at something only the scene draws. Not focusable. */

export default function Pins({ pins }: { pins: Pin[] }) {
  return (
    <div className={g.pins}>
      {pins.map((p) => {
        const on = Object.fromEntries(p.steps.map((k) => [`data-s${k}`, ""]));
        return (
          <p key={p.id} className={g.pin} data-pin={p.id} data-gl-only={p.gl ? "" : undefined} {...on}>
            {p.parts.map((part, k) => (typeof part === "string" ? part : <b key={k}>{part.fig}</b>))}
          </p>
        );
      })}
      <svg className={g.leaders} data-leaders="" aria-hidden="true" />
    </div>
  );
}

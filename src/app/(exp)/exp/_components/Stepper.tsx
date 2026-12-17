import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Step } from "../_data/index";
import s from "./stepper.module.css";

/* Step through real app screens with no JS at all: one radio per screen, and
 * CSS :has() shows the frame whose radio is checked (stepper.module.css).
 * Clicking the frame checks the next radio, wrapping to the first; clicking a
 * label jumps to it; arrow keys move between the radios natively. The frame
 * sits beside its labels and the stage's bar once the stage has room.
 * Frames other than the first shown are lazy, and the index makes them eager
 * once a pointer is over the stage. Used by pickle-ai (phone screens) and
 * plumb (the render's ui panel); `start` picks the screen shown first. */

export default function Stepper({
  name,
  steps,
  layout,
  start = 0,
  children,
}: {
  name: string;
  steps: Step[];
  layout: "phone" | "panel";
  start?: number;
  children?: ReactNode;
}) {
  const first = steps[0].img;
  return (
    <div
      className={`${s.stepper} ${s[layout]}`}
      role="group"
      aria-label={`${name}, ${steps.length} screens`}
      style={{ "--ar": first.width / first.height } as CSSProperties}
    >
      {steps.map((st, k) => (
        <input
          key={k}
          type="radio"
          name={name}
          id={`${name}-${k}`}
          defaultChecked={k === start}
          className="visually-hidden"
          aria-label={`${st.label}: ${st.alt}`}
        />
      ))}
      <div className={s.frames} aria-hidden="true">
        {steps.map((st, k) => (
          <label key={k} htmlFor={`${name}-${(k + 1) % steps.length}`} className={s.frame}>
            <Image
              src={st.img}
              alt=""
              sizes={layout === "phone" ? "(min-width: 960px) 540px, 82vw" : "(min-width: 960px) 780px, 100vw"}
              loading={k === start ? undefined : "lazy"}
            />
          </label>
        ))}
      </div>
      <div className={s.side}>
        <div className={s.steps}>
          {steps.map((st, k) => (
            <label key={k} htmlFor={`${name}-${k}`} className={s.step}>
              {st.label}
            </label>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}

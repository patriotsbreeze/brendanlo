import Image, { getImageProps } from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Step } from "../_data/index";
import { FacadeBox } from "./Facade";
import s from "./stepper.module.css";

/* Step through real app screens with no JS at all: one radio per screen, and
 * CSS :has() shows the frame whose radio is checked (stepper.module.css).
 * Clicking the frame checks the next radio, wrapping to the first; clicking a
 * label jumps to it; arrow keys move between the radios natively. The frame
 * sits beside its labels and the stage's bar once the stage has room.
 * Frames other than the first shown are lazy, and the index makes them eager
 * once a pointer is over the stage. Two layouts: "panel" (healthar, its
 * rebuilt phone screens, beside their labels) and "wide" (resource, desktop
 * captures over their labels). `start` picks the screen shown first;
 * `video` makes the frames the box a <Facade> swaps its iframe into (the
 * caller wraps the stage in that Facade). A step's `crop`, the part of a
 * wide capture worth reading on a phone, is what a <picture> shows under
 * 600px wide (Next's art-direction pattern with getImageProps). Phone
 * screens use Device instead. */

function Frame({ st, sizes, lazy }: { st: Step; sizes: string; lazy: boolean }) {
  const loading = lazy ? "lazy" : undefined;
  if (!st.crop) return <Image src={st.img} alt="" sizes={sizes} loading={loading} />;
  const wide = getImageProps({ src: st.img, alt: "", sizes, loading }).props;
  const { props: small } = getImageProps({ src: st.crop, alt: "", sizes: "100vw", loading });
  return (
    <picture>
      <source
        media="(min-width: 600px)"
        srcSet={wide.srcSet}
        sizes={wide.sizes}
        width={st.img.width}
        height={st.img.height}
      />
      <img {...small} alt="" />
    </picture>
  );
}

export default function Stepper({
  name,
  steps,
  layout,
  start = 0,
  video = false,
  children,
}: {
  name: string;
  steps: Step[];
  layout: "panel" | "wide";
  start?: number;
  video?: boolean;
  children?: ReactNode;
}) {
  const first = steps[0].img;
  const sizes = layout === "wide" ? "(min-width: 960px) 860px, 100vw" : "(min-width: 960px) 780px, 100vw";
  const frames = (
    <div className={s.frames} aria-hidden="true">
      {steps.map((st, k) => (
        <label key={k} htmlFor={`${name}-${(k + 1) % steps.length}`} className={s.frame}>
          <Frame st={st} sizes={sizes} lazy={k !== start} />
        </label>
      ))}
    </div>
  );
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
      {video ? (
        <FacadeBox className={s.video} frame={{ width: "100%", aspectRatio: "16 / 9", height: "auto" }}>
          {frames}
        </FacadeBox>
      ) : (
        frames
      )}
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

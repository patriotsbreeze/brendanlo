import Image from "next/image";
import type { CSSProperties } from "react";
import type { DeviceStep } from "../_data/index";
import { Liftable } from "./Lift";
import PushPad from "./PushPad";
import StepAct from "./StepAct";
import d from "./device.module.css";

/* A phone in CSS 3d, with the real captures on its screen: the server's
 * version of a phone stage, and what shows with no JS, no WebGL, and until
 * the 3d scene has drawn (GlBox puts the canvas over it). One radio per
 * screen; CSS :has() shows the checked one's screen, label and note
 * (device.module.css), so it all works with JS off. Arrow keys move between
 * the radios natively. A step with an action (pickle-ai's "select the
 * player") gets its button under the labels (StepAct), shown with JS only.
 *
 * Proportions are the 3d phone's (_gl/device.ts): bezel 2.24% of the width,
 * corner 13.7%, depth 11.5% (pickle-ai scripts/build-store-screenshots.mjs
 * :145-148 and the iPhone 16 Pro spec). The edge is 12 stacked outlines
 * through that depth, lighter at both bevels. */

const BEZEL = 0.0224;
const LAYERS = 12;
// lighter at the two bevels, as the 3d body's highlight
const lit = (k: number) => (k === 0 || k === LAYERS - 1 ? 18 : k === 1 || k === LAYERS - 2 ? 8 : 0);

export default function Device({
  name,
  steps,
  start,
  frame = "#2e2e30", // black titanium, as the 3d body (_gl/device.ts)
}: {
  name: string;
  steps: DeviceStep[];
  start: number;
  frame?: string;
}) {
  const first = steps[0].img;
  // The capture is the screen; the phone adds the bezel on every side, so its
  // own aspect is a little wider than the capture's.
  const screen = first.width / first.height;
  const ar = 1 / ((1 - 2 * BEZEL) / screen + 2 * BEZEL);
  const vars = { "--ar": ar.toFixed(4), "--frame": frame } as CSSProperties;
  return (
    <div className={d.device} role="group" aria-label={`${name}, ${steps.length} screens`} style={vars}>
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
      <div className={d.side} data-side="">
        <div className={d.steps}>
          {steps.map((st, k) => (
            <label key={k} htmlFor={`${name}-${k}`} className={d.step}>
              {st.label}
            </label>
          ))}
        </div>
        {steps.map((st, k) =>
          st.note ? (
            <p key={k} className={d.note} data-k={k}>
              {st.note}
            </p>
          ) : null,
        )}
        {steps.map((st, k) =>
          st.act ? (
            <StepAct
              key={k}
              name={name}
              k={k}
              label={st.act.label}
              done={st.act.done}
              then={st.act.then}
              className={d.act}
            />
          ) : null,
        )}
        {steps.map((st, k) => (st.push ? <PushPad key={k} k={k} className={d.push} /> : null))}
      </div>
      <div className={d.pose}>
        <div className={d.shadow} aria-hidden="true" />
        <div className={d.phone}>
          {Array.from({ length: LAYERS }, (_, k) => (
            <div
              key={k}
              className={d.edge}
              aria-hidden="true"
              style={{ "--k": k, "--lit": lit(k) } as CSSProperties}
            />
          ))}
          <div className={d.front}>
            {steps.map((st, k) => (
              <Liftable key={k} full={st.img} alt={st.alt} label={st.alt} className={d.screen}>
                <Image
                  src={st.img}
                  alt={st.alt}
                  sizes="(min-width: 960px) 300px, 52vw"
                  // vizweight's start screen is above the fold at every width,
                  // so it loads at once; the plate beside it is the largest
                  // paint and is the one image that preloads (Plate.tsx). Every
                  // other screen waits: pickle-ai's start screen is hidden on
                  // desktop until its row is opened (Index's warm() loads it on
                  // the first row hover) and far down the page on a phone.
                  loading={k === start && name === "vizweight" ? "eager" : "lazy"}
                />
              </Liftable>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import Image, { type StaticImageData } from "next/image";
import f22600 from "../_img/pk-swing-22600.jpg";
import f23000 from "../_img/pk-swing-23000.jpg";
import f23400 from "../_img/pk-swing-23400.jpg";
import f23800 from "../_img/pk-swing-23800.jpg";
import f24200 from "../_img/pk-swing-24200.jpg";
import f24600 from "../_img/pk-swing-24600.jpg";
import { FRAMES, SAMPLE } from "../_data/swing";
import styles from "./swing.module.css";

/* Six frames, 0.4 s apart, with the skeleton pickle-ai's scan found on each.
 * Picking a frame is a plain radio group and the frame swap is CSS (:has), so
 * it works with JavaScript off and needs no client code. It opens on 0:23.8,
 * the one frame the scan graded. */

const SRC: Record<number, StaticImageData> = {
  22600: f22600,
  23000: f23000,
  23400: f23400,
  23800: f23800,
  24200: f24200,
  24600: f24600,
};

function readout(f: (typeof FRAMES)[number]) {
  if (f.visible === 0) return `${f.timecode}. the scan has no points for this frame, so nothing is drawn.`;
  const found = `${f.timecode}. the scan found ${f.visible} of 17 points`;
  return f.graded ? `${found}, and this is the swing it graded.` : `${found}.`;
}

export default function Swing() {
  return (
    <div className={styles.swing}>
      <div className={styles.stage}>
        {FRAMES.map((f, i) => (
          <figure key={f.tMs} className={`${styles.frame} ${styles[`f${i}`]}`}>
            <div className={styles.pic}>
              <Image
                src={SRC[f.tMs]}
                alt={`the sample game at ${f.timecode}${f.visible ? ", with the scan’s skeleton on the player" : ""}`}
                sizes="(min-width: 1100px) 560px, (min-width: 720px) 80vw, 100vw"
                loading="eager"
                placeholder="blur"
              />
              {f.visible ? (
                <svg className={styles.bones} viewBox="0 0 720 600" aria-hidden="true">
                  <path d={f.bones} />
                  {f.joints.map(([x, y], j) => (
                    <circle key={j} cx={x} cy={y} r={5.5} />
                  ))}
                </svg>
              ) : null}
            </div>
            <figcaption id={`swing-cap-${i}`}>{readout(f)}</figcaption>
          </figure>
        ))}
      </div>

      <fieldset className={styles.thumbs}>
        <legend className="visually-hidden">frame</legend>
        {FRAMES.map((f, i) => (
          <label key={f.tMs} className={styles.thumb}>
            <input
              type="radio"
              name="swing-frame"
              className={`visually-hidden ${styles[`r${i}`]}`}
              defaultChecked={f.graded}
              aria-describedby={`swing-cap-${i}`}
            />
            <Image src={SRC[f.tMs]} alt="" sizes="96px" />
            <span>{f.timecode}</span>
          </label>
        ))}
      </fieldset>

      <p className={styles.note}>
        six frames from the 76-second sample game on <span className={styles.nowrap}>pickle-ai.app</span>. on that clip the scan found {SAMPLE.found} possible
        swings, measured {SAMPLE.measured} and graded {SAMPLE.graded}.
      </p>
    </div>
  );
}

import type { StaticImageData } from "next/image";
import { SIDE } from "./gl/framing";
import type { StopId } from "./talk";
import s from "./block.module.css";

/** One shop's street sign: its name on a green blade, the rest on the plate under it. */
export default function Stop({ id, name, still, long, children }: { id: StopId; name: string; still?: StaticImageData; long?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} data-stop={id} className={`${s.stop} ${SIDE[id] === "right" ? s.right : s.left} ${long ? s.long : ""}`} aria-labelledby={`${id}-name`}>
      {still && (
        // plain img: next/image adds nothing for a picture most visitors never load
        // eslint-disable-next-line @next/next/no-img-element
        <img className={s.still} src={still.src} width={still.width} height={still.height} alt="" loading="lazy" decoding="async" />
      )}
      <div className={s.sign}>
        <h2 id={`${id}-name`} className={s.blade}>
          <span>{name}</span>
        </h2>
        <div className={s.plate}>{children}</div>
      </div>
    </section>
  );
}

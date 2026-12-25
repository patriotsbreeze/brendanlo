import Image from "next/image";
import plateImg from "../_img/vizweight-plate-before-700.webp";
import { plateDots } from "../_lib/plate";
import d from "./device.module.css";

/* vizweight's test plate, flat, for when the 3d scene isn't drawn: the photo
 * cut to the plate, and the same dot field as the 3d one (_lib/plate.ts) as
 * an svg over it. Bigger dots mean taller food, the vizweight site's own
 * rule. The dots show on every step: the scan step's still already has
 * them, and in the 3d scene the scan draws them once, then they stay. */

const dots = plateDots();

export default function Plate() {
  return (
    <div className={d.plate}>
      <Image
        src={plateImg}
        alt="the plate before eating, from above, with an apple and a banana"
        className={d.plateImg}
        sizes="(min-width: 960px) 440px, 70vw"
        // the page's largest paint at 1440 and at 390 (vizweight is the open
        // stage), so it preloads (image.md `preload`, which goes without `loading`)
        preload
        unoptimized
      />
      <svg className={d.plateDots} viewBox="0 0 1000 1250" aria-hidden="true">
        {dots.map((p, k) => (
          <circle key={k} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={(1.2 + 2.2 * p.h).toFixed(2)} />
        ))}
      </svg>
    </div>
  );
}

import { H, pathOf, poster, ROW } from "../_lib/letters";
import { PAINT } from "../_lib/look";
import s from "./run.module.css";

/* His name, flat: the first thing painted, and what the toy is lined up with
 * when it takes over. Two of them, for a wide window and a phone; the CSS
 * shows one. The blocks come up one at a time while a marble hops along. */

export default function Poster({ narrow }: { narrow: boolean }) {
  const p = poster(narrow);
  return (
    <svg className={`${s.poster} ${narrow ? s.small : s.wide}`} data-poster={narrow ? "narrow" : "wide"} viewBox={`0 0 ${p.w.toFixed(2)} ${p.h}`} aria-hidden="true">
      {p.letters.map((l, i) => (
        <g key={i} transform={`translate(${l.x.toFixed(2)} ${(l.row * ROW).toFixed(2)})`}>
          <g className={s.letter} style={{ animationDelay: `${60 + i * 70}ms` }}>
            {l.blocks.map((b, k) => (
              <path key={k} d={pathOf(b)} fill={PAINT[b.paint]} fillRule="evenodd" />
            ))}
          </g>
        </g>
      ))}
      <g transform={`translate(${(p.letters[8].x + 1.5).toFixed(2)} ${((p.rows - 1) * ROW + H - 3 - 0.46).toFixed(2)})`}>
        <g className={s.waiting}>
          <circle r="0.46" fill="#E8F4F0" />
          <path d="M-.3 .1Q-.05 -.34 .3 -.12Q.02 .02 -.3 .1Z" fill={PAINT.tomato} />
          <path d="M-.24 .2Q.05 .0 .3 .08Q.08 .32 -.24 .2Z" fill={PAINT.marigold} />
        </g>
      </g>
    </svg>
  );
}

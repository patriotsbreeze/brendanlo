import { H, pathOf, poster, rail, ROW } from "../_lib/letters";
import { PAINT } from "../_lib/look";
import s from "./run.module.css";

/* His name, flat: the first thing painted, and what the toy is lined up with
 * when it takes over. Two of them, for a wide window and a phone; the CSS
 * shows one. The blocks come up one at a time under a marble rocking on its rail. */

export default function Poster({ narrow }: { narrow: boolean }) {
  const p = poster(narrow);
  const r = rail(p);
  const y = (up: number) => (H - up).toFixed(2);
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
      <g className={s.track}>
        {r.pegs.map((x) => (
          <rect key={x} x={(x - 0.11).toFixed(2)} y={y(r.at(x) - 0.5)} width="0.22" height={(r.at(x) - 0.5 - H).toFixed(2)} fill="#DCA768" />
        ))}
        <path d={`M${r.a[0] - 0.5} ${y(r.at(r.a[0] - 0.5) - 0.4)}L${(r.b[0] + 0.36).toFixed(2)} ${y(r.at(r.b[0] + 0.36) - 0.4)}`} stroke="#E0A33A" strokeWidth="0.11" strokeLinecap="round" />
        <g transform={`translate(${r.a[0]} ${y(r.a[1])})`}>
          <g className={s.waiting}>
            <circle r="0.46" fill="#BFE9EC" />
            <path d="M-.32 .12Q-.05 -.36 .32 -.14Q.02 .0 -.32 .12Z" fill="#FFB000" />
            <path d="M-.26 .24Q.05 .02 .32 .08Q.08 .34 -.26 .24Z" fill={PAINT.navy} />
          </g>
        </g>
      </g>
    </svg>
  );
}

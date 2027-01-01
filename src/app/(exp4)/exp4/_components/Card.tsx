import { CARD, LINES, raysPath, wedge } from "../_art/card";
import s from "./card.module.css";

/* The opening: the station's card, filling the window. It is in the first
 * HTML, so it is there with the first paint; the scene draws the same card on
 * the big set and backs away from it. */
export default function Card({ gone, ref }: { gone: boolean; ref: React.Ref<SVGSVGElement> }) {
  const n = CARD.bars.length;
  const w = (CARD.w * 1.2) / n;
  return (
    <svg ref={ref} className={s.card} data-card="" data-gone={gone || undefined} viewBox={`0 0 ${CARD.w} ${CARD.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect x={-2400} y={-1200} width={6400} height={3600} fill={CARD.ground} />
      <g transform={`translate(${CARD.w / 2} ${CARD.h / 2})`}>
        <path className={s.rays} d={raysPath} fill={CARD.ray} data-rays="" />
        {CARD.bars.map((c, i) => (
          <rect key={c} x={-CARD.w * 0.6 + w * i} y={CARD.barY - 600} width={w + 1} height={260} fill={c} />
        ))}
        <g className={s.mid}>
          {CARD.rings.map((r) => (
            <circle key={r.r} r={r.r} fill={r.fill} />
          ))}
          <path className={s.sweep} d={wedge(CARD.sweep.r, CARD.sweep.degrees)} fill={CARD.sweep.fill} data-sweep="" />
          {LINES.map((l) => (
            <path
              key={l.y}
              d={l.path}
              transform={`translate(${(-l.w * l.size) / 2} ${l.y - 600}) scale(${l.size})`}
              fill={CARD.ink}
              stroke={CARD.line}
              strokeWidth={190}
              strokeLinejoin="round"
              paintOrder="stroke"
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

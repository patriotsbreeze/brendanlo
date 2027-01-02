import type { ReactNode } from "react";
import { PAINT as P, type StopId } from "../_lib/look";
import s from "./run.module.css";

/* The machines as flat shapes, for the page that has no toy: the same paints,
 * the same things, standing on the same floor. */

const WOOD = "#D9A05E";
const DEEP = "#B97C3C";
const BRASS = "#E3AE4C";
const N = P.navy;

const Marble = ({ x, y, r = 17 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 17})`}>
    <circle r="17" fill="#E4F2EE" />
    <path d="M-12 4Q-2-14 12-5Q1 1-12 4Z" fill={P.tomato} />
    <path d="M-10 8Q2 0 12 3Q3 13-10 8Z" fill={P.marigold} />
  </g>
);
const Drum = ({ x, y, spot }: { x: number; y: number; spot: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-52" y="-44" width="104" height="44" rx="7" fill={P.cobalt} />
    <rect x="-56" y="-52" width="112" height="15" rx="7" fill={WOOD} />
    <rect x="-26" y="-58" width="52" height="8" rx="4" fill={spot} />
  </g>
);

const ART: Partial<Record<StopId, ReactNode>> = {
  vizweight: (
    <>
      <path d="M40 60L420 104" stroke={P.tomato} strokeWidth="22" strokeLinecap="round" />
      <path d="M70 70V400M390 104V400" stroke={WOOD} strokeWidth="13" />
      <Marble x={330} y={66} />
      <path d="M120 260H400Q392 284 340 292H180Q128 284 120 260Z" fill={P.cream} />
      <circle cx="225" cy="218" r="42" fill={P.tomato} />
      <path d="M225 178q4-20 20-26" stroke={DEEP} strokeWidth="6" fill="none" />
      <path d="M262 236q48 26 92-26q4 60-46 56q-38-4-46-30Z" fill={P.marigold} stroke={DEEP} strokeWidth="2" />
      <rect x="246" y="290" width="28" height="22" fill={BRASS} />
      <path d="M160 400V340q0-30 30-30H330q30 0 30 30V400Z" fill={P.cobalt} />
      <circle cx="260" cy="358" r="38" fill={P.cream} stroke={BRASS} strokeWidth="6" />
      <path d="M260 358l24 22" stroke={P.tomato} strokeWidth="6" strokeLinecap="round" />
      <Drum x={490} y={400} spot={P.pink} />
    </>
  ),
  sidewalk: (
    <>
      <rect x="190" y="70" width="270" height="22" rx="8" fill={P.cream} />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${182 + i * 48} 92h48v44a24 24 0 0 1-48 0Z`} fill={i % 2 ? P.cream : P.tomato} />
      ))}
      <path d="M206 140V260M444 140V260" stroke={WOOD} strokeWidth="11" />
      <rect x="180" y="250" width="290" height="16" rx="6" fill={WOOD} />
      <rect x="200" y="266" width="250" height="92" rx="12" fill={P.tomato} />
      <rect x="226" y="284" width="198" height="42" rx="6" fill={P.cream} />
      <text x="325" y="314" textAnchor="middle" fontSize="25" fontWeight="700" fill={N}>
        Rosa’s Tamales
      </text>
      <circle cx="250" cy="358" r="42" fill={N} />
      <circle cx="250" cy="358" r="29" fill={WOOD} />
      <circle cx="400" cy="358" r="42" fill={N} />
      <circle cx="400" cy="358" r="29" fill={WOOD} />
      <path d="M360 250l4-66h46l5 66Z" fill={P.marigold} />
      <circle cx="250" cy="226" r="24" fill={BRASS} />
      <path d="M52 400L66 170H156L170 400" stroke={P.cobalt} strokeWidth="11" fill="none" />
      <rect x="50" y="150" width="122" height="180" rx="9" fill={WOOD} />
      <rect x="59" y="159" width="104" height="162" fill={N} />
      <text fontWeight="700" fontSize="13.5" fill={P.cream}>
        <tspan x="68" y="190">Pork tamal</tspan>
        <tspan x="68" y="232">Rajas tamal</tspan>
        <tspan x="68" y="274">Champurrado</tspan>
      </text>
      <text fontWeight="700" fontSize="13.5" fill={P.marigold}>
        <tspan x="68" y="207">$4</tspan>
        <tspan x="68" y="249">$4</tspan>
        <tspan x="68" y="291">$3</tspan>
      </text>
      <Marble x={478} y={110} />
      <Drum x={536} y={400} spot={P.tomato} />
    </>
  ),
  healthar: (
    <>
      <circle cx="300" cy="180" r="118" fill="none" stroke={P.cream} strokeWidth="34" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={(300 + Math.sin(a) * 118).toFixed(1)} cy={(180 - Math.cos(a) * 118).toFixed(1)} r="9" fill={i < 5 ? P.marigold : "#B8321E"} />;
      })}
      <rect x="60" y="376" width="480" height="24" rx="12" fill={P.cream} />
      <circle cx="150" cy="330" r="46" fill={WOOD} />
      <path d="M107 346a46 46 0 0 1 28-60q-14 40-28 60Z" fill={N} />
      <rect x="196" y="292" width="186" height="84" rx="34" fill={P.cobalt} />
      <rect x="370" y="322" width="112" height="46" rx="16" fill={P.marigold} />
      <rect x="476" y="296" width="30" height="74" rx="13" fill={WOOD} />
      <rect x="252" y="274" width="96" height="20" rx="8" fill={BRASS} />
      <rect x="260" y="262" width="80" height="20" rx="10" fill={P.cream} />
      <Marble x={300} y={206} r={20} />
    </>
  ),
  "pickle-ai": (
    <>
      <path d="M96 150C160-10 380-20 470 340" fill="none" stroke={P.tomato} strokeWidth="9" strokeDasharray="0 22" strokeLinecap="round" />
      <path d="M100 300C180 190 330 200 430 344" fill="none" stroke={P.cream} strokeWidth="9" strokeDasharray="0 22" strokeLinecap="round" />
      <rect x="50" y="360" width="500" height="34" rx="9" fill={WOOD} />
      <rect x="58" y="352" width="484" height="14" rx="4" fill={P.cobalt} />
      <path d="M300 352V262" stroke={P.tomato} strokeWidth="12" strokeLinecap="round" />
      <path d="M306 270V350" stroke={P.cream} strokeWidth="7" strokeDasharray="5 5" />
      <g transform="translate(74 268) rotate(-14)">
        <rect x="-8" y="30" width="16" height="66" rx="7" fill={WOOD} />
        <rect x="-34" y="-46" width="68" height="86" rx="30" fill={P.tomato} />
      </g>
      <g transform="translate(528 268) rotate(14)">
        <rect x="-8" y="30" width="16" height="66" rx="7" fill={WOOD} />
        <rect x="-34" y="-46" width="68" height="86" rx="30" fill={P.marigold} />
      </g>
      <Marble x={250} y={222} />
    </>
  ),
  resource: (
    <>
      <path d="M250 20H350L322 66H278Z" fill={P.cobalt} />
      <rect x="130" y="64" width="340" height="16" rx="6" fill={P.tomato} />
      <rect x="130" y="64" width="16" height="336" rx="6" fill={WOOD} />
      <rect x="454" y="64" width="16" height="336" rx="6" fill={WOOD} />
      <rect x="146" y="80" width="308" height="186" fill={P.cream} />
      {[0, 1, 2, 3].flatMap((r) => Array.from({ length: r % 2 ? 4 : 5 }, (_, i) => <circle key={`${r}${i}`} cx={300 + (i - (r % 2 ? 1.5 : 2)) * 62} cy={106 + r * 42} r="6" fill={BRASS} />))}
      {([[-2, P.cobalt], [-1, P.marigold], [1, P.jade], [2, P.pink]] as const).map(([k, c]) => (
        <g key={k} transform={`translate(${300 + k * 62} 0)`}>
          <path d="M-22 400L-14 360H14L22 400Z" fill={c} />
          <circle cy="346" r="18" fill={WOOD} />
          <path d="M-27 300H27L21 330H-21Z" fill={DEEP} />
        </g>
      ))}
      <circle cx="176" cy="286" r="20" fill={P.tomato} stroke={P.tomato} strokeWidth="9" strokeDasharray="7 6" />
      <rect x="220" y="272" width="36" height="32" rx="5" fill={P.jade} />
      <rect x="344" y="268" width="36" height="36" rx="9" fill={N} />
      <circle cx="424" cy="284" r="21" fill={BRASS} />
      <circle cx="424" cy="284" r="7" fill={N} />
      <Marble x={300} y={214} />
    </>
  ),
  proteus: (
    <>
      <rect x="150" y="368" width="300" height="32" rx="12" fill={P.cobalt} />
      <path d="M220 370V300M380 370V300" stroke={BRASS} strokeWidth="8" />
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={`b${i}`} cx={172 + i * 32} cy={300 + (i % 2 ? 16 : -6)} r="24" fill={i % 3 ? P.cream : N} />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <circle key={`l${i}`} cx={(i % 2 ? 176 : 212) - i * 2} cy={270 - i * 29} r="25" fill={P.tomato} />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <circle key={`r${i}`} cx={(i % 2 ? 424 : 388) + i * 2} cy={270 - i * 29} r="25" fill={P.sky} />
      ))}
      <Marble x={300} y={164} r={46} />
      <path d="M452 96H570V400" stroke={BRASS} strokeWidth="8" fill="none" />
      <path d="M452 62V96L484 118M452 96L424 120" stroke={BRASS} strokeWidth="8" />
      <circle cx="452" cy="96" r="25" fill={P.marigold} />
      <circle cx="452" cy="58" r="16" fill={P.tomato} />
      <circle cx="486" cy="120" r="16" fill={P.tomato} />
      <circle cx="420" cy="122" r="16" fill={P.tomato} />
    </>
  ),
  trading: (
    <>
      <rect x="70" y="20" width="350" height="70" rx="9" fill={WOOD} />
      <rect x="80" y="30" width="330" height="50" fill={P.cream} />
      <text x="245" y="68" textAnchor="middle" fontSize="40" fontWeight="700" fill={N}>
        376 ÷ 4 = 94
      </text>
      <path d="M70 100V390M420 100V390" stroke={WOOD} strokeWidth="24" strokeLinecap="round" />
      <path d="M60 112H430M60 380H430" stroke={P.cobalt} strokeWidth="20" strokeLinecap="round" />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <path d={`M70 ${172 + r * 72}H420`} stroke={BRASS} strokeWidth="7" />
          {Array.from({ length: 9 }, (_, i) => {
            const over = i >= 9 - [0, 9, 4][r];
            return <rect key={i} x={over ? 390 - (8 - i) * 25 - 22 : 88 + i * 25} y={144 + r * 72} width="22" height="56" rx="10" fill={i === 4 ? P.cream : [P.marigold, P.cobalt, P.tomato][r]} />;
          })}
        </g>
      ))}
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${486 + i * 62} 320)`}>
          <rect x="-27" y="-60" width="54" height="120" rx="7" fill={i ? P.tomato : P.jade} />
          <path d={i ? "M-15-12H15L0 14Z" : "M-15 12H15L0-14Z"} fill={P.cream} />
        </g>
      ))}
      <Marble x={496} y={238} />
    </>
  ),
  end: (
    <>
      <path d="M210 40V400M360 40V400" stroke={WOOD} strokeWidth="18" />
      <rect x="190" y="26" width="190" height="24" rx="9" fill={P.marigold} />
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M216 ${76 + i * 27}H354`} stroke={BRASS} strokeWidth="6" />
      ))}
      <rect x="160" y="376" width="250" height="26" rx="9" fill={P.tomato} />
      <path d="M236 292H334L322 356H248Z" fill={P.cream} />
      <Marble x={285} y={278} r={24} />
      <circle cx="430" cy="300" r="44" fill={P.pink} />
      <circle cx="430" cy="300" r="9" fill={BRASS} />
    </>
  ),
};

export default function Art({ id }: { id: StopId }) {
  const a = ART[id];
  return a ? (
    <svg className={s.art} viewBox="0 0 600 410" aria-hidden="true">
      {a}
    </svg>
  ) : null;
}

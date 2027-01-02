import { arch, EYE, START, STEP, type P, type Shape } from "./arch";
import s from "./block.module.css";

/* The arch, drawn before anything else has loaded. The scene's own arch
 * (gl/feast.ts) is built from the same numbers and lands on top of this one. */

const d = (p: P[], close = false) => `M${p.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join("L")}${close ? "Z" : ""}`;

/** The lit windows come on in this many goes. */
const GROUPS = 7;

/** The houses either side and the road, as shadows in the same perspective. */
function shadows(shape: Shape) {
  const { back } = START[shape];
  // a point x across, y up and d ahead, seen from where the camera stands
  const at = (x: number, y: number, d: number): P => [(x * back) / d, EYE + ((y - EYE) * back) / d];
  const roofs = [16.5, 18.8, 17.4, 19.6, 17.8, 18.9, 16.6, 18.2, 17.2, 19.2, 17];
  const row = (s: number): P[] => [at(s * 7, 0, back * 0.32), ...roofs.flatMap((h, i): P[] => [at(s * 7, h, back * 0.32 + i * 9), at(s * 7, h, back * 0.32 + (i + 1) * 9)]), at(s * 7, 0, back * 0.32 + roofs.length * 9)];
  const far = back * 0.32 + roofs.length * 9;
  // windows down both walls, some with a light on, in groups that come on in turn
  const lit: string[] = Array.from({ length: GROUPS }, () => "");
  let dim = "";
  let n = 0;
  for (const s of [-1, 1])
    for (let house = 0; house < 8; house++)
      for (let c = 0; c < 4; c++)
        for (let f = 0; f < 4; f++) {
          n++;
          const near = back * 0.32 + house * 9 + 0.9 + c * 2.05;
          const y = 5 + f * 3 + (house % 3) * 0.2;
          const q = d([at(s * 7, y, near), at(s * 7, y, near + 1.05), at(s * 7, y + 1.75, near + 1.05), at(s * 7, y + 1.75, near)], true);
          const roll = (n * 7919 + house * 31 + f * 17) % 97;
          if (roll < 40) lit[roll % GROUPS] += q;
          else dim += q;
        }
  // and the shops under them
  for (const s of [-1, 1])
    for (let house = 0; house < 8; house++) {
      const near = back * 0.32 + house * 9 + 1;
      const q = d([at(s * 7, 0.7, near), at(s * 7, 0.7, near + 5), at(s * 7, 3.1, near + 5), at(s * 7, 3.1, near)], true);
      if ((house + (s > 0 ? 1 : 0)) % 2) lit[house % GROUPS] += q;
      else dim += q;
    }
  return { lit, dim, left: row(-1), right: row(1), ground: [at(-60, 0, back * 0.32), at(-60, 0, far * 4), at(60, 0, far * 4), at(60, 0, back * 0.32)] as P[], sun: at(0, 2.9, far) };
}

function One({ shape }: { shape: Shape }) {
  const a = arch(shape);
  const top = shape === "wide" ? 9 : 10;
  const w = shadows(shape);
  return (
    <svg className={`${s.arch} ${shape === "wide" ? s.archWide : s.archTall}`} viewBox={`-7 ${-top} 14 ${top}`} aria-hidden="true" focusable="false">
      <circle className={s.sun} cx={0} cy={-w.sun[1] + 0.1} r={START[shape].back * 0.034} />
      <path className={s.road} d={d(w.ground, true)} />
      <defs>
        <linearGradient id={`walls-${shape}`} gradientUnits="userSpaceOnUse" x1={-7} x2={7} y1={0} y2={0}>
          <stop offset="0" stopColor="#2b2a55" />
          <stop offset="0.46" stopColor="#7a4f7c" />
          <stop offset="0.54" stopColor="#7a4f7c" />
          <stop offset="1" stopColor="#2b2a55" />
        </linearGradient>
      </defs>
      <path fill={`url(#walls-${shape})`} d={d(w.left, true)} />
      <path fill={`url(#walls-${shape})`} d={d(w.right, true)} />
      <path className={s.dim} d={w.dim} />
      {w.lit.map((q, i) => (
        <path key={i} className={s.window} d={q} style={{ animationDelay: `${300 + i * 170}ms` }} />
      ))}
      <g className={s.posts}>
        {[-1, 1].map((q) => (
          <line key={q} x1={q * a.half} x2={q * a.half} y1={0} y2={-a.beams[1].path[0][1] - 0.3} strokeWidth="0.22" />
        ))}
      </g>
      {a.beams.map((b, i) => (
        <path key={i} d={d(b.path)} fill="none" stroke={b.color} strokeWidth={b.w} className={s.beam} />
      ))}
      {a.strings.map((k, i) => (
        <path key={i} d={d(k.path)} className={s.beads} style={{ animationDelay: `${(i % 11) * 60}ms` }} stroke={k.color} strokeWidth={k.r * 2} strokeDasharray={`0 ${k.step}`} />
      ))}
      {a.letters.map((l, i) => (
        <g key={i} className={s.letter} style={{ animationDelay: `${140 + i * 110}ms` }}>
          {l.strokes.map((p, j) => (
            <path key={j} d={d(p)} className={s.rim} strokeWidth={a.thick + 0.1} />
          ))}
          {l.strokes.map((p, j) => (
            <path key={j} d={d(p)} className={s.face} strokeWidth={a.thick} />
          ))}
          <g className={s.lit} style={{ animationDelay: `${140 + i * 110}ms` }}>
            {l.strokes.map((p, j) => (
              <path key={j} d={d(p)} className={s.halo} strokeWidth="0.26" strokeDasharray={`0 ${STEP}`} />
            ))}
            {l.strokes.map((p, j) => (
              <path key={j} d={d(p)} className={s.bulb} strokeWidth="0.1" strokeDasharray={`0 ${STEP}`} />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

export default function Arch() {
  return (
    <>
      <One shape="wide" />
      <One shape="tall" />
    </>
  );
}

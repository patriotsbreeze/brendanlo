/* Sidewalk and PROTEUS have no screens to show, so the page without a scene
 * draws them: the same drawings the scene has on its sheets. */

const RED = "#ef4e2f";
const CORN = "#ffc93c";
const PALE = "#fff0d2";
const DARK = "#17382a";

const Tamal = ({ x, y, hot }: { x: number; y: number; hot: string }) => (
  <g transform={`translate(${x} ${y}) rotate(-22)`}>
    <path d="M-50 3C-27-33 18-30 58-10 43-2 47 6 60 14 18 32-29 30-50 3Z" fill="#e9c46a" />
    <ellipse rx="30" ry="14" fill="#fff3cf" />
    <path d="M-18-3h9M-5 4h9M6-5h9M16 3h8" stroke={hot} strokeWidth="6" strokeLinecap="round" />
  </g>
);

function Sidewalk() {
  const menu = [
    ["Pork tamal", "$4"],
    ["Rajas tamal", "$4"],
    ["Champurrado", "$3"],
  ];
  return (
    <svg viewBox="0 0 640 430" role="img" aria-label="A photo of a painted menu for Rosa’s Tamales, a made-up vendor, beside the online store it becomes: a striped awning over a pork tamal, a rajas tamal and a champurrado to order." fontWeight="900" letterSpacing="-0.8">
      <g transform="rotate(-4 150 210)">
        <rect x="24" y="52" width="262" height="330" fill="#dd8d08" />
        <rect x="14" y="40" width="262" height="330" fill={PALE} />
        <rect x="26" y="52" width="238" height="306" fill="#2f7f6d" />
        <rect x="42" y="76" width="206" height="252" rx="4" fill="#8a3b1e" />
        <rect x="50" y="84" width="190" height="236" fill={PALE} />
        <text x="145" y="134" fontSize="56" textAnchor="middle" fill={RED}>
          Rosa’s
        </text>
        <text x="145" y="176" fontSize="56" textAnchor="middle" fill={RED}>
          Tamales
        </text>
        {menu.map(([n, p], i) => (
          <g key={n} fill={DARK} fontSize="29">
            <text x="60" y={224 + i * 36}>
              {n}
            </text>
            <text x="230" y={224 + i * 36} textAnchor="end">
              {p}
            </text>
          </g>
        ))}
      </g>
      <rect x="306" y="66" width="318" height="340" fill="#dd8d08" />
      <rect x="296" y="54" width="318" height="340" fill="#dcebdc" />
      <text x="312" y="176" fontSize="42" fill={DARK}>
        Rosa’s Tamales
      </text>
      {menu.map(([n, p], i) => (
        <g key={n} transform={`translate(${312 + i * 97} 190)`}>
          <rect width="91" height="128" rx="6" fill={[CORN, "#ff9a6b", "#9ccfb4"][i]} />
          <text x="7" y="103" fontSize="17" letterSpacing="-0.4" fill={DARK}>
            {n}
          </text>
          <text x="7" y="120" fontSize="17" fill={DARK}>
            {p}
          </text>
        </g>
      ))}
      <g transform="translate(-3 0)">
        <g transform="translate(360 236) scale(.68)">
          <Tamal x={0} y={0} hot="#a4442a" />
        </g>
        <g transform="translate(457 236) scale(.68)">
          <Tamal x={0} y={0} hot="#3d8b4d" />
        </g>
        <path d="M578 222a12 12 0 0 1 0 26" fill="none" stroke="#c2452a" strokeWidth="6" />
        <path d="M530 212h48v24q0 22-22 22h-4q-22 0-22-22Z" fill="#dd5a37" />
        <ellipse cx="554" cy="212" rx="24" ry="6.5" fill="#6b3318" />
      </g>
      <rect x="296" y="336" width="318" height="58" fill={DARK} />
      <text x="312" y="374" fontSize="32" fill={PALE}>
        Order ahead
      </text>
      <text x="600" y="375" fontSize="38" textAnchor="end" fill={PALE}>
        $11
      </text>
      <path d="M286 130h338l-10-90H296Z" fill="rgb(23 56 42 / 0.2)" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${300 + i * 34.4} 32h34.700L${286 + (i + 1) * 37.6} 108a18.8 18.8 0 0 1-37.6 0Z`} fill={i % 2 ? PALE : RED} />
      ))}
    </svg>
  );
}

function Proteus() {
  return (
    <svg viewBox="0 0 640 430" role="img" aria-label="A drug held in a protein’s pocket, drawn as cut paper, with a phosphate tag beside it. Some of the dotted holds between the drug and the pocket have let go.">
      <path d="M52 232C28 96 142 16 276 26c92 6 116 34 176 74 74 50 88 148 38 220-48 70-166 92-262 80C130 388 66 326 52 232Z" fill="#4a3fb5" />
      <path d="M88 228C72 122 160 58 272 62c82 4 108 34 154 68 58 44 66 116 26 172-42 58-128 72-208 62-84-10-144-64-156-136Z" fill="#6f64d8" />
      <path d="M124 226c-10-82 60-130 146-130 68 0 94 26 126 54 44 38 48 90 16 132-34 44-98 54-160 48-68-8-118-48-128-104Z" fill="#8d83ee" />
      <path d="M160 222c-6-62 48-96 112-94 40 0 56 10 84 34-12 18-20 34-14 54 6 22 18 30 14 48-24 28-62 34-104 30-48-6-86-32-92-72Z" fill="#2b2280" />
      <g stroke="#ffe9d2" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 10">
        <path d="M170 172l36 20M166 244l36-10" />
      </g>
      <g fill="none" stroke="#ffb562" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" transform="rotate(-16 250 206)">
        <path d="M220 180l26 15v30l-26 15-26-15v-30ZM282 194l26 15v30l-26 15-26-15v-30ZM246 210l10-1M308 209l10-26M194 225l-16 10" />
      </g>
      <circle cx="306" cy="156" r="12" fill="#ffe9d2" />
      <circle cx="186" cy="256" r="12" fill="#ffe9d2" />
      <g stroke="#ff6f91" strokeWidth="9">
        <path d="M392 164l66 60M458 160l-62 68" />
      </g>
      {[
        [388, 160],
        [462, 156],
        [462, 228],
        [392, 232],
      ].map(([a, b]) => (
        <circle key={a * b} cx={a} cy={b} r="14" fill="#ffe9d2" />
      ))}
      <circle cx="426" cy="194" r="27" fill="#ff6f91" />
      <text x="426" y="208" fontSize="44" fontWeight="900" textAnchor="middle" fill="#4a1030">
        P
      </text>
    </svg>
  );
}

export function Drawn({ id }: { id: string }) {
  return id === "sidewalk" ? <Sidewalk /> : <Proteus />;
}

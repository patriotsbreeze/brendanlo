import s from "./opening.module.css";

/* The first paint's picture, where the course will be: a green with one huge
 * cup, and a ball riding its lip while the scene loads. When it's ready the
 * ball drops and the cup opens onto the course. The same picture stands at
 * the top of the page for anyone who gets no scene. */

export default function Opening() {
  return (
    <div className={s.opening}>
    <svg className={s.art} viewBox="0 0 900 900" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <clipPath id="op-green">
          <path d={BEAN} />
        </clipPath>
        <pattern id="op-mow" width="150" height="150" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <rect width="150" height="150" fill="#25a269" />
          <rect width="75" height="150" fill="#1d9360" />
        </pattern>
      </defs>
      {/* the long shadow of the kerb, then the kerb in red and white */}
      <path d={BEAN} transform="translate(26 30)" fill="none" stroke="#c4506f" strokeWidth="58" />
      <path d={BEAN} fill="none" stroke="#fff0dc" strokeWidth="50" />
      <path d={BEAN} fill="none" stroke="#e0301f" strokeWidth="50" strokeDasharray="61 61" />
      <path d={BEAN} fill="url(#op-mow)" />
      <g clipPath="url(#op-green)">
        <path d={BEAN} fill="none" stroke="#0b5c3c" strokeWidth="84" opacity=".55" transform="translate(-16 -14)" />
        <path d={BEAN} fill="none" stroke="#25a269" strokeWidth="4" />
      </g>
      <g className={s.cup}>
        <ellipse cx="470" cy="470" rx="158" ry="118" fill="#fff0dc" />
        <ellipse cx="470" cy="474" rx="146" ry="107" fill="#2b0719" />
        <path d="M324 474a146 107 0 0 1 292 0 146 92 0 0 0 -292 0" fill="#7c2349" />
      </g>
      <g className={s.pole}>
        <path d="M470 474 L806 640" stroke="#0b5c3c" strokeWidth="13" opacity=".5" clipPath="url(#op-green)" />
        <path d="M470 500V96" stroke="#fff0dc" strokeWidth="13" strokeLinecap="round" />
        <path d="M476 104c70-16 120 30 196 26-26 26-22 40-8 66-76 6-120-34-188-10z" fill="#ffbb22" />
        <path d="M528 102c22 4 42 11 62 18v82c-20-7-40-14-62-17z" fill="#e0301f" />
        <circle cx="470" cy="92" r="15" fill="#ffbb22" />
      </g>
      <g className={s.fall}>
      <g className={s.ride}>
        <g className={s.ball}>
          <ellipse cx="34" cy="20" rx="46" ry="22" fill="#0b4a31" opacity=".5" />
          <circle r="38" cy="-16" fill="#fff6ea" />
          <path d="M-34 1a38 38 0 0 0 71-13 47 47 0 0 1-71 13z" fill="#edc0b4" />
          <path d="M-37-22c20 12 52 12 74-2v11c-22 13-54 13-74 1z" fill="#e0301f" />
        </g>
      </g>
      </g>
    </svg>
    </div>
  );
}

const BEAN = "M300 96C470 20 690 78 780 240C860 384 812 520 742 640C660 780 470 850 310 796C150 742 88 610 118 470C140 366 176 300 172 226C168 168 230 128 300 96Z";

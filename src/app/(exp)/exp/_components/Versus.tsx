import type { CSSProperties } from "react";
import v from "./vs.module.css";

/* vizweight against cal ai, as two flat bars (spec-final B2): one number
 * per app, bar lengths in proportion, server-rendered and shown on every
 * step, with no JS and with no animation. The numbers come from
 * _data/facts.ts VIZ (VizWeight TECHNICAL.md:7, :306-330); the vizweight
 * site draws the same two bars (docs/index.html:127-132). Drawn in the
 * stage's ink, so it holds the stage's contrast. */

export type VersusData = {
  label: string;
  rows: { name: string; v: number }[];
  note: string;
};

export default function Versus({ d }: { d: VersusData }) {
  const max = Math.max(...d.rows.map((r) => r.v));
  return (
    <figure className={v.vs}>
      <p className={v.label}>{d.label}</p>
      <dl className={v.rows}>
        {d.rows.map((r) => (
          <div key={r.name} className={v.row}>
            <dt>{r.name}</dt>
            <dd>
              <span className={v.bar} style={{ "--f": (r.v / max).toFixed(4) } as CSSProperties} aria-hidden="true" />
              <b className={v.fig}>{r.v}</b>
            </dd>
          </div>
        ))}
      </dl>
      <figcaption className={v.note}>{d.note}</figcaption>
    </figure>
  );
}

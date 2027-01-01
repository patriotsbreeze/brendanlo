"use client";

import { useEffect, useMemo } from "react";
import { share, type Attempt } from "../_lib/attempts";
import type { DrillSpec } from "../_lib/drills";
import { warmOn, warmWhenIdle } from "./run/load";
import { TLink } from "./TLink";
import { useTrader } from "./TraderProvider";

/* A list of drills, each with how you have done on it: your best and your last
 * share of the best possible score, and how many goes. Cards for the firms'
 * tests, rows for the one-skill drills. */

type Mine = { best: number; last: number; count: number };

/** Your counted attempts at each drill. `attempts` is oldest first, so the last
 * one seen is the latest. */
function byDrill(attempts: readonly Attempt[]): Map<string, Mine> {
  const out = new Map<string, Mine>();
  for (const a of attempts) {
    if (a.excluded) continue;
    const s = share(a);
    const m = out.get(a.test);
    out.set(a.test, m ? { best: Math.max(m.best, s), last: s, count: m.count + 1 } : { best: s, last: s, count: 1 });
  }
  return out;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const MINUS = "−";
const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `${MINUS}${-v}` : "0");

function minutes(seconds: number): string {
  return seconds % 60 === 0 ? `${seconds / 60} min` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} min`;
}

/** What the drill is, in parts: "80 questions", "8 min", "+1 / −2". */
function shape(d: DrillSpec): string[] {
  const parts = [
    `${d.questions} ${d.engine === "market" ? (d.questions === 1 ? "round" : "rounds") : d.questions === 1 ? "question" : "questions"}`,
    minutes(d.seconds) + (d.perQuestion ? `, ${d.perQuestion} s each` : ""),
  ];
  if (d.engine !== "market") {
    parts.push(d.scoring.wrong < 0 ? `${signed(d.scoring.right)} / ${signed(d.scoring.wrong)}` : "nothing off for wrong");
  }
  return parts;
}

function mineLine(m: Mine | undefined): string {
  if (!m) return "not tried yet";
  return `best ${pct(m.best)} · last ${pct(m.last)} · ${m.count} ${m.count === 1 ? "go" : "goes"}`;
}

export function DrillList({ drills, compact = false }: { drills: readonly DrillSpec[]; compact?: boolean }) {
  const { status, attempts } = useTrader();
  const mine = useMemo(() => byDrill(attempts), [attempts]);
  const ready = status !== "loading";
  useEffect(warmWhenIdle, []);
  // Not loaded is not the same as never tried, so neither is claimed.
  const failed = status === "error";

  if (compact) {
    return (
      <table className="table drillRows">
        <thead>
          <tr>
            <th scope="col">drill</th>
            <th scope="col" className="r">
              best
            </th>
            <th scope="col" className="r">
              last
            </th>
            <th scope="col" className="r">
              goes
            </th>
          </tr>
        </thead>
        <tbody>
          {drills.map((d) => {
            const m = ready ? mine.get(d.id) : undefined;
            return (
              <tr key={d.id}>
                <th scope="row">
                  <TLink href={`/trader/drills/${d.id}`} {...warmOn(d.engine)}>
                    {d.name}
                  </TLink>
                </th>
                <td className="r">{m ? pct(m.best) : "–"}</td>
                <td className="r">{m ? pct(m.last) : "–"}</td>
                <td className="r">{m ? m.count : ready && !failed ? 0 : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  return (
    <ul className="cards">
      {drills.map((d) => (
        <li key={d.id}>
          <TLink className="card" href={`/trader/drills/${d.id}`} {...warmOn(d.engine)}>
            <h3>{d.name}</h3>
            {d.official && <p className="note">{d.official}</p>}
            <p className="drillShape">
              {shape(d).map((part, i) => (
                <span key={i}>
                  {i > 0 && " · "}
                  <span>{part}</span>
                </span>
              ))}
            </p>
            <p className="note">{d.blurb}</p>
            {/* Its room is kept while your attempts load, so nothing moves. */}
            <p className="drillMine">{!ready ? " " : failed && !mine.has(d.id) ? "couldn’t load your attempts" : mineLine(mine.get(d.id))}</p>
          </TLink>
        </li>
      ))}
    </ul>
  );
}

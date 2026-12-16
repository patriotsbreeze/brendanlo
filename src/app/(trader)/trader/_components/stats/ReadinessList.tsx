"use client";

import { Fragment, useMemo } from "react";
import type { Attempt } from "../../_lib/attempts";
import { drillHref, pct, READY_DAYS, readiness, type DrillReadiness, type FirmReadiness } from "../../_lib/stats";
import { shortDay } from "../../../../(zetamath)/zetamath/_components/chartKit";
import { TLink } from "../TLink";
import { useTrader } from "../TraderProvider";
import { FIRM_NAMES, hasGuide, Meter, useToday } from "./kit";

/** How ready you are for each firm's tests: the best of each test in the last
 * 30 days against its target, and their mean. Firms you have started come
 * first, with a row a test unless `compact`; the rest are named in one line.
 * Reads this player's attempts unless given some. */
export function ReadinessList({
  attempts: given,
  compact = false,
}: {
  attempts?: readonly Attempt[];
  compact?: boolean;
}) {
  const { status, attempts: mine } = useTrader();
  const today = useToday();
  const attempts = given ?? mine;
  const loading = status === "loading";
  const firms = useMemo(() => (loading ? [] : readiness(attempts, today, FIRM_NAMES)), [loading, attempts, today]);

  if (loading) return <p className="note">loading your attempts…</p>;
  if (firms.length === 0) return <p>no firm tests to practise yet.</p>;

  const started = firms.filter((f) => f.drills.some((d) => d.tried));
  const rest = firms.filter((f) => !started.includes(f));

  return (
    <>
      {started.length === 0 ? (
        <p>
          you haven&rsquo;t done a firm&rsquo;s test yet. do one, and how near you are to a strong score on
          it shows here, test by test.
        </p>
      ) : (
        <ul className="tsReady" role="list">
          {started.map((f) => (
            <FirmRow key={f.firm} firm={f} compact={compact} today={today} />
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <p className="note tsNotStarted">
          {started.length === 0 ? "the firms: " : "not started: "}
          {rest.map((f, i) => (
            <Fragment key={f.firm}>
              {i > 0 && ", "}
              {hasGuide(f.firm) ? <TLink href={`/trader/firms/${f.firm}`}>{f.name}</TLink> : f.name}
            </Fragment>
          ))}
          .
        </p>
      )}
    </>
  );
}

function FirmRow({ firm, compact, today }: { firm: FirmReadiness; compact: boolean; today: string }) {
  const done = firm.drills.filter((d) => d.best !== null).length;
  return (
    <li>
      <div className="tsReadyHead">
        <h3>{hasGuide(firm.firm) ? <TLink href={`/trader/firms/${firm.firm}`}>{firm.name}</TLink> : firm.name}</h3>
        <span className="tsReadyPct">
          <b>{pct(firm.overall)}</b> ready
        </span>
      </div>
      <Meter value={firm.overall} wide />
      {compact ? (
        <p className="note">
          {done} of {firm.drills.length} {firm.drills.length === 1 ? "test" : "tests"} done in the last {READY_DAYS} days
        </p>
      ) : (
        <table className="table tsReadyTests">
          <caption className="srOnly">{firm.name}, test by test</caption>
          <tbody>
            {firm.drills.map((d) => (
              <TestRow key={d.drill.id} item={d} today={today} />
            ))}
          </tbody>
        </table>
      )}
    </li>
  );
}

function TestRow({ item, today }: { item: DrillReadiness; today: string }) {
  const { drill, best, readiness: r, tried, lastDay } = item;
  return (
    <tr>
      <th scope="row">
        <TLink href={drillHref(drill.id)}>{drill.name}</TLink>
      </th>
      <td className="tsReadyBar">
        <Meter value={r} />
      </td>
      <td className="note">
        {best !== null
          ? `best ${pct(best)}, target ${pct(drill.target)}`
          : !tried
            ? "not tried"
            : `last done ${lastDay && lastDay.slice(0, 4) === today.slice(0, 4) ? shortDay(lastDay) : lastDay}, not in ${READY_DAYS} days`}
      </td>
    </tr>
  );
}

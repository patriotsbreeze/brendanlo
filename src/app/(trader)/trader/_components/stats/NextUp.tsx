"use client";

import { useId, useMemo } from "react";
import type { Attempt } from "../../_lib/attempts";
import { AREAS } from "../../_lib/skills";
import { nextUp } from "../../_lib/stats";
import { TLink } from "../TLink";
import { useTrader } from "../TraderProvider";
import { FIRM_NAMES, useToday } from "./kit";

/** The one thing to do now: the worst weak spot, else a firm test that is due,
 * else the least ready one. Reads this player's attempts unless given some, so
 * the overview can drop it in as it is. */
export function NextUp({ attempts: given }: { attempts?: readonly Attempt[] }) {
  const { status, attempts: mine } = useTrader();
  const today = useToday();
  const id = useId();
  const attempts = given ?? mine;
  const loading = status === "loading";
  const next = useMemo(
    () => (loading ? null : nextUp(attempts, today, FIRM_NAMES)),
    [loading, attempts, today],
  );

  if (loading) {
    return (
      <section className="callout tsNext" aria-busy="true">
        <p className="kicker">next up</p>
        <p className="note">loading your attempts…</p>
      </section>
    );
  }
  if (!next) return null;

  return (
    <section className={next.kind === "weak" ? "callout red tsNext" : "callout tsNext"} aria-labelledby={id}>
      <p className="kicker" id={id}>
        next up
      </p>
      {next.kind === "weak" ? (
        <h2>
          your weakest skill: {next.title}{" "}
          <span className="wsOp">in {AREAS[next.spot.row.skill.area].name}</span>
        </h2>
      ) : (
        <h2>{next.title}</h2>
      )}
      <p>{next.why}</p>
      <p className="tsNextActions">
        {next.href && (
          <TLink className="button small" href={next.href}>
            {next.kind === "weak" ? "drill it" : next.reason === "untried" ? "try it" : "do it again"}
            <span className="srOnly">: {next.title}</span>
          </TLink>
        )}
        {next.kind === "weak" && (
          <TLink href={next.learnHref}>
            learn it<span className="srOnly">: {next.title}</span>
          </TLink>
        )}
      </p>
    </section>
  );
}

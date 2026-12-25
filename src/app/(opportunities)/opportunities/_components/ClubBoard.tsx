"use client";

import { Fragment } from "react";
import type { Club } from "../../../_owner/types";
import { Explorer, type Marks } from "./Explorer";
import { Ext, mailTo, Sources } from "./kit";

const ENTRY: Record<string, string> = { open: "just show up", application: "application", tryout: "tryout", invite: "invite only", unknown: "unknown" };
const QUARTERS = ["winter", "spring", "summer", "fall"];
const FIT = ["9-10: apply", "7-8: strong", "5-6: worth a visit", "under 5"];

function fitOf(n: number | null): string {
  if (n === null) return "unrated";
  return n >= 9 ? FIT[0] : n >= 7 ? FIT[1] : n >= 5 ? FIT[2] : FIT[3];
}

/** The quarters it has taken people in before, going by its own posts. */
const quartersOf = (t: Club) => {
  const seen = [...new Set(t.timeline.map((x) => x.quarter))];
  return seen.length > 0 ? seen : ["no record"];
};

export function ClubBoard({ items, marks }: { items: Club[]; marks: Marks }) {
  return (
    <Explorer
      tab="clubs"
      noun="clubs"
      items={items}
      marks={marks}
      id={(t) => t.id}
      text={(t) => [t.name, t.kind, t.what, t.whyYou, t.accepts, t.perks, t.process, t.notes].filter(Boolean).join(" ")}
      filters={[
        { key: "fit", label: "fit", values: (t) => [fitOf(t.fit)], order: [...FIT, "unrated"] },
        { key: "kind", label: "kind", values: (t) => [t.kind.replaceAll("-", " / ")] },
        { key: "winter", label: "opens in winter", values: (t) => [t.opensInWinter], order: ["yes", "maybe", "no"] },
        { key: "entry", label: "getting in", values: (t) => [t.entry], order: ["open", "application", "tryout", "invite", "unknown"], names: ENTRY },
        { key: "quarter", label: "has recruited in", values: quartersOf, order: [...QUARTERS, "no record"] },
        { key: "first", label: "takes first-years", values: (t) => [t.firstYears], order: ["yes", "unknown", "no"] },
        { key: "active", label: "lately", values: (t) => [t.active], order: ["active", "quiet", "unknown"] },
      ]}
      sorts={[
        { key: "fit", label: "best fit", value: (t) => t.fit, desc: true },
        { key: "name", label: "name", value: (t) => t.name.toLowerCase() },
      ]}
      head={(t) => (
        <>
          <div className="cardTitle">
            {t.name} <span className="org">· {t.kind.replaceAll("-", " / ")}</span>
          </div>
          <div className="cardMeta">
            <span>{t.what}</span>
          </div>
        </>
      )}
      side={(t) => (
        <>
          <span className="badge ink" title={t.whyYou}>
            fit {t.fit ?? "?"}/10
          </span>
          <span>{ENTRY[t.entry]}</span>
          {t.opensInWinter === "yes" && <span className="badge yes">winter</span>}
        </>
      )}
      body={(t) => (
        <>
          <div className="links">
            <Ext href={t.url}>site ↗</Ext>
            <Ext href={t.instagram}>instagram ↗</Ext>
            <Ext href={t.blueprint}>blueprint ↗</Ext>
            {t.links.map((l) => (
              <Ext key={l.url} href={l.url}>
                {l.name} ↗
              </Ext>
            ))}
            {t.contact && <a href={`mailto:${mailTo(t.contact)}`}>{t.contact}</a>}
          </div>
          {t.whyYou && (
            <p>
              <b>why you:</b> {t.whyYou}
            </p>
          )}
          <dl className="kv">
            {(
              [
                ["next chance", t.nextOpen],
                ["how to get in", t.howToGetIn],
                ["who gets in", t.accepts],
                ["process", t.process],
                ["how selective", t.acceptance],
                ["time", t.commitment],
                ["dues", t.dues],
                ["perks", t.perks],
                ["last seen", t.lastSeen],
                ["notes", t.notes],
              ] as const
            ).map(
              ([name, said]) =>
                said && (
                  <Fragment key={name}>
                    <dt>{name}</dt>
                    <dd>{said}</dd>
                  </Fragment>
                ),
            )}
            {t.timeline.length > 0 && (
              <>
                <dt>before</dt>
                <dd>
                  <ul className="timeline">
                    {t.timeline.map((x, i) => (
                      <li key={i}>
                        <b>
                          {x.quarter} {x.year}
                        </b>{" "}
                        {x.what} {x.source && <Ext href={x.source}>↗</Ext>}
                      </li>
                    ))}
                  </ul>
                </dd>
              </>
            )}
          </dl>
          <Sources urls={t.sources} />
        </>
      )}
    />
  );
}

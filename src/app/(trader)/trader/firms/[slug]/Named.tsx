import { ZetamathLink } from "../../_components/TLink";
import { ALL_DRILLS } from "../../_lib/drills";
import { IntentLink } from "../IntentLink";

/* A guide's text with the drills and pages it names as links: "focus-prob.cond
 * until 11 of 12" opens that drill, "/trader/learn/mm" that lesson. */

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Longest first, so an id that starts with another is not cut short.
const IDS = ALL_DRILLS()
  .map((d) => d.id)
  .sort((a, b) => b.length - a.length)
  .map(escape)
  .join("|");

/* Where a name starts and ends is as in _lib/firmPrep.ts, which reads the same
 * text for the stats: keep the two in step. An address ends in a letter or a
 * digit, which leaves a sentence's full stop out of it. */
const NAMED = new RegExp(
  `(?<![a-z0-9./-])(/trader(?:/[a-z0-9.-]*[a-z0-9])*|/zetamath(?:/[a-z]+)*|(?:${IDS})(?![a-z0-9-]))`,
);

export function Named({ text }: { text: string }) {
  // Splitting on a group keeps what it matched: every second part is a name.
  return text.split(NAMED).map((part, i) => {
    if (i % 2 === 0) return part;
    // zetamath has its own root layout, so it takes a full load.
    if (part.startsWith("/zetamath")) {
      return (
        <ZetamathLink key={i} href={part}>
          {part}
        </ZetamathLink>
      );
    }
    return (
      <IntentLink key={i} href={part.startsWith("/") ? part : `/trader/drills/${part}`}>
        {part}
      </IntentLink>
    );
  });
}

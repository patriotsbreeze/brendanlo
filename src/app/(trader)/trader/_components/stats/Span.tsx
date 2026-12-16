"use client";

import { useSearchParams } from "next/navigation";
import { DEFAULT_SPAN, isSpan, SPAN_NAME, SPANS, type Span } from "../../_lib/stats";

/** The period a stats page shows, kept in the address as ?span=7d|30d|all so
 * a reload or a link lands on the same view; and a way to change it. */
export function useSpan(): [Span, (next: Span) => void] {
  const params = useSearchParams();
  const asked = params.get("span");
  const span: Span = isSpan(asked) ? asked : DEFAULT_SPAN;
  const show = (next: Span) => {
    const q = new URLSearchParams(params.toString());
    q.set("span", next);
    window.history.replaceState(null, "", `?${q.toString()}`);
  };
  return [span, show];
}

/** The period buttons, and how many attempts are left out, if any. */
export function SpanPicker({ span, onPick, left = 0 }: { span: Span; onPick: (s: Span) => void; left?: number }) {
  return (
    <div className="filters tsFilters">
      <div className="spans" role="group" aria-label="period">
        {SPANS.map((s) => (
          <button key={s} type="button" className="link" aria-pressed={span === s} onClick={() => onPick(s)}>
            {s === "all" ? SPAN_NAME[s] : `last ${SPAN_NAME[s]}`}
          </button>
        ))}
      </div>
      {left > 0 && (
        <span className="note">
          {left} left-out {left === 1 ? "attempt doesn't" : "attempts don't"} count
        </span>
      )}
    </div>
  );
}

/** What shows when the period picked has nothing in it. */
export function NothingIn({ span, onPick }: { span: Span; onPick: (s: Span) => void }) {
  return (
    <p className="lede tsNone">
      nothing in the last {SPAN_NAME[span]}.{" "}
      <button type="button" className="link" onClick={() => onPick("all")}>
        see all time
      </button>
    </p>
  );
}

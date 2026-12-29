"use client";

import { memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { markOptions, newIn } from "../../../_owner/types";
import { marksOf, saveMark as save, useDay, useMarksVersion, type Mark, type Marks } from "./live";

/* One list with search, filters, sorting and the owner's marks: every tab is one
 * of these with its own columns. Filters are chips: any of a group's chips
 * matches (or), and every group must match (and). Unknown values sort last
 * whichever way the sort goes. */

export type Filter<T> = {
  key: string;
  label: string;
  values: (t: T) => readonly string[];
  /** Chip order; values not listed follow by count. */
  order?: readonly string[];
  names?: Record<string, string>;
  /** Chips on to start with. */
  initial?: readonly string[];
};

export type Sort<T> = {
  key: string;
  label: string;
  value: (t: T) => number | string | null | undefined;
  desc?: boolean;
};

export type { Marks };

type Dated = { added?: string | null };

type Props<T> = {
  tab: string;
  items: readonly T[];
  id: (t: T) => string;
  text: (t: T) => string;
  filters: Filter<T>[];
  sorts: Sort<T>[];
  marks: Marks;
  head: (t: T) => ReactNode;
  side: (t: T) => ReactNode;
  body: (t: T) => ReactNode;
  noun: string;
  empty?: ReactNode;
};

const PAGE = 60;
/** Filter groups shown before "more filters", and chips per group before "+n more". */
const FIRST = 5;
const CHIPS = 14;
const UNMARKED = "unmarked";
/** A row can have a note and no status: that is kept as "none". */
const statusOf = (mark: Mark | undefined) => (mark && mark.status !== "none" ? mark.status : null);
type Saved = { q: string; on: Record<string, string[]>; sort: string; desc: boolean; hideSkip: boolean };

/** What this browser had last time on a tab, keeping only what still makes sense. */
function load(tab: string, sorts: readonly { key: string }[]): Partial<Saved> {
  try {
    const s = JSON.parse(localStorage.getItem(`opp.${tab}`) ?? "{}") as Partial<Saved>;
    return {
      ...(typeof s.q === "string" && { q: s.q }),
      ...(s.on && typeof s.on === "object" && { on: s.on }),
      ...(typeof s.sort === "string" && (s.sort === "_added" || sorts.some((x) => x.key === s.sort)) && { sort: s.sort }),
      ...(typeof s.desc === "boolean" && { desc: s.desc }),
      ...(typeof s.hideSkip === "boolean" && { hideSkip: s.hideSkip }),
    };
  } catch {
    return {};
  }
}

const never = () => () => {};

function store(tab: string, s: Saved) {
  try {
    localStorage.setItem(`opp.${tab}`, JSON.stringify(s));
  } catch {
    // Private window: forget it.
  }
}

function compare(a: number | string | null | undefined, b: number | string | null | undefined, desc: boolean) {
  const na = a === null || a === undefined || a === "";
  const nb = b === null || b === undefined || b === "";
  if (na || nb) return na === nb ? 0 : na ? 1 : -1;
  const c = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
  return desc ? -c : c;
}

export function Explorer<T extends Dated>(p: Props<T>) {
  // Arriving by a tab click the saved filters are there from the first draw. Only a
  // page the server drew has to start as the server had it, and then change.
  const drawn = useSyncExternalStore(never, () => false, () => true);
  const [first] = useState(() => (drawn ? null : load(p.tab, p.sorts)));
  const [q, setQ] = useState(first?.q ?? "");
  const [on, setOn] = useState<Record<string, string[]>>(() =>
    first?.on ?? Object.fromEntries(p.filters.filter((f) => f.initial).map((f) => [f.key, [...(f.initial ?? [])]])),
  );
  const [sort, setSort] = useState(first?.sort ?? p.sorts[0]?.key ?? "");
  const [desc, setDesc] = useState(first?.desc ?? p.sorts[0]?.desc ?? false);
  const [hideSkip, setHideSkip] = useState(first?.hideSkip ?? true);
  const [shown, setShown] = useState(PAGE);
  const heard = useMarksVersion();
  const marks = useMemo(() => {
    void heard;
    return marksOf(p.tab, p.marks);
  }, [heard, p.tab, p.marks]);
  const [ready, setReady] = useState(first !== null);
  const [wide, setWide] = useState<Record<string, boolean>>({});

  // The same once hydrated, for a page the server drew.
  useEffect(() => {
    if (first) return;
    const s = load(p.tab, p.sorts);
    if (s.q !== undefined) setQ(s.q);
    if (s.on) setOn(s.on);
    if (s.sort !== undefined) setSort(s.sort);
    if (s.desc !== undefined) setDesc(s.desc);
    if (s.hideSkip !== undefined) setHideSkip(s.hideSkip);
    setReady(true);
    // Once per tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.tab]);

  // Opened from "due soon" or an agent's link: that row, whatever the filters are.
  // Before the first paint, so the list is never seen jumping to it.
  const [linked, setLinked] = useState<string | null>(null);
  useLayoutEffect(() => {
    const read = () => {
      let id = location.hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // A stray "%": take it as it is.
      }
      setLinked(id || null);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    if (ready) store(p.tab, { q, on, sort, desc, hideSkip });
  }, [ready, p.tab, q, on, sort, desc, hideSkip]);

  const markFilter: Filter<T> = useMemo(
    () => ({
      key: "_mark",
      label: "my status",
      values: (t: T) => [statusOf(marks[p.id(t)]) ?? UNMARKED],
      order: [UNMARKED, ...markOptions(p.tab)],
    }),
    [marks, p],
  );
  // Only where some are and some aren't: a tab that is all new has nothing to say.
  const isNew = useMemo(() => newIn(p.items), [p.items]);
  const someNew = useMemo(() => p.items.some(isNew), [p.items, isNew]);
  const filters = useMemo(() => {
    const added: Filter<T> = { key: "_new", label: "added", values: (t) => [isNew(t) ? "new" : "before"], order: ["new", "before"], names: { new: "new this week" } };
    return someNew ? [added, ...p.filters, markFilter] : [...p.filters, markFilter];
  }, [p.filters, markFilter, isNew, someNew]);
  const sorts = useMemo(
    () => (someNew ? [...p.sorts, { key: "_added", label: "newest here", value: (t: T) => t.added, desc: true }] : p.sorts),
    [p.sorts, someNew],
  );

  // What the list is drawn from. It lags the controls when a redraw is slow, so
  // typing and chips never wait for it.
  const now = useMemo(() => ({ q, on, sort, desc, hideSkip, shown }), [q, on, sort, desc, hideSkip, shown]);
  const view = useDeferredValue(now);
  useLayoutEffect(() => {
    if (linked !== null) document.getElementById(linked)?.scrollIntoView({ block: "center" });
  }, [linked]);

  // Everything a filter, a search or a sort asks of a row, worked out once a day:
  // "due in 3 days" is one of them.
  const day = useDay();
  const values = useMemo(() => {
    void day;
    return filters.map((f) => p.items.map((t) => f.values(t)));
  }, [filters, p.items, day]);
  const words = useMemo(() => view.q.toLowerCase().split(/\s+/).filter(Boolean), [view.q]);
  const searching = words.length > 0;
  const { items, text, id: idOf } = p;
  const hays = useMemo(() => (searching ? items.map((t) => text(t).toLowerCase()) : null), [searching, items, text]);

  const pick = (key: string, d: boolean) => {
    const found = sorts.find((x) => x.key === key);
    const s = found ?? sorts[0];
    return { s, down: found ? d : (s?.desc ?? false) };
  };
  const { s, down } = pick(sort, desc);
  const { s: by, down: byDown } = pick(view.sort, view.desc);
  const order = useMemo(() => {
    void day;
    const keys = by ? items.map((t) => by.value(t)) : [];
    const at = items.map((_, i) => i);
    return by ? at.sort((a, b) => compare(keys[a], keys[b], byDown)) : at;
  }, [items, by, byDown, day]);

  // One pass: a row that fails no group is listed and counts in every group; one
  // that fails a single group counts in that group only, which is what its chips
  // would give if pressed.
  const { list, chips } = useMemo(() => {
    const { on, hideSkip } = view;
    const target = linked === null ? -1 : items.findIndex((t) => idOf(t) === linked);
    const wants = filters.map((f) => (on[f.key]?.length ? on[f.key] : null));
    const counts = filters.map(() => new Map<string, number>());
    const add = (f: number, i: number) => {
      for (const v of new Set(values[f][i])) counts[f].set(v, (counts[f].get(v) ?? 0) + 1);
    };
    const skips = hideSkip && !(on._mark ?? []).includes("skip");
    const list: T[] = [];
    for (const i of order) {
      if (skips && marks[idOf(items[i])]?.status === "skip") continue;
      if (hays && !words.every((w) => hays[i].includes(w))) continue;
      let failed = -1;
      let fails = 0;
      for (let f = 0; f < filters.length && fails < 2; f++) {
        const want = wants[f];
        if (want && !want.some((w) => values[f][i].includes(w))) {
          failed = f;
          fails++;
        }
      }
      if (fails === 0) {
        if (i !== target) list.push(items[i]);
        for (let f = 0; f < filters.length; f++) add(f, i);
      } else if (fails === 1) add(failed, i);
    }
    if (target !== -1) list.unshift(items[target]);
    const chips = filters.map((f, at) => {
      const c = counts[at];
      for (const v of on[f.key] ?? []) if (!c.has(v)) c.set(v, 0);
      const order = f.order ?? [];
      const vals = [...c.keys()].sort((a, b) => {
        const ia = order.indexOf(a);
        const ib = order.indexOf(b);
        if (ia !== -1 || ib !== -1) return (ia === -1 ? 1e9 : ia) - (ib === -1 ? 1e9 : ib);
        return (c.get(b) ?? 0) - (c.get(a) ?? 0) || a.localeCompare(b);
      });
      return { f, values: vals, counts: c };
    });
    return { list, chips };
  }, [view, linked, items, idOf, filters, values, hays, words, order, marks]);

  /** Looking for something else now: the row it was opened at goes back in line. */
  const moveOn = () => {
    setLinked(null);
    setShown(PAGE);
  };

  const toggle = (key: string, v: string) => {
    moveOn();
    setOn((o) => {
      const cur = o[key] ?? [];
      return { ...o, [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] };
    });
  };

  const tab = p.tab;
  const saveMark = useCallback(async (item: string, before: Mark | undefined, change: Partial<Mark>) => {
    const ok = await save(tab, item, before, change);
    if (!ok) alert("couldn't save that mark. try again.");
    return ok;
  }, [tab]);

  const active = Object.values(on).some((v) => v.length > 0) || q !== "";

  const group = ({ f, values, counts }: (typeof chips)[number]) => {
    if (values.length === 0) return null;
    const picked = on[f.key] ?? [];
    const all = wide[f.key] || values.length <= CHIPS;
    // Chips that are on always show, even past the cut.
    const visible = all ? values : values.filter((v, i) => i < CHIPS || picked.includes(v));
    return (
      <div className="filterGroup" key={f.key} role="group" aria-label={f.label}>
        <span>{f.label}</span>
        {visible.map((v) => (
          <button key={v} type="button" className="chip" aria-pressed={picked.includes(v)} onClick={() => toggle(f.key, v)}>
            {f.names?.[v] ?? v} <small>{counts.get(v) ?? 0}</small>
          </button>
        ))}
        {values.length > CHIPS && (
          <button type="button" className="link tiny" onClick={() => setWide((w) => ({ ...w, [f.key]: !all }))}>
            {all ? "fewer" : `+${values.length - visible.length} more`}
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="toolbar">
        <div className="toolbarRow">
          <input
            type="search"
            placeholder={`search ${p.items.length} ${p.noun}`}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              moveOn();
            }}
            aria-label="search"
          />
          <label>
            sort{" "}
            <select value={s?.key ?? ""} onChange={(e) => {
              moveOn();
              const next = sorts.find((x) => x.key === e.target.value);
              setSort(e.target.value);
              setDesc(next?.desc ?? false);
            }}>
              {sorts.map((x) => (
                <option key={x.key} value={x.key}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="chip" onClick={() => {
            moveOn();
            setSort(s?.key ?? "");
            setDesc(!down);
          }} aria-label="reverse sort">
            {down ? "↓ high first" : "↑ low first"}
          </button>
          <label className="tiny">
            <input type="checkbox" checked={hideSkip} onChange={(e) => setHideSkip(e.target.checked)} /> hide skipped
          </label>
          {active && (
            <button
              type="button"
              className="link tiny"
              onClick={() => {
                moveOn();
                setOn({});
                setQ("");
              }}
            >
              clear filters
            </button>
          )}
        </div>
        {chips.slice(0, FIRST).map(group)}
        {chips.length > FIRST && (
          <details className="moreFilters">
            <summary className="muted tiny">
              more filters ({chips.slice(FIRST).map((c) => c.f.label).join(", ")})
              {chips.slice(FIRST).some((c) => (on[c.f.key] ?? []).length > 0) && " · some on"}
            </summary>
            <div className="toolbar inner">{chips.slice(FIRST).map(group)}</div>
          </details>
        )}
      </div>
      <p className="countLine">
        <span>
          {list.length} of {p.items.length} {p.noun}
        </span>
        <span>click a row for details</span>
      </p>
      {p.items.length === 0 ? (
        <div className="empty">{p.empty ?? "nothing here yet."}</div>
      ) : (
        <ul className="cards">
          {list.slice(0, view.shown).map((t) => {
            const id = idOf(t);
            return (
              <Row key={id} day={day} tab={tab} t={t} id={id} linked={id === linked} fresh={someNew && isNew(t)} mark={marks[id]} head={p.head} side={p.side} body={p.body} onSave={saveMark} />
            );
          })}
        </ul>
      )}
      {list.length > view.shown && (
        <p>
          <button type="button" className="button small" onClick={() => setShown((n) => n + PAGE * 2)}>
            show more ({list.length - view.shown} left)
          </button>
        </p>
      )}
    </>
  );
}

type RowProps<T> = {
  /** Not shown: a new one draws the row again, with its deadline counted anew. */
  day: string;
  tab: string;
  t: T;
  id: string;
  linked: boolean;
  fresh: boolean;
  mark: Marks[string] | undefined;
  head: (t: T) => ReactNode;
  side: (t: T) => ReactNode;
  body: (t: T) => ReactNode;
  onSave: (item: string, before: Mark | undefined, change: Partial<Mark>) => Promise<boolean>;
};

/** One row. Drawn again only when something about it changes. */
const Row = memo(function Row<T>({ tab, t, id, linked, fresh, mark, head, side, body, onSave }: RowProps<T>) {
  const full = useDeferredValue(true, false) || linked;
  return (
    <li className={linked ? "card linked" : "card"} id={id}>
      <details open={linked ? true : undefined}>
        <summary>
          <div>{head(t)}</div>
          <div className="cardSide">
            {fresh && <span className="badge new">new</span>}
            {statusOf(mark) && <span className="badge ink">{statusOf(mark)}</span>}
            {side(t)}
          </div>
        </summary>
        <div className="cardBody">
          {full && (
            <>
              {body(t)}
              <MarkEditor tab={tab} mark={mark} onSave={(change) => onSave(id, mark, change)} />
            </>
          )}
        </div>
      </details>
    </li>
  );
}) as <T>(p: RowProps<T>) => ReactNode;

function MarkEditor({
  tab,
  mark,
  onSave,
}: {
  tab: string;
  mark: { status: string; note: string } | undefined;
  onSave: (change: Partial<Mark>) => Promise<boolean>;
}) {
  // Only what has been typed and not saved: otherwise the box says what the mark does.
  const [draft, setDraft] = useState<string | null>(null);
  const note = draft ?? mark?.note ?? "";
  const status = mark?.status ?? "none";
  // Being saved, but not known to be: the mark says it already, and goes back if that fails.
  const sending = useRef<string | null>(null);
  const keep = async () => {
    if (draft === null || draft === sending.current) return;
    if (draft !== (mark?.note ?? "")) {
      sending.current = draft;
      const saved = await onSave({ note: draft });
      if (sending.current === draft) sending.current = null;
      if (!saved) return;
    }
    setDraft((d) => (d === draft ? null : d));
  };
  // Leaving the tab takes the box away without a blur, and so does closing or
  // reloading the page: save what was in it.
  const leave = useRef(keep);
  useEffect(() => {
    leave.current = keep;
  });
  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === "hidden") void leave.current();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      void leave.current();
    };
  }, []);
  return (
    <div className="markRow">
      <label className="muted tiny">
        my status{" "}
        <select value={status} onChange={(e) => void onSave({ status: e.target.value })}>
          <option value="none">—</option>
          {markOptions(tab).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <input
        type="text"
        placeholder="note (saved when you leave the box)"
        value={note}
        maxLength={2000}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void keep()}
      />
    </div>
  );
}

/** Copies text, and says so for a moment. */
export function Copy({ text, label = "copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="chip"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          alert("couldn't copy. select the text instead.");
        }
      }}
    >
      {done ? "copied" : label}
    </button>
  );
}

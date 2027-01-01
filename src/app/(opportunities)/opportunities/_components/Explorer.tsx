"use client";

import { usePathname } from "next/navigation";
import { memo, useCallback, useContext, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { markOptions, newIn } from "../../../_owner/types";
import { marksOf, saveMark as save, useDay, useMarksVersion, type Mark, type Marks } from "./live";
import { sound, type Saved } from "./saved";
import { SavedContext } from "./SavedContext";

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

/** What this browser had last time on a tab. */
function load(tab: string): Partial<Saved> {
  try {
    return sound(localStorage.getItem(`opp.${tab}`)) ?? {};
  } catch {
    return {};
  }
}

/** Rows shown on each tab, for coming back to it. */
const places = new Map<string, number>();
/** The page that back or forward is bringing up. */
let back: string | null = null;
if (typeof window !== "undefined") addEventListener("popstate", () => (back = location.pathname));

const never = () => () => {};

/** Also in a cookie for this page alone, which the layout draws a reload from. */
function store(tab: string, path: string, s: Saved) {
  try {
    const said = JSON.stringify(s);
    localStorage.setItem(`opp.${tab}`, said);
    const value = encodeURIComponent(said);
    // Too long for a cookie: none, rather than an old one that says something else.
    const fits = value.length < 3000;
    document.cookie = `opp.${tab}=${fits ? value : ""}; path=${path}; max-age=${fits ? 34_560_000 : 0}; samesite=strict${location.protocol === "https:" ? "; secure" : ""}`;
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
  // Arriving by a tab click the saved filters are there from the first draw. A page
  // the server drew has to start as the server had it: by the cookie, if one came.
  const came = useContext(SavedContext)[p.tab];
  const path = usePathname();
  const drawn = useSyncExternalStore(never, () => false, () => true);
  const [first] = useState(() => (drawn ? (came ?? null) : load(p.tab)));
  const [q, setQ] = useState(first?.q ?? "");
  const [on, setOn] = useState<Record<string, string[]>>(() =>
    first?.on ?? Object.fromEntries(p.filters.filter((f) => f.initial).map((f) => [f.key, [...(f.initial ?? [])]])),
  );
  const [sort, setSort] = useState(first?.sort ?? p.sorts[0]?.key ?? "");
  const [desc, setDesc] = useState(first?.desc ?? p.sorts[0]?.desc ?? false);
  const [hideSkip, setHideSkip] = useState(first?.hideSkip ?? true);
  // Coming back, as many rows as there were, or the place it was left at isn't there.
  // By path, not just "went back": that may have been to a page with no list.
  const [shown, setShown] = useState(() => (!drawn && back === path && places.get(p.tab)) || PAGE);
  useEffect(() => {
    back = null;
    return () => void (back = null);
  }, []);
  useEffect(() => {
    places.set(p.tab, shown);
  }, [p.tab, shown]);
  const heard = useMarksVersion();
  const marks = useMemo(() => {
    void heard;
    return marksOf(p.tab, p.marks);
  }, [heard, p.tab, p.marks]);
  const [ready, setReady] = useState(first !== null);
  const [wide, setWide] = useState<Record<string, boolean>>({});

  // The same once hydrated, for a page the server drew with no cookie to go by.
  useEffect(() => {
    if (first) return;
    const s = load(p.tab);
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
    if (ready) store(p.tab, path, { q, on, sort, desc, hideSkip });
  }, [ready, p.tab, path, q, on, sort, desc, hideSkip]);

  const { tab, items, text, id: idOf } = p;
  const markFilter: Filter<T> = useMemo(
    () => ({
      key: "_mark",
      label: "my status",
      values: (t: T) => [statusOf(marks[idOf(t)]) ?? UNMARKED],
      order: [UNMARKED, ...markOptions(tab)],
    }),
    [marks, idOf, tab],
  );
  // Only where some are and some aren't: a tab that is all new has nothing to say.
  const isNew = useMemo(() => newIn(p.items), [p.items]);
  const someNew = useMemo(() => p.items.some(isNew), [p.items, isNew]);
  const fixed = useMemo(() => {
    const added: Filter<T> = { key: "_new", label: "added", values: (t) => [isNew(t) ? "new" : "before"], order: ["new", "before"], names: { new: "new this week" } };
    return someNew ? [added, ...p.filters] : p.filters;
  }, [p.filters, isNew, someNew]);
  // Marks last, here and in `values`: a change to one asks nothing else of the rows again.
  const filters = useMemo(() => [...fixed, markFilter], [fixed, markFilter]);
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
  const steady = useMemo(() => {
    void day;
    return fixed.map((f) => items.map((t) => f.values(t)));
  }, [fixed, items, day]);
  const values = useMemo(() => [...steady, items.map((t) => markFilter.values(t))], [steady, items, markFilter]);
  const words = useMemo(() => view.q.toLowerCase().split(/\s+/).filter(Boolean), [view.q]);
  const searching = words.length > 0;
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

  // Keyboard focus that would fall to the top of the page, as what had it goes away.
  const search = useRef<HTMLInputElement>(null);
  const cards = useRef<HTMLUListElement>(null);
  /** The row whose mark is being changed from inside it, and where it is. */
  const leaving = useRef<{ id: string; at: number } | null>(null);
  /** Rows there were when the last "show more" was pressed by keyboard. */
  const grown = useRef<number | null>(null);
  useLayoutEffect(() => {
    const rows = [...(cards.current?.children ?? [])];
    let next: Element | undefined;
    const gone = leaving.current;
    if (gone && !rows.some((row) => row.id === gone.id)) {
      leaving.current = null;
      next = rows[Math.min(gone.at, rows.length - 1)];
    } else if (grown.current !== null && rows.length > grown.current) {
      next = rows[grown.current];
      grown.current = null;
    }
    // Only if it did fall: it may be somewhere else already.
    if ((document.activeElement ?? document.body) === document.body) next?.querySelector("summary")?.focus({ preventScroll: true });
  }, [list, view.shown]);

  /** Looking for something else now: the row it was opened at goes back in line. */
  const moveOn = () => {
    grown.current = null;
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

  const saveMark = useCallback(async (item: string, before: Mark | undefined, change: Partial<Mark>) => {
    const at = [...(cards.current?.children ?? [])].findIndex((row) => row.id === item);
    const row = cards.current?.children[at];
    const here = row?.contains(document.activeElement) ? { id: item, at } : null;
    if (here) leaving.current = here;
    const ok = await save(tab, item, before, change);
    // Kept only this long, or a filter changed later would move the focus.
    if (leaving.current === here) leaving.current = null;
    // The row says so itself, if it is still the same one and open. One that left and
    // came back is new, and knows nothing of it.
    if (!ok && !(row?.isConnected && row.querySelector("details")?.open)) alert("couldn't save that mark. try again.");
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
            ref={search}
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
              onClick={(e) => {
                // This button goes. Only by keyboard: on a phone it would open the keyboard.
                if (e.currentTarget.matches(":focus-visible")) search.current?.focus();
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
        <span role="status">
          {list.length} of {p.items.length} {p.noun}
        </span>
        <span>click a row for details</span>
      </p>
      {p.items.length === 0 ? (
        <div className="empty">{p.empty ?? "nothing here yet."}</div>
      ) : (
        <ul className="cards" ref={cards}>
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
          <button type="button" className="button small" onClick={(e) => {
            // The last of them, and this button goes: on to the first new row.
            if (list.length <= view.shown + PAGE * 2 && e.currentTarget.matches(":focus-visible")) grown.current = view.shown;
            setShown((n) => n + PAGE * 2);
          }}>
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
  // Said here if a save fails, by the last one sent.
  const [failed, setFailed] = useState(false);
  const sent = useRef(0);
  const send = async (change: Partial<Mark>) => {
    const n = ++sent.current;
    setFailed(false);
    const ok = await onSave(change);
    if (n === sent.current) setFailed(!ok);
    return ok;
  };
  const keep = async () => {
    if (draft === null || draft === sending.current) return;
    if (draft !== (mark?.note ?? "")) {
      sending.current = draft;
      const saved = await send({ note: draft });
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
        <select value={status} onChange={(e) => void send({ status: e.target.value })}>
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
        enterKeyHint="done"
        onChange={(e) => {
          setDraft(e.target.value);
          setFailed(false);
        }}
        onBlur={() => void keep()}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          // On a phone, leaving the box also puts the keyboard away.
          if (matchMedia("(pointer: coarse)").matches) e.currentTarget.blur();
          else void keep();
        }}
      />
      {failed && (
        <p className="problemNote" role="alert">
          couldn&rsquo;t save that mark. try again.
        </p>
      )}
    </div>
  );
}

/** Copies text, and says so for a moment. */
export function Copy({ text, label = "copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <>
      <button
        type="button"
        className="chip copy"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setDone(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setDone(false), 1500);
          } catch {
            alert("couldn't copy. select the text instead.");
          }
        }}
      >
        <span className={done ? "off" : undefined}>{label}</span>
        <span className={done ? undefined : "off"}>copied</span>
      </button>
      <span className="srOnly" role="status">
        {done && "copied"}
      </span>
    </>
  );
}

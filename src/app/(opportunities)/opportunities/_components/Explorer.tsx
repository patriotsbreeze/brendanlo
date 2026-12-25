"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { markOptions, newIn } from "../../../_owner/types";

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

export type Marks = Record<string, { status: string; note: string }>;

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
type Saved = { q: string; on: Record<string, string[]>; sort: string; desc: boolean; hideSkip: boolean };

function load(tab: string): Partial<Saved> {
  try {
    return JSON.parse(localStorage.getItem(`opp.${tab}`) ?? "{}") as Partial<Saved>;
  } catch {
    return {};
  }
}

function store(tab: string, s: Saved) {
  try {
    localStorage.setItem(`opp.${tab}`, JSON.stringify(s));
  } catch {
    // Private window: forget it.
  }
}

/** Marks saved since this page was loaded, by tab/item; null once cleared. Going
 * Back shows a tab with the marks it first came with, and editing one of those
 * would save its old note over the new one. */
const saved = new Map<string, Marks[string] | null>();

function withSaved(tab: string, marks: Marks): Marks {
  const next = { ...marks };
  for (const [key, mark] of saved) {
    if (!key.startsWith(`${tab}/`)) continue;
    const item = key.slice(tab.length + 1);
    if (mark) next[item] = mark;
    else delete next[item];
  }
  return next;
}

function compare(a: number | string | null | undefined, b: number | string | null | undefined, desc: boolean) {
  const na = a === null || a === undefined || a === "";
  const nb = b === null || b === undefined || b === "";
  if (na || nb) return na === nb ? 0 : na ? 1 : -1;
  const c = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
  return desc ? -c : c;
}

export function Explorer<T extends Dated>(p: Props<T>) {
  const [q, setQ] = useState("");
  const [on, setOn] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(p.filters.filter((f) => f.initial).map((f) => [f.key, [...(f.initial ?? [])]])),
  );
  const [sort, setSort] = useState(p.sorts[0]?.key ?? "");
  const [desc, setDesc] = useState(p.sorts[0]?.desc ?? false);
  const [hideSkip, setHideSkip] = useState(true);
  const [shown, setShown] = useState(PAGE);
  const [marks, setMarks] = useState<Marks>(() => withSaved(p.tab, p.marks));
  const [ready, setReady] = useState(false);
  const [wide, setWide] = useState<Record<string, boolean>>({});

  // What this browser had last time, once hydrated.
  useEffect(() => {
    const s = load(p.tab);
    if (typeof s.q === "string") setQ(s.q);
    if (s.on && typeof s.on === "object") setOn(s.on);
    if (typeof s.sort === "string" && (s.sort === "_added" || p.sorts.some((x) => x.key === s.sort))) setSort(s.sort);
    if (typeof s.desc === "boolean") setDesc(s.desc);
    if (typeof s.hideSkip === "boolean") setHideSkip(s.hideSkip);
    setReady(true);
    // Once per tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.tab]);

  // Opened from "due soon" or an agent's link: that row, whatever the filters are.
  const [linked, setLinked] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setLinked(decodeURIComponent(location.hash.slice(1)) || null);
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  const target = linked === null ? undefined : p.items.find((t) => p.id(t) === linked);
  useEffect(() => {
    if (linked !== null) document.getElementById(linked)?.scrollIntoView({ block: "center" });
  }, [linked]);

  useEffect(() => {
    if (ready) store(p.tab, { q, on, sort, desc, hideSkip });
  }, [ready, p.tab, q, on, sort, desc, hideSkip]);

  const markFilter: Filter<T> = useMemo(
    () => ({
      key: "_mark",
      label: "my status",
      values: (t: T) => [marks[p.id(t)]?.status ?? UNMARKED],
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

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const passes = (t: T, except?: string) => {
    if (hideSkip && marks[p.id(t)]?.status === "skip" && !(on._mark ?? []).includes("skip")) return false;
    for (const f of filters) {
      if (f.key === except) continue;
      const want = on[f.key];
      if (!want || want.length === 0) continue;
      const have = f.values(t);
      if (!want.some((w) => have.includes(w))) return false;
    }
    if (words.length) {
      const hay = p.text(t).toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  };

  const list = p.items.filter((t) => t !== target && passes(t));
  // "newest here" can be saved and then not offered: the first sort instead, its own
  // way round.
  const found = sorts.find((x) => x.key === sort);
  const s = found ?? sorts[0];
  const down = found ? desc : (s?.desc ?? false);
  if (s) list.sort((a, b) => compare(s.value(a), s.value(b), down));
  if (target) list.unshift(target);

  const chips = filters.map((f) => {
    const counts = new Map<string, number>();
    for (const t of p.items) {
      if (!passes(t, f.key)) continue;
      for (const v of new Set(f.values(t))) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    for (const v of on[f.key] ?? []) if (!counts.has(v)) counts.set(v, 0);
    const order = f.order ?? [];
    const values = [...counts.keys()].sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 1e9 : ia) - (ib === -1 ? 1e9 : ib);
      return (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b);
    });
    return { f, values, counts };
  });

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

  const saveMark = async (item: string, status: string, note: string) => {
    const before = marks[item];
    const after = status === "none" && !note ? null : { status, note };
    const show = (mark: Marks[string] | null | undefined) =>
      setMarks((m) => {
        const next = { ...m };
        if (mark) next[item] = mark;
        else delete next[item];
        return next;
      });
    show(after);
    const res = await fetch("/opportunities/api/marks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tab: p.tab, item, status, note }),
    }).catch(() => null);
    if (res?.ok) {
      saved.set(`${p.tab}/${item}`, after);
    } else {
      show(before);
      alert("couldn't save that mark. try again.");
    }
  };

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
          {list.slice(0, shown).map((t) => {
            const id = p.id(t);
            return (
              <li className={t === target ? "card linked" : "card"} key={id} id={id}>
                <details open={t === target ? true : undefined}>
                  <summary>
                    <div>{p.head(t)}</div>
                    <div className="cardSide">
                      {someNew && isNew(t) && <span className="badge new">new</span>}
                      {marks[id] && <span className="badge ink">{marks[id].status}</span>}
                      {p.side(t)}
                    </div>
                  </summary>
                  <div className="cardBody">
                    {p.body(t)}
                    <MarkEditor tab={p.tab} mark={marks[id]} onSave={(st, note) => saveMark(id, st, note)} />
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > shown && (
        <p>
          <button type="button" className="button small" onClick={() => setShown((n) => n + PAGE * 2)}>
            show more ({list.length - shown} left)
          </button>
        </p>
      )}
    </>
  );
}

function MarkEditor({
  tab,
  mark,
  onSave,
}: {
  tab: string;
  mark: { status: string; note: string } | undefined;
  onSave: (status: string, note: string) => void;
}) {
  const [note, setNote] = useState(mark?.note ?? "");
  const status = mark?.status ?? "none";
  return (
    <div className="markRow">
      <label className="muted tiny">
        my status{" "}
        <select value={status} onChange={(e) => onSave(e.target.value, note)}>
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
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => {
          if (note !== (mark?.note ?? "")) onSave(status === "none" && note ? "interested" : status, note);
        }}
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

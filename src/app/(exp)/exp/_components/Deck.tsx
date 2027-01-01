"use client";

import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import type { DeckCard } from "../_data/index";
import { SETTLE_MS, spring } from "../_lib/hand";
import d from "./deck.module.css";
import ZetaRound from "./ZetaRound";

/* zetamath's stage: its own trick cards as a deck (spec-final 3.6.1). The
 * top card shows the trick's example problem; "show the trick" (or a click
 * on the card) flips it about its long edge to the trick's title and its
 * worked steps, 240 ms. A sideways drag past 40% of the card's width, or
 * "next card", deals it off on the page's spring (_lib/hand.ts) and the
 * next one is on top; under 40% it springs back. A press while a card is
 * on its way out never waits for it: the card lands at once, and the press
 * acts on the new top card. "play a round" swaps the
 * deck for the real 30-second round in place, and quitting it (esc) puts
 * the deck back.
 *
 * Every string comes from the server (_data/index.ts computes them from
 * zetamath's tricks.ts), so no tricks code ships. Four cards are in the DOM
 * at once: the top one and three under it, drawn as 2 px edges. Nothing
 * moves unless the visitor moves it, and everything comes to rest.
 * Reduced motion: the face swaps and the next card appears at once, and
 * there is no drag. Without JS: the first six cards as <details>, the
 * problem in the summary and the trick inside. */

const noop = () => () => {};
const REDUCE = "(prefers-reduced-motion: reduce)";
/** travel before a press is a drag, not a click (the 3d grab's number) */
const SLOP = 6;
/** past this share of the card's width, a release deals */
const DEAL = 0.4;
/** a release looks this far ahead along its fling, in seconds (the 3d grab's) */
const AHEAD = 0.12;
/** the fling is the mean over this last stretch of the drag, ms */
const FLING_MS = 80;
const UNDER = 3;

type Hold = { id: number; x0: number; y0: number; drag: boolean; moves: [t: number, x: number][] };

export default function Deck({ cards }: { cards: DeckCard[] }) {
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const [top, setTop] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [playing, setPlaying] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const back = useRef(false);
  // the top card's motion: its x (px) and velocity (px/s), the running
  // spring's frame, and a press in progress
  const m = useRef({
    x: 0,
    v: 0,
    raf: 0,
    hold: null as Hold | null,
    dragged: false,
    dealing: false,
    again: false,
    /** where the last press on the pile went down */
    at: [0, 0] as [number, number],
  });
  const n = cards.length;

  const reduced = () => window.matchMedia(REDUCE).matches;
  const width = () => card.current?.offsetWidth || 1;

  /** Put the top card at x: a little turn with the drag, and fading out
   * once it is past the deal line. */
  const place = useCallback((x: number) => {
    const el = card.current;
    if (!el) return;
    const w = el.offsetWidth || 1;
    const out = Math.max(0, (Math.abs(x) - DEAL * w) / (0.7 * w));
    el.style.transform = x ? `translate(${x.toFixed(1)}px) rotate(${((x / w) * 3).toFixed(2)}deg)` : "";
    el.style.opacity = out ? String(Math.max(0, 1 - out)) : "";
  }, []);

  const stop = () => {
    cancelAnimationFrame(m.current.raf);
    m.current.raf = 0;
  };

  /** Run the spring from where the card is to `to`, then `done`. At rest by
   * SETTLE_MS whatever the fling, and never a frame after. */
  const settle = useCallback(
    (to: number, done?: () => void) => {
      const s = m.current;
      stop();
      const t0 = performance.now();
      let last = t0;
      const step = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const [x, v] = spring(s.x - to, s.v, dt);
        s.x = x + to;
        s.v = v;
        if (now - t0 >= SETTLE_MS || (Math.abs(x) < 0.5 && Math.abs(v) < 8)) {
          s.x = to;
          s.v = 0;
          s.raf = 0;
          place(to);
          done?.();
          return;
        }
        place(s.x);
        s.raf = requestAnimationFrame(step);
      };
      s.raf = requestAnimationFrame(step);
    },
    [place],
  );

  /** The top card goes to the bottom; the one under it is on top. */
  const next = useCallback(() => {
    const s = m.current;
    s.dealing = false;
    s.x = 0;
    s.v = 0;
    setFlipped(false);
    setTop((t) => (t + 1) % n);
  }, [n]);

  const deal = useCallback(
    (dir: 1 | -1) => {
      const s = m.current;
      if (s.dealing) {
        // a second deal mid-flight: the first lands now and this one
        // starts from the new top card (nothing waits its turn)
        stop();
        s.again = true;
        next();
        return;
      }
      if (reduced()) {
        next();
        return;
      }
      s.dealing = true;
      settle(dir * 1.15 * width(), next);
    },
    [next, settle],
  );

  /** Turn the top card over. With one still leaving, that one lands now and
   * the card that was under it turns: in two commits, so it is seen to turn. */
  const flip = () => {
    if (!m.current.dealing) {
      setFlipped((f) => !f);
      return;
    }
    stop();
    flushSync(next);
    void card.current?.offsetWidth; // its face, before it turns
    setFlipped(true);
  };

  // the new top card starts clean; a deal asked for mid-flight starts here
  useLayoutEffect(() => {
    place(0);
    if (m.current.again) {
      m.current.again = false;
      m.current.dealing = true;
      settle(1.15 * width(), next);
    }
  }, [top, place, settle, next]);

  // back from a round: focus where the visitor left
  useLayoutEffect(() => {
    if (!playing && back.current) {
      back.current = false;
      play.current?.focus();
    }
  }, [playing]);

  useLayoutEffect(() => () => cancelAnimationFrame(m.current.raf), []);

  if (playing) {
    return (
      <ZetaRound
        auto
        onQuit={() => {
          back.current = true;
          setPlaying(false);
        }}
      />
    );
  }

  if (!hydrated) {
    return (
      <ol className={d.list}>
        {cards.slice(0, 6).map((c) => (
          <li key={c.id}>
            <details className={d.row}>
              <summary>{c.problem} =</summary>
              <Trick c={c} />
            </details>
          </li>
        ))}
      </ol>
    );
  }

  const c = cards[top];

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0 || reduced()) return;
    const s = m.current;
    if (s.dealing) return;
    // a card springing back is caught where it is
    stop();
    s.v = 0;
    s.hold = { id: e.pointerId, x0: e.clientX - s.x, y0: e.clientY, drag: false, moves: [[e.timeStamp, s.x]] };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    const h = s.hold;
    if (!h || h.id !== e.pointerId) return;
    const dx = e.clientX - h.x0;
    if (!h.drag) {
      const travel = Math.abs(dx - s.x);
      if (travel < SLOP) return;
      // up and down is the page's to scroll (touch-action: pan-y), so only
      // a sideways start takes the card
      if (Math.abs(e.clientY - h.y0) > travel) {
        s.hold = null;
        return;
      }
      h.drag = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.held = "";
    }
    s.x = dx;
    h.moves.push([e.timeStamp, dx]);
    while (h.moves.length > 2 && e.timeStamp - h.moves[0][0] > FLING_MS) h.moves.shift();
    place(dx);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    const h = s.hold;
    if (!h || h.id !== e.pointerId) return;
    s.hold = null;
    delete e.currentTarget.dataset.held;
    if (!h.drag) {
      // a press that never travelled: back to rest from wherever it was
      // caught, and the click flips
      if (s.x) settle(0);
      return;
    }
    s.dragged = true;
    const [t0, x0] = h.moves[0];
    const span = (e.timeStamp - t0) / 1000;
    s.v = span > 0 ? (s.x - x0) / span : 0;
    const ahead = s.x + s.v * AHEAD;
    if (e.type === "pointerup" && Math.abs(ahead) > DEAL * width()) deal(ahead > 0 ? 1 : -1);
    else settle(0);
  };

  return (
    <div className={d.deck}>
      <div
        className={d.pile}
        onPointerDown={(e) => {
          const s = m.current;
          // a finger's drag ends with no click, so the flag can still be up
          s.dragged = false;
          s.at = [e.clientX, e.clientY];
        }}
        onClick={(e) => {
          // here and not on the top card: while that one leaves, a tap lands
          // on the card it uncovers
          const s = m.current;
          if (s.dragged) {
            s.dragged = false;
            return;
          }
          // a drag begun while a card was leaving moved nothing, and is no tap
          if (Math.hypot(e.clientX - s.at[0], e.clientY - s.at[1]) >= SLOP) return;
          flip();
        }}
      >
        {Array.from({ length: UNDER }, (_, k) => UNDER - k).map((k) => (
          // the next card's face is drawn, for when the top one leaves;
          // the two under it are only edges
          <div
            key={(top + k) % n}
            className={d.card}
            style={{ translate: `0 ${k * 2}px` }}
            data-under=""
            aria-hidden="true"
          >
            <div className={d.inner}>
              <div className={d.front}>{k === 1 ? <Face c={cards[(top + 1) % n]} /> : null}</div>
            </div>
          </div>
        ))}
        <div
          key={top}
          ref={card}
          className={d.card}
          data-flipped={flipped ? "" : undefined}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <div className={d.inner}>
            <div className={d.front}>
              <Face c={c} />
            </div>
            <div className={d.back}>
              <Trick c={c} />
            </div>
          </div>
        </div>
      </div>
      <p className={d.acts}>
        <button type="button" aria-pressed={flipped} onClick={flip}>
          show the trick
        </button>
        <button type="button" onClick={() => deal(1)}>
          next card
        </button>
        <button ref={play} type="button" onClick={() => setPlaying(true)}>
          play a round
        </button>
      </p>
    </div>
  );
}

/** The face of a card: the problem, and its operation in two corners. */
function Face({ c }: { c: DeckCard }) {
  return (
    <>
      <span className={d.sign} aria-hidden="true">
        {c.sign}
      </span>
      <p className={d.problem}>{c.problem} =</p>
      <span className={d.sign} aria-hidden="true">
        {c.sign}
      </span>
    </>
  );
}

/** The back of a card: the trick's title, the problem with its answer, and
 * the trick's own steps, as /zetamath/tricks shows them. */
function Trick({ c }: { c: DeckCard }) {
  return (
    <>
      <p className={d.title}>{c.title}</p>
      <p className={d.work}>
        {c.problem} = <b>{c.answer}</b>
      </p>
      <ol className={d.steps}>
        {c.steps.map((s, k) => (
          <li key={k}>{s}</li>
        ))}
      </ol>
    </>
  );
}

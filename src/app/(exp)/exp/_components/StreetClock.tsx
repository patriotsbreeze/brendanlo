"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { nycWallClock } from "../_lib/street-rules/clock.js";
import {
  COMMIT_WALL,
  STATUS_ORDER,
  clockLabel,
  countSentence,
  statusesAt,
  type Rules,
  type Wall,
} from "../_lib/street";
import { useLock } from "./Index";
import SpotCheck from "./SpotCheck";
import styles from "./street.module.css";

/* sidewalk's stage. Pick a day of hackathon week (aug 9 to 15, 2026) and a
 * time, or jump to now in new york, and every row on both maps recolors from
 * street rules' own rowStatusAt.
 *
 * The maps are server-rendered children. This component never re-renders
 * them; it rewrites data-s on their <use> and <circle> elements, so the 84 KB
 * of geometry never ships as props.
 *
 * The controls only show after hydration, so without JS the map and the
 * readout show the commit minute and nothing on screen is dead. Until then
 * their room is kept (data-wait, street.module.css), so nothing under or
 * beside them moves when they come; with no scripting there is no room.
 *
 * "play the day" is user-started: 96 quarter-hours at 150 ms each, about
 * 14 s, and then it stops. It's hidden under prefers-reduced-motion, and
 * stops if that preference turns on mid-play. While it plays, hover can't
 * switch the stage away (useLock).
 *
 * SpotCheck (after hydration too) checks a spot against the list at the
 * clock's minute: the prompt and its button first in the side, the card
 * over the map's right (desktop) or under the button (phone). */

const WEEK = [9, 10, 11, 12, 13, 14, 15].map((d, weekday) => ({
  d,
  weekday,
  label: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][weekday] + ` ${d}`,
}));

const STEP_MS = 150;
const LAST = 1425; // 11:45 pm, the last quarter-hour

// Labels under the time track, at their true positions.
const MARKS = [
  { at: 6 * 60, label: "6 am" },
  { at: 12 * 60, label: "noon" },
  { at: 18 * 60, label: "6 pm" },
];

const noop = () => () => {};

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export default function StreetClock({
  rules,
  bar,
  children,
}: {
  rules: Rules;
  bar: ReactNode;
  children: ReactNode;
}) {
  const [wall, setWall] = useState<Wall>(COMMIT_WALL);
  const [playing, setPlaying] = useState(false);
  const [spoken, setSpoken] = useState("");
  // false on the server; the play button's visibility is CSS's job
  const canMove = useSyncExternalStore(
    subscribeMotion,
    () => !window.matchMedia(REDUCE).matches,
    () => false,
  );
  // Reduced motion turning on mid-play ends playback for good, not a pause
  // that resumes by itself when the preference flips back.
  if (playing && !canMove) setPlaying(false);
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const wait = hydrated ? undefined : "";
  useLock(playing);
  const mapRef = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  const statuses = useMemo(() => statusesAt(rules, wall), [rules, wall]);
  const isCommitMinute =
    wall.y === COMMIT_WALL.y &&
    wall.m === COMMIT_WALL.m &&
    wall.d === COMMIT_WALL.d &&
    wall.minutes === COMMIT_WALL.minutes;
  const sentence = countSentence(statuses, wall, isCommitMinute);
  const inWeek = wall.y === 2026 && wall.m === 8 && wall.d >= 9 && wall.d <= 15;

  // Recolor the server-rendered rows in place.
  useEffect(() => {
    const els = mapRef.current?.querySelectorAll<SVGElement>("[data-i]");
    els?.forEach((el) => {
      const s = statuses[Number(el.dataset.i)];
      if (el.dataset.s !== s) el.dataset.s = s;
    });
  }, [statuses]);

  // Screen readers hear the sentence once things settle, not on every step,
  // and not at all until someone has used a control. It's cleared again a
  // few seconds later (that isn't announced), so reading down the page later
  // doesn't hit the same sentence twice.
  useEffect(() => {
    if (playing || !touched.current) return;
    const say = window.setTimeout(() => setSpoken(sentence), 500);
    const clear = window.setTimeout(() => setSpoken(""), 5000);
    return () => {
      window.clearTimeout(say);
      window.clearTimeout(clear);
    };
  }, [sentence, playing]);

  // Each step is its own timeout, so stopping, scrubbing or the
  // reduced-motion preference turning on all end playback cleanly.
  useEffect(() => {
    if (!playing || !canMove) return;
    const t = window.setTimeout(() => {
      if (wall.minutes + 15 >= LAST) setPlaying(false);
      setWall((w) => ({ ...w, minutes: Math.min(LAST, w.minutes + 15) }));
    }, STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, canMove, wall.minutes]);

  const pickDay = useCallback((d: number, weekday: number) => {
    touched.current = true;
    setPlaying(false);
    setWall((w) => ({ y: 2026, m: 8, d, weekday, minutes: w.minutes }));
  }, []);

  const play = () => {
    touched.current = true;
    if (playing || !canMove) {
      setPlaying(false);
      return;
    }
    setWall((w) => ({ ...w, minutes: 0 }));
    setPlaying(true);
  };

  return (
    <div className={styles.clock}>
      <div className={styles.maps} ref={mapRef}>
        {children}
      </div>

      <div className={styles.side}>
        {hydrated ? <SpotCheck wall={wall} maps={mapRef} /> : <div className={styles.spotWait} data-spotcheck="" data-wait="" />}
        <div className={styles.controls} data-wait={wait}>
          <fieldset className={styles.days}>
            <legend className="visually-hidden">a day in hackathon week, aug 2026</legend>
            {WEEK.map((w) => (
              <label key={w.d} className={styles.day}>
                <input
                  type="radio"
                  name="sr-day"
                  className="visually-hidden"
                  checked={inWeek && wall.d === w.d}
                  onChange={() => pickDay(w.d, w.weekday)}
                />
                {w.label}
              </label>
            ))}
          </fieldset>
          <div className={styles.time}>
            <b className={styles.now}>{clockLabel(wall.minutes)}</b>
            <div className={styles.track}>
              <input
                type="range"
                min={0}
                max={LAST}
                step={15}
                value={wall.minutes - (wall.minutes % 15)}
                aria-label="time"
                aria-valuetext={clockLabel(wall.minutes)}
                onChange={(e) => {
                  touched.current = true;
                  setPlaying(false);
                  setWall((w) => ({ ...w, minutes: Number(e.target.value) }));
                }}
              />
              <div className={styles.marks}>
                {MARKS.map((m) => (
                  <span key={m.at} style={{ "--at": m.at / LAST } as CSSProperties}>
                    {m.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className={styles.buttons}>
            {/* CSS hides it under reduced motion, and play() checks again. */}
            <button type="button" className={styles.play} onClick={play}>
              {playing ? "stop" : "play the day"}
            </button>
            <button
              type="button"
              onClick={() => {
                touched.current = true;
                setPlaying(false);
                setWall(nycWallClock(new Date()));
              }}
            >
              now in nyc
            </button>
            {/* Always there, so focus never drops to <body> when it's used. */}
            <button
              type="button"
              aria-disabled={isCommitMinute}
              onClick={() => {
                if (isCommitMinute) return;
                touched.current = true;
                setPlaying(false);
                setWall(COMMIT_WALL);
              }}
            >
              back to {clockLabel(COMMIT_WALL.minutes)}
            </button>
          </div>
        </div>

        <p className={styles.sentence}>{sentence}</p>
        <p className="visually-hidden" aria-live="polite">
          {spoken}
        </p>

        <ul className={styles.key}>
          {STATUS_ORDER.map(({ s, label }) => (
            <li key={s} data-s={s}>
              {/* one flex item, so the comma sits right after the label */}
              <span>
                {label}
                {/* only true of the 3d tile, so shown only while it is live (street.module.css) */}
                {s === "restricted_now" ? <span className={styles.standing}>, standing up</span> : null}
              </span>
            </li>
          ))}
        </ul>

        {bar}
      </div>
    </div>
  );
}

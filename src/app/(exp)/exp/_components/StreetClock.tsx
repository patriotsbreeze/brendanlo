"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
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
import styles from "./street.module.css";

/* The one client island on /exp. Pick a day of hackathon week (aug 9 to 15,
 * 2026) and a time, or jump to right now in new york, and every row on both
 * maps recolors from street rules' own rowStatusAt.
 *
 * The maps are server-rendered children. This component never re-renders
 * them; it rewrites data-s on their <use> and <circle> elements, so the 84 KB
 * of geometry never ships as props.
 *
 * "play the day" is the page's one piece of motion: 96 quarter-hours at
 * 150 ms each, about 14 s, and then it stops. It's hidden under
 * prefers-reduced-motion, and stops if that preference turns on mid-play. */

const WEEK = [9, 10, 11, 12, 13, 14, 15].map((d, weekday) => ({
  d,
  weekday,
  label: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][weekday] + ` ${d}`,
}));

const STEP_MS = 150;
const LAST = 1425; // 11:45 pm, the last quarter-hour

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export default function StreetClock({
  rules,
  intro,
  children,
}: {
  rules: Rules;
  intro: ReactNode;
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
  const mapRef = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  const statuses = useMemo(() => statusesAt(rules, wall), [rules, wall]);
  const sentence = countSentence(statuses, wall);
  const isCommitMinute =
    wall.y === COMMIT_WALL.y &&
    wall.m === COMMIT_WALL.m &&
    wall.d === COMMIT_WALL.d &&
    wall.minutes === COMMIT_WALL.minutes;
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
      <div className={styles.intro}>{intro}</div>

      {/* Before the controls in the source, so on a phone the big map sits
          right above the slider and you can watch it change. */}
      <div className={styles.maps} ref={mapRef}>
        {children}
      </div>

      <div className={styles.side}>

        {/* Rendered on the server too, so nothing shifts on hydration;
            hidden by CSS when scripting is off, since they'd do nothing. */}
        <div className={styles.controls}>
          <fieldset className={styles.days}>
            <legend>a day in hackathon week, aug 2026</legend>
            {WEEK.map((w) => (
              <label key={w.d} className={styles.day}>
                <input
                  type="radio"
                  name="sr-day"
                  checked={inWeek && wall.d === w.d}
                  onChange={() => pickDay(w.d, w.weekday)}
                />
                <span>{w.label}</span>
              </label>
            ))}
          </fieldset>
          <label className={styles.time}>
            <span>
              time, <b>{clockLabel(wall.minutes)}</b>
            </span>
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
          </label>
          <div className={styles.buttons}>
            {/* Server-rendered so it doesn't pop in after hydration; CSS hides
                it under reduced motion, and play() checks again. */}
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
              right now in new york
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
              back to 5:01 pm
            </button>
          </div>
        </div>

        <p className={styles.sentence}>
          {sentence}
          {isCommitMinute
            ? " that’s the minute i committed street rules."
            : null}
        </p>
        <p className="visually-hidden" aria-live="polite">
          {spoken}
        </p>

        <ul className={styles.key}>
          {STATUS_ORDER.map(({ s, label }) => (
            <li key={s} data-s={s}>
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

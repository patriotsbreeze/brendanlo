"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { STORY_IDS, type StoryId } from "../../../_worlds/ids";
import { useWorld } from "../../../_worlds/kit/useWorld";
import type { Told, View } from "../_scene";
import Card, { type Score } from "./Card";
import s from "./course.module.css";
import { COAT, THEME } from "./theme";

/* The page and the game are one: the address says where you are, so every
 * control is a link, Back works, and any place can be sent to somebody.
 *
 *   #top                the first screen, with the practice green
 *   #hole-vizweight     on that hole, playing
 *   #vizweight          the project, over its hole
 *   #takes, #take-3     the signs along the road
 *   #clubhouse          the postcards
 *   #smaller, #exitplan the list of them, open
 *
 * With no scene the same ids are the sections of a long page. */

const load = () => import("../_scene").then((m) => m.create);

type Props = {
  data: string;
  stories: { id: StoryId; name: string; line: string; sheet: ReactNode }[];
  opening: ReactNode;
  intro: ReactNode;
  takes: { text: string; body: ReactNode }[];
  smaller: ReactNode;
};

const hashSub = (f: () => void) => {
  addEventListener("hashchange", f);
  return () => removeEventListener("hashchange", f);
};
const useHash = () =>
  useSyncExternalStore(
    hashSub,
    () => decodeURIComponent(location.hash.slice(1)),
    () => "",
  );

type Place = { view: View; /** An item in the open list. */ item?: string };

function read(hash: string, takes: number): Place {
  const id = hash.replace(/^hole-/, "") as StoryId;
  if (STORY_IDS.includes(id)) return { view: { hole: id, open: !hash.startsWith("hole-") } };
  if (hash === "takes") return { view: { stop: "takes", n: 0 } };
  const n = /^take-(\d+)$/.exec(hash);
  if (n) return { view: { stop: "takes", n: Math.min(takes, Math.max(1, Number(n[1]))) - 1 } };
  if (hash === "clubhouse") return { view: { stop: "club", open: false } };
  if (hash && hash !== "top") return { view: { stop: "club", open: true }, item: hash === "smaller" ? undefined : hash };
  return { view: { hole: "home", open: false } };
}

export default function Course({ data, stories, opening, intro, takes, smaller }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const putt = useRef<HTMLButtonElement>(null);
  const { state, world } = useWorld(root, canvas, load);
  const live = state === "live";
  const hash = useHash();
  const { view, item } = read(live ? hash : "", takes.length);
  const [scores, setScores] = useState<Record<string, Score>>({});
  const [played, setPlayed] = useState(false);
  /** Whether the last thing they used was the keyboard: how to putt is told for that. */
  const [keyed, setKeyed] = useState(false);
  const [said, setSaid] = useState("");
  const [sound, setSound] = useState(false);
  const [opened, setOpened] = useState(false);

  // the ball drops and the cup opens on the course; any press cuts it short
  useEffect(() => {
    if (!live || opened) return;
    const done = () => setOpened(true);
    const t = setTimeout(done, 1300);
    addEventListener("pointerdown", done);
    addEventListener("keydown", done);
    return () => {
      clearTimeout(t);
      removeEventListener("pointerdown", done);
      removeEventListener("keydown", done);
    };
  }, [live, opened]);

  const hole = "hole" in view ? view.hole : null;
  const open = "open" in view && view.open;
  const story = stories.find((t) => t.id === hole);
  const at = story ? stories.indexOf(story) : -1;
  // every stop of the walk round, in order
  const stops = ["top", ...stories.map((t) => `hole-${t.id}`), ...takes.map((_, i) => `take-${i + 1}`), "clubhouse"];
  const here = hole ? at + 1 : "n" in view ? stories.length + 1 + view.n : stops.length - 1;
  const next = stops[here + 1];
  const place = hash || "top";
  const key = "n" in view ? "takes" : hole ? (hole === "home" ? "home" : "hole") : "club";

  const to = useCallback((h: string) => {
    if (location.hash !== `#${h}`) location.hash = h;
  }, []);

  // the scene goes where the address says; the page has already made room
  useEffect(() => {
    if (!live) return;
    world.current?.go(read(place, takes.length).view);
  }, [live, place, takes.length, world]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!["Shift", "Control", "Alt", "Meta", "Escape"].includes(e.key)) setKeyed(true);
    };
    const hand = () => setKeyed(false);
    addEventListener("keydown", key, true);
    addEventListener("pointerdown", hand, true);
    return () => {
      removeEventListener("keydown", key, true);
      removeEventListener("pointerdown", hand, true);
    };
  }, []);

  // what happens on the grass
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const el = root.current;
    if (!el || !live) return;
    const hear = (e: Event) => {
      const t = (e as CustomEvent<Told>).detail;
      if (t.type === "stroke") {
        setPlayed(true);
        setSaid("");
        setScores((o) => ({ ...o, [t.hole]: { now: t.strokes, best: o[t.hole]?.best } }));
      } else if (t.type === "sink") {
        setScores((o) => ({ ...o, [t.hole]: { now: t.strokes, best: Math.min(o[t.hole]?.best ?? 99, t.strokes) } }));
        setSaid(t.strokes === 1 ? "Hole in one" : `In the cup, ${t.strokes} strokes`);
        // the ball is in: time to see it, then the project
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          if (t.hole === "home") to(`hole-${STORY_IDS[0]}`);
          else if (location.hash === `#hole-${t.hole}`) to(t.hole);
        }, 1700);
      } else if (t.type === "out") setSaid("Off the green. Back where you were.");
      else if (t.type === "swipe") {
        const n = stops[here + t.by];
        if (n) to(n);
      } else if (t.type === "card") to(t.id);
      else if (t.type === "go") to(t.hole === "home" ? "top" : `hole-${t.hole}`);
    };
    el.addEventListener("golf", hear);
    return () => el.removeEventListener("golf", hear);
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  // focus goes with you: into a sheet, to an item in it, back to the ball
  const was = useRef<string | null>(null);
  useEffect(() => {
    if (!live) return;
    const first = was.current === null;
    const moved = was.current !== place;
    was.current = place;
    if (!moved) return;
    if (first && (!place || place === "top")) return;
    const el = root.current!;
    const sheet = el.querySelector<HTMLElement>("[data-on='true']");
    if (open && sheet) {
      sheet.scrollTop = 0;
      const target = item ? document.getElementById(item) : sheet.querySelector<HTMLElement>("h2");
      if (target && sheet.contains(target)) {
        if (item) sheet.scrollTop = target.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 24;
        target.focus({ preventScroll: true });
      }
    } else if (hole) putt.current?.focus({ preventScroll: true });
    // a sign, or the stand: the next Tab is its own buttons
    else el.querySelector<HTMLElement>("n" in view ? `#take-${view.n + 1}` : "[data-club]")?.focus({ preventScroll: true });
  }, [live, place, open, item, hole, view]);

  // keys, and the wheel for people who scroll
  useEffect(() => {
    if (!live) return;
    const shut = () => to(hole ? `hole-${hole}` : "clubhouse");
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        if (open) shut();
        else if (place !== "top") to("top");
        return;
      }
      if (open || !hole) {
        if (!hole && !open && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
          const n = stops[here + (e.key === "ArrowRight" ? 1 : -1)];
          if (n) to(n);
        }
        return;
      }
      const free = document.activeElement === document.body || document.activeElement === putt.current;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        world.current?.game.turn((e.key === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 0.01 : 0.045));
      } else if (e.key === " " && free) {
        e.preventDefault();
        if (!e.repeat) world.current?.game.hold(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " ") world.current?.game.hold(false);
    };
    let gone = 0;
    let when = 0;
    const wheel = (e: WheelEvent) => {
      if (open || e.ctrlKey || (e.target as Element).closest?.("[data-scrolls]")) return;
      const now = performance.now();
      if (now - when < 900) return;
      gone = Math.sign(gone) === Math.sign(e.deltaY) ? gone + e.deltaY : e.deltaY;
      if (Math.abs(gone) < 60) return;
      const n = stops[here + (gone > 0 ? 1 : -1)];
      gone = 0;
      when = now;
      if (n) to(n);
    };
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("wheel", wheel, { passive: true });
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("wheel", wheel);
    };
  });

  const strokes = hole ? (scores[hole]?.now ?? 0) : 0;
  const theme = (id: string): CSSProperties => ({ "--ground": THEME[id].ground, "--ink": THEME[id].ink, "--pop": THEME[id].pop }) as CSSProperties;

  return (
    <main
      ref={root}
      className={s.root}
      data-world={state}
      data-view={key}
      data-open={open || undefined}
      data-golf={data}
      data-played={played || undefined}
      data-coat={COAT[hole ?? key] ?? "pink"}
      data-keyed={keyed || undefined}
    >
      <canvas ref={canvas} aria-hidden="true" className={s.canvas} />
      <div className={s.first}>
        {!(live && opened) && opening}
        <header id="top" className={s.home} inert={live && key !== "home"}>
          <div className={s.hello}>{intro}</div>
          <div className={s.free} data-free="home" />
          <a href={`#hole-${STORY_IDS[0]}`} className={s.play}>
            Play the course
          </a>
          <a href={`#${STORY_IDS[0]}`} className={s.play} data-flat>
            See the projects
          </a>
        </header>
      </div>

      {live && (
        <>
          <section className={s.hud} inert={key !== "hole" || open} aria-label="This hole">
            <div className={s.name}>
              <p className={s.big}>{story?.name ?? stories[0].name}</p>
              <p className={s.one}>{story?.line ?? stories[0].line}</p>
            </div>
            <div className={s.free} data-free="hole" />
            <div className={s.acts}>
              <a href={`#${story?.id ?? ""}`} className={s.see}>
                See the {story?.id === "proteus" ? "paper" : story?.id === "trading" ? "sites" : "app"}
              </a>
              <a href={`#${next}`}>{at === stories.length - 1 ? "My takes" : "Next hole"}</a>
              <button type="button" onClick={() => world.current?.game.again()} disabled={!strokes}>
                Try again
              </button>
            </div>
            <p className={s.count} aria-hidden="true">
              {strokes ? `${strokes} ${strokes === 1 ? "stroke" : "strokes"}` : ""}
            </p>
          </section>
          <div className={s.free} data-free="open" aria-hidden="true" />
          <button
            ref={putt}
            type="button"
            className={s.putt}
            hidden={!hole || open}
            aria-describedby="putt-how"
            onFocus={() => keyed && world.current?.game.keys(true)}
            onBlur={() => world.current?.game.keys(false)}
          >
            Putt
          </button>
          <p id="putt-how" hidden>
            Left and right arrows aim. Hold space for power, let go to putt.
          </p>
          {!played && (
            <p className={`${s.hint} hint-by-ball`} aria-hidden="true">
              {keyed && !matchMedia("(hover: none)").matches ? "Arrows aim, hold space" : "Drag back, let go"}
            </p>
          )}
          <p role="status" className={s.said}>
            {said}
          </p>
          <button
            type="button"
            className={s.sound}
            aria-pressed={sound}
            onClick={() => {
              world.current?.sound.set(!sound);
              setSound(!sound);
            }}
          >
            Sound {sound ? "on" : "off"}
          </button>
        </>
      )}

      {stories.map((t, i) => {
        const on = hole === t.id && open;
        return (
          <article key={t.id} id={t.id} className={s.sheet} style={theme(t.id)} data-on={on} inert={live && !on} data-scrolls>
            {live && (
              <a href={`#hole-${t.id}`} className={s.shut}>
                Back to the green
              </a>
            )}
            {t.sheet}
            {live && (
              <nav className={s.onward} aria-label="From here">
                <a href={`#hole-${t.id}`}>Play this hole</a>
                {stories[i + 1] ? <a href={`#hole-${stories[i + 1].id}`}>Next hole</a> : <a href="#takes">My takes</a>}
                <a href="#top">All projects</a>
              </nav>
            )}
          </article>
        );
      })}

      <section id="takes" className={s.takes} inert={live && key !== "takes"}>
        <h2>My takes</h2>
        <ol>
          {takes.map((t, i) => (
            <li key={t.text} id={`take-${i + 1}`} tabIndex={live ? -1 : undefined} data-on={"n" in view && view.n === i} inert={live && !("n" in view && view.n === i)}>
              {t.body}
            </li>
          ))}
        </ol>
        {live && (
          <>
            <div className={s.free} data-free="takes" />
            <nav className={s.acts} aria-label="Signs">
              <a href={`#${stops[here - 1] ?? "top"}`}>{"n" in view && view.n === 0 ? "Last hole" : "Sign before"}</a>
              <a href={`#${next ?? "clubhouse"}`} className={s.see}>
                {"n" in view && view.n === takes.length - 1 ? "Smaller things" : "Next sign"}
              </a>
            </nav>
          </>
        )}
      </section>

      {live && (
        <section className={s.club} data-club tabIndex={-1} inert={key !== "club" || open} aria-label="Smaller things">
          <div className={s.name}>
            <p className={s.big}>Smaller things</p>
            <p className={s.one}>Pick a postcard.</p>
          </div>
          <div className={s.free} data-free="club" />
          <div className={s.acts}>
            <a href="#smaller" className={s.see}>
              Read them all
            </a>
            <a href="#top">All projects</a>
          </div>
        </section>
      )}
      <section id="smaller" className={s.sheet} style={theme("club")} data-on={key === "club" && open} inert={live && !(key === "club" && open)} data-scrolls>
        {live && (
          <a href="#clubhouse" className={s.shut}>
            Back to the postcards
          </a>
        )}
        {smaller}
        {live && (
          <nav className={s.onward} aria-label="From here">
            <a href="#clubhouse">The postcards</a>
            <a href="#top">All projects</a>
          </nav>
        )}
      </section>

      <Card names={stories.map(({ id, name }) => ({ id, name }))} scores={scores} here={key === "takes" ? "takes" : key === "club" ? "clubhouse" : hole} live={live} />
    </main>
  );
}

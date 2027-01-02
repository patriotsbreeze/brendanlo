"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { settingsStore } from "../_lib/browser";
import {
  describeKey,
  makeProblem,
  settingsError,
  settingsKey,
  STANDARD,
  STANDARD_KEY,
  type Problem,
  type Settings,
} from "../_lib/problems";
import { answersOf, dayKey, opTotals, type Solved } from "../_lib/runs";
import { Game } from "./Game";
import { useRuns, type Result } from "./RunsProvider";
import { SettingsForm } from "./SettingsForm";
import { whenIdle } from "./whenIdle";

type Round = { settings: Settings; first: Problem; startedAt: number };

const fresh = (on: Settings): Round => ({
  settings: on,
  first: makeProblem(on),
  startedAt: performance.now(),
});

/* The page after a round, with every trick in it, is of no use before one, so its
 * code comes once the page is up and well before a buzzer. Kept here rather than by
 * React.lazy, which can show its fallback for a moment even with the code in. */
let after: typeof import("./Result") | null = null;
let coming: Promise<void> | null = null;

function loadResult(): Promise<void> {
  return (coming ??= import("./Result").then(
    (code) => {
      after = code;
    },
    // Offline, or a tab from before a deploy. The bundler never asks for a file
    // twice, so there is no trying again before the page is loaded anew.
    () => {},
  ));
}

export function Play() {
  const settings = useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.get,
    settingsStore.getServer,
  );
  const { result, finish, clearResult } = useRuns();
  const [round, setRound] = useState<Round | null>(null);

  // What the page after the round needs, had while nobody is playing: its code, then
  // the tricks in order for its "a faster way".
  const playing = round !== null;
  useEffect(() => {
    if (playing) {
      // Started before the idle moment came.
      void loadResult();
      return;
    }
    let live = true;
    let stop = whenIdle(() => {
      void loadResult().then(() => {
        if (live && after) stop = whenIdle(after.rankTricks);
      });
    });
    return () => {
      live = false;
      stop();
    };
  }, [playing]);

  const start = (on: Settings) => setRound(fresh(on));
  // A press from before the page could answer it. Every one of those is run again
  // once it can, and only the first is to start a round.
  const startLate = useCallback(() => {
    const on = settingsStore.get();
    if (!settingsError(on)) setRound((now) => now ?? fresh(on));
  }, []);

  const onFinish = useCallback(
    (solved: Solved[], played: Settings) => {
      const at = Date.now();
      finish({
        run: {
          id: crypto.randomUUID(),
          at,
          day: dayKey(at),
          offset: new Date(at).getTimezoneOffset(),
          score: solved.length,
          seconds: played.seconds,
          settings: settingsKey(played),
          ops: opTotals(solved),
          answers: answersOf(solved),
          excluded: false,
        },
        solved,
      });
      setRound(null);
    },
    [finish],
  );

  // A round in progress is lost if the tab closes, so ask first.
  useEffect(() => {
    if (!round) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [round]);

  if (round) {
    return (
      <Game
        key={round.startedAt}
        settings={round.settings}
        first={round.first}
        startedAt={round.startedAt}
        onFinish={onFinish}
        onQuit={() => setRound(null)}
      />
    );
  }

  if (result) {
    return <AfterRound result={result} onAgain={() => start(settings)} onSettings={clearResult} />;
  }

  return <Setup settings={settings} onStart={() => start(settings)} onLateStart={startLate} />;
}

type AfterProps = { result: Result; onAgain: () => void; onSettings: () => void };

/** The page after a round, or if its code never came, the least of it. The run is
 * saved by now either way. */
function AfterRound(props: AfterProps) {
  const [Page, setPage] = useState(() => after?.Result);

  useEffect(() => {
    if (Page) return;
    let live = true;
    void loadResult().then(() => {
      if (live) setPage(() => after?.Result);
    });
    return () => {
      live = false;
    };
  }, [Page]);

  if (Page) return <Page {...props} />;
  const { run } = props.result;
  return (
    <section className="result" aria-label="result">
      <p className="score">
        <b>{run.score}</b> solved in {run.seconds} seconds
        {run.settings !== STANDARD_KEY && <span className="note"> ({describeKey(run.settings)})</span>}
      </p>
      {run.score > 0 && (
        <p className="lede">{(run.seconds / run.score).toFixed(1)} s a problem.</p>
      )}
      <div className="startRow">
        <button type="button" className="button" onClick={props.onAgain}>
          go again
        </button>
        <button type="button" className="link" onClick={props.onSettings}>
          settings
        </button>
      </div>
    </section>
  );
}

function Setup({
  settings,
  onStart,
  onLateStart,
}: {
  settings: Settings;
  onStart: () => void;
  onLateStart: () => void;
}) {
  const error = settingsError(settings);
  const standard = !error && settingsKey(settings) === STANDARD_KEY;
  return (
    // Two ways in. onSubmit is the usual one: it starts the round inside the press,
    // so a phone opens its keyboard. But a press from before the page has hydrated
    // never reaches it, and the browser would send the form and load the page again.
    // React holds that press for the action, and runs it as soon as it can.
    <form
      className="setup"
      action={onLateStart}
      onSubmit={(e) => {
        // Also tells React to leave the action out.
        e.preventDefault();
        if (!error) onStart();
      }}
    >
      <h1>answer as many as you can before the time runs out.</h1>
      <p className="lede">
        type the answer. it moves on by itself the moment you&rsquo;re right, no enter. esc quits.
      </p>
      <SettingsForm settings={settings} onChange={settingsStore.set} />
      <div className="startRow">
        <button type="submit" className="button" disabled={Boolean(error)} autoFocus>
          start
        </button>
        {error ? (
          <p role="alert" className="note">
            {error}
          </p>
        ) : standard ? (
          <p className="note">standard settings</p>
        ) : (
          <p className="note">
            {describeKey(settingsKey(settings))}, graphed on its own.{" "}
            <button type="button" className="link" onClick={() => settingsStore.set(STANDARD)}>
              back to standard
            </button>
          </p>
        )}
      </div>
    </form>
  );
}

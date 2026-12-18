"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Game } from "../../../(zetamath)/zetamath/_components/Game";
import { Tape } from "../../../(zetamath)/zetamath/_components/Tape";
import { makeProblem, STANDARD, type Problem, type Settings } from "../../../(zetamath)/zetamath/_lib/problems";
import type { Solved } from "../../../(zetamath)/zetamath/_lib/runs";
import zetaMid from "../_img/zeta-mid.webp";
import { useLock } from "./Index";
import z from "./zeta.module.css";

/* A real 30-second zetamath round, in place: the app's own <Game>, on its
 * standard settings cut to 30 s. Nothing is saved and nothing from accounts
 * or runs is imported but the Solved type. Without JS the panel is a still
 * of a round mid-run and the start link goes to /zetamath. The deck
 * (Deck.tsx) mounts it with `auto`, so "play a round" starts one at once,
 * and `onQuit`, so esc goes back to the deck. */

const SETTINGS: Settings = { ...STANDARD, seconds: 30 };
const noop = () => () => {};

type Run = { first: Problem; startedAt: number };

const fresh = (): Run => ({ first: makeProblem(SETTINGS), startedAt: performance.now() });

export default function ZetaRound({ auto = false, onQuit: quit }: { auto?: boolean; onQuit?: () => void }) {
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  // only ever mounted by a click when `auto`, so never on the server
  const [run, setRun] = useState<Run | null>(() => (auto ? fresh() : null));
  const [done, setDone] = useState<Solved[] | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const again = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const focusStart = useRef(false);
  useLock(run !== null);

  const begin = () => {
    setDone(null);
    setRun(fresh());
  };
  const onFinish = useCallback((solved: Solved[]) => {
    setRun(null);
    setDone(solved);
  }, []);
  const onQuit = useCallback(() => {
    if (quit) return quit();
    focusStart.current = true;
    setRun(null);
    setDone(null);
  }, [quit]);

  useEffect(() => {
    if (done) again.current?.focus();
  }, [done]);
  useEffect(() => {
    if (!run && !done && focusStart.current) {
      focusStart.current = false;
      start.current?.focus();
    }
  }, [run, done]);

  const total = SETTINGS.seconds * 1000;
  const slow = done && done.length > 5 ? new Set([...done].sort((a, b) => b.ms - a.ms).slice(0, 5)) : undefined;

  return (
    // zetamath's real UI in its own font stack (zeta.module.css)
    <div
      ref={panel}
      className={z.panel}
      onFocus={(e) => {
        // On a phone the keyboard covers half the screen; keep the problem up.
        if (e.target.matches("input.answer") && !window.matchMedia("(min-width: 960px)").matches) {
          panel.current?.scrollIntoView({ block: "start" });
        }
      }}
    >
      {run ? (
        <Game settings={SETTINGS} first={run.first} startedAt={run.startedAt} onFinish={onFinish} onQuit={onQuit} />
      ) : (
        <div className="game">
          <div className="status">
            <span>
              <b>{SETTINGS.seconds}</b> seconds
            </span>
            <span>
              <b>{done ? done.length : 0}</b> solved
            </span>
          </div>
          {done ? (
            <div className={z.done}>
              <p aria-live="polite" className={z.score}>
                {done.length} solved in {SETTINGS.seconds} seconds.
              </p>
              <Tape solved={done} total={total} elapsed={total} slow={slow} />
              <button ref={again} type="button" className={z.start} onClick={begin}>
                go again
              </button>
            </div>
          ) : hydrated ? (
            <div className={z.idle}>
              <button ref={start} type="button" className={z.start} onClick={begin}>
                start a {SETTINGS.seconds}-second round
              </button>
            </div>
          ) : (
            <div className={z.still}>
              <Image src={zetaMid} alt="a zetamath round mid-run: 376 ÷ 4 =" sizes="(min-width: 960px) 720px, 100vw" />
              <a href="/zetamath" className={z.start}>
                start a {SETTINGS.seconds}-second round
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Clip as ClipData } from "../_data/index";
import { useClip, type ClipHandle } from "./Index";
import s from "./index.module.css";

/* A recording that plays once when its stage is shown, then holds its last
 * frame. Nothing loads before that, poster included: preload="none", and the
 * index sets the poster (show()) when it shows the stage. Without JS the
 * <noscript> copy, with native controls and its poster, stands in. With JS
 * one chip, pause / play / again, takes the controls' place. A manual pause
 * sticks: the index never starts it again by itself. Under reduced motion
 * nothing autoplays. */

const noop = () => () => {};
const REDUCE = "(prefers-reduced-motion: reduce)";

type State = "idle" | "playing" | "paused" | "ended";

export default function Clip({ stage, clip, extra }: { stage: string; clip: ClipData; extra?: ReactNode }) {
  const video = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [state, setState] = useState<State>("idle");
  const [shown, setShown] = useState(false);
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const poster = `${clip.src}.poster.webp`;

  const [handle] = useState<ClipHandle>(() => ({
    get el() {
      return video.current;
    },
    show() {
      setShown(true);
    },
    autoplay() {
      const v = video.current;
      if (!v || userPaused.current || v.ended || window.matchMedia(REDUCE).matches) return;
      v.play().catch(() => {});
    },
    pause() {
      video.current?.pause();
    },
  }));
  useClip(stage, handle);

  // React doesn't reliably put `muted` on server-rendered video.
  useEffect(() => {
    if (video.current) video.current.muted = true;
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (state === "playing") {
      userPaused.current = true;
      v.pause();
    } else {
      userPaused.current = false;
      if (v.ended) v.currentTime = 0;
      v.play().catch(() => {});
    }
  };

  const sources = (
    <>
      {clip.webm ? <source src={`${clip.src}.webm`} type="video/webm" /> : null}
      <source src={`${clip.src}.mp4`} type="video/mp4" />
    </>
  );

  return (
    <div className={s.clip}>
      <noscript>
        <video muted playsInline controls preload="none" poster={poster} width={clip.w} height={clip.h} aria-label={clip.label}>
          {sources}
        </video>
      </noscript>
      <video
        ref={video}
        className={s.js}
        muted
        playsInline
        preload="none"
        poster={shown ? poster : undefined}
        width={clip.w}
        height={clip.h}
        aria-label={clip.label}
        onPlay={() => setState("playing")}
        onPause={(e) => {
          if (!e.currentTarget.ended) setState("paused");
        }}
        onEnded={() => setState("ended")}
      >
        {sources}
      </video>
      <div className={s.chips}>
        {hydrated ? (
          <button type="button" className={s.chip} onClick={toggle}>
            {state === "playing" ? "pause" : state === "ended" ? "again" : "play"}
          </button>
        ) : null}
        {extra}
      </div>
    </div>
  );
}

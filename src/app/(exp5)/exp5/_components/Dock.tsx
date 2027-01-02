"use client";

import { useState } from "react";
import { useNews, useRun } from "./Run";
import s from "./run.module.css";

/* Always in reach: one more marble, the whole run by itself, the sound. */

export default function Dock() {
  const { world, state } = useRun();
  const { rolling } = useNews();
  const [loud, setLoud] = useState(false);
  return (
    <div className={s.dock} inert={state !== "live"}>
      <button type="button" className={s.block} onClick={() => world.current?.drop()}>
        Drop a marble
      </button>
      <button type="button" className={`${s.plain} ${s.roller}`} aria-pressed={rolling} onClick={() => world.current?.roll(!rolling)}>
        {rolling ? "Stop" : "Let it roll"}
      </button>
      <button
        type="button"
        className={s.plain}
        aria-pressed={loud}
        onClick={() => {
          setLoud(!loud);
          world.current?.sound(!loud);
        }}
      >
        {loud ? "Sound off" : "Sound on"}
      </button>
    </div>
  );
}

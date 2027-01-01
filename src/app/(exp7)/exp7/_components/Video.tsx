"use client";

import { useState } from "react";
import s from "./page.module.css";

/** Nothing comes from YouTube until it is asked for. */
export default function Video({ embed, title }: { href: string; embed: string; title: string }) {
  const [on, setOn] = useState(false);
  return on ? (
    <iframe className={s.video} src={embed} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
  ) : (
    <button type="button" className={s.watch} onClick={() => setOn(true)}>
      Watch it here
    </button>
  );
}

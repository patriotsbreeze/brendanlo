"use client";

import { useState } from "react";
import s from "../page.module.css";

/** A demo video. Nothing is asked of YouTube until it is wanted. */
export default function Film({ href, embed, title }: { href: string; embed: string; title: string }) {
  const [play, setPlay] = useState(false);
  return (
    <div className={s.film}>
      {play ? (
        <iframe src={embed} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <a
          href={href}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
            e.preventDefault();
            setPlay(true);
          }}
        >
          <svg viewBox="0 0 60 60" aria-hidden="true">
            <path d="M14 7.5 52 30 14 52.5Z" />
          </svg>
          Play the demo video
        </a>
      )}
    </div>
  );
}

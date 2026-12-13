"use client";

import { useEffect, useState } from "react";
import { Wordmark } from "./Logo";

/**
 * Launch screen of the installed app (home screen). It is part of the first
 * HTML, so it covers the time until JavaScript has loaded and the page shows.
 * In a normal browser tab it stays off (see CSS: display-mode: standalone).
 * If JavaScript fails, CSS still fades it out after a few seconds.
 */
export function LaunchScreen() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    // A moment of slack so the page below is already painted
    const t = window.setTimeout(() => setDone(true), 350);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className={`launch${done ? " is-done" : ""}`} aria-hidden>
      <Wordmark className="text-3xl" markClassName="launch-mark" />
    </div>
  );
}

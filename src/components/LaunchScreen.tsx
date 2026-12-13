"use client";

import { useEffect, useState } from "react";
import { Wordmark } from "./Logo";

/**
 * Startbildschirm der installierten App (Homescreen). Er steht schon im
 * ersten HTML, deckt also die Zeit ab, bis JavaScript geladen ist und die
 * Seite sichtbar wird. Im normalen Browser-Tab bleibt er aus (siehe CSS:
 * display-mode: standalone). Fällt JavaScript aus, blendet CSS ihn nach
 * ein paar Sekunden trotzdem aus.
 */
export function LaunchScreen() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    // Ein Frame Luft, damit die Seite darunter schon gezeichnet ist
    const t = window.setTimeout(() => setDone(true), 350);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className={`launch${done ? " is-done" : ""}`} aria-hidden>
      <Wordmark className="text-3xl" markClassName="launch-mark" />
    </div>
  );
}

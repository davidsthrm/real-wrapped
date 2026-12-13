"use client";

import { useEffect, useState } from "react";
import { FastAverageColor } from "fast-average-color";

export function useDominantColor(imageUrl?: string | null) {
  const [color, setColor] = useState<string>("29,185,84");

  useEffect(() => {
    if (!imageUrl) {
      setColor("29,185,84");
      return;
    }

    const fac = new FastAverageColor();

    fac
      .getColorAsync(imageUrl, {
        algorithm: "dominant",
        ignoredColor: [[0, 0, 0, 255, 40]],
      })
      .then((c) => setColor(`${c.value[0]},${c.value[1]},${c.value[2]}`))
      .catch(() => setColor("29,185,84"));

    return () => fac.destroy();
  }, [imageUrl]);

  return color;
}

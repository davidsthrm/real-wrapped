import { ImageResponse } from "next/og";
import { LOGO_BARS, barShare } from "@/components/Logo";

// Homescreen-Icon für iPhone, iPad und Mac. iOS rundet die Ecken selbst ab,
// deshalb ist die Fläche randlos und deckend.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0b0c0b",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: 5,
          paddingBottom: 44,
        }}
      >
        {LOGO_BARS.map((value, i) => (
          <div
            key={i}
            style={{
              width: 9,
              height: Math.round(barShare(value) * 92),
              borderRadius: 4,
              background: "#7B61FF",
            }}
          />
        ))}
      </div>
    ),
    size,
  );
}

export const dynamic = "force-static";

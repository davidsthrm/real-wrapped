"""README visuals in light and dark: the hero and the hand-drawn sketch of how the data flows.

The hero's bars are the sample history's listening hours by hour of day, from
`npx tsx docs/assets/sample-stats.ts`, so run it from a checkout with `npm install` done.
Text is drawn as outlines from Geist (fonts/, SIL OFL 1.1), so the SVGs need no font at
view time. Needs fontTools (pip install fonttools).

    python3 docs/assets/make_assets.py
"""
import json
import math
import random
import subprocess
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FONT = TTFont(HERE / "fonts/Geist-Regular.ttf")
CMAP, GLYPHS, HMTX = FONT.getBestCmap(), FONT.getGlyphSet(), FONT["hmtx"]
UPM = FONT["head"].unitsPerEm

ACCENT = "#7B61FF"
THEMES = {
    "light": {"paper": "#FAFAF7", "ink": "#1A1A1A", "quiet": "#8A8A85", "faint": "#E6E6E0"},
    "dark": {"paper": "#111111", "ink": "#EDEDED", "quiet": "#6E6E6A", "faint": "#262626"},
}


# ---------------------------------------------------------------- text as outlines
def text_width(s: str, size: float) -> float:
    return sum(HMTX[CMAP[ord(c)]][0] for c in s) * size / UPM


def text(s: str, x: float, y: float, size: float, fill: str, anchor: str = "start") -> str:
    """Path for s with its baseline at y; anchor start / middle / end."""
    x -= {"start": 0, "middle": text_width(s, size) / 2, "end": text_width(s, size)}[anchor]
    advance = 0
    parts = []
    for c in s:
        name = CMAP[ord(c)]
        pen = SVGPathPen(GLYPHS)
        GLYPHS[name].draw(pen)
        if pen.getCommands():
            parts.append(f'<path transform="translate({advance:.0f} 0)" d="{pen.getCommands()}"/>')
        advance += HMTX[name][0]
    k = size / UPM
    return (f'<g fill="{fill}" transform="translate({x:.1f} {y:.1f}) scale({k:.5f} {-k:.5f})">'
            + "".join(parts) + "</g>")


def svg(w: int, h: int, body: list[str], paper: str, title: str) -> str:
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f"<title>{title}</title>"
            f"<!-- text: Geist outlines, (c) The Geist Project Authors, SIL Open Font License 1.1 -->"
            f'<rect width="{w}" height="{h}" fill="{paper}"/>' + "".join(body) + "</svg>\n")


# ---------------------------------------------------------------- data
def sample_stats() -> dict:
    out = subprocess.run(["npx", "tsx", "docs/assets/sample-stats.ts"], cwd=ROOT, capture_output=True,
                         text=True, check=True).stdout
    return json.loads(out)


# ---------------------------------------------------------------- hand-drawn strokes
class Sketch:
    """Rough, Excalidraw-like strokes: every line drawn twice with small random offsets and a slight bow."""

    def __init__(self, seed: int):
        self.rng = random.Random(seed)

    def _j(self, r: float) -> float:
        return self.rng.uniform(-r, r)

    def line(self, x1, y1, x2, y2, stroke, width=2.2, rough=2.0, dash="") -> str:
        out = []
        length = math.hypot(x2 - x1, y2 - y1) or 1
        nx, ny = -(y2 - y1) / length, (x2 - x1) / length
        extra = f' stroke-dasharray="{dash}"' if dash else ""
        for _ in range(2):
            a = (x1 + self._j(rough), y1 + self._j(rough))
            b = (x2 + self._j(rough), y2 + self._j(rough))
            bow = self._j(min(6, length * 0.012))
            c = ((a[0] + b[0]) / 2 + nx * bow + self._j(1), (a[1] + b[1]) / 2 + ny * bow + self._j(1))
            out.append(f'<path d="M{a[0]:.1f} {a[1]:.1f} Q{c[0]:.1f} {c[1]:.1f} {b[0]:.1f} {b[1]:.1f}" '
                       f'fill="none" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round"{extra}/>')
        return "".join(out)

    def box(self, x, y, w, h, stroke, dash="") -> str:
        o = 4  # corners overshoot a little, as drawn by hand
        return "".join([
            self.line(x - o, y, x + w + o, y, stroke, dash=dash),
            self.line(x + w, y - o, x + w, y + h + o, stroke, dash=dash),
            self.line(x + w + o, y + h, x - o, y + h, stroke, dash=dash),
            self.line(x, y + h + o, x, y - o, stroke, dash=dash),
        ])

    def arrow(self, x1, y1, x2, y2, stroke) -> str:
        ang = math.atan2(y2 - y1, x2 - x1)
        head = "".join(self.line(x2, y2, x2 - 18 * math.cos(ang + s), y2 - 18 * math.sin(ang + s), stroke, rough=1)
                       for s in (0.45, -0.45))
        return self.line(x1, y1, x2, y2, stroke) + head


# ---------------------------------------------------------------- hero
def hero(t: dict, stats: dict) -> str:
    W, H, L, R = 1280, 640, 96, 1184
    body = [
        text("real wrapped", L, 104, 24, t["quiet"]),
        text("what does your music", L, 196, 62, t["ink"]),
        text("actually sound like?", L, 272, 62, t["ink"]),
        text("all about listening, embeddings and design.", L, 330, 28, t["quiet"]),
    ]
    # listening by hour of day, drawn like a level meter
    hours = stats["hoursByHour"]
    top, bottom = 400, 540
    gap = 8
    bar = (R - L - gap * 23) / 24
    peak = max(hours)
    for i, v in enumerate(hours):
        h = max(6, (bottom - top) * v / peak)
        x = L + i * (bar + gap)
        body.append(f'<rect x="{x:.1f}" y="{bottom - h:.1f}" width="{bar:.1f}" height="{h:.1f}" rx="5" '
                    f'fill="{ACCENT}"/>')
    for hr in (0, 6, 12, 18):
        x = L + hr * (bar + gap) + bar / 2
        body.append(text(f"{hr}:00", x, 570, 18, t["quiet"], "middle"))
    body.append(text(f"sample history: {stats['streams']:,} streams by hour of day, read in the browser",
                     L, 612, 20, t["quiet"]))
    return svg(W, H, body, t["paper"], "what does your music actually sound like?")


# ---------------------------------------------------------------- hand-drawn: how the data flows
def flow(t: dict) -> str:
    W, H = 1280, 420
    s = Sketch(seed=7)
    ink, quiet = t["ink"], t["quiet"]
    body = []

    # the export, outside the browser
    body.append(s.box(40, 170, 200, 110, ink))
    body.append(text("your export", 140, 215, 24, ink, "middle"))
    body.append(text("my_spotify_data.zip", 140, 250, 17, quiet, "middle"))
    body.append(text("from Spotify, on request", 140, 320, 17, quiet, "middle"))

    # the browser
    body.append(s.box(300, 60, 940, 310, quiet, dash="10 9"))
    body.append(text("your browser", 330, 104, 22, quiet))
    body.append(s.arrow(250, 225, 330, 225, ink))

    body.append(s.box(340, 170, 240, 110, ink))
    body.append(text("read", 460, 212, 24, ink, "middle"))
    body.append(text("8 fields kept", 460, 244, 17, quiet, "middle"))
    body.append(text("IP address dropped", 460, 266, 17, quiet, "middle"))
    body.append(text("kept in IndexedDB", 460, 320, 17, quiet, "middle"))

    body.append(s.arrow(590, 225, 660, 225, ink))
    body.append(s.box(670, 170, 240, 110, ink))
    body.append(text("DuckDB-WASM", 790, 212, 24, ink, "middle"))
    body.append(text("the same SQL that", 790, 244, 17, quiet, "middle"))
    body.append(text("once ran on a server", 790, 266, 17, quiet, "middle"))

    body.append(s.arrow(920, 225, 990, 225, ink))
    body.append(s.box(1000, 170, 210, 110, ACCENT))
    body.append(text("dashboard", 1105, 212, 24, ACCENT, "middle"))
    body.append(text("and a year review", 1105, 244, 17, quiet, "middle"))
    body.append(text("for every year", 1105, 266, 17, quiet, "middle"))

    body.append(text("nothing is uploaded", 1210, 345, 20, ACCENT, "end"))
    return svg(W, H, body, t["paper"], "how real wrapped reads your history")


def main():
    stats = sample_stats()
    for name, t in THEMES.items():
        (HERE / f"hero-{name}.svg").write_text(hero(t, stats))
        (HERE / f"how-{name}.svg").write_text(flow(t))
    print("wrote hero and how, light and dark", stats["streams"], "streams")


if __name__ == "__main__":
    main()

"""README visuals in light and dark: the hero and two hand-drawn sketches, how the data
flows and the lab that comes next.

The hero's bars are the sample history's listening hours per month of one year, from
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
        text("what did you really listen", L, 196, 62, t["ink"]),
        text("to all year?", L, 272, 62, t["ink"]),
        text("all about your own numbers, the whole year and latent space.", L, 330, 28, t["quiet"]),
    ]
    # one calendar year of the sample history, hours per month
    months = stats["hoursByMonth"]
    gap = 16
    bar = (R - L - gap * 11) / 12
    x_of = lambda m: L + m * (bar + gap)

    # real wrapped counts January 1 to December 31
    body.append(text("real wrapped, January 1 to December 31", L, 376, 18, ACCENT))
    body.append(f'<path d="M{L} 396 V388 H{R} V396" fill="none" stroke="{ACCENT}" stroke-width="2.5" '
                f'stroke-linecap="round" stroke-linejoin="round"/>')
    # Wrapped comes out in early December; where its window ends is drawn as fading out
    oct_end = x_of(9) + bar
    body.append(text("Wrapped, out in early December", L, 414, 18, t["quiet"]))
    body.append(f'<path d="M{L} 432 V424 H{x_of(9):.1f}" fill="none" stroke="{t["quiet"]}" stroke-width="2.5" '
                f'stroke-linecap="round" stroke-linejoin="round"/>')
    body.append(f'<path d="M{x_of(9):.1f} 424 H{x_of(10) + bar / 2:.1f}" fill="none" stroke="{t["quiet"]}" '
                f'stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 9"/>')

    top, bottom = 446, 548
    peak = max(months)
    for m, v in enumerate(months):
        h = max(6, (bottom - top) * v / peak)
        body.append(f'<rect x="{x_of(m):.1f}" y="{bottom - h:.1f}" width="{bar:.1f}" height="{h:.1f}" rx="5" '
                    f'fill="{ACCENT}"/>')
        body.append(text("JFMAMJJASOND"[m], x_of(m) + bar / 2, 574, 18, t["quiet"], "middle"))
    body.append(text(f"sample history, {stats['year']}: hours of listening per month, read in the browser",
                     L, 612, 20, t["quiet"]))
    return svg(W, H, body, t["paper"], "what did you really listen to all year?")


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
    body.append(text("and a review of", 1105, 244, 17, quiet, "middle"))
    body.append(text("every calendar year", 1105, 266, 17, quiet, "middle"))

    body.append(text("your data never leaves the browser", 1210, 345, 20, ACCENT, "end"))
    return svg(W, H, body, t["paper"], "how real wrapped reads your history")


# ---------------------------------------------------------------- hand-drawn: the lab, next
def lab(t: dict) -> str:
    W, H = 1280, 520
    s = Sketch(seed=11)
    rng = random.Random(5)
    ink, quiet, faint = t["ink"], t["quiet"], t["faint"]
    body = [text("next: the lab", 40, 64, 26, ink),
            text("not built yet, this is the plan", 40, 96, 18, quiet)]

    # the open catalog
    body.append(s.box(40, 190, 250, 140, ink))
    body.append(text("AcousticBrainz", 165, 236, 24, ink, "middle"))
    body.append(text("open catalog (CC0)", 165, 268, 17, quiet, "middle"))
    body.append(text("tempo, key, timbre, mood", 165, 296, 17, quiet, "middle"))
    body.append(s.arrow(300, 260, 380, 260, ink))

    # one vector per song
    body.append(s.box(390, 190, 200, 140, ink))
    body.append(text("one vector", 490, 236, 24, ink, "middle"))
    body.append(text("per song, from", 490, 268, 17, quiet, "middle"))
    body.append(text("how it sounds", 490, 290, 17, quiet, "middle"))
    body.append(s.arrow(600, 260, 680, 260, ink))

    # the latent space, drawn as a map
    body.append(s.box(690, 40, 550, 440, ACCENT, dash="10 9"))
    clusters = [(800, 150, "calm"), (1110, 140, "danceable"), (830, 380, "acoustic"), (1100, 390, "loud, fast")]
    mine = []
    for cx, cy, label in clusters:
        for _ in range(26):
            x, y = cx + rng.gauss(0, 32), cy + rng.gauss(0, 22)
            if not (705 < x < 1225 and 55 < y < 465):
                continue
            yours = rng.random() < 0.35
            r = 5 if yours else 4
            body.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{ink if yours else faint}"'
                        + ("" if yours else f' stroke="{quiet}" stroke-width="1"') + "/>")
            if yours:
                mine.append((x, y))
        body.append(text(label, cx, cy - 74, 17, quiet, "middle"))
    # one song in the danceable cluster and its nearest neighbours
    sx, sy = 1110, 140
    near = sorted(mine, key=lambda p: math.hypot(p[0] - sx, p[1] - sy))[:4]
    for x, y in near:
        body.append(s.line(sx, sy, x, y, ACCENT, width=1.6, rough=0.5))
    body.append(f'<circle cx="{sx}" cy="{sy}" r="9" fill="{ACCENT}"/>')
    body.append(s.line(1090, 170, 1010, 236, ACCENT, width=1.6, rough=1))
    body.append(text("a song you play a lot,", 1000, 258, 17, ACCENT, "end"))
    body.append(text("its neighbours sound alike", 1000, 280, 17, ACCENT, "end"))

    # legend
    body.append(f'<circle cx="52" cy="420" r="5" fill="{ink}"/>')
    body.append(text("songs in your history", 66, 426, 17, quiet))
    body.append(f'<circle cx="52" cy="450" r="4" fill="{faint}" stroke="{quiet}" stroke-width="1"/>')
    body.append(text("songs you have not heard", 66, 456, 17, quiet))
    return svg(W, H, body, t["paper"], "next: the lab, songs as points in a latent space")


def main():
    stats = sample_stats()
    for name, t in THEMES.items():
        (HERE / f"hero-{name}.svg").write_text(hero(t, stats))
        (HERE / f"how-{name}.svg").write_text(flow(t))
        (HERE / f"lab-{name}.svg").write_text(lab(t))
    print("wrote hero, how and lab, light and dark", stats["streams"], "streams")


if __name__ == "__main__":
    main()

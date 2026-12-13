"""Encodes screencast frames into a looping GIF: python3 gif.py <frames-dir> <out.gif> (needs Pillow)."""
import json
import sys
from pathlib import Path

from PIL import Image

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
frames, durations = [], []
for name, ms in json.loads((src / "frames.json").read_text()):
    if durations and durations[-1] < 83:  # at most 12 frames a second: merge into the frame before
        durations[-1] += ms
        continue
    im = Image.open(src / name).convert("RGB")
    im = im.resize((800, round(im.height * 800 / im.width)), Image.LANCZOS)
    frames.append(im.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
    durations.append(max(40, ms))
frames[0].save(dst, save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True, disposal=1)
print(f"{dst.name}: {len(frames)} frames, {sum(durations) / 1000:.1f} s, {dst.stat().st_size / 1e6:.2f} MB")

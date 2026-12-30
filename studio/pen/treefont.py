"""Grow the letters of the tree font: each a gap in the shape of a letter with bare trees round it, in several takes.

Usage, from studio/ (needs numpy, scipy, pillow and DejaVu Sans Bold; about a minute a take):
  python3 pen/treefont.py FONT.ttf WORK_DIR ../app/stitch/treeletters.json [--takes 6] [--tries 9] [--only "S&"]

art/negative-space/compose.py grows the trees, trees.py sews them, both with the settings of the approved keychain. Of
`tries` pictures the `takes` whose letter reads best are kept. Pictures already in WORK_DIR are not grown again. Stored
as letters.py stores the pen's: letter -> [plain takes, takes with crowns and roots], h for satin and f for triple
stitch, units x100, letter height 500."""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFont
from scipy import ndimage as ndi

import trees

ART = Path(__file__).parents[2] / "art/negative-space"
sys.path.insert(0, str(ART))
import compose  # noqa: E402

TEXT, WIDE, HIGH, MM, MARGIN, TRACK, UP, BRIDGE = "STITCH & ASH", 660, 220, 120, 0.24, 0.2, 6, 0.05
GROW = 1.2  # the approved art was drawn on 120 mm and sewn this much larger
SETTINGS = ("--penalty 9 --counter 3 --boost 5 --repeat 0.8 --grey 1 --stumps 1 --trees 3 --tries 30 --coarse 14 --smallest 0.13 "
            "--clutter 0.08 --line 0.15 --gap 0.15 --twig 0.18 --slim 0.1 --density 0.5 --target 0.9 --layers 40").split()


def width_of(text, font):
    stretch = {" ": 0.45, "&": 1.25}
    return sum(font.getlength(c) * stretch.get(c, 1) for c in text) + TRACK * 200 * (len(text) - 1)


def grow(letter, seed, font_path, work):
    """One picture of one letter, as wide as the letter is in the approved word. Returns its file and how well it reads."""
    font = ImageFont.truetype(font_path, 200)
    scale = (WIDE * 0.88 - round(9 * WIDE / MM)) / width_of(TEXT, font)
    text = f" {letter} "
    w = round(scale * width_of(text, font) / 0.88)
    out = work / f"{'and' if letter == '&' else letter}-{seed}.png"
    log = out.with_suffix(".txt")
    if not log.exists():
        run = subprocess.run([sys.executable, str(ART / "compose.py"), str(ART / "sprites"), font_path, str(out), "--text", text,
                              "--size", f"{w}x{HIGH}", "--mm", f"{w / WIDE * MM:.4f}", "--up", str(UP), "--margin", str(MARGIN),
                              "--track", str(TRACK), "--bridge", str(BRIDGE), "--seed", str(seed), *SETTINGS], capture_output=True, text=True)
        if run.returncode:
            sys.exit(run.stderr)
        log.write_text(run.stdout)
    glyph = compose.bridge(compose.letters(text, font_path, w, HIGH, MARGIN, TRACK), round(HIGH * BRIDGE))[0]
    return out, np.kron(glyph, np.ones((UP, UP), bool)), float(re.search(r"=([\d.]+)", log.read_text().splitlines()[-2])[1])


def sew(picture, glyph):
    """Trace and sew one picture. Strokes in hundredths of a unit, the letter standing on 0 and 500 high, its middle at x 0."""
    im = Image.open(picture)
    px = im.info["dpi"][0] / 25.4 / GROW
    ink = np.asarray(im.convert("L")) < 180
    thick = ndi.distance_transform_edt(ink)
    ribbons = [r for r in (trees.ribbon(line, thick, px * GROW) for line in trees.lines(ink, thick)) if r is not None]
    mid = np.array(ink.shape[::-1]) / 2
    size = (ink.shape[1] / px, ink.shape[0] / px)
    away = (ndi.distance_transform_edt(~glyph) - ndi.distance_transform_edt(glyph)) / px
    satin, triple = trees.sewn([(r - np.tile(mid, 2)) / px for r in ribbons], size, True, trees.outside(away, mid, px, size))
    ys, xs = np.where(glyph)
    foot, middle, unit = (ys.max() + 1 - mid[1]) / px, ((xs.min() + xs.max()) / 2 - mid[0]) / px, (np.ptp(ys) + 1) / px / 5
    pack = lambda r: np.round((np.tile([-middle, -foot], 2) + trees.thin(r, 0.03)) / unit * [100, -100, 100, -100]).astype(int).ravel().tolist()
    return {"h": [pack(r) for r in satin], "f": [pack(r) for r in triple]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("font"), ap.add_argument("work", type=Path), ap.add_argument("out", type=Path)
    ap.add_argument("--takes", type=int, default=6), ap.add_argument("--tries", type=int, default=9), ap.add_argument("--only", default="STICH&A")
    o = ap.parse_args()
    o.work.mkdir(exist_ok=True)
    font = {}
    for letter in o.only:
        grown = sorted((grow(letter, seed, o.font, o.work) for seed in range(1, o.tries + 1)), key=lambda g: -g[2])[:o.takes]
        print(letter, " ".join(f"{g[2]:.2f}" for g in grown), flush=True)
        font[letter.lower()] = [sew(picture, glyph) for picture, glyph, _ in grown]
    o.out.write_text(json.dumps(font, separators=(",", ":")))


if __name__ == "__main__":
    main()

"""Layer tree sprites around lettering until the gaps spell the text.

Each layer tries many sprites (random scale, tilt, flip) at every position and
keeps the best. Wood beside a letter scores, wood over a letter costs, wood over
a patch that already looks dark scores nothing. Trees stand on the ground, stumps
on the ground or a limb, and a branch grows from a limb at least as thick as its
own base. Trees and stumps are used once; branches score less each time they
repeat. Nothing is ever erased: a sprite is used whole or not at all.

usage: python compose.py SPRITE_DIR FONT.ttf OUT.png [--text "STITCH|& ASH"]
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
from scipy.signal import fftconvolve

UP = 4  # final pixels per search pixel
SKY, GREY, BLACK = 207, 122, 0


def letters(text, font_path, w, h, margin, track, ring=0):
    """Boolean mask per glyph, at search resolution."""
    lines = text.split("|")
    font = ImageFont.truetype(font_path, 200)
    top, bottom = font.getbbox("H")[1], font.getbbox("H")[3]
    gap = h * 0.07
    line_h = (h * (1 - 2 * margin) - gap * (len(lines) - 1)) / len(lines)
    glyphs = []
    for row, line in enumerate(lines):
        # The ampersand has the smallest openings, so it takes room from the word gap.
        stretch = [{" ": 0.45, "&": 1.25}.get(c, 1.0) for c in line]
        widths = [font.getlength(c) * k for c, k in zip(line, stretch)]
        total = sum(widths) + track * 200 * (len(line) - 1)
        sx, x = (w * 0.88 - ring) / total, 0.0
        y0 = round(h * margin + row * (line_h + gap))
        for c, cw, k in zip(line, widths, stretch):
            if c != " ":
                im = Image.new("L", (int(cw / k) + 8, bottom - top), 0)
                ImageDraw.Draw(im).text((4, -top), c, font=font, fill=255)
                im = im.resize((max(1, round(im.width * k * sx)), round(line_h)), Image.LANCZOS)
                full = Image.new("L", (w, h), 0)
                full.paste(im, (round(w * 0.06 + ring + (x - 4) * sx), y0))
                glyphs.append(np.asarray(full) > 127)
            x += cw + track * 200
    return glyphs


def bridge(glyphs, width):
    """Open each sealed counter with one vertical slit, as a stencil does."""
    out = []
    for g in glyphs:
        g = g.copy()
        lab, n = ndi.label(ndi.binary_fill_holes(g) & ~g)
        for i in range(1, n + 1):
            ys, xs = np.where(lab == i)
            x = round(xs.mean())
            up, down = slice(0, ys.min() + 1), slice(ys.max(), g.shape[0])
            cut = min((up, down), key=lambda s: g[s, x].sum())
            g[cut, max(0, x - width // 2):x - width // 2 + width] = False
        out.append(g)
    return out


def load(directory):
    """[(kind, ink image)] cropped to the main object; full-bleed renders dropped."""
    out = []
    for f in sorted(Path(directory).glob("*-*.png")):
        ink = np.asarray(Image.open(f).convert("L")) < 110
        ink = ndi.binary_opening(ink, iterations=1)
        lab, n = ndi.label(ndi.binary_dilation(ink, iterations=3))
        if not n:
            continue
        ink &= lab == 1 + np.argmax(np.bincount(lab.ravel())[1:])
        ys, xs = np.where(ink)
        crop = ink[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        # Cut off by its own frame: a tree may touch the bottom, a branch one end.
        sides = [ink[:, 0].any(), ink[:, -1].any()]
        cut = sum(sides) > 1 if f.name.startswith("branch") else any(sides)
        if cut or crop.mean() > 0.6 or crop.size < 40_000:
            print("dropped", f.name)
            continue
        kind = next((k for k in ("branch", "stump") if f.name.startswith(k)), "tree")
        out.append((kind, Image.fromarray((crop * 255).astype(np.uint8))))
    return out


ROOTS = {}


def branch_root(im):
    """The cut end: the thickest wood close to the sprite's own border."""
    if id(im) not in ROOTS:
        thick = ndi.distance_transform_edt(np.pad(np.asarray(im) > 127, 1))[1:-1, 1:-1]
        rim = round(0.06 * min(thick.shape)) + 1
        thick[rim:-rim, rim:-rim] = 0
        y, x = np.unravel_index(np.argmax(thick), thick.shape)
        ROOTS[id(im)] = (int(x), int(y))
    return ROOTS[id(im)]


def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + r


def grow(mask, r):
    return ndi.distance_transform_edt(~mask) <= r if r > 0 else mask


def stitchable(ink, line, twig, slim):
    """Drop twigs under `twig` px wide and widen the rest to at least `line` px.

    Only wood thinner than `line` is widened, so trunks and limbs keep their taper.
    `slim` px are shaved off every edge first; the centre line always survives."""
    a = np.pad(np.asarray(ink) > 127, line)
    a = ndi.binary_closing(a, disk(1))
    thick = ndi.distance_transform_edt(a)
    core = thick >= twig / 2
    keep = grow(core, twig / 2) & a
    lab, n = ndi.label(keep, np.ones((3, 3)))
    if n:
        keep = lab == 1 + np.argmax(np.bincount(lab.ravel())[1:])
    thick = ndi.distance_transform_edt(keep)
    ridge = keep & (thick >= ndi.maximum_filter(thick, 3))
    return Image.fromarray((((thick > slim) | grow(ridge, line / 2)) * 255).astype(np.uint8)), line


def sieve(mask, area):
    lab, _ = ndi.label(mask)
    big = np.bincount(lab.ravel()) >= area
    big[0] = False
    return big[lab]


def clean(mask, line, gap, speck):
    """Close slits a needle cannot leave open, drop specks, keep the minimum line."""
    mask = ndi.binary_closing(np.pad(mask, gap), disk(max(1, gap // 2)))[gap:-gap, gap:-gap]
    for value in (False, True):  # fill pinholes, then drop islands
        lab, _ = ndi.label(mask == value)
        small = np.bincount(lab.ravel()) < speck
        small[0] = False
        mask = np.where(small[lab], not value, mask)
    return ndi.binary_opening(np.pad(mask, line, mode="edge"), disk(round(line * 0.42)))[line:-line, line:-line]


def variant(kind, im, rng, h, smallest, line=0, twig=0, slim=0):
    """Random placement-ready copy at final resolution, plus its root point."""
    if kind == "branch":
        size = rng.uniform(smallest, 0.6 if smallest > 0.1 else 0.25) * h * UP / im.width
        lift = rng.uniform(-25, 75)  # tip above the root; dead limbs droop only a little
        point = branch_root(im)
        if point[0] > im.width / 2:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
            point = (im.width - 1 - point[0], point[1])
    else:
        tall = (0.12, 0.42) if kind == "stump" else (0.7, 1.05)
        size = rng.uniform(*tall) * h * UP / im.height
        lift = rng.uniform(-6, 6)
        row = im.height - 1 - im.height // 60
        foot = np.where(np.asarray(im)[row] > 127)[0]
        point = (int(np.median(foot)) if len(foot) else im.width // 2, row)
    mark = Image.new("L", im.size, 0)
    a = np.asarray(im) > 127
    base = ndi.distance_transform_edt(a)[max(0, point[1] - 6):point[1] + 7, max(0, point[0] - 6):point[0] + 7].max()
    r = max(4, round(3 / size))
    ImageDraw.Draw(mark).ellipse((point[0] - r, point[1] - r, point[0] + r, point[1] + r), fill=255)
    dims = (max(8, round(im.width * size)), max(8, round(im.height * size)))
    flip = rng.random() < 0.5
    angle = -lift if flip else lift
    res = []
    for layer in (im, mark):
        layer = layer.resize(dims, Image.LANCZOS)
        if flip:
            layer = layer.transpose(Image.FLIP_LEFT_RIGHT)
        res.append(layer.rotate(angle, expand=True, resample=Image.BICUBIC))
    ink, mark = res
    if line:
        ink, pad = stitchable(ink, line, twig, slim)
        full = Image.new("L", ink.size, 0)
        full.paste(mark, (pad, pad))
        mark = full
    m = np.asarray(mark, float)
    cy, cx = ndi.center_of_mass(m) if m.any() else (ink.height - 1, ink.width / 2)
    return ink, (cx / UP, cy / UP), base * size / UP


def legibility(cover, glyphs, near, blur):
    """Per glyph: correlation of blurred sky with the blurred letter shape, 0 to 1.

    Averages over a glyph hide a trunk through a crossbar or an empty counter;
    a shape match does not."""
    sky = 1 - ndi.gaussian_filter(cover, blur)
    out = []
    for g, n in zip(glyphs, near):
        zone = g | n
        a, b = sky[zone], ndi.gaussian_filter(g.astype(float), blur)[zone]
        out.append(0.0 if a.std() < 1e-6 else float(np.corrcoef(a, b)[0, 1]))
    return np.array(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sprites"), ap.add_argument("font"), ap.add_argument("out")
    ap.add_argument("--text", default="STITCH|& ASH")
    ap.add_argument("--size", default="360x240", help="search pixels")
    ap.add_argument("--margin", type=float, default=0.1)
    ap.add_argument("--track", type=float, default=0.22)
    ap.add_argument("--penalty", type=float, default=3.0)
    ap.add_argument("--counter", type=float, default=2.5, help="weight of enclosed gaps")
    ap.add_argument("--inner", type=float, default=0.05, help="half-width of an enclosed gap, share of height")
    ap.add_argument("--clutter", type=float, default=0.25, help="cost of wood far from letters")
    ap.add_argument("--density", type=float, default=0.6, help="local darkness that counts as filled")
    ap.add_argument("--boost", type=float, default=3.0, help="extra weight for the least visible glyphs")
    ap.add_argument("--bridge", type=float, default=0.03, help="slit into sealed counters, share of height")
    ap.add_argument("--trees", type=int, default=9, help="trees placed before branches")
    ap.add_argument("--grey", type=int, default=4, help="one upright in this many is grey; grey frames letters faintly")
    ap.add_argument("--stumps", type=int, default=7, help="stumps offered before branches")
    ap.add_argument("--repeat", type=float, default=0.93, help="score factor per reuse of a branch")
    ap.add_argument("--target", type=float, default=0.62)
    ap.add_argument("--layers", type=int, default=220)
    ap.add_argument("--mm", type=float, default=0, help="finished width in mm; turns on embroidery limits")
    ap.add_argument("--ring", type=float, default=0, help="space kept clear at the left end for hardware, mm")
    ap.add_argument("--line", type=float, default=0.4, help="thinnest line, mm; 0.4 is a running stitch")
    ap.add_argument("--gap", type=float, default=0.4, help="narrowest opening left between threads, mm")
    ap.add_argument("--twig", type=float, default=0.12, help="drop drawn twigs thinner than this, mm")
    ap.add_argument("--slim", type=float, default=0, help="shaved off each side of trunks and limbs, mm")
    ap.add_argument("--up", type=int, default=4, help="final pixels per search pixel; raise for lines under 0.2 mm")
    ap.add_argument("--smallest", type=float, default=0.07, help="smallest branch, share of height")
    ap.add_argument("--coarse", type=int, default=130, help="layers before small twigs are allowed")
    ap.add_argument("--tries", type=int, default=40)
    ap.add_argument("--seed", type=int, default=1)
    o = ap.parse_args()
    global UP
    UP = o.up
    w, h = map(int, o.size.split("x"))
    rng = np.random.default_rng(o.seed)
    px = w * UP / o.mm if o.mm else 0  # final pixels per mm
    line, twig = round(o.line * px), o.twig * px
    ring = round(o.ring * w / o.mm) if o.mm else 0
    glyphs = bridge(letters(o.text, o.font, w, h, o.margin, o.track, ring), max(2, round(h * o.bridge)))
    text = np.any(glyphs, axis=0)
    hold = np.zeros((h, w), bool)
    hold[:, :ring] = True
    dist = ndi.distance_transform_edt(~text)
    reach = h * 0.035
    near = [ndi.binary_dilation(g, iterations=round(reach)) & ~text for g in glyphs]
    # Counters and narrow gaps carry the letter's identity but are small: weight them up.
    inner = ndi.binary_closing(np.pad(text, 40), iterations=round(h * o.inner))[40:-40, 40:-40] & ~text
    value = np.where(text, -o.penalty,
                     np.exp(-dist / reach) * np.where(inner, o.counter, 1.0))
    sprites = load(o.sprites)
    trees = [s for s in sprites if s[0] == "tree"]
    stumps = [s for s in sprites if s[0] == "stump"]
    branches = [s for s in sprites if s[0] == "branch"]
    uses = {}
    print(f"{len(trees)} trees, {len(stumps)} stumps, {len(branches)} branches")

    cover, front = np.zeros((h, w)), np.zeros((h, w), bool)
    canvas = Image.new("L", (w * UP, h * UP), SKY)
    placed, stale, vis = [], 0, 0.0
    scaffold = o.trees + o.stumps
    for step in range(o.layers):
        # Off-canvas is free, so a tree charged for clutter would hide out of frame.
        cost = o.clutter * ~text if step >= scaffold else 0
        # Judge fullness by local darkness, not per pixel, so twigs do not pile up.
        dark = np.maximum(cover, ndi.gaussian_filter(cover, h * 0.012) / o.density)
        # Favour the glyphs that read worst so far.
        seen = legibility(cover, glyphs, near, h * 0.012)
        boost = np.ones((h, w))
        for s, n in zip(seen, near):
            boost[n] = np.maximum(boost[n], 1 + o.boost * (seen.max() - s))
        need = np.where(text, value, value * boost * np.clip(1 - dark, 0, 1) - cost)
        need[hold] = -o.penalty
        pool = trees if step < o.trees else stumps if step < scaffold else branches
        if pool is not branches:
            pool = [s for s in pool if id(s) not in uses]
        # Half-thickness of the limb at each point, reaching just past its edge.
        limb = ndi.maximum_filter(ndi.distance_transform_edt(cover > 0.5), 3)
        best = None
        for _ in range(o.tries):
            if not pool:
                break
            sprite = pool[rng.integers(len(pool))]
            kind, im = sprite
            # Limbs first, then twigs small enough to fill counters.
            ink, (rx, ry), base = variant(kind, im, rng, h, 0.2 if step < o.coarse else o.smallest,
                                          line, twig, o.slim * px)
            small = np.asarray(ink.resize((max(1, ink.width // UP), max(1, ink.height // UP)),
                                          Image.BOX), float) / 255
            sh, sw = small.shape
            pad = np.pad(need, ((sh, sh), (sw, sw)))
            score = fftconvolve(pad, small[::-1, ::-1], mode="valid")  # index = top-left + (sh, sw)
            ys, xs = np.indices(score.shape)
            py, qx = np.round(ys - sh + ry).astype(int), np.round(xs - sw + rx).astype(int)
            ground = (py >= h * 0.97) & (py <= h * 1.08) & (qx > 0) & (qx < w)
            joint = (py >= 0) & (py < h) & (qx >= 0) & (qx < w)
            if kind == "stump":
                # Only on the limb line between rows; elsewhere its roots would dangle.
                joint[joint] = limb[py[joint], qx[joint]] >= 1
                ok = ground | (joint & (abs(py - h * 0.5) < h * 0.05)) if "|" in o.text else ground
            elif kind == "branch":
                joint[joint] = limb[py[joint], qx[joint]] >= max(1.0, 0.8 * base)
                ok = joint
            else:
                ok = ground & (qx > ring)
            score = np.where(ok, score, -np.inf)
            at = np.unravel_index(np.argmax(score), score.shape)
            gain = score[at] / np.sqrt(small.sum() + 1) * o.repeat ** uses.get(id(sprite), 0)
            if np.isfinite(gain) and (best is None or gain > best[0]):
                best = (gain, ink, small, at[1] - sw, at[0] - sh, sprite, (py[at], qx[at]))
        # Trees always take their best spot; stumps and branches must pay.
        if best is None or (step >= o.trees and best[0] <= 0.15):
            stale += step >= scaffold
            if stale == 6:
                break
            continue
        stale = 0
        _, ink, small, x, y, sprite, root = best
        uses[id(sprite)] = uses.get(id(sprite), 0) + 1
        full = np.zeros((h, w))
        y0, x0 = max(0, y), max(0, x)
        y1, x1 = min(h, y + small.shape[0]), min(w, x + small.shape[1])
        full[y0:y1, x0:x1] = small[y0 - y:y1 - y, x0 - x:x1 - x]
        cover = np.maximum(cover, full)
        # A branch shares the tone of the limb it grows from, or its cut end shows.
        if sprite[0] == "branch":
            ry, rx = root
            black = front[max(0, ry - 1):ry + 2, max(0, rx - 1):rx + 2].any()
        else:
            black = len(placed) % o.grey != 1
        if black:
            front |= full > 0.5
        placed.append((ink, x * UP, y * UP, black))
        vis = legibility(cover, glyphs, near, h * 0.012).min()
        if vis >= o.target:
            break
    # Grey uprights stand behind, with their branches.
    if o.mm:
        # Two flat thread colours, hard edges, at true size.
        masks = {}
        for layer in (False, True):
            m = Image.new("1", canvas.size)
            for ink, x, y, black in placed:
                if black == layer:
                    m.paste(1, (x, y), ink.point(lambda v: 255 * (v > 127)).convert("1"))
            masks[layer] = np.asarray(m)
        gap = round(o.gap * px)
        black = clean(masks[True], line, gap, px * px)
        # Grey stops short of black so the two threads do not pile up.
        grey = clean(masks[False] & ~grow(black, 0.25 * px), line, gap, px * px) & ~black
        # Cleaning and cutting can split off flecks, so islands go last.
        black, grey = (sieve(m, 1.5 * px * px) for m in (black, grey))
        flat = np.full(black.shape, SKY, np.uint8)
        flat[grey], flat[black] = GREY, BLACK
        dpi = (px * 25.4, px * 25.4)
        Image.fromarray(flat).save(o.out, dpi=dpi)
        stem = Path(o.out).with_suffix("")
        for name, m in (("black", black), ("grey", grey)):
            Image.fromarray(np.where(m, 0, 255).astype(np.uint8)).save(f"{stem}-{name}.png", dpi=dpi)
        cover = np.asarray(Image.fromarray(((black | grey) * 255).astype(np.uint8)).resize((w, h), Image.BOX), float) / 255
        vis = legibility(cover, glyphs, near, h * 0.012).min()
        print(f"{o.mm:g} x {h / w * o.mm:.0f} mm, black {black.mean():.0%}, grey {grey.mean():.0%}")
    else:
        for tone, layer in ((GREY, False), (BLACK, True)):
            for ink, x, y, black in placed:
                if black == layer:
                    canvas.paste(tone, (x, y), ink)
        canvas.save(o.out)
    print(" ".join(f"{c}={s:.2f}" for c, s in zip(o.text.replace("|", "").replace(" ", ""),
                                                 legibility(cover, glyphs, near, h * 0.012))))
    print(f"layers={len(placed)} visibility={vis:.2f} (target {o.target}) "
          f"wood in letters={cover[text].mean():.1%} wood beside letters={cover[np.any(near, axis=0)].mean():.1%}")


if __name__ == "__main__":
    main()

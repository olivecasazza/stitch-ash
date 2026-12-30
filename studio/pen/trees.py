"""Trace flat artwork into the strokes a needle would sew: satin columns along every trunk, limb and twig.

Usage, from studio/ (needs numpy, scipy, pillow):
  python3 pen/trees.py pen/trees/keychain-embroidery-black.png pen/trees/keychain-embroidery-grey.png ../app/stitch/trees.json
  python3 pen/trees.py ... ../app/stitch/trees-sewn.json --sew     the same trees within docs/operations/quality.md: wood as
      satin at least LINE wide, twigs as a running line, joints trimmed, all in one colour
  python3 pen/trees.py ... ../app/stitch/trees-large.json --sew --solid --across 125 --letters pen/trees/keychain-letters.png
      the same at 125 mm, twigs in triple stitch, the wood along the word's edges firmed up

The pictures are black on white at true size, with their dpi set. Strokes are stored as letters.json stores them, a
ribbon's two edges (ax, ay, bx, by per point), here in hundredths of a millimetre around the middle of the design."""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

PULL = 0.08  # mm added to each side of a column: thread draws in as it is pulled tight, so a line is sewn a little wide
LINE, GAP = 1.08, 0.72  # mm: the finest satin and the finest opening twill holds, with a hair to spare
WOOD = 0.62  # mm: drawn at least this thick it is sewn as satin, below that as a running line
RUN = 0.35  # mm: a running line, sewn out and back
EDGE, FIRM, EASE = 0.4, 0.4, 0.25  # with --letters: along a letter's edge wood from EDGE mm up is satin and FIRM heavier, away from it EASE lighter
LIMB, TRIPLE, STUB = 0.55, 0.5, 1.2  # mm, with --solid: satin from LIMB up, twigs in triple stitch, nothing shorter than STUB
AROUND = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
FULL = np.ones((3, 3))


def skeleton(a):
    """Zhang and Suen: peel a shape down to its centre lines."""
    a = np.pad(a, 1).astype(np.uint8)
    while True:
        before = a.sum()
        for turn in (0, 1):
            p = [np.roll(a, (-dy, -dx), (0, 1)) for dy, dx in AROUND]
            count = sum(p)
            rises = sum((p[i] == 0) & (p[(i + 1) % 8] == 1) for i in range(8))
            n, e, s, w = p[0], p[2], p[4], p[6]
            free = (n * e * s == 0) & (e * s * w == 0) if not turn else (n * e * w == 0) & (n * s * w == 0)
            a[(a == 1) & (count >= 2) & (count <= 6) & (rises == 1) & free] = 0
        if a.sum() == before:
            return a[1:-1, 1:-1].astype(bool)


def walk(pixels):
    """Order the pixels of one unbranched line from end to end."""
    left = set(map(tuple, pixels))
    near = lambda p: [(p[0] + dy, p[1] + dx) for dy, dx in AROUND if (p[0] + dy, p[1] + dx) in left]
    at = min(left, key=lambda p: (len(near(p)), p))
    line = [at]
    left.discard(at)
    while (following := near(at)):
        at = min(following, key=lambda q: abs(q[0] - at[0]) + abs(q[1] - at[1]))
        line.append(at)
        left.discard(at)
    return np.array(line, float)


def lines(ink, thick):
    """Centre lines, each carried straight on through its forks so a limb is one long stroke."""
    bone = skeleton(ink)
    crowd = ndi.convolve(bone.astype(int), FULL.astype(int), mode="constant") - 1
    forks, count = ndi.label(bone & (crowd >= 3), FULL)
    nodes = np.array(ndi.center_of_mass(forks > 0, forks, range(1, count + 1))).reshape(-1, 2)
    parts, n = ndi.label(bone & (forks == 0), FULL)
    touching = ndi.maximum_filter(forks, 3)
    segments = []
    for i, box in enumerate(ndi.find_objects(parts), 1):
        line = walk(np.argwhere(parts[box] == i) + [box[0].start, box[1].start])
        ends = [int(touching[tuple(line[k].astype(int))]) for k in (0, -1)]
        if len(line) == 1 and ends[0]:  # one pixel can sit between two forks
            y, x = line[0].astype(int)
            met = np.unique(forks[max(0, y - 1):y + 2, max(0, x - 1):x + 2])
            ends = [int(met[-1]), int(met[1]) if len(met) > 2 else 0]
        long = np.hypot(*np.diff(line, axis=0).T).sum()
        free = [e for e in ends if e]
        # a bump on a trunk's edge grows a whisker no longer than the trunk is thick: not a twig
        if len(free) == 1 and long < 1.15 * thick[tuple(nodes[free[0] - 1].astype(int))]:
            continue
        whole = [nodes[ends[0] - 1][None]] * bool(ends[0]) + [line] + [nodes[ends[1] - 1][None]] * bool(ends[1])
        segments.append((np.concatenate(whole), ends))
    joined = {}
    for f in range(1, count + 1):
        arms = []
        for i, (line, ends) in enumerate(segments):
            for k in (0, 1):
                if ends[k] == f:
                    arm = line if k == 0 else line[::-1]
                    d = arm[min(len(arm) - 1, 14)] - arm[0]
                    arms.append((i, k, d / (np.hypot(*d) or 1)))
        pairs = sorted((a[2] @ b[2], a[:2], b[:2]) for x, a in enumerate(arms) for b in arms[x + 1:] if a[0] != b[0])
        for dot, a, b in pairs:
            if dot < -0.5 and a not in joined and b not in joined:
                joined[a], joined[b] = b, a
    used, out = set(), []
    starts = [(i, k) for i in range(len(segments)) for k in (0, 1) if (i, k) not in joined]
    for i, k in starts + [(i, 0) for i in range(len(segments))]:
        whole = []
        while i not in used:
            used.add(i)
            line = segments[i][0] if k == 0 else segments[i][0][::-1]
            whole.append(line if not whole else line[1:])
            onward = joined.get((i, 1 - k))
            if not onward:
                break
            i, k = onward
        if whole:
            out.append(np.concatenate(whole))
    return out


def ribbon(line, thick, px):
    """A centre line as a satin column: smoothed, as wide as the shape is there, run out to its tips."""
    radius = ndi.map_coordinates(thick, line.T, order=1)
    if len(line) > 4:
        ends = line[[0, -1]].copy()
        line = ndi.gaussian_filter1d(line, 0.1 * px, axis=0, mode="nearest")
        line[[0, -1]] = ends
        radius = ndi.gaussian_filter1d(radius, 0.06 * px, mode="nearest")
    if len(line) < 2:
        return None
    for back in (False, True):  # thinning stops short of a tip by the tip's own thickness
        if back:
            line, radius = line[::-1], radius[::-1]
        d = line[0] - line[min(len(line) - 1, 8)]
        tip = line[0] + d / (np.hypot(*d) or 1) * radius[0] * 0.8
        line, radius = np.vstack([tip, line]), np.r_[radius[0] * 0.55, radius]
    run = np.gradient(ndi.gaussian_filter1d(line, 0.12 * px, axis=0, mode="nearest"), axis=0)
    run /= np.maximum(np.hypot(*run.T), 1e-9)[:, None]
    side = np.c_[run[:, 1], -run[:, 0]] * (radius + PULL * px)[:, None]
    return np.c_[(line + side)[:, ::-1], (line - side)[:, ::-1]]


def thin(p, tol):
    """Drop points a straight line already covers."""
    keep = np.zeros(len(p), bool)
    keep[[0, -1]] = True
    todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b <= a + 1:
            continue
        d, q = p[b] - p[a], p[a + 1:b] - p[a]
        t = np.clip(q @ d / max(d @ d, 1e-9), 0, 1)
        off = np.linalg.norm(q - t[:, None] * d, axis=1)
        i = int(off.argmax())
        if off[i] > tol:
            keep[a + 1 + i] = True
            todo += [(a, a + 1 + i), (a + 1 + i, b)]
    return p[keep]


def quads(ribbon, shape, scale, off):
    """The ribbon filled in, on a picture `scale` dots to the mm."""
    im = Image.new("1", shape[::-1])
    draw = ImageDraw.Draw(im)
    p = ribbon * scale + np.tile(off, 2)
    for a, b in zip(p, p[1:]):
        draw.polygon([tuple(a[:2]), tuple(b[:2]), tuple(b[2:]), tuple(a[2:])], fill=1)
    return np.asarray(im)


def stretches(flags, step, least):
    """Runs of equal flags along a line, those shorter than `least` mm given to their neighbours."""
    flags = flags.copy()
    for value in (False, True):  # first close short breaks in the wood, then drop short bits of wood
        edges = np.flatnonzero(np.diff(np.r_[-1, flags.astype(int), -1]))
        for a, b in zip(edges, edges[1:]):
            if flags[a] == value and step[a:b].sum() < least and (value or (a > 0 and b < len(flags))):
                flags[a:b] = not value
    edges = np.flatnonzero(np.diff(np.r_[-1, flags.astype(int), -1]))
    return [(a, b, bool(flags[a])) for a, b in zip(edges, edges[1:])]


def shut(ink, scale):
    """Openings a needle would close: sky a GAP-wide brush cannot reach."""
    r = GAP * scale / 2
    room = ndi.distance_transform_edt(~ink)
    return ~ink & (ndi.distance_transform_edt(room < r) ** 2 > 2 * r * r)


def rounded(piece):
    """A column drawn in to a round end, where it would stop square."""
    for _ in range(2):
        piece = piece[::-1]
        mid, half = (piece[:, :2] + piece[:, 2:]) / 2, (piece[:, :2] - piece[:, 2:]) / 2
        along = np.r_[0, np.cumsum(np.hypot(*np.diff(mid, axis=0).T))]
        r = min(np.hypot(*half[0]), along[-1] / 2)
        at = np.r_[r * np.array([0, 0.08, 0.25, 0.5, 0.8]), along[along > r]]
        mid, half = (np.c_[np.interp(at, along, v[:, 0]), np.interp(at, along, v[:, 1])] for v in (mid, half))
        half *= np.sqrt(1 - (1 - np.minimum(at / r, 1) * 0.92 - 0.08) ** 2)[:, None]
        piece = np.c_[mid + half, mid - half]
    return piece


def option(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None


def firm(mid, width, field, lift, scale, off):
    """Make the wood that borders a letter heavier and set it along the letter's edge, ease the rest, and clear twigs out of the letter.

    `field` is how far each dot is outside the letters, in mm, and `lift` how much more weight each column of dots needs.
    Returns the line moved, its width, and what to keep."""
    look = lambda f: ndi.map_coordinates(f, (mid * scale + off)[:, ::-1].T, order=1, mode="nearest")
    out = look(field)
    by = np.exp(-(np.maximum(np.abs(out - 0.3) - 0.5, 0) / 0.35) ** 2)  # 1 along an edge, 0 a millimetre away
    slope = np.gradient(field, 1 / scale)
    away = np.c_[look(slope[1]), look(slope[0])]
    more = lift[np.round(mid[:, 0] * scale + off[0]).astype(int).clip(0, len(lift) - 1)]
    edge = np.where(width * more >= EDGE, np.maximum(width, LINE) * (1 + FIRM * more), width)
    rest = width * (1 - EASE) * more
    wide = rest + (edge - rest) * by
    shift = np.clip(wide / 2 - out, 0, 0.6) * by
    if len(mid) > 8:
        shift = ndi.gaussian_filter1d(shift, 4)
    return mid + away * shift[:, None], wide, (out > -0.7) | (width >= LINE)


def outside(away, mid, px, size):
    """`away`, a picture of how far each dot is outside the letters in mm, on the grid `sewn` works on."""
    scale, pad = 12, 24
    ys, xs = np.indices((round(size[1] * scale) + 2 * pad, round(size[0] * scale) + 2 * pad))
    at = lambda v, n: (v - n * scale / 2 - pad) / scale * px
    field = ndi.map_coordinates(away, [at(ys, size[1]) + mid[1], at(xs, size[0]) + mid[0]], order=1, mode="nearest")
    return ndi.gaussian_filter(field, 0.15 * scale)


def sewn(ribbons, size, solid=False, field=None, lift=None):
    """Sort strokes, in mm around the middle, into satin and running lines that keep to the limits.
    `solid` is for a larger piece: twigs in triple stitch, which lies as one unbroken line, no stubs, round ends."""
    scale, pad = 12, 24
    shape = (round(size[1] * scale) + 2 * pad, round(size[0] * scale) + 2 * pad)
    off = np.array([size[0] * scale / 2 + pad, size[1] * scale / 2 + pad])
    satin, running, wood, fine = [], [], [], TRIPLE if solid else RUN
    pieces = []
    for r in ribbons:
        mid, half = (r[:, :2] + r[:, 2:]) / 2, (r[:, :2] - r[:, 2:]) / 2
        width = 2 * np.hypot(*half.T)
        half = half / np.maximum(width[:, None] / 2, 1e-9)
        keep = np.ones(len(mid), bool)
        if field is not None:
            mid, width, keep = firm(mid, width, field, np.ones(shape[1]) if lift is None else lift, scale, off)
        cuts = np.flatnonzero(np.diff(np.r_[False, keep, False].astype(int)))
        pieces += [(mid[a:b], half[a:b], width[a:b]) for a, b in zip(cuts[::2], cuts[1::2]) if b - a > 1]
    for mid, half, width in pieces:
        step = np.r_[np.hypot(*np.diff(mid, axis=0).T), 0]
        for a, b, thick in stretches(width >= (LIMB if solid else WOOD), step, 1.3):
            a = max(0, a - 1)
            side = half[a:b]
            if thick:
                wood.append((mid[a:b], side, np.maximum(width[a:b], LINE) / 2))
            elif step[a:b].sum() > (STUB if solid else 0.5):
                running.append(np.c_[mid[a:b] + side * fine / 2, mid[a:b] - side * fine / 2])
    union = np.zeros(shape, bool)
    wood.sort(key=lambda w: -(np.hypot(*np.diff(w[0], axis=0).T) * w[2][1:]).sum())
    for mid, side, half in wood:
        # what already lies under satin is left out, but for a short bite that holds the joint
        deep = ndi.distance_transform_edt(union)
        at = np.round(mid * scale + off).astype(int)
        inside = deep[at[:, 1].clip(0, shape[0] - 1), at[:, 0].clip(0, shape[1] - 1)]
        step = np.r_[np.hypot(*np.diff(mid, axis=0).T), 0]
        for a, b, free in stretches(inside < 0.35 * scale, step, 0.8):
            if not free or b - a < 2:
                continue
            piece = np.c_[mid[a:b] + side[a:b] * half[a:b, None], mid[a:b] - side[a:b] * half[a:b, None]]
            new = quads(piece, shape, scale, off)
            more = shut(union | new, scale).sum() - shut(union, scale).sum()
            if solid and step[a:b].sum() < STUB:
                continue
            if more > 0.16 * (new & ~union).sum():
                running.append(np.c_[mid[a:b] + side[a:b] * fine / 2, mid[a:b] - side[a:b] * fine / 2])
                continue
            union |= new
            satin.append(rounded(piece) if solid else piece)
    if field is not None and lift is None:
        # the eye reads uneven fill as a lean, so see where the wood lies thin from left to right and sew it again heavier there
        for r in running:
            union |= quads(r, shape, scale, off)
        fill = ndi.gaussian_filter1d(union[pad:-pad, pad:-pad].mean(0), 9 * scale, mode="nearest")
        return sewn(ribbons, size, solid, field, np.pad(np.clip((fill.max() / fill) ** 2, 1, 1.7), pad, mode="edge"))
    print(f"{len(satin)} satin columns, {len(running)} running lines, "
          f"{shut(union, scale).sum() / union.sum():.1%} of the satin's area closes up")
    return satin, running


def main():
    sew = "--sew" in sys.argv
    across, letters = float(option("--across") or 0), option("--letters")
    pictures = [Image.open(f) for f in sys.argv[1:3]]
    px = pictures[0].info["dpi"][0] / 25.4  # dots per mm
    inks = [np.asarray(im.convert("L")) < 128 for im in pictures]
    ys, xs = np.where(inks[0] | inks[1])
    mid = np.array([xs.min() + xs.max(), ys.min() + ys.max()]) / 2
    size = (np.ptp(xs) + 1) / px, (np.ptp(ys) + 1) / px
    out = {"width": round(size[0], 2), "height": round(size[1], 2), "running": []}
    pack = lambda r: np.round(r * [100, -100, 100, -100]).astype(int).ravel().tolist()
    everything = []
    for name, ink in zip(("black", "grey"), inks):
        thick = ndi.distance_transform_edt(ink)
        ribbons = [r for r in (ribbon(line, thick, px) for line in lines(ink, thick)) if r is not None]
        everything += [(r - np.tile(mid, 2)) / px for r in ribbons]
        ribbons = [thin(r, 0.035 * px) for r in ribbons]
        ribbons.sort(key=lambda r: -np.hypot(*(r[:, :2] - r[:, 2:]).T).max())  # trunks first, twigs over them
        redrawn = Image.new("1", ink.shape[::-1])
        draw = ImageDraw.Draw(redrawn)
        for r in ribbons:
            for a, b in zip(r, r[1:]):
                draw.polygon([tuple(a[:2]), tuple(b[:2]), tuple(b[2:]), tuple(a[2:])], fill=1)
        got = np.asarray(redrawn)
        slack = round(0.15 * px)
        stray = got & ~ndi.binary_dilation(ink, iterations=slack)
        lost = ink & ~ndi.binary_dilation(got, iterations=slack)
        print(f"{name}: {len(ribbons)} strokes, {sum(map(len, ribbons))} points, "
              f"overlap {(got & ink).sum() / (got | ink).sum():.1%}, "
              f"more than 0.15 mm out: {stray.sum() / ink.sum():.2%} added, {lost.sum() / ink.sum():.2%} lost")
        out[name] = [pack((r - np.tile(mid, 2)) / px) for r in ribbons]
    if sew:
        grow = 1
        if across:
            grow = across / size[0]
            everything, size = [r * grow for r in everything], (across, size[1] * grow)
            out |= {"width": round(size[0], 2), "height": round(size[1], 2)}
        solid, field = "--solid" in sys.argv, None
        if letters:
            text = np.asarray(Image.open(letters).convert("L")) < 128
            away = (ndi.distance_transform_edt(~text) - ndi.distance_transform_edt(text)) / px * grow
            field = outside(away, mid, px / grow, size)
        satin, running = sewn(everything, size, solid, field)
        out |= {"black": [pack(thin(r, 0.03)) for r in satin], "grey": [], "triple" if solid else "running": [pack(thin(r, 0.03)) for r in running]}
    with open(sys.argv[3], "w") as f:
        json.dump(out, f, separators=(",", ":"))


if __name__ == "__main__":
    main()

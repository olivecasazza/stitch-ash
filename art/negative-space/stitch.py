"""Widen only the too-thin parts of finished art so it can be embroidered.

Reads NAME-black.png and NAME-grey.png from compose.py (true size, dpi set) and
writes OUT.png, OUT-black.png and OUT-grey.png at the same size. Wood already at
least --line wide is left as it is.

usage: python stitch.py NAME OUT [--line 0.25] [--gap 0.2] [--speck 1.5]
"""
import argparse

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

from compose import BLACK, GREY, SKY, disk, grow, sieve


def opened(mask, width):
    """Parts of the mask at least `width` px wide."""
    r = width / 2 - 0.5
    k = int(np.ceil(r))
    y, x = np.ogrid[-k:k + 1, -k:k + 1]
    pad = 2 * k + 2
    return ndi.binary_opening(np.pad(mask, pad, mode="edge"), x * x + y * y <= r * r)[pad:-pad, pad:-pad]


def widen(mask, line):
    thick = ndi.distance_transform_edt(np.pad(mask, 1, mode="edge"))[1:-1, 1:-1]
    ridge = mask & (thick >= ndi.maximum_filter(thick, 3)) & (thick < line / 2)
    return mask | grow(ridge, line / 2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name"), ap.add_argument("out")
    ap.add_argument("--line", type=float, default=0.25, help="thinnest line, mm")
    ap.add_argument("--gap", type=float, default=0.2, help="narrowest opening, mm")
    ap.add_argument("--speck", type=float, default=1.5, help="smallest separate piece, mm2")
    o = ap.parse_args()
    source = Image.open(f"{o.name}-black.png")
    dpi = source.info["dpi"]
    px = dpi[0] / 25.4
    was = {"black": np.asarray(source) == 0, "grey": np.asarray(Image.open(f"{o.name}-grey.png")) == 0}

    def fit(mask):
        mask = widen(mask, o.line * px)
        pad = round(px)
        closed = ndi.binary_closing(np.pad(mask, pad), disk(round(o.gap * px / 2)))[pad:-pad, pad:-pad]
        return sieve(closed, o.speck * px * px)

    now = {"black": fit(was["black"])}
    # Grey stops short of black so the threads do not pile up.
    now["grey"] = sieve(opened(fit(was["grey"]) & ~grow(now["black"], o.gap * px), o.line * px),
                        o.speck * px * px)
    flat = np.full(now["black"].shape, SKY, np.uint8)
    flat[now["grey"]], flat[now["black"]] = GREY, BLACK
    Image.fromarray(flat).save(f"{o.out}.png", dpi=dpi)
    print(f"{flat.shape[1] / px:.0f} x {flat.shape[0] / px:.0f} mm")
    for name, mask in now.items():
        Image.fromarray(np.where(mask, 0, 255).astype(np.uint8)).save(f"{o.out}-{name}.png", dpi=dpi)
        thin = (mask & ~opened(mask, 0.9 * o.line * px)).sum() / max(1, mask.sum())
        old = (was[name] & ~opened(was[name], 0.9 * o.line * px)).sum() / max(1, was[name].sum())
        sizes = np.bincount(ndi.label(mask)[0].ravel())[1:] / px ** 2
        print(f"{name}: too thin {old:.1%} -> {thin:.1%}, area {was[name].mean():.1%} -> {mask.mean():.1%}, "
              f"{len(sizes)} pieces, smallest {min(sizes, default=0):.1f} mm2")


if __name__ == "__main__":
    main()

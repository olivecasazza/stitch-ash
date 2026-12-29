"""Draw tree and branch sprites with SDXL on ComfyUI.

Existing files are kept, so delete one to redraw it.

usage: python sprites.py http://127.0.0.1:18190 OUT_DIR
"""
import json
import sys
import time
import urllib.request
from pathlib import Path

STYLE = ("black ink silhouette woodcut, winter, completely leafless, ragged, jagged broken twigs, "
         "flat solid black, isolated on a plain pure white background, centered, whole object "
         "visible with white margin")
NEG = ("leaves, foliage, blossoms, snow, ground, grass, landscape, forest, background, frame, "
       "border, text, signature, colour, gradient, photograph")
KINDS = {  # name: (subject, width, height, count)
    "tree": ("one single tall gnarled dead tree with a straight narrow trunk and crooked limbs", 832, 1216, 10),
    "snag": ("one single thin broken dead tree trunk with a few short snapped stubs", 832, 1216, 6),
    "slim": ("one single very tall slender dead sapling, thin crooked trunk, short sparse broken side twigs, narrow", 640, 1536, 16),
    "oak": ("botanical study of one single mature bare winter oak, natural tapering trunk, forking limbs, fine twigs", 832, 1216, 12),
    "birch": ("botanical study of one single slender bare winter birch, natural tapering trunk, delicate upswept twigs", 640, 1536, 12),
    "branch": ("one single long bare dead branch lying horizontal with many small crooked twigs", 1216, 832, 10),
    "branchlet": ("botanical study of one single bare winter branch, natural forking, tapering to fine sparse twigs", 1216, 832, 16),
    "stumpsnap": ("one single snapped tree stump, tall jagged splintered top, small roots", 832, 1216, 6),
    "stumpsplit": ("one single old tree stump split down the middle, two uneven broken spires", 832, 1216, 6),
    "stumplean": ("one single leaning broken dead tree stump with one short bare twig", 832, 1216, 6),
    "stumphollow": ("one single weathered hollow tree stump, uneven rim, gnarled roots", 832, 1216, 6),
}


def main():
    base, out = sys.argv[1], Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)

    def post(graph):
        req = urllib.request.Request(base + "/prompt", json.dumps({"prompt": graph}).encode(),
                                     {"Content-Type": "application/json"})
        return json.load(urllib.request.urlopen(req, timeout=60))["prompt_id"]

    n = lambda c, **i: {"class_type": c, "inputs": i}
    for kind, (subject, w, h, count) in KINDS.items():
        for seed in range(count):
            target = out / f"{kind}-{seed:02d}.png"
            if target.exists():
                continue
            pid = post({
                "1": n("CheckpointLoaderSimple", ckpt_name="sdxl_base_local.safetensors"),
                "4": n("CLIPTextEncode", text=f"{subject}, {STYLE}", clip=["1", 1]),
                "5": n("CLIPTextEncode", text=NEG, clip=["1", 1]),
                "6": n("EmptyLatentImage", width=w, height=h, batch_size=1),
                "9": n("KSampler", model=["1", 0], positive=["4", 0], negative=["5", 0],
                       latent_image=["6", 0], seed=seed + 100, steps=30, cfg=7.5,
                       sampler_name="dpmpp_2m", scheduler="karras", denoise=1.0),
                "10": n("VAEDecode", samples=["9", 0], vae=["1", 2]),
                "11": n("SaveImage", images=["10", 0], filename_prefix=f"sprites/{kind}"),
            })
            while pid not in (hist := json.load(urllib.request.urlopen(f"{base}/history/{pid}", timeout=60))):
                time.sleep(3)
            if hist[pid]["status"]["status_str"] != "success":
                sys.exit(f"{target.name}: {hist[pid]['status']}")
            image = hist[pid]["outputs"]["11"]["images"][0]
            query = f"filename={image['filename']}&subfolder={image['subfolder']}&type=output"
            target.write_bytes(urllib.request.urlopen(f"{base}/view?{query}", timeout=60).read())
            print(target.name, flush=True)


if __name__ == "__main__":
    main()

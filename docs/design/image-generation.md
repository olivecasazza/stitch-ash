# Image generation

How to take an image request (artwork, embroidery and print masks) from brief to reviewed output. Style comes from the brief and the design documents, not from this guide.

Generator code lives in `olivecasazza/stitch-ash-design`; the cluster side lives in `olivecasazza/nixlab` under `modules/k8s/apps/`. Code wins over prose in both. A local `stitch-ash-design` checkout can lag: read with `git show origin/main:<path>` after a fetch. The cluster runs a pinned image (`IMAGE` in `imgen-submit.py`), which can lag `origin/main` too.

## 1. Design authority

Read before drawing anything.

| Document | Governs |
|---|---|
| `DESIGN.md` (this repo) | Storefront and brand tokens: achromatic ramp, mono type, zero radius, no shadow or gradient |
| `stitch-ash-design`: `docs/DESIGN.md` | Art direction for generated marks |

The two `DESIGN.md` files **conflict** (palette, type). Ask which applies; the brief beats both.

For interface work, or a critique of artwork shown in the UI, use the `impeccable` skill. It loads `DESIGN.md` (this repo has no `PRODUCT.md`); critiques go in `.impeccable/critique/`.

## 2. Brief

Settle these first. State any default you assumed.

| Item | Why it matters |
|---|---|
| Exact text, spelled out | Diffusion can misspell |
| Physical size and hardware (holes, edges) | Fixes canvas and keep-out zones |
| Process (embroidery, weave, print, etch) | Fixes minimum line and gap |
| Palette, and which tone carries the text | Contrast decides legibility |
| Read speed (instant or discovered) | Decides how strong figure and ground must differ |
| What must be exact vs. what may vary | Picks the method |

## 3. Method

| Need | Method |
|---|---|
| Exploring look and texture | Diffusion, prompt only |
| Fixed lettering layout, free texture | Diffusion with ControlNet |
| Exact geometry, spelling, keep-out zones, minimum widths, vector output | Deterministic drawing code |

The existing ControlNet path builds its control image from **text and a font** (`render_ctrl` in `gen_driver.py`). The submitter and MCP tools take no control image of your own. Arbitrary geometry needs a generator change, or a hand-built graph in live ComfyUI.

The queued pipeline also has style built in: the lane prompts, negative prompts, `STYLES`, the LoRA and `TEXTS` are all brand-specific. `--prompt` appends art direction; it does not replace them. It is not a general-purpose image service.

## 4. Who can reach what

| Path | Used by | Use for |
|---|---|---|
| MCP tools `imgen_*`, `label_studio_*` (`apps/imgen/mcp.nix`) | Stitch and Ash agents (no `kubectl`) | Rounds and review |
| `imgen-submit` CLI (`apps/paperclip/imgen/imgen-submit.py`) | Humans and dev agents with `kubectl` | Dev and test rounds |
| Live ComfyUI, `https://comfyui.casazza.io` | Humans, behind Cloudflare Zero Trust | Single renders, debugging graphs |
| Local script | Anyone with the repo | Deterministic art |

Live ComfyUI scales to zero when idle and holds a GPU while awake. In-cluster agents must go through Traefik with the `Host: comfyui.casazza.io` header to wake it; see `imgen-generate.md`. It only has the node-local model cache. Do not mount the full model library.

## 5. Queued rounds

One `rtx5000` slot on `seir` was free when the source runbook was written. A round holds it for its whole run and preempts lower-priority GPU work. Keep counts small and do not run rounds in parallel.

```sh
imgen-submit --product lanyard --prompt "<art direction>" --count 6 --seed 81234 --wait
```

`imgen-submit` is not necessarily on `PATH`; run the script from nixlab. `--dry-run` prints the Job and creates nothing.

| Flag | Default | Notes |
|---|---|---|
| `--product` | `generic` | See canvas table |
| `--seed` | 70000 | Same seed reproduces the round; change it for new images |
| `--count` | 24 (CLI), 8 (MCP, max 64) | |
| `--wordmark` | off | ControlNet lanes only |
| `--reinforce-file` | none | Explicit corpus, dev and test only |

| Product | Canvas (px) | Text layout |
|---|---|---|
| `hoodie` | 1024 × 768 | one line |
| `lanyard` | 1536 × 512 | repeated, one line |
| `sticker` | 1024 × 1024 | two lines |
| `generic` | per lane | mixed |

Product presets fix the text. Product and wordmark rounds use ControlNet only.

MCP equivalents: `imgen_submit_round`, `imgen_round_status`, `imgen_round_outputs`, `imgen_view_image`.

Configuration is `config.toml`, overridable with `SAD_<SECTION>_<KEY>`. `stack` defaults to `z-image`; `SAD_COMFY_STACK=sdxl` selects the older chain.

## 6. Outputs

Under `/var/lib/comfyui-workspace/ComfyUI/output/<job>/` on `seir`:

| Path | Content |
|---|---|
| `raw/` | Render as generated, with the ComfyUI graph in PNG metadata |
| `bw/` | Thresholded two-tone proof for digitising |
| `transparent/` | Same ink on alpha |
| `manifest.jsonl` | Per-candidate parameters |

Post-processing is a hard threshold plus one morphological open and close. **Grey levels do not survive it.** Take multi-tone art from `raw/`, or draw it deterministically.

## 7. Review

Candidates are reviewed in Label Studio, one project per product line.

- `label_studio_import_round(project, job)` loads a finished round.
- `label_studio_reconcile(count=N)` imports, submits one reinforced round after new approvals, or does nothing.
- `label_studio_project_verdicts(project)` returns decisions.

Never approve your own candidates. `shopify_attach_product_image` publishes to the store: get the owner's go-ahead first.

## 8. Deterministic drawing

Use it for geometry and type. It is a poor way to draw organic subjects: procedural shapes with cut-outs read as exactly that.

On NixOS, pip wheels may need `LD_LIBRARY_PATH` pointing at the `libstdc++` and `zlib` store paths.

- Work in physical units; derive pixels from them.
- Seed every random source and sort output that came from sets.
- Define text and hardware as keep-out zones, not as cleanup afterwards.
- An SVG `<mask>` is compact but a digitiser or cutter may need it flattened to paths.

## 9. Lettering hidden in a scene

Do not ask one diffusion render for the whole picture. Generate the parts, then place them by score:

1. `art/negative-space/sprites.py URL OUT_DIR` draws single objects on white with SDXL on the live ComfyUI (about 15 s each). Edit `KINDS` and `STYLE` for another subject.
2. Look at the sprites. Remove any with ground slabs, several objects or scenery. Variety here decides how natural the result looks. File names set the role: `branch*` grows from a limb, `stump*` is a small filler for letter openings, anything else is a full-height upright.
3. `art/negative-space/compose.py SPRITES FONT.ttf OUT.png --text "LINE|LINE"` adds one sprite per layer, at the position that best darkens letter edges. Wood over a letter costs `--penalty`. It stops when the worst glyph reaches `--target`, or at `--layers`. Nothing is erased.

| Symptom | Change |
|---|---|
| Letters fade | Raise `--target`, `--layers` or `--density` |
| Too busy | Raise `--clutter`, lower `--density` |
| Sprites cross strokes | Raise `--penalty` |
| Counters empty (`&`, `A`) | Raise `--bridge` (stencil slit) or `--counter` |
| Small sprites clump | Raise `--coarse`, lower `--target` |
| Same sprite shows up often | Lower `--repeat`, add sprites |

Settings that worked: `--size 440x270 --margin 0.12 --track 0.2 --penalty 9 --bridge 0.045 --counter 3 --boost 5 --coarse 90 --repeat 0.85 --clutter 0.1 --density 0.55 --layers 150 --trees 8 --stumps 7 --target 0.77 --seed 33`, with DejaVu Sans Bold. Run several seeds and choose by eye. A target near 0.76 is sparse and takes a second look; near 0.87 reads at once but is crowded. Wide, bold letters on two lines read better than one long line.

**For embroidery**, add `--mm <finished width>`. Each sprite then loses twigs below `--twig` and is widened to `--line` *before* placement, so the layout is scored with the thread it will really have. Thickening a finished picture instead clogs the letters. Output is three flat tones at true size, plus one black-on-white mask per thread colour (`OUT-black.png`, `OUT-grey.png`).

Used for 90 × 55 mm: `--mm 90 --twig 0.16 --bridge 0.05 --coarse 70 --smallest 0.12 --density 0.65 --layers 120 --stumps 6 --target 0.79 --tries 30 --seed 33`, other settings as above. `--line 0.4` assumes running stitch for twigs; at 0.8 (satin everywhere) the trees turn into blobs. These limits are assumptions until the embroiderer confirms them, and the masks still need digitising into a stitch file.

**One row.** Tall, thin letters disappear among the trunks, so keep the strip low and the letters wide. More height around the letters gives fuller trees and a weaker name. `--ring` keeps space clear at the left end for hardware.

**Finer look.** Lower `--line` and *raise* `--twig`: fewer twigs, each drawn thinner. Keeping more twigs does the opposite, because they fuse into solid patches.

Used for `keychain-hairline-a` (120 × 40 mm): `--text 'STITCH & ASH' --mm 120 --ring 9 --size 660x220 --up 6 --margin 0.24 --track 0.2 --penalty 9 --bridge 0.05 --counter 3 --boost 5 --repeat 0.8 --grey 9 --stumps 6 --trees 15 --tries 30 --coarse 120 --smallest 0.13 --clutter 0.04 --line 0.15 --gap 0.15 --twig 0.18 --slim 0.1 --density 0.5 --target 0.8 --layers 210 --seed 33`. `keychain-hairline-b` differs in `--twig 0.14 --slim 0.08 --seed 46`. `--slim` thins trunks, which otherwise stay heavy however thin the twigs are.

`art/negative-space/stitch.py NAME OUT --line 0.25` then widens only the parts of finished art that are too thin for thread and reports what is left. It suits art whose thin parts are a small share (8% here). For more than that, rerun `compose.py` with a wider `--line`, or the letters clog. `keychain-embroidery` was made this way from `keychain-hairline-a`.

Line width decides the process. The limits are the ones in `docs/operations/quality.md`, checked by `pnpm sewable`: on twill, satin at least 1 mm wide, gaps at least 0.7 mm, at most two layers. Finer than that, a line can only be a running stitch, one line of thread. The 0.25 mm of `keychain-embroidery` does not pass as satin.

Do not reach those limits by recomposing with a wide `--line`: at 1 mm the twigs fuse into blobs, or the name is lost. Keep the finished layout and change how each line is sewn. `studio/pen/trees.py BLACK.png GREY.png OUT.json --sew` traces the art, sews wood as satin and twigs as running lines, and trims the joints. The keychain went from 44% too thin to under 1% with its layout unchanged. Running lines show as dashes. With `--solid --across MM` the art is enlarged first and twigs are sewn in triple stitch, about 0.5 mm wide, which lies as an unbroken line; `pnpm sewable` does not measure running or triple lines, so prove those on a sewn sample. `--letters MASK.png`, the letter shapes the art was grown around on the same pixel grid, firms up the wood along each letter and clears twigs out of it, which makes the word read sooner without changing the layout.

For letters that can be set in any order, spacing or layout, grow each one alone: `studio/pen/treefont.py` runs `compose.py` per letter over several seeds, keeps the takes that read best, and stores them as strokes for Studio. About a minute a picture on one core. A letter alone reads better than in a word (0.8 to 0.9), because all the wood goes to its own outline.

Score each glyph by shape match, not by average darkness: the average passed letters with a trunk through the crossbar. Then look at the image; `&` can score 0.9 and still read weakly.

Single-render methods that failed:

| Tried (live or pinned image) | Result |
|---|---|
| SDXL img2img from a faint letter layout | Below about 0.8 denoise, blocky patches; above, no letters |
| SDXL canny ControlNet on letter outlines | Under 0.3 no letters; 0.4 and up, letters drawn as objects |
| SDXL per-pixel denoise (`DifferentialDiffusion`) | No letters |
| Z-Image Fun ControlNet with a grey brightness image | Under 0.55 no letters; 0.55 to 0.7, lettering built as objects or painted on |

Canny traces outlines, so it asks for letter-shaped **objects**. It is the wrong control for negative space.

### Ad-hoc graphs

The live UI runs a floating `latest` image. On 2026-12-29 it could not run Z-Image (`enable_gqa` TypeError in the text encoder) or Qwen-Image (VAE shape mismatch); SDXL worked, about 15 s per 1216 × 832 image.

For a custom graph on Z-Image, build the Job with `build_job()` from `imgen-submit.py`, override the container `command` to run only ComfyUI's `main.py` on `127.0.0.1:8188`, set `activeDeadlineSeconds`, apply it, and `kubectl port-forward job/<name>`. Post graphs to `/prompt`. About 3 min per 960 × 640 image at 20 steps, 6 min at 1216 × 832 and 25. **Delete the Job when done**; it holds a GPU.

Waking the live UI or starting a Job can preempt a coding-model replica.

## 10. Verify before calling it done

1. **Look at the image.** Passing checks do not show that the text reads.
2. Read it at actual size, not only enlarged. Check every glyph, especially symbols.
3. Check the file you will hand over: dimensions, minimum widths and gaps, palette, keep-outs.
4. A check that compares the renderer with itself proves nothing.
5. Say what was not checked.

## 11. Prompt change or workflow change

| Change | Where |
|---|---|
| Subject or art direction within the house style | `--prompt` |
| Garbled text, weak strokes, wrong background, new lane, model, LoRA or ControlNet | `workflows/*.nix` plus the `comfy_graph.py` mirror; see `imgen-workflow-dev.md` |
| New canvas or text | `PRODUCT_PRESETS` in `gen_driver.py` |

Do not spend rounds prompting around a broken workflow. LoRAs must be licensed for commercial use.

## 12. Known failures

| Symptom | Cause | Fix |
|---|---|---|
| Every round returns the same images | Seed not varied | Pass `--seed` |
| Pure noise from Z-Image | Turbo ControlNet patch on the base model | Use the base patch in `config.toml` |
| `Value not in list: unet_name` | Model not staged to the node cache | Run model prefetch |
| ComfyUI returns HTML with status 200 | UI is still waking | Poll `/system_stats` until JSON |
| Wrong typeface in control image | Font directory missing on the node | Restore `sa-assets/fonts` |
| Z-Image or Qwen fails on the live UI | Live image differs from the pinned one | Use a Job on the pinned image |

`imgen-workflow-dev.md` describes the SDXL graphs; the default stack is now Z-Image. The lane prompts are still written for SDXL.

**Dated note, 2026-12-28:** the `label-studio` pod in namespace `apps` was in `CrashLoopBackOff`. Check it before relying on review. The `imgen-submit` round commands are read from source; no queued round was run while writing this guide.

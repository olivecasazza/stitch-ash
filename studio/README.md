# Studio

A dev-only app for rendering our products: real pen strokes, sewn as thread, on cloth. The app never ships and keeps its own dependencies. The renderer and the product models are `app/stitch/`, shared with the storefront, which draws the homepage circle and every product from `presets/`: saving here changes the site.

```sh
cd studio
pnpm install
pnpm dev      # panel on the right, H hides it
pnpm check    # typecheck
pnpm build    # dist/index.html, one file that opens straight from disk
```

**Light:** move the cursor over the product and the lamp follows, exactly as on the site; back over the panel it returns to where it rests. *Start from* loads a ready-made lamp, *Use this light on every product* copies it to the others.

**Moving and resizing:** open *Artwork*, then drag the design to move it, pull a corner (or scroll, or pinch) to resize it, arrow keys to nudge. Its frame turns solid when it is centred. Around it, drag turns the product, shift-drag pans and the wheel zooms.

**Save** writes the sliders to `presets/<product>.json`, so a look is reviewed and versioned like code. **Download PNG** exports the framed square with the lamp at rest: **As on the site** the background fades to nothing, without it the product lies on a table.

**Is it still our ring?** holds every ring to the settings Olive chose, and checks it is centred and even. *Write it again* draws the same design afresh and shows only one that keeps every rule. The rules are in `../app/stitch/look.ts`, and what may be changed is in [quality.md](../docs/operations/quality.md#is-it-still-our-ring).

**Can it be sewn?** measures the design a moment after every change: letters, lines, gaps, layers and room to the seams, on the smallest size. Open it to see the trouble spots on the design. `pnpm sewable` in the repository root says the same. The limits and what to do about them are in [quality.md](../docs/operations/quality.md#can-it-be-sewn).

Sizes are in centimetres and thread in millimetres, and a real thread is about 0.4 mm. On a whole hoodie that is too fine to see and the letters turn into smooth shiny shapes, so *Least thickness on screen* (in screen pixels) draws it thicker wherever it would vanish. Close-ups in the shop set their own, in `../app/data/products.ts`, so single threads always show. The hoodie is drawn in size L. The design grows and shrinks with the garment.

To add a product: write `../app/stitch/products/<name>.ts`, saying in `making` what cloth it is, which sizes it comes in and where it can be stitched, list it in the `index.ts` beside it, and add `presets/<name>.json`. The panel shows whichever settings the preset names (all of them are in `../app/stitch/settings.ts`).

These are renderings, not photographs. Wherever the shop shows one it says so.

**Letters** come in two fonts, *Pen* and *Trees*, chosen under *Lettering*. Either can be set on one line, on two, or in rings, and every slider works on both. The pen's come from `pen/letters.py`. The trees are letter-shaped gaps with bare trees grown round them by `pen/treefont.py`. The keychain's *Trees, as drawn*, *to be sewn* and *larger* are finished drawings, not lettering, so the Lettering sliders do not touch them. `pen/trees.py` traces those.

The pictures in `public/renders/` are drawn by `pnpm pictures` in the repository root, as 1400 px WebP. The shop shows them until its live view is ready. Run it again when a preset or the renderer changes: it also [checks that they look stitched](../docs/operations/quality.md#do-the-pictures-look-stitched). Those in `thumb/` are 640 px, lit with the pointer over the product.

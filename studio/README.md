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

Sizes are in centimetres and thread in millimetres. A real 40-weight embroidery thread is about 0.4 mm, too fine to see on a whole hoodie, so *Least thickness on screen* (in screen pixels) draws it thicker wherever it would vanish.

To add a product: write `../app/stitch/products/<name>.ts`, list it in the `index.ts` beside it, and add `presets/<name>.json`. The panel shows whichever settings the preset names (all of them are in `../app/stitch/settings.ts`).

These are renderings, not photographs. Wherever the shop shows one it says so.

The letters come from the pen program in `pen/`; see `pen/letters.py` to write new ones.

The pictures in `public/renders/` are this app's exports, **As on the site**, as 1400 px WebP. The shop shows them until its live view is ready. Export them again when a preset changes. Those in `thumb/` are 640 px, lit with the pointer over the product.

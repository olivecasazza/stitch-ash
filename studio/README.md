# Studio

A dev-only app for rendering our products: real pen strokes, sewn as thread, on cloth. The app never ships and keeps its own dependencies. The renderer and the product models are `app/stitch/`, shared with the storefront, which draws the homepage circle and every product from `presets/`: saving here changes the site.

```sh
cd studio
pnpm install
pnpm dev      # panel on the right, H hides it
pnpm check    # typecheck
pnpm build    # dist/index.html, one file that opens straight from disk
```

**Moving and resizing:** drag the design to move it, pull a corner (or scroll, or pinch) to resize it, arrow keys to nudge. Its frame turns solid when it is centred. Around it, drag turns the product, shift-drag pans and the wheel zooms.

**Save** writes the sliders to `presets/<product>.json`, so a look is reviewed and versioned like code. **Download PNG** exports the framed square, on the table or, with **As on the site**, in a pool of light that fades to nothing.

Sizes are in centimetres and thread in millimetres. A real 40-weight embroidery thread is about 0.4 mm.

To add a product: write `../app/stitch/products/<name>.ts`, list it in the `index.ts` beside it, and add `presets/<name>.json`. The panel shows whichever settings the preset names (all of them are in `../app/stitch/settings.ts`).

These are renderings, not photographs. Wherever the shop shows one it says so.

The letters come from the pen program in `pen/`; see `pen/letters.py` to write new ones.

The pictures in `public/renders/` are this app's exports, **As on the site**, as 1400 px WebP. The shop shows them until its live view is ready. Export them again when a preset changes. Those in `thumb/` are 640 px, lit with the pointer over the product.

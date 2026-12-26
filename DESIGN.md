---
version: alpha
name: Stitch and Ash
colors:
  ink: "#000000"
  primary: "#5C5C5C"
  charcoal: "#0E0E0E"
  grey-950: "#1A1A1A"
  grey-400: "#9A9A9A"
  grey-200: "#CFCFCF"
  bone: "#E8E8E8"
  white: "#FFFFFF"
  border-rule: "#2A2A2A"
  outline: "#5F5F5F"
  focus: "#FFFFFF"
typography:
  h1: { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "2rem", lineHeight: 1.05, letterSpacing: "0em" }
  h2: { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "1.5rem", lineHeight: 1.1, letterSpacing: "0em" }
  h3: { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "1.125rem", lineHeight: 1.15, letterSpacing: "0em" }
  body-lg: { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "0.875rem", lineHeight: 1.55, letterSpacing: "0em" }
  body: { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "0.8125rem", lineHeight: 1.55, letterSpacing: "0em" }
  body-sm: { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "0.6875rem", lineHeight: 1.5, letterSpacing: "0em" }
  label: { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "0.65625rem", lineHeight: 1.3, letterSpacing: "0em", fontFeature: "'tnum' 1" }
  numeric: { fontFamily: "JetBrains Mono", fontWeight: 500, fontSize: "0.8125rem", lineHeight: 1.4, letterSpacing: "0em", fontFeature: "'tnum' 1" }
  # ── Type-scale steps (STI-446) ──────────────────────────────────────────────
  # tokens.css carries a --text-* step per size used by a component. The hero
  # --text-display clamp is fluid and is stated in prose under "Hero display line":
  # fontSize accepts only px/rem, so a clamp() here is a lint error.
  text-xs:   { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "0.65625rem", lineHeight: 1.3, letterSpacing: "0em", fontFeature: "'tnum' 1" }
  text-sm:   { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "0.6875rem",   lineHeight: 1.5, letterSpacing: "0em" }
  text-base: { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "0.8125rem", lineHeight: 1.55, letterSpacing: "0em" }
  text-lg:   { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "0.875rem", lineHeight: 1.55, letterSpacing: "0em" }
  text-xl:   { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "1.125rem",   lineHeight: 1.15, letterSpacing: "0em" }
  text-2xl:  { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "1.5rem",   lineHeight: 1.1,  letterSpacing: "0em" }
  text-3xl:  { fontFamily: "JetBrains Mono", fontWeight: 400, fontSize: "2rem",    lineHeight: 1.05, letterSpacing: "0em" }
spacing:
  # ── 4px base grid. `4xl`/`5xl` are the top of the scale (STI-446); the
  # section rhythm below is the same four values under the names
  # components already consume. `--measure` and `--content-max`/`--content-wide`
  # are length dimensions, so they belong to the grid the scale defines.
  xs:   "4px"
  sm:   "8px"
  md:   "12px"
  lg:   "16px"
  xl:   "24px"
  "2xl": "32px"
  "3xl": "48px"
  "4xl": "64px"
  "5xl": "96px"
  section-sm: "32px"
  section-md: "48px"
  section-lg: "64px"
  section-xl: "96px"
  measure:     "65ch"
  content-max: "68.75rem"
  content-wide: "100rem"
rounded:
  none: "0px"
  sm:   "0px"
  md:   "0px"
  lg:   "0px"
  # `ui` is the vendor bridge, not a scale step. @nuxt/ui ships
  # `:host,:root{--ui-radius:.25rem}` and its Tailwind `rounded-*`
  # utilities compile against that value, NOT against the keys above, so
  # it needs its own zeroed token. Mirrored as `--ui-radius: 0` in
  # app/assets/css/tokens.css.
  ui:   "0px"
  # `prose` is the second vendor bridge (STI-603). @tailwindcss/typography
  # hard-codes `border-radius: .375rem` on `.prose pre` and `.3125rem` on
  # `.prose kbd` and exposes `--tw-prose-*` for COLOR only — there is no
  # radius variable to set, so the plugin cannot be configured to emit 0.
  # Zeroing it therefore needs an unlayered override rule, not a config
  # value. Mirrored as `--radius-prose: 0` plus a `.prose` override in
  # app/assets/css/tokens.css. See "Prose radius bridge (`rounded.prose`)".
  prose: "0px"
components:
  button-primary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  button-secondary:
    textColor:        "{colors.bone}"
    typography:       "{typography.label}"
    rounded:          "{rounded.none}"
    padding:          "12px 16px"
  card:
    backgroundColor: "{colors.charcoal}"
    textColor:        "{colors.bone}"
    typography:       "{typography.body}"
    rounded:          "{rounded.none}"
    padding:          "16px"
  input:
    backgroundColor: "{colors.charcoal}"
    textColor:        "{colors.bone}"
    typography:       "{typography.body}"
    rounded:          "{rounded.none}"
    padding:          "8px 12px"
  badge:
    backgroundColor:  "transparent"
    textColor:        "{colors.grey-400}"
    typography:       "{typography.label}"
    rounded:          "{rounded.none}"
    padding:          "0px 8px"
  # `borderColor` is deliberately absent above. The badge boundary is the
  # 1px `primary` hairline, and the schema's valid component sub-tokens are
  # backgroundColor / textColor / typography / rounded / padding / size /
  # height / width — `borderColor` is a `broken-ref` warning, so the
  # boundary is stated in prose under "Badges" with `rule` / `rule-control`
  # rather than forced into a key the linter would reject.
  surface-well:
    backgroundColor: "{colors.grey-950}"
  divider:
    backgroundColor: "{colors.border-rule}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor:        "{colors.ink}"
  button-disabled:
    backgroundColor: "{colors.white}"
    textColor:       "{colors.ink}"
    typography:      "{typography.label}"
    rounded:         "{rounded.none}"
    padding:         "12px 16px"
  price:
    textColor:        "{colors.grey-200}"
    typography:       "{typography.numeric}"
  # The header cart count chip. `numeric` is the system's count step and
  # carries `fontFeature: "'tnum' 1"`, which is the actual reason this is
  # `numeric` and not `label`: a bare integer must be tabular or the
  # digit jitters as it changes between 9 and 10 (STI-521).
  #
  # The `1.4em` min-width/height box is NOT the constraint — it is
  # expressed in `em` of the chip's own font-size, so it scales with the
  # type and stays valid at any step. STI-515 stepped the size DOWN to
  # `label` to fit a fixed box that was never fixed. Use the full
  # `numeric` size; the box follows it.
  cart-pill-count:
    backgroundColor: "{colors.ink}"
    textColor:       "{colors.bone}"
    typography:      "{typography.numeric}"
    rounded:         "{rounded.none}"
  # ── Hairline rules (STI-446) ────────────────────────────────────────────────
  # The single allowed "depth" (see Elevation & Depth). `rule` is the standard
  # 1px divider in `border-rule`; `rule-light` is the same hairline with the
  # colour made explicit via `color-mix`, which is how it is expressed in
  # `tokens.css` so a translucent rule cannot be confused with a solid one.
  # `rule-light` is a composite, not a Dimension, so it is stated here in prose
  # rather than as a `rounded:`/`spacing:` key — the spec schema has no token
  # type for a shorthand border and drops it silently if given one.
  # Its source colour is `colors.border-rule`; mirrored as
  # `--rule: 1px solid var(--border-rule)` and
  # `--rule-light: 1px solid color-mix(in srgb, var(--border-rule) 100%, transparent)`.
  # ── Motion (STI-446) ───────────────────────────────────────────────────────
  # `transition-fast` / `transition-base` / `transition-slow` are the only three
  # durations in the system. Easing is always `ease`. There is no token type
  # for a millisecond easing, so these are stated in prose under "Motion"
  # below rather than forced into `spacing:` (which accepts px/rem dimensions
  # only — `120ms ease` is silently dropped, not reported).
---

## Overview

Stitch and Ash is a premium black-apparel label built around embroidered
design. The UI is **compact monochrome minimal**: pitch-black ground, a flat
achromatic grey hierarchy, **one typeface (JetBrains Mono) carrying everything
from hero lines to body to price**, square edges everywhere, and hairline
dividers in place of shadow. There is no editorial serif, no warm bone, no
thread-gold accent, no rounded surfaces, no second typeface.

The brand direction is restraint. A UI that disappears into the garment and
lets the embroidery carry the visual weight. Hierarchy is communicated
through type weight, hairline rules, and whitespace — never through color
contrast shifts, shadow, or radius.

## Colors

The palette is **fully achromatic on pitch black**. There is one allowed
warmth — the slight #E8E8E8 of `bone` (replacing the prior warm bone
#F7F3EC, stripped of its warmth for full neutrality). Every other token sits
on the grey ramp from #0E0E0E to #FFFFFF.

- **ink (#000000)** — the page ground, header, and product framing.
- **charcoal (#0E0E0E)** — elevated surface for cards and modals;
  distinguishable from `ink` only by a 1px hairline, never by shadow.
- **grey-950 (#1A1A1A)** — tertiary surface, hover wells, image fallback
  plates.
- **border-rule (#2A2A2A)** — mid-dark; the single hairline/divider value
  and the disabled-control fill. **Dividers only.** A decorative hairline
  is exempt from WCAG SC 1.4.11; a control boundary is not, so this
  value is never a control border. See `outline`.
- **outline (#5F5F5F)** — the boundary colour for form controls: inputs,
  textareas, selects, quantity steppers. Chosen as the first step on the
  grey ramp that clears SC 1.4.11 **3:1** against every surface a control
  is filled with — 3.02:1 on `charcoal`, 3.29:1 on `ink` (fill controls
  on `ink`/`charcoal` only; it is 2.89:1 on `grey-950`). `border-rule`
  (1.34:1) and `primary` (2.89:1) both fail 3:1 on `charcoal`, so
  neither can carry this role.
- **primary (#5C5C5C)** — muted strokes and the brand surface for
  low-emphasis interactive elements.
- **grey-400 (#9A9A9A)** — secondary text, captions, metadata, timestamps,
  microcopy.
- **grey-200 (#CFCFCF)** — default body-text color for paragraph copy that
  is not hero or special.
- **bone (#E8E8E8)** — neutral emphasis text, the only "off-black" tone
  permitted for inline emphasis.
- **white (#FFFFFF)** — reserved for max-contrast moments only: primary
  CTA fill, focus ring. Use sparingly; overuse flattens contrast.
- **focus (#FFFFFF)** — a 2px solid square focus ring, 4px offset, no
  color tint. Accessibility-first. The 2px ring is stroke geometry and stays
  off-grid; the 4px offset is spacing and snaps to the base unit.

**Forbidden in this seed**: warm bone #F7F3EC, thread-gold #B08D57,
error-ember #9F3A2F, ash-silver #C0C0C0. Any signal previously carried by a
hue must be re-expressed through weight, underline, or border.

## Typography

**One family does all the work: JetBrains Mono**, small and quiet beside the
written name. Olive chose the face and the size on 2026-12-25 from twelve options
on the real page.

- **Case** is as written. No capitals for style, and no added letter-spacing: both
  made the shop read as a terminal.
- **Weight** is 400. 500 marks the one thing in a group that matters, such as a
  cart line's name. No italics.
- **Size and grey** carry the hierarchy: names and prices large, facts in
  `grey-200`, their labels in `grey-400`.
- **Body copy is 13px**, product names 20px. Fields are 16px on phones, or iOS zooms
  the page when one is tapped.

### Type scale (the `--text-*` steps)

The named roles (`h1`, `h2`, `h3`, `body-lg`, `body`, `body-sm`, `label`,
`numeric`) are what components are described against. The `text-*` steps are the
same sizes under the names `tokens.css` mirrors, so every `--text-*` property
traces to a key in this file: `text-xs` = `label`, `text-sm` = `body-sm`,
`text-base` = `body`, `text-lg` = `body-lg`, `text-xl` = `h3`, `text-2xl` =
`h2`, `text-3xl` = `h1`. In pixels: 10.5 / 11 / 13 / 14 / 18 / 24 / 32.

### Hero display line (`--text-display`)

The one fluid size: `clamp(2.5rem, 6vw + 1rem, 6.5rem)`. It has no `typography:`
key because the spec types `fontSize` as px/rem, so a `clamp()` there is a lint
error.

### Fallback stack (`--font-body`)

`"JetBrains Mono", monospace`. The system mono only stands in while the face loads. If a
screenshot shows it, the face failed to load and that is a bug.

### Scaled SVG text (the `viewBox` trap)

An SVG `viewBox` is a fixed user-space coordinate system that the browser
scales to whatever box it renders into. A `font-size` written as a
**presentation attribute** — `font-size="13"` on a `<text>` element — is
expressed in those user units, so the size that actually reaches the shopper is
`declared x (renderedWidth / viewBoxWidth)`. On a `0 0 600 750` plate rendered
~400px wide, a perfectly on-ramp `font-size="13"` (the `text-base` step) lands
at **~8.7px**. A presentation attribute is not a CSS declaration, so it never
resolves through `tokens.css`; a component can drop below the type floor with
every existing gate green. It has no `typography:` key here for the same reason
`--text-display` has none: the constraint is a rendered outcome, not a
declarable value.

The rule, in both directions:

- **Legible text is never an SVG presentation attribute.** Text a shopper has
  to read takes a `--text-*` token in a CSS rule (`font-size:
  var(--text-base)`), so it is checkable against the scale the way every other
  text node is.
- **The constraint is the rendered size, not the declared one.** For text set
  inside a scaled `viewBox`, size for the step that must appear on screen,
  divide by the scale factor, and round **up** to a whole user unit. The floor
  of the ramp is 10.5px (`text-xs` = `label`), so no caption may render below it however the user units are spelled.
- **Decorative text may stay an attribute** when it is a logo lockup, a
  duplicate of a neighbouring text node, or otherwise carries no reading
  obligation — and it must never be the only copy of a string on the page.

`design:drift` reads this file's frontmatter and `tokens.css`; it does not
render the page. This class of defect is therefore invisible to the token gate
by construction and needs the source read plus a three-viewport visual review
to be caught at all.

## Layout

Compact modern rhythm on a **4px base grid** (tightened from the prior
0.5rem grid). Section spacing is reduced roughly 40% from the previous
warm-bone era.

- **Page gutter** — `clamp(1.25rem, 4.5vw, 4.5rem)`, the same on every page, so the
  header, the landing and the inner pages share one left edge.
  Mirrored as `--gutter`. Like `--text-display`, it is a `clamp()` and so
  cannot be a `spacing:` key (dimensions only); it is stated here.
- **Section spacing** — `section-sm 32px`, `section-md 48px`,
  `section-lg 64px`, `section-xl 96px`. Pick the smallest one that still
  separates the blocks. These are the top of the 4px grid re-expressed under
  the names components consume, and they are **aliases of the scale, not new
  steps**: `section-sm` = `2xl`, `section-md` = `3xl`, `section-lg` = `4xl`,
  `section-xl` = `5xl`. If the two ever disagree, the scale wins.
- **Running stitch** — `rule-stitch`, `1px dashed` in `primary`, mirrored as
  `--rule-stitch`. It separates rows, tiles and detail panels. Plain `rule`
  stays for vendor surfaces.
- **Base unit** — `4px`. Every padding, gap, and offset snaps to it. No
  `13px` or `7px`; either 12 or 16. The grid governs **spacing geometry**.
  **Stroke geometry** is out of its scope and is deliberately off-grid: the
  1px hairlines and the 2px focus ring are line weights, and rounding a
  hairline up to 4px turns a rule into a slab. An *offset* is spacing, not
  stroke, so no offset is exempt.
- **Container max** — 68.75rem; content reaches it sooner because the
  surrounding rhythm is tighter.
- **Reading measure** — 65ch. Long-form copy (journal articles) caps here.

### Layout measures

| Token | Value | Mirrored as | Used for |
|---|---|---|---|
| `content-max` | 68.75rem | `--content-max` | Standard page content container |
| `content-wide` | 80rem | `--content-wide` | Full-bleed sections (header, marquee) |
| `measure` | 65ch | `--measure` | Long-form reading column |
| `gutter` | `clamp(1rem, 2vw + 0.5rem, 2.5rem)` | `--gutter` | Fluid page inset |

`content-max` and `content-wide` are `spacing:` keys above because they are
plain `rem` dimensions and belong to the same grid. `gutter` is fluid and
lives here for the same reason `--text-display` does.

## Elevation & Depth

**Flat.** No shadows on cards, modals, buttons, or focus. Hierarchy
arrives only through:

1. **1px hairline borders** (color: `border-rule` #2A2A2A) between
   sections and at the edge of every elevated surface. Form controls are
   the one exception: they take `outline` (#5F5F5F) so the
   boundary clears SC 1.4.11 3:1.
2. **Surface tint shift** — `ink` → `charcoal` → `grey-950`, each
   distinguishable only by a hairline, never by shadow or glow.
3. **Weight and underline in type** — never shadow or blur.

The one allowed "depth" is the 1px hairline, and it counts as a border,
not as a shadow. If a design choice needs an actual shadow to read, the
design is wrong; rework it.

### Hairline rules (`--rule`, `--rule-light`, `--rule-control`)

Three named shorthands, all 1px. They exist so a border is never typed as a
raw `border` declaration at the call site:

- `rule` — `1px solid var(--border-rule)`. The standard divider: table rows,
  section breaks.
- `rule-light` — the same hairline with the colour expressed as
  `color-mix(in srgb, var(--border-rule) 100%, transparent)`. At 100% it
  renders identically to `rule`; the explicit form is what stops a future
  edit from quietly making a rule translucent without anyone deciding to.
- `rule-control` — `1px solid var(--outline)`. The form-control boundary, and
  the only shorthand not in `border-rule`. A decorative hairline is exempt
  from WCAG SC 1.4.11; the boundary of an input is not, so a control boundary
  has to clear **3:1** and `border-rule` (1.34:1) does not. Traces to
  `colors.outline`.

None of the three is a Dimension, so none can be a frontmatter key — see the
note in the frontmatter. `rule` and `rule-light` trace to
`colors.border-rule`; `rule-control` traces to `colors.outline`.

## Shapes

**Zero radius everywhere.** Buttons, cards, inputs, badges, image plates,
modals, focus rings — all square. The 2px radius that lingered in the
prior `radius-tight` token is **deleted**, not preserved. Every `rounded:`
key in this seed resolves to `"0"`.

### Third-party radius bridge (`rounded.ui`)

Declaring `--radius-*: 0` is not sufficient on its own. `@nuxt/ui` ships its
own root token, `:host,:root{--ui-radius:.25rem}`, and the Tailwind
`rounded-*` utilities it registers compile against **that** value —
`rounded-sm` is literally `border-radius:var(--ui-radius)`. Any component
that uses a `rounded-*` class therefore reintroduces a 4px corner on the
live site even though every `rounded:` key here is `"0px"`.

The bridge is `rounded.ui: "0px"`, mirrored as
`--ui-radius: 0` in `app/assets/css/tokens.css`. It is part of the token
chain, not a component override: `DESIGN.md` -> `tokens.css` -> components.

Utility classes are not the design system. A component that needs square
edges takes `rounded-none` (or inherits the zeroed root), never `rounded`,
`rounded-sm`, or `rounded-full`. `rounded-full` in particular is a pill and
has no place in a square-edged system.

### Prose radius bridge (`rounded.prose`)

`@tailwindcss/typography` hard-codes a radius inside its prose rules:
`.375rem` on `.prose :where(pre)` and `.3125rem` on `.prose :where(kbd)`.
Unlike its colors, which are exposed as `--tw-prose-*` custom properties,
**the radius is a literal in the plugin's own stylesheet and has no
variable**, so no prose config value can zero it. It reaches the built CSS
because `@nuxt/ui` pulls the plugin in transitively.

The bridge is `rounded.prose: "0px"`, mirrored as `--radius-prose: 0` and an
unlayered `.prose` override in `app/assets/css/tokens.css`. The override has
to be unlayered: in the built stylesheet the plugin's rules sit inside
`@layer utilities`, and an unlayered declaration beats a layered one at any
specificity, so it needs neither `!important` nor a specificity arms race.

This is a decision, not a workaround. The house rule is **zero radius
everywhere with no exceptions**, and prose is not one. If prose styling is
ever adopted, it renders square on the first day rather than reintroducing a
4px corner that no source edit in `app/` can see.

The honest scope limit: the override changes the **resolved** value, not the
**emitted** bytes. The plugin still writes `.375rem` and `.3125rem` into the
stylesheet, so both stay pinned in `scripts/ci/border-radius-ratchet.txt`.
Those two entries are a *vendor-emission tolerance*, not a design allowance —
they exist because the only way to delete the bytes is to drop the plugin,
which is a dependency change, not a CSS one. If the plugin is ever dropped,
the entries and the override both go.

## Motion

Three durations, one easing. There is no spring, no bounce, no per-component
timing.

| Token | Value | Mirrored as | Used for |
|---|---|---|---|
| `transition-fast` | 120ms `ease` | `--transition-fast` | Product-card image swap, hover state |
| `transition-base` | 200ms `ease` | `--transition-base` | Default state change |
| `transition-slow` | 350ms `ease` | `--transition-slow` | Large surface changes only |

Nothing exceeds 350ms. Motion never carries meaning on its own — it may
confirm a state change, never be the only signal of one, and never blocks
input.

These have no frontmatter keys on purpose. The spec schema has no token type
for a millisecond easing, and `spacing:` accepts only `px`/`rem` dimensions:
`"120ms ease"` written there is **silently dropped** by the linter and the
export, with no warning. Stating them here keeps them canonical without
feeding the linter a value it cannot represent.

## Components

### Buttons
- **Primary** — white fill, black text, square, label typography,
  `12px 16px` padding. No hover transition beyond a 100ms background
  swap to `grey-200` (#CFCFCF).
- **Secondary** — transparent fill, `primary` (#5C5C5C) text, square, label
  typography. Focus ring: 2px white solid.
- **Tertiary** — text-only link, no underline at rest, underline on hover.
- **Disabled** — `primary` border, `grey-400` text, no fill.

### Forms
- **Input** — charcoal background, `outline` (#5F5F5F) 1px
  boundary, body typography, `8px 12px` padding. `outline` is the
  control-boundary token and is the minimum that clears SC 1.4.11 3:1 on the
  control's own fill; `border-rule` is a divider token and is not a
  substitute. Active field is distinguished by the underline (grey-400
  bottom edge), never by a box-shadow ring.
- Labels sit above inputs in `label` typography.
- Validation messages use grey-400 weight plus underline; never red text.

### Landing
The whole shop in one screen: the written name, and one row per piece with its
price. On anything 520px tall or more it does not scroll, on a phone or a desk.
The stitched circle turns behind it.

- Rows are links, `clamp(44px, 7.6svh, 68px)` tall (48px floor on a phone),
  separated by `rule-stitch`.
- There is no tagline, no statement and no copy other than names and prices.

### Written name (`WrittenName`)
The name as drawn by the pen in `studio/pen`, traced to `app/assets/name.svg`.
It takes the text colour. Full size on the landing, small in the header
elsewhere. It is artwork, not type: never re-set it in a font.

### Stitched circle (`StitchCircle`)
Decoration behind quiet pages only: landing, contact, orders and errors.
Settings are `studio/presets/homepage.json`, tuned in Studio. Its light follows the
pointer. It holds still under `prefers-reduced-motion`, and if it cannot be drawn
the page is plain black.

### Product tile
A picture with no background, then name and price on one line closed by
`rule-stitch`. No plate, badge, spec line or quick add. The whole tile is one link.

### An open piece
There is no separate product page. A piece opens under its row on the landing, and
pressing the row again closes it. It has its own address, `/product/<handle>`, so it
can be shared and the back button works.

- **Order:** facts, then sizes and the button on one line. On a phone, sizes and
  button come first. Nothing folds away.
- **Picture** stands beside the column, in front of the circle, which dims to 40%.
  On a phone it sits between the row and the facts.
- **Pictures** are drawn live from the same models and presets as Studio, and the page
  says "Rendering" beneath them. One lamp lights them, dimming with distance. The pointer
  draws it part of the way over; until then it rests where Studio left it, and under `prefers-reduced-motion` it stays there. The files
  in `public/renders/` show first, and are all there is without WebGL. When a piece has photographs in Shopify, delete its `renders` in
  `app/data/products.ts` and the photographs take over.
- **Match what ships:** the hoodie is modelled on the blank's own size chart, and
  the hoodie, patch and landing circle use the same lettering settings.
- **Sizes** are plain letters; the chosen one is white with a dashed underline.
- **Button** reads "Add to cart". Disabled, it reads "Sold out", or "Unavailable"
  when the store cannot be reached. Nothing else.
- `/shop`, `/products` and `/collections` go to the landing.

### Product copy
Product copy is a spec sheet, not prose. It states what the thing is; it
does not sell it.

- **Format** — the Shopify description (`bodyHtml` in
  `catalog/products/*.yaml`) is one or more `<h3>Label</h3>` +
  `<ul><li>line</li>…</ul>` pairs and nothing else. No `<p>`, no prose.
- **Place** — under the piece's row on the landing, one line per section, all
  of it showing.
- **Label** — one of Material, Fit, Construction, Embroidery, Size,
  Application, Care, Shipping & Returns. Nothing else.
- **Limits** — at most 7 sections per product, at most 4 lines per section.
- **Line** — one fact per line, at most 8 words, ending in `.`.
  Fragments, not sentences: "Dropped shoulder."
- **Banned** — adjectives of judgement (premium, precise, intentional,
  substantial), claims about the buyer ("built for people who…"),
  second person, "we/our", metaphors, em-dash asides, explanations of why
  a detail matters ("that's the point").
- **Uniqueness** — a fact appears once per product.
- **Enforced** — `src/catalog/product-copy.test.ts` fails CI on structure,
  labels, limits, line rules and uniqueness, and on any drift between the
  catalog YAML and the static mirror in `app/data/products.ts`.

Example (sku-001), as the lines read:

```
Material — Heavyweight fleece.
Fit — Dropped shoulder.
Embroidery — Grey thread on black. / Large circle on the back.
Care — Cold wash, inside out. / Tumble dry low or hang. / Do not dry-clean.
Shipping & Returns — Made to order. / Tracked shipping. / [returns lines — see below]
```

Only state what is true of the piece we actually ship. A fact with no supplier
behind it (a fibre content, a lead time, who sews it) stays off the page.

**The returns lines are not written here.** STI-681: the store published
"Returns within 14 days, unworn." on sku-001 and "Final sale." on sku-002 and
sku-003 simultaneously, and this spec is how the contradiction became durable.
Commit 79ad80e ("product descriptions are spec lines, not brand prose", #204)
introduced both strings; before it, no SKU mentioned returns at all. The 14-day
promise was not carried over from a quote, a supplier, or an operator decision
— that commit *authored* a quantified, legally-operative commercial commitment
while removing unverified prose.

Because this document transcribes the PDP as the exact current copy, any agent
re-authoring from it reproduced the invented promise faithfully. That is why
the returns copy is no longer transcribed here.

**Single source: `catalog/returns/default.yaml`.** That file holds the policy
and the exact customer-facing lines; `src/catalog/returns.ts` validates and
loads it, `catalog:validate` reads it, and every SKU's Shipping & Returns
section must render those lines verbatim.

**The returns direction is NOT an operator decision yet.** It is an unconfirmed
default: **faulty-only**. No change-of-mind returns window; a faulty or wrong
item is replaced. So the policy is one line, not a 14-day promise — the line it
declares is stated once and applied to all three SKUs.

This spec previously said "The operator's decision (STI-681): faulty-only."
That was false and was corrected on 2026-10-05. As of that date the operator
had answered nothing — the `ask_user_questions` card on STI-681 was still
`pending` and the thread held no user comment. The direction is a defensible
default (it is the direction 2 of 3 SKUs already published, and it fits
made-to-order embroidered goods), but do not cite it to a customer, a supplier,
or the KPI report as a ratified policy. If the operator later picks a real
returns window, it goes here and in the policy file in the same commit that
records the answer.

The policy is DECLARATION-ONLY, like `catalog/shipping/default.yaml`: nothing
in it is written to Shopify by `catalog:apply`. Do not restate the line in this
document, in a SKU, or in `app/data/products.ts` as freehand copy — restate it
from the policy file, or the drift returns.

Enforcement, three layers, because the first two only ever compared the repo
to itself: `src/catalog/product-copy.test.ts` fails CI unless every SKU's
returns lines equal the policy file's `lines` (and the static fallback in
`app/data/products.ts` equals the catalog `bodyHtml`),
`scripts/ci/returns-claim-gate.sh` fails when the classified directions
diverge, and `scripts/ci/shop-policy-gate.sh` asks the **live store** whether
it publishes a refund policy at all and whether that policy contradicts this
file's `direction:`.

The third layer exists because the first two were the whole story until
2026-10-05, and the store published **no** refund policy while every PDP
promised one — `shop { refundPolicy { url } }` returned `null`, so checkout had
a privacy policy to link and no returns policy to link. `returns-claim-gate.sh`
names its own limit in that respect: it does not call the Shopify API, so a
policy that exists only in Shopify is invisible to it. `shop-policy-gate.sh`
reads `direction:` from the policy file rather than hardcoding a position, so it
follows an operator decision instead of second-guessing it, and it fails OPEN
on a missing token or an unreachable store so that a fork pull request is not
blocked by a secret it cannot have — which is why its self-test pins the
negative controls, since "I could not ask" must never be reported as "the
policy is missing".

### Navigation
- One row on every page: the written name on the left, linking home (the
  landing omits it, since the name is the page); Shop, Contact and Cart on the
  right in `label`. Not sticky. No footer.
- The cart shows its count as a number. Every target is at least 44px, and the
  row fits a 320px viewport.
- The current page is marked by a dashed underline, never a pill.

### Badges
- Transparent fill, hairline `primary` border, `label` type, `0px 8px` padding.
- The boundary is `1px solid var(--primary)` — the `rule` shorthand's
  colour, not `rule-control`. `rule-control` is reserved for form
  controls that must clear SC 1.4.11 3:1; a badge is a decorative
  surface, so it takes the brand hairline. `borderColor` is not a
  declared sub-token (see the frontmatter note), so the boundary is
  stated here rather than in a key.
- **One declaration site.** `.badge` is styled in
  `app/components/Badge.vue` only. The unlayered copy in
  `app/assets/css/global.css` is a stale duplicate that disagrees on
  `background` (`grey-950`) and `border` (`border-rule`) and must be
  deleted, not reconciled — two declarations of the same class that
  disagree is a defect regardless of which one wins the cascade.


## Do's and Don'ts

**Do**

- Use only the twelve named colors. Add a new grey step only when a
  measured contrast pair demands it; never to "liven up" the palette.
- Run every UI change against `npx @google/design.md lint DESIGN.md` —
  resolve every `error`, every `contrast-ratio` warning, and every
  `orphaned-tokens` warning before merging.
- Verify visually on **desktop (1440×900), tablet (820×1180), AND
  mobile (390×844)**. A defect visible on only one viewport is still a
  defect.
- Keep `tokens.css` in lockstep with this file. `--ink-black`,
  `--font-body`, `--radius-md` — every CSS custom property must trace
  to a token here. Vendor-shipped custom properties count too: see
  `rounded.ui`. Vendor-shipped **geometry** counts the same way: a vendor
  that hard-codes a radius instead of exposing a variable needs a
  `rounded.*` bridge declared here before it is used, not after — see
  `rounded.prose`.
- Commit styling decisions here before they reach a component. PRs that
  introduce a color, type, or radius without a `DESIGN.md` update are
  rejected at QA.
- Express state changes through weight, underline, and border — not
  through hue.

**Don't**

- Don't add a second typeface.
- Don't reintroduce warm bone #F7F3EC, thread-gold #B08D57, ember
  #9F3A2F, or ash-silver #C0C0C0. These four tokens are explicitly
  retired — see the prior `Do's and Don'ts` for the rationale, which is
  now load-bearing history rather than live guidance.
- Don't reintroduce the deleted `radius-tight: 2px` token. Every
  `rounded:` key in this seed is `"0"`; future keys must also be `"0"`.
- Don't bring back the section eyebrow or kicker, or the deleted
  `components.eyebrow` token that carried it. The step is retired, not
  deprecated: a section's heading carries its own weight, and a small
  line above it only re-states the heading in quieter type.
- Don't adopt prose styling (`prose` / `Prose`) without `rounded.prose`
  mirrored into `tokens.css` first. `@tailwindcss/typography`'s `.375rem`
  pre and `.3125rem` kbd corners are the vendor's default, not a design
  decision, and this system has no prose radius exception.
- Don't add shadow, glow, gradient, blur, or `border-radius > 0`.
- Don't use Tailwind/Nuxt-UI `rounded`, `rounded-sm`, `rounded-md`, or
  `rounded-full` on a component. They compile against `--ui-radius`, not
  against `rounded.*`, so they escape the token chain. Use `rounded-none`
  or nothing at all.
- Don't ship a vendor stylesheet's default custom properties unzeroed.
  Audit `grep -oE '\-\-ui-[a-z-]+:[^;}]*' on the built CSS after any
  dependency bump; a radius or font default can reappear in a patch
  release without touching this file.
- Don't ship large blocks of prose copy. Headlines ≤ 6 words, body
  sentences ≤ 16 words, microcopy ≤ 40 chars.
- Don't use color to convey state. Weight + underline + border only.
- Don't use `border-rule` as a form-control boundary. It is a divider
  token; SC 1.4.11 exempts dividers, not the boundary of an input.
- Don't fork the file into a per-page or per-section variant. The single
  `DESIGN.md` is the contract; component code consumes tokens by name.
# Product development

From an idea to something on sale, and off sale again.

## Read this first

- Making things up is terminal work: Olive and omp, with Studio. Not Paperclip. See [automation.md](automation.md).
- Each stage has a reason to stop. Stopping at stage 3 costs an evening. Stopping at stage 7 costs a box of hoodies.
- A picture on screen is not a product. Thread is thicker, duller and less obedient.
- Olive decides at every stage. Nobody else can say a design is right.
- One new product at a time.

## Stages

| Stage | Work | Pass when | Stop when | Suggested limit |
| --- | --- | --- | --- | --- |
| 1. Idea | One sentence and who would wear it | You still like it a week later | You cannot say who | Free |
| 2. Studio | Draw it at real size in [Studio](../../studio/README.md), save the preset | Olive says "make this" | It only works on screen | 1 week |
| 3. Can it be sewn? | Check against [the limits](quality.md), ask an embroiderer | They say yes to size and detail | It needs redrawing three times | 1 week |
| 4. Can it pay? | `pnpm pricing` with real quotes | 50% at a believable price | It needs a price nobody pays | 1 week |
| 5. Sample | Sew-out, then a finished one | It beats the picture | Three rounds and still wrong | $250, 6 weeks |
| 6. Wear and wash | [Test in quality.md](quality.md) | Passes | Shrinks, bleeds, scratches | 2 weeks |
| 7. Photograph and list | Real photos, checked facts | List below is done | | 1 week |
| 8. Small run | The smallest quantity that pays | Sold half in 60 days | Sold under 10% in 60 days with 300 visitors | See pricing |
| 9. Keep, change or end | Review at day 30 and 90 | | | |

## Where our three are, 2026-12-26

| | Stage | Next step | In the way |
| --- | --- | --- | --- |
| Hoodie | 3 | One question to an embroiderer: "How wide can you stitch this in one hooping?" | About 52 cm wide on screen. Hoops are about 30 x 35 cm. An S is only 48 cm across |
| Keychain | 3 to 4 | Ask for a proof of our lettering at 14 cm | Nothing. $15 pays |
| Patch | 3 to 4 | Ask if six rings survive at 8 cm | The inner letters are only a few mm high. The limit for small letters is about 6 mm |

The patch is the hard one to sew, even though it is the cheap one. Fewer rings, or one word, would be easier and could look stronger.

## From drawing to thread

**Send the digitizer:** the design as SVG, plus a PNG at real size with a ruler in it, finished size in mm, fabric, thread numbers, and a photo of stitching you like. Not a screenshot of the lit 3D picture. They will try to stitch the shadows.

**Ask for:** the stitch count, a picture of the stitch plan, the DST file and the working file, and a photo of the sew-out.

**Guess the stitches first:**

```
stitches = area covered in square inches x 1,400, plus 12% underneath
```

The 1,400 is a [common estimate](https://sassydigitizing.com/tools/stitch-calculator) (read 2026-12-24). Say the letters cover 30% of a ring-shaped design:

| Circle across | Area of thread | Stitches | At $1 per 1,000 |
| --- | --- | --- | --- |
| 30 cm | about 33 sq in | about 52,000 | $52 |
| 25 cm | about 23 sq in | about 36,000 | $36 |
| 20 cm | about 15 sq in | about 23,000 | $23 |
| 52 cm | about 99 sq in | about 155,000 | $155, and more than one hooping |

Cost follows area. Two thirds of the width is less than half the price. The other lever is thinner letters.

**Bigger than one hoop** means two or more placements that must line up. It costs more, fails more, and shows a join. Ask for a sample before believing it works.

**Thread colour:** buy a real thread card. Screens lie, and dark greys lie most. Put strands on the actual fleece, by a window and under a lamp. **Olive chose black on black on 2026-12-28**, for all three products. It shows only when light catches it, so ask for a shiny thread (rayon or trilobal polyester), not a matt one, and see it sewn before ordering. Real stitching may be harder to see than the pictures on the site, which draw each thread thicker than life.

## Choose a blank

Buy two or three, one size, and score them blind:

| | Points |
| --- | --- |
| Feel inside, after 5 washes | 25 |
| Shape on you and on one other person | 25 |
| Holds stitching without puckering | 20 |
| Fibre you are happy to print on the page | 10 |
| Will it still be sold in a year? | 10 |
| Price landed | 10 |

Also: is the black the same black in every size? Buy an S and an XXL and look.

**One design size for S to XXL** keeps the cost down. Size it for the smallest: at most 65% of the chest width of an S, which is about 31 cm on the current blank.

## Real photographs

Renderings stay labelled until these exist. Then delete `renders` in `app/data/products.ts`.

1. Front, flat, on black or dark grey
2. Back, flat
3. On a person, back, standing. Say their height and size
4. On a person, moving
5. Close up, with light from one side
6. Inside: fleece and backing
7. Next to a hand or a coin, for size

Dark thread on black needs one lamp, low and to the side, in a dark room. Turn the overheads off. Move the lamp, not the camera, until the stitches stand up. Phone on something solid, lock the exposure, turn it down a little. A window at dusk is second best.

Do not brighten the thread afterwards. If it is hard to see in life, say so on the page.

## Before it is listed

- [ ] Every fact has proof: fibre, origin, size, care, time
- [ ] Measurements taken from the sample with a tape
- [ ] Origin and fibre shown, as [the law asks](legal.md)
- [ ] Price from a real quote
- [ ] Rendering labelled, or a real photo
- [ ] Read aloud. Nothing you would not say to a friend
- [ ] Published by [store.md](store.md) and bought once as a test

## Is anyone going to buy it?

Cheapest first:

1. Show it. Count people who ask where to get it, not likes.
2. A waiting list on the page. Suggested sign: 30 real addresses for a first hoodie run of 12.
3. A dated pre-order at full price, with the [30-day rule](fulfillment.md).

Friends saying "I'd buy that" is not evidence. Friends paying is a little.

## How many products

Up to five in the first year. Each new one costs a sample, a set-up, photos, stock and attention.

- Names say what it is: Hoodie, Keychain, Patch.
- Numbers continue: `sku-004`. Never reuse one.
- A changed design on the same thing is a new version, noted in the file and the order to the supplier. A changed blank is a new product.
- Ending one: stop reordering, sell through at full price, then set `ARCHIVED`. Keep the preset, the stitch file and the approved sample.

## Open questions for Olive

1. **How big, really, on the hoodie?** Recommended: 30 cm for the first sample. Then decide holding it.
2. **Simplify the patch?** Recommended: two or three rings at 8.8 cm.
3. **Which product first?** Recommended: the keychain. Lowest cost, no sizes, easiest to post, and it teaches you every step.

## Sources checked

Limits and their sources are in [quality.md](quality.md). Studio facts from this repository. The stitch estimate was read on 2026-12-24. The 30% coverage figure, scores, limits and sell-through signs are suggestions.

# Product development

From an idea to something on sale, and off sale again.

## Read this first

- Making things up is terminal work: Olive and omp, with Studio. Not Paperclip. See [automation.md](automation.md).
- Each stage has a reason to stop. Stopping at stage 3 costs an evening. Stopping at stage 7 costs a box of hoodies.
- A picture on screen is not a product. Studio draws thread thicker than life, and only a sample shows how it shines and pulls.
- No design goes to a supplier while `pnpm sewable` says FIX.
- Olive decides at every stage. Nobody else can say a design is right, or change [what makes the ring ours](quality.md#is-it-still-our-ring).
- One new product at a time.

## Stages

| Stage | Work | Pass when | Stop when | Suggested limit |
| --- | --- | --- | --- | --- |
| 1. Idea | One sentence and who would wear it | You still like it a week later | You cannot say who | Free |
| 2. Studio | Draw it at real size in [Studio](../../studio/README.md), save the preset | Olive says "make this" | It only works on screen | 1 week |
| 3. Can it be sewn? | [`pnpm sewable`](quality.md#can-it-be-sewn), then ask an embroiderer what it could not answer | Nothing to FIX, and they say yes | It needs redrawing three times | 1 week |
| 4. Can it pay? | `pnpm pricing` with real quotes | 50% at a believable price | It needs a price nobody pays | 1 week |
| 5. Sample | Sew-out, then a finished one | It beats the picture | Three rounds and still wrong | $250, 6 weeks |
| 6. Wear and wash | [Test in quality.md](quality.md) | Passes | Shrinks, bleeds, scratches | 2 weeks |
| 7. Photograph and list | Real photos, checked facts | List below is done | | 1 week |
| 8. Small run | The smallest quantity that pays | Sold half in 60 days | Sold under 10% in 60 days with 300 visitors | See pricing |
| 9. Keep, change or end | Review at day 30 and 90 | | | |

## Where our three are, 2027-01-01

| | Stage | Next step | In the way |
| --- | --- | --- | --- |
| Hoodie | 4 to 5 | Buy one sample from Apliiq, about $110 | It meets [their rules](vendors.md#will-they-turn-our-designs-down), just. They do not refund puckering. $125 leaves about $30 |
| Keychain | 3 to 4 | Olive sends [the message](../../art/keychain-maker/message.md). Start with 20 | Which thread weight they use, and the price at 4.8 cm wide. $20 pays up to about $8.60 each |
| Patch | 3 | Waits until keychains have paid for it | Needs a maker that prints and stitches, and accepts 4.7 mm letters |

## From drawing to thread

**Send the digitizer:** the design as SVG (`pnpm artwork hoodie hoodie.svg` writes it at real size), plus a PNG at real size with a ruler in it, finished size in mm, fabric, thread numbers, and a photo of stitching you like. Not a screenshot of the lit 3D picture. They will try to stitch the shadows.

**Ask for:** the stitch count, a picture of the stitch plan, the DST file and the working file, and a photo of the sew-out.

**The stitch count** comes from `pnpm sewable`. It is an estimate: the digitizer's number wins. Price follows it. This is [US Colorworks at 24 pieces](https://uscolorworks.com/embroidery-pricing); others charge up to $1 per 1,000:

| Hoodie design on an L | Stitches | Cost | Hoop placements, S to XXL |
| --- | --- | --- | --- |
| 53 cm, ten rings | 118,000 | $51 | 2 to 4 |
| 52 cm, seven rings | 103,000 | $45 | 2 to 4 |
| 52 cm, six rings | 94,000 | $41 | 2 to 4 |
| 52 cm, five rings | 84,000 | $37 | 2 to 4 |
| 37 cm, six rings | 67,000 | $30 | 1, and 2 on XL and XXL |
| **34 cm wide, five open rings, at Apliiq** | 59,000 | $28 | 1 |

**Five rings on the hoodie** (Olive, 2027-01-01), wider apart than before, so the words start to show in one thread. Every ring is filled with stitches. **Six on the patch** (she asked for five to seven, 2026-12-29). The smallest printed letters on the patch are 2.1 mm, which can still be read. A seventh would be 1.7 mm.

**Bigger than one hoop** means two or more placements that must line up. It costs more, fails more, and can show a join. Two ways round it: a shop with a larger machine, or a factory that stitches the back before sewing the hoodie together. Ask for a sample before believing any of them.

**Thread colour:** buy a real thread card. Screens lie, and dark greys lie most. Put strands on the actual fleece, by a window and under a lamp. **Olive chose one dark grey thread on 2026-12-29**, the same on every ring, for the hoodie and the patch. The keychain is still black on black. Both show mostly when light catches them, so ask for a shiny thread (rayon or trilobal polyester), not a matt one, and see it sewn before ordering. The pictures draw thread thicker than life, so it can be seen at all, and how much it shines is a guess until a sample.

## Choose a blank

**The hoodie is the 12.5 oz Independent IND420XD from Apliiq** (Olive, 2026-12-30): 420 gsm, oversized, dropped shoulder, 65 cm across in L. It is the one drawn on the site and in Studio. The 10 oz IND4000 takes 33 cm at most, and the 8.5 oz SS4500 is the cheapest. Changing it changes the product page.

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

**The design is 34 cm wide on every size** (Olive, 2026-12-29), so one stitch file does them all. It looks smaller on an XXL. Apliiq takes at most 34.3 x 34.9 cm on a back and 100,000 stitches, so the ring is turned until its long strokes fit. Until then it was to grow with the hoodie, which costs more and cannot be made one at a time.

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

1. **Which product first?** Recommended: the keychain. Lowest cost, no sizes, easiest to post, and it teaches you every step.

## Sources checked

Limits and their sources are in [quality.md](quality.md). Studio facts from this repository. The stitch estimate was read on 2026-12-24. The 30% coverage figure, scores, limits and sell-through signs are suggestions.

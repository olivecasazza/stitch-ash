# Quality

What each product has to be, how to check a delivery, and what to do with the bad ones.

## Read this first

- The approved sample is the standard. Not the proof, not the picture on the site.
- Runs of 100 or fewer: look at every piece. It takes an evening.
- Report faults to the supplier within the time you agreed. Suggested: the day after they arrive.
- Never send a customer something you noticed was wrong.
- If something could hurt someone, stop selling first and think second.

## Spec sheets

Copy, fill in, send with the order. Tolerances are suggestions to agree with the supplier.

| Hoodie | Spec | Allowed |
| --- | --- | --- |
| Blank, colour, fibre | From the supplier's label and test report | None |
| Each size: chest, length, sleeve | From the size chart, measured flat | 2 cm |
| Design width and height | | 5 mm |
| Centre of design from neck seam | | 1 cm |
| Centre of design from the middle | | 5 mm |
| Thread brand and number | | None |
| Backing | Cut-away, trimmed, soft against skin | |

| Keychain | Spec | Allowed |
| --- | --- | --- |
| Size | 14 x 4.8 cm | 2 mm |
| Sides stitched | Both | |
| Ring | Split ring, closed, no sharp end | None |
| Pull test | Holds 5 kg for 10 seconds | None |

| Patch | Spec | Allowed |
| --- | --- | --- |
| Diameter | 9 cm | 2 mm |
| Border | Corded, closed, no gap at the join | None |
| Backing | Adhesive with a peel sheet, sewable | |

## Is it still our ring?

The settings Olive chose are the design. Nothing below is changed to make something easier or cheaper to make (Olive, 2026-12-29).

| Rule | Ours |
| --- | --- |
| Names on the outer ring | 7 |
| Rings | 4 to 10 |
| Ring spacing | 3.25 to 4.8. Tighter locks the rings into each other, looser lets the words show |
| Letters shrink inward | 0.83 to 0.92 |
| Letter spacing | -0.91 to -0.4, packed tight |
| Stroke weight | 1.25 to 1.6 |
| Tall stems | 1.35 to 1.6 |
| Hole and rim off the middle | At most 0.5% of its width. Every writing is centred on them, not on where the pen started |
| Longer strokes on one side | At most 2.5%. The two she sent back were 4.5% and 5.6% |
| Uneven around the ring | At most 8.5%. The one she sent back was 12% |

- **The looser end is the hoodie's.** It is sewn in one thread, so Olive picked a ring whose words start to show (2027-01-01). Overlapping edges went from 46% to 18%.
- **A line of lettering** is centred by its small letters as much as by its tall ones.
- **Free to change:** size, place, angle, and *Writing*, which draws the same design by hand again.
- ***Write it again*** in Studio tries new writings and shows only one that keeps every rule, and can be sewn if any can.
- **If it cannot be sewn,** the answer is a bigger size, another way of making it, or another writing. If none works, say so and ask. Do not loosen the ring.
- The rules live in `app/stitch/look.ts`. Only Olive changes them.

## Can it be sewn?

Check every design before anyone outside sees it. The same command checks the ring:

```sh
pnpm sewable                          # every product as saved
pnpm sewable hoodie size=32           # try a change without saving it
```

Studio shows the same answer while you draw, under *Can it be sewn?*, and marks the trouble spots on the design.

It measures the stitching itself. The hoodie design is one size on every hoodie, and has to fit the smallest. A product listed in several sizes has its design grow with it, and detail is judged on the smallest, where it is finest.

| Check | Patch and keychain | Hoodie | Source |
| --- | --- | --- | --- |
| Smallest letters, without their tall strokes | 4 mm, 60-weight thread | 7 mm, 40-weight thread | [AMANN](https://fastembroidery.com/blog/small-embroidery-lettering-problems), [plus 2 to 3 mm on fleece](https://www.digitizingcraft.com/blogs/digitizing-tips/how-small-can-embroidery-text-be) |
| Thinnest line | 1 mm | 1.27 mm | [Patch maker](https://customirononpatches.co.uk/artwork-guidelines), [Printful](https://help.printful.com/hc/en-us/articles/50263985175953-How-should-I-prepare-my-design-for-embroidery) |
| Smallest gap | 0.7 mm | 1 mm | [0.5 to 1 mm](https://www.piworld.com/post/embroidery-digitizing-tips-on-creating-designs-with-letters/all) |
| Layers of thread in one place | 2 | 2 | Our choice. More breaks needles. Not a fault in the design: whoever makes the stitch file [removes what is hidden underneath](https://docs.wilcom.com/embroiderystudio/27/en/OnlineHelp/Summary/summary_-_special/summary_-_special-23.htm) |
| Room to seams and edges | 1 mm | 15 mm | A guess. Ask |
| Edges lying on another stroke in the same thread | 20% | 20% | Our choice. Lettering that reads easily has 5 to 8%. The hoodie has 18%, the patch 35% |

- **FIX** means it is not ready. Up to 2% of the lettering may break a limit, because pen strokes end in points. That 2% is our choice too.
- **ask** means only the supplier can say. Put it in the message.
- When a supplier gives their own limits, put them in `app/stitch/sewable.ts` and run it again. What our makers publish, and how each design measures up, is in [vendors.md](vendors.md#will-they-turn-our-designs-down). None of them names a thread weight.
- **It cannot tell you** how black thread looks on black cloth, how much the cloth pulls, or whether a join shows. Only a sewn sample can.

**Rings too small to fill with stitches** keep their size and shape and are made another way. The check says which rings, and the pictures draw them that way. Each product's choice is `small` in `app/stitch/products/`.

- **Patch: printed.** The whole design is printed on the cloth and the outer rings are stitched over it. [Makers offer print and stitching on one patch](https://www.pandapatches.com/custom-sublimation-patch-with-embroidery-why-choose-that). Printed words read [down to 2 mm](https://www.pandapatches.com/custom-printed-patches-when-to-choose-print-over-embroidery); smaller rings come out as texture. This kind of ink cannot print light on dark, so the cloth is white and the black is printed too.
- **Hoodie: a single line.** One thread follows the pen instead of filling the letter, as embroiderers do for [text too small to fill](https://digitemb.com/university/learn/paths/handle-small-text-caps-puff-applique-and-jacket-backs). How it reads on fleece needs a sample.

**Letters that run together.** In one thread, a stroke disappears where it lies on another. The rings overlap on purpose, so `pnpm sewable` says *ask*, not FIX. The answer is to leave cloth between the strokes, which `pnpm artwork` does: 1 mm on the hoodie, because fleece closes over less. That keeps 81% of the stitching and leaves 2% too thin to sew. On the patch the print underneath draws the edges. Whether it reads is for a sewn sample to say.

**Thread colour:** one dark grey, the same on every ring (Olive, 2026-12-29). The light on the stitches does the rest. For the hoodie, *Brightness* and *Inner rings darker* in Studio pick the nearest of [Apliiq's threads](https://help.apliiq.com/portal/en/kb/articles/custom-embroidery-thread-colors) for each ring, and the check names them. They take [up to 5 online](https://help.apliiq.com/portal/en/kb/articles/how-to-prepare-artwork-for-custom-embroidery). How bright each looks is measured off their photo, where Dark Grey and Black are close, so see real thread before ordering.

**Woven patches** are made on a loom, two to four times finer than embroidery: [letters from 2 mm, lines from 0.5 mm](https://www.pandapatches.com/patch-manufacturability-specs). They are flat. The check says when one would hold what embroidery cannot.

Long thin sweeps are sewn as a single running line, so they are not held to the thinnest line. Any that would run off the product are left out.

On fleece, ask for: cut-away backing, a film on top so stitches do not sink, and a first layer of stitches underneath. Large rings pull the fabric inward, so ask them to stitch from the centre out.

## Do the pictures look stitched?

```sh
pnpm pictures           # draws every product picture into public/renders, and checks them
pnpm pictures --check   # only checks
```

Run it after any change to the renderer, a preset or a close-up. It measures how much of the stitching in each close-up shows single threads, on an ordinary and a sharp screen. Under 40% fails. The close-up Olive called a smooth raised surface (2026-12-30) scores 9 to 16%, one full of specks 29 to 33%, and the good ones 52 to 93%.

Buildbot runs the check on every pull request, so a picture like that cannot reach the shop. It does not judge taste: look at them as well.

## Faults

| Level | Means | Hoodie | Keychain | Patch |
| --- | --- | --- | --- | --- |
| **Critical** | Could hurt someone, or illegal | Needle or needle tip left in, wrong fibre label | Sharp or open ring | Needle tip |
| **Major** | A customer would send it back | Hole, wrong size, crooked, puckering you see at arm's length, missing stitches, loose loops over 5 mm, stain | Unreadable, ring fails the pull, edge opens | Border opens, adhesive does not hold, wrong size |
| **Minor** | You notice, they may not | Loose thread end, slight shade difference | The same | The same |

## When a box arrives

1. Photograph the box before opening it. Note damage.
2. Count. Compare with the packing list and the order.
3. Put the approved sample on the table. Good light, plus one lamp from the side.
4. Check each piece: front, back, edges, inside. Feel for sharp points. Run a strong magnet over hoodies.
5. Measure five of them. If one is out, measure them all.
6. Pull-test five keychains. Peel and stick five patches on fleece, leave overnight.
7. Sort: good, fixable (trim a thread), bad.
8. Fill in the log. Decide by the table.
9. Write to the supplier the next day, even if all is well.

| Found, checking every piece | Do |
| --- | --- |
| Any critical | Accept nothing. Stop, photograph, write to the supplier |
| Major up to 2% | Accept, claim for those |
| Major 2 to 5% | Accept the good ones, claim, ask what changes next time |
| Major over 5% | Ask for a remake or refund of the whole order |
| Minor up to 10% | Accept |

**Over 150 pieces** you can check a random sample. The industry table (ISO 2859-1, level II, 2.5% for major faults) says:

| Delivered | Check | Accept with | Refuse at |
| --- | --- | --- | --- |
| 151 to 280 | 32 | 2 major | 3 |
| 281 to 500 | 50 | 3 major | 4 |

"2.5%" does not mean 2.5% bad is fine. It is the [worst average you would put up with](https://qualityinspection.org/what-is-the-aql/) over many deliveries. Critical faults are always zero.

Hoodies: check every one, always. There will never be so many that a $125 item is worth guessing about.

## Wear it and wash it

Do this once per blank and per design, before selling.

1. Measure chest, length and the design. Photograph.
2. Wash inside out, cold, as the care label says. Tumble dry low. Five times.
3. Measure and photograph after the first and the fifth.
4. Wear it for three full days, with a bag on your back.

| Look for | Stop if |
| --- | --- |
| Shrinking | Over 5% in either direction |
| Puckering round the design | Worse than the sample and it does not press out |
| Thread colour on a damp white cloth | Any |
| Pilling | You would be annoyed at $125 |
| Backing on bare skin | Scratches |
| Patch on fleece, washed | Comes off. Then the page must say "sew on for washing" |

This is a home test. Laboratories use named methods and charge for them. You need one if you sell to a big shop, or to children.

## Log

Private spreadsheet. One row per delivery:

```
date | supplier | order | item | delivered | critical | major | minor | sellable | claimed | got back
```

Each faulty piece a customer reports goes in the same file with the order number and what was wrong. The two numbers that matter:

- **Fault rate from supplier** = major + critical / delivered. Feeds the supplier's score in [vendors.md](vendors.md).
- **Fault rate at customers** = customer reports / shipped. Feeds `losses.faulty` in [pricing.md](pricing.md).

## The bad ones

- Claim first. Keep them until the supplier answers.
- Seconds may be sold as seconds: say exactly what is wrong, with a photo, and never below cost of posting. Suggested: only at a market table.
- Critical ones are cut up and thrown away.

## If it could hurt someone

1. Stop. Draft the product ([store.md](store.md)). Set the stock aside.
2. Write down what happened, when you heard, and how many are out there.
3. A company must tell the US safety agency [within 24 hours](https://www.cpsc.gov/Business--Manufacturing/Recall-Guidance/Duty-to-Report-to-the-CPSC-Your-Rights-and-Responsibilities) of learning something that suggests a serious hazard. When unsure, call them. Reporting is not admitting fault.
4. Then call a lawyer and your insurer.
5. Write to every buyer. Shopify can list who bought it.

## Open questions for Olive

1. **What happens to the hairlines?** Recommended: thicken the main strokes and drop the finest on the hoodie, keep them on screen.
2. **Do you accept seconds under your name?** Recommended: not in the first year.

## Sources checked

Read 2026-12-26: [Printify embroidery guide](https://printify.com/guide/embroidery-guide/), [Embrizo on satin width](https://www.embrizo.com/guides/satin-stitch-width), [QualityInspection.org on AQL](https://qualityinspection.org/what-is-the-aql/), [CPSC duty to report](https://www.cpsc.gov/Business--Manufacturing/Recall-Guidance/Duty-to-Report-to-the-CPSC-Your-Rights-and-Responsibilities). Sampling numbers and fleece advice come from search summaries of [MSC](https://mscqc.com/guides/aql-table-iso-2859-1) and [Three Layer](https://www.threelayer.com/blog/prevent-embroidery-puckering-fleece-hoodies), not the pages in full. Tolerances, the 5% and 10% limits, the pull test and the wash test are suggestions.

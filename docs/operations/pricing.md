# Pricing

How to set, check and change a price here. The arithmetic is done by `pnpm pricing`, from the costs in [catalog/pricing.yaml](../../catalog/pricing.yaml). This page says what goes in, how to read what comes out, and what to do about it.

## Read this first

- A price has to cover one item sold alone, in the post, including the ones that go wrong. If it only works in a big order, it does not work.
- The target is profit of 50% to 100% on top of real cost (Olive, 2026-12-24).
- The dearest product makes the least (Olive, 2026-12-30). The hoodie may stay under 50%, and `pnpm pricing` will still say TOO LOW. It must stay above zero in a bad stretch: one hoodie gone wrong costs more than a dozen keychains earn.
- "Profit on cost" and "margin" are different numbers. 50% on cost is a 33% margin. 100% on cost is a 50% margin.
- On a small item the supplier's price is only about a third of the real cost. Postage is the biggest part.
- Nobody changes a live price without Olive saying yes to the number.

## Where prices stand, 2026-12-28

```sh
pnpm pricing                          # every product at its catalog price
pnpm pricing sku-002=18 sku-003=14    # try other prices without changing anything
```

| Product | Price | Profit per order | On cost | Price for 50% | Price for 100% |
| --- | --- | --- | --- | --- | --- |
| Hoodie, six rings at 34 cm, Apliiq, 12.5 oz, dropped shoulder | $110 | $17.87 | 19% | $140 | $192 |
| The same at 33 cm on a 10 oz hoodie | $110 | $32.42 | 42% | $117 | $160 |
| The same at 34 cm on an 8.5 oz hoodie | $110 | $41.27 | 60% | $103 | $141 |
| Keychain | $15 | $5.38 | 56% | $15 | $20 |
| Patch, tracked parcel | $12 | $3.99 | 50% | $12 | $17 |
| Patch, plain envelope | $12 | $5.03 | 72% | $11 | $15 |

These use published prices and labelled guesses, not quotes. The command prints which lines are still guesses. Rerun it rather than trusting this table.

What it says:

1. **Keychain and patch reach the target, just.** A bad stretch takes nearly all of the profit on a patch.
2. **The hoodie works at $110 only if it costs $54 or less**, finished, packed and landed. Made on demand it costs $51 to $71, depending on the hoodie. Olive finds $110 too expensive (2026-12-28).

   Profit here is after the goods, postage, packing, card fees and expected losses. It is before the monthly bills (about $40), samples (about $370 once), advertising, income tax and your own time. What each saving does at $110:

   | Hoodie | As it is | Customer pays $8 shipping | [Apliiq VIP](https://www.apliiq.com/print-on-demand/join-apliiq-very-important-partner), 20% off | Both | Price for 50% with both |
   | --- | --- | --- | --- | --- | --- |
   | 12.5 oz | $18 | $25 | $32 | $39 | $106 |
   | 10 oz | $32 | $40 | $44 | $52 | $86 |
   | 8.5 oz | $41 | $49 | $51 | $59 | $75 |

   VIP costs about $30 to $40 a month, so it needs 3 or 4 hoodies a month to pay.
3. **Printful cannot make our back design.** It embroiders the chest, a large front and the wrists of its hoodies, not the back. An earlier version of this page said otherwise. See [what to ask a supplier for](#work-backwards-from-the-price).

## The five ways to price, and which to use when

| Method | How it works | Use it here for |
| --- | --- | --- |
| Cost-plus | Add up every cost, add a profit | The floor. Always do this first |
| Target cost | Start from a price people pay, work back to the most the item may cost | Judging supplier quotes |
| Competitive | Look at what similar shops charge | Checking the result is believable |
| Value-based | Charge for what it is worth to the buyer | Small numbered runs, real hand work |
| Keystone | Double the supplier's price | A ten-second sanity check only |

[Shopify describes cost-plus, value-based and competitive pricing](https://help.shopify.com/en/manual/products/details/product-pricing/determine-pricing) and suggests reviewing costs every quarter. Keystone [leaves out shipping, overhead, duties and fees](https://www.shopify.com/blog/what-is-keystone-pricing), which is most of the cost of a $6 patch.

Two more you will read about:

- **Penetration pricing**, starting low to win customers. Do not. With no volume there is nothing to win back, and raising a price later is harder than launching at the right one.
- **Skimming**, starting high and dropping. It teaches people to wait. A numbered first run at a higher price is the honest version.

## Set a price

1. **Write down every cost** in `catalog/pricing.yaml`, using the checklist below. Mark each line `quoted`, `published` or `estimate`.
2. **Run `pnpm pricing`.** Note the price for 50%, the price for 100%, and the price with no profit.
3. **Look at five similar shops.** Same kind of item, similar size of business, price with shipping. Save the links and the date. Put the range in `market`.
4. **Pick a number** using the table.
5. **Check the bad stretch line.** It should be above zero. If not, fix the cost or raise the price.
6. **Write one paragraph** in the price log at the end of this page: the number, why, and what would change it.
7. **Get Olive's yes**, then follow [store.md](store.md) to change it.

| Situation | Do this |
| --- | --- |
| 50% price is below similar shops | Price between the 50% and 100% figures |
| 50% price is inside the range of similar shops | Use the 50% price, or a little above |
| 50% price is above every similar shop | Do not launch at that price and hope. Cut the cost, change the item, or sell it as a small numbered run |
| Bad stretch loses money | Treat the price as too low |
| More than a third of the cost is guesses | Do not buy stock yet. Get quotes. See [vendors.md](vendors.md) |

Suggested endings: whole dollars. No $9.99.

## The cost checklist

Most pricing mistakes are a missing line, not bad arithmetic. The first version of these prices missed packing, faults and premium cards, and treated the customer's $8 as if it were profit.

**In every item**

- [ ] Supplier's price, at the quantity you will really order. Not the 1,000-piece price.
- [ ] Set-up: digitizing, screens, sample charges, spread over the first run only.
- [ ] Extras: backing, rush, extra thread colours, oversize. A 9 cm patch bills as 4 inches because [sizes round up to the next half inch](https://247patches.com/patch-borders/merrowed/).
- [ ] Freight to you, and between suppliers.
- [ ] Import duty and broker. See [vendors.md](vendors.md).
- [ ] Pieces ruined in production. Ask who pays when an embroiderer spoils a blank you supplied.
- [ ] Your time inspecting and packing, at a wage you would pay someone.
- [ ] Mailer, card, label.

**In every order**

- [ ] Postage at the real weight to a middle distance. [USPS Ground Advantage, commercial, zone 5](https://www.usps.com/business/prices/2026/s-ground-advantage-com.csv): $8.24 under 1 lb, $10.50 at 2 lb (prices from 14 September 2026).
- [ ] Card fee. [Shopify Basic](https://www.shopify.com/pricing) takes 2.9% + 30¢ on standard cards and 3.5% + 30¢ on premium ones, on the whole amount including shipping and sales tax.
- [ ] Losses, below.

**Every month or once.** Shopify, domain, samples, photos, licences, insurance, accountant. The calculator does not hide these inside each item. It prints how many orders pay for them.

**Never a cost of the item.** Sales tax you collect. It is not your money. See [money-and-tax.md](money-and-tax.md).

## Shipping is part of the price

- We charge $8 under $70 and nothing from $70. A small parcel costs about $8.24 to post, so the $8 covers the stamp and nothing else.
- To the buyer, a $12 patch is a $20 patch. Judge small items by that total.
- An item added to an order that ships anyway is worth much more. The calculator prints both. That is why sets beat single patches.
- **A patch can go in an envelope.** Flat, untracked, $1.69 of postage. At $11 plus $2 for mail the buyer pays $13 instead of $20, and it still reaches 50%. The rules for the envelope are in [fulfillment.md](fulfillment.md). It needs its own shipping option in Shopify.
- At $70 the postage becomes ours. An order of $69 earns more than one of $70, so no price or bundle should sit between $70 and about $80.
- Do not hide a higher shipping charge to rescue a low price. Raise the price.

Ideas worth testing after launch, cheapest first: a set of three patches; keychain and patch together; free shipping at $40 for small items. Run each through the calculator first.

## Things that go wrong, in money

| Loss | Assumed | Based on |
| --- | --- | --- |
| Faulty item replaced | 3% of orders | Quality, defects and damage are [13.6% of return reasons](https://recustomer.me/en/blog/ecommerce-returns-data-2026); apparel returns run [14.5% of order value](https://forthroute.io/blog/ecommerce-return-rate-benchmarks-2026) (Loop, 2024). That is about 2%, rounded up |
| Lost or damaged in the post | 1.5% | Guess. [No neutral figure has been published](https://ecommopsindex.com/learn/ship-self-insure-breakeven/) |
| Refund to settle a complaint | 1% | Guess |
| Chargeback | 0.5%, plus $15 each | Guess for the rate. The [fee comes back only if you win](https://help.shopify.com/en/manual/payments/chargebacks/chargeback-process) |

Refunding an order [does not return the card fee](https://help.shopify.com/en/manual/fulfillment/managing-orders/refunding-orders).

**Changed-mind returns are not in there**, because the current policy does not accept them. If the policy changes, prices change with it. At the 14.5% apparel average, a hoodie sent back costs both postages, the card fee and, if it cannot be resold, the hoodie. Add a loss line before announcing the policy. See [returns-and-support.md](returns-and-support.md).

**Replace the guesses with facts.** After 50 orders, and then every quarter:

```
rate = orders with that problem / orders shipped at least 45 days ago
```

Under 50 orders, one bad parcel looks like a trend. Keep the assumed rate unless the real one is more than double it.

## Work backwards from the price

Suppliers answer "what do you want to pay?" better than "how much is it?". The calculator prints the most the goods may cost at a price.

At $110 and 50% profit, the finished hoodie may cost **$54.10** landed and packed. For the chosen blank from China:

```
  54.10  all goods
-  3.20  inspecting, packing, mailer
-  6.00  freight (guess)
= 44.90  for the hoodie and duty
/  1.52  duty at 52% (guess, to be confirmed by a broker)
= 29.54  most to pay the factory, stitched
- 20.30  blank
=  9.24  most to pay for the embroidery, each
```

So the question for that factory is: "Can you stitch this back design for $9 or less each at 50 pieces, and at what size?" If not, the choices are a smaller or lighter design, a higher price, or another blank. Fewer stitches is the strongest lever: US embroiderers charge from about [$0.40](https://uscolorworks.com/embroidery-pricing) to [$1 per 1,000 stitches](https://printpressco.com/pages/embroidery-quote), and a ring that is mostly gaps costs far less than a filled one.

## Quantity: cheaper each, more to lose

| Keychains | Each | Order total | Sold before profit, at $15 |
| --- | --- | --- | --- |
| 100 | $5.32 | $532 | about 50 |
| 250 | $3.64 | $910 | about 85 |
| 500 | $2.90 | $1,450 | about 135 |

[AEF Emblem prices](https://aefemblem.com/aef-keytags-keychains/aef-embroidered-remove-before-flight-key-tags/). The last column is the order total divided by what is left of each $15 sale after everything except the keychain itself, about $10.70.

Rules:

- First run is the smallest quantity that reaches the target, even if each one costs more.
- Never price from a quantity you have not bought.
- Buy the bigger tier only when the last run sold out in under 90 days.
- Money in a first run is money you can lose completely.

## Discounts and sales

| Discount on something priced at 50% on cost | Profit left |
| --- | --- |
| 10% | about two thirds |
| 20% | about 40% |
| 33% | nothing |

- No sales in the first 90 days. There is no "usual" price to discount from yet, and a fake one breaks [federal rules on former-price comparisons](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-B/part-233). See [legal.md](legal.md).
- Give something extra instead of money off. A patch costs under $6 and feels like more.
- Any code needs an end date, a limit on uses, and a run through the calculator at the reduced price.
- Never below the "no profit" price, except to clear seconds or a retired design.
- Friends and family: cost plus postage. Decide once, write it down.

## Selling to shops

Shops usually expect to pay about half the shelf price, because [keystone](https://www.shopify.com/blog/what-is-keystone-pricing) means doubling what they paid.

- An item can be sold wholesale only if half its price still covers goods and freight. At $15 the keychain sells to a shop at $7.50 against $7.17 of goods. That is not a business. At the 250-piece price it starts to be.
- Say no to wholesale until the item earns 100% on cost at retail.
- Consignment (the shop pays after it sells) suits one or two friendly shops. Terms are in [marketing.md](marketing.md).

## Change a price

Reasons to look again:

- [ ] A supplier, postage or duty changed by more than 5%. USPS changed prices in both July and September 2026.
- [ ] A quote replaces a guess.
- [ ] A design, size or material changed.
- [ ] Losses are more than double what is assumed.
- [ ] Every quarter. Paperclip runs this review and reports. See [automation.md](automation.md).

Then:

1. Update `catalog/pricing.yaml`. Never change a cost without its source.
2. Run `pnpm pricing`.
3. Moving up by 10% or less: do it at the next restock. More than 10%: one step, once, not several small ones.
4. Honour the old price for orders already placed.
5. Ask Olive. Then change `catalog/products/*.yaml` and `app/data/products.ts` in one pull request, and publish it by [store.md](store.md).
6. Add a line to the log below.

Judging whether a price is wrong takes numbers. With under 100 product-page visitors, no sales means nothing. **Suggested:** at 300 visitors and no sale, look at the pictures and the shipping cost first, then the price. Never test two prices on the same day for the same item.

## Price log

| Date | Item | From | To | Why | Look again when |
| --- | --- | --- | --- | --- | --- |
| 2026-12-26 | Hoodie | $185 | $110 | $185 was about 170% on cost and above every similar shop | A real quote for the current design |
| 2026-12-26 | Keychain | $35 | $10 | New product, first estimate. Left out packing and losses | Replaced the next day |
| 2026-12-26 | Patch | $15 | $6 | Same mistake | Replaced the next day |
| 2026-12-27 | Keychain | $10 | $15 | $10 made $0.63 an order. $15 makes 56% on cost | A real quote |
| 2026-12-27 | Patch | $6 | $12 | $6 lost $1.71 an order. $12 makes 50% on cost | A real quote, or patches going by envelope |

## Open questions for Olive

1. **Send patches by envelope?** Then $11 plus $2 postage reaches 50%. Making the patch 8.8 cm instead of 9 also drops it to the supplier's next size down and saves about 50¢ each.
2. **What does the hoodie cost?** It is the 12.5 oz from Apliiq (Olive, 2026-12-30). At $110 it makes 19% on cost, against 50% and more on the small things, which fits the rule above. Below about $108 a bad stretch loses money, unless the customer pays the postage or VIP takes 20% off.
3. **How big is the back design?** 34 cm wide on every size (Olive, 2026-12-29), unless a cheaper way to go bigger turns up.
4. **What is an hour of your time worth?** $20 is assumed.

## Sources checked

Read 2026-12-26: [Shopify, pricing products for profit](https://help.shopify.com/en/manual/products/details/product-pricing/determine-pricing), [Shopify, keystone pricing](https://www.shopify.com/blog/what-is-keystone-pricing), [Shopify plans and card rates](https://www.shopify.com/pricing), [Shopify, chargebacks](https://help.shopify.com/en/manual/payments/chargebacks/chargeback-process), [Shopify, refunds](https://help.shopify.com/en/manual/fulfillment/managing-orders/refunding-orders), [USPS Ground Advantage commercial prices](https://www.usps.com/business/prices/2026/s-ground-advantage-com.csv), [247Patches prices](https://247patches.com/patch-borders/merrowed/), [AEF Emblem prices](https://aefemblem.com/aef-keytags-keychains/aef-embroidered-remove-before-flight-key-tags/), [Recustomer returns data](https://recustomer.me/en/blog/ecommerce-returns-data-2026), [Return rates by category](https://forthroute.io/blog/ecommerce-return-rate-benchmarks-2026), [Shipping insurance break-even](https://ecommopsindex.com/learn/ship-self-insure-breakeven/).

Older research, not reopened: hoodie prices at similar shops and Printful and Print Press Co prices (2026-12-24).

This replaces the numbers in [the September pricing model](../merch/2026-09-27-pricing-margin.md), which had no quotes behind it.

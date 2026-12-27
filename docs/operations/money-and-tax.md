# Money and tax

Setting up, keeping books, paying tax on time, and not running out of cash.

This is not tax advice. It links the official rule and says what to ask an accountant.

## Read this first

- Open a separate bank account before the first sale. Nothing helps as much.
- Sales tax you collect is never yours. Move it out of sight.
- Put 30% of profit aside for income tax until an accountant gives you a better number.
- Your home state decides most of this and is **not confirmed here**. Shopify's stock location is called "Portland", so there is a section for Oregon.
- One paid hour with an accountant, before opening, with the list at the end.

## Set up, in this order

| Step | Why | Cost |
| --- | --- | --- |
| 1. Decide the form | Below | |
| 2. Register the name, if it is not your own | Banks ask for it | Set by the state |
| 3. [EIN](https://www.irs.gov/businesses/small-businesses-self-employed/employer-identification-number) from the IRS | Use it instead of your social security number | Free. Sites that charge are middlemen |
| 4. Bank account in that name | | Look for free |
| 5. City and state licence | Ask both | Varies |
| 6. Sales tax permit, if your state has the tax | Before the first taxable sale | Often free |
| 7. Shopify Payments, connected to that account | | |

**Sole owner or LLC?** Doing business without registering makes you a [sole proprietor](https://www.sba.gov/business-guide/launch-your-business/choose-business-structure) automatically. It is free, and your own savings are at risk if the business is sued or owes money. An LLC separates them, costs a state fee each year, and is taxed the same way by default. Suggested: LLC before selling to strangers if your state's yearly fee is small, otherwise start as sole owner with insurance.

**You do not need to file an ownership report.** US companies are now [exempt](https://www.fincen.gov/boi). Letters demanding a fee for it are scams.

## Sales tax

- You owe it where you have a connection: your home state from the first sale, and other states once you sell enough there. The common line is $100,000 a year. Check each state in [Shopify's list](https://help.shopify.com/en/manual/taxes/us/us-tax-reference).
- Register **before** collecting. Collecting without a permit is worse than not collecting.
- Some states do not tax clothing, or tax shipping. Shopify works it out once you tell it where you are registered.
- [Shopify Tax](https://www.shopify.com/tax) is free for the first $100,000 of sales, then 0.35% in states where you collect. It calculates. Filing is still your job.
- File on time even when you sold nothing.
- **Resale certificate:** with a permit, you can buy blanks and patches without paying sales tax on them. Send the form to the supplier.

### If home is Oregon

- [No state sales tax](https://help.shopify.com/en/manual/taxes/us/us-tax-reference), so nothing to collect at home. Other states still count.
- Without a permit, some out-of-state suppliers will want another form of proof for tax-free buying. Ask them.
- Oregon, Portland and Multnomah County have their own business taxes and registration, with exemptions for small businesses. **Not verified here.** Ask the accountant which forms you file even when you owe nothing.

## Income tax

- Profit goes on [Schedule C](https://www.irs.gov/forms-pubs/about-schedule-c-form-1040) with your own return, unless you choose otherwise.
- On top of income tax, [15.3% self-employment tax](https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes) from $400 of profit.
- Pay during the year if you expect to [owe $1,000 or more](https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes). Paying 90% of this year's tax or 100% of last year's avoids the penalty.

| For 2027 | [Due](https://www.irs.gov/faqs/estimated-tax/individuals/individuals-2) |
| --- | --- |
| January to March | 15 April 2027 |
| April and May | 15 June 2027 |
| June to August | 15 September 2027 |
| September to December | 15 January 2028 |

- **Stock is not an expense the day you buy it** under the usual rules. Small businesses have [a simpler option](https://www.irs.gov/publications/p334). Ask the accountant once, then stick to it.
- **1099-K:** payment companies must send one above [$20,000 and 200 payments](https://www.irs.gov/businesses/understanding-your-form-1099-k). You report all sales either way.
- **Paying a person $2,000 or more in a year** for work, a photographer for example, means [sending them a 1099-NEC](https://www.irs.gov/instructions/i1099mec). It was $600 before 2026. Get a W-9 before paying.
- **Keep records** [at least 3 years, 6 if unsure](https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records). Customs papers 5. Suggested: 7 for everything.
- Losing money year after year can make it a hobby in the tax office's eyes. Separate account, real records and a plan are the defence.

## Books

A spreadsheet is enough under about 30 orders a month. After that, pay for software that imports Shopify payouts.

| Account | What goes in |
| --- | --- |
| Sales | Item price |
| Shipping charged | What buyers paid for postage |
| Refunds | Minus |
| Sales tax owed | Not income |
| Goods sold | Supplier price, duty, freight in |
| Postage and packing | |
| Shopify and card fees | |
| Samples and design | |
| Marketing | |
| Insurance, licences, accountant | |
| Stock on the shelf | Worth something until sold |
| Owner in, owner out | Money you put in or take out. Not income, not a cost |

**Book the parts, not the payout.** Shopify sends one net number. Example, before sales tax, standard card:

| | Hoodie, free shipping | Keychain + $8 shipping |
| --- | --- | --- |
| Sales | $110.00 | $15.00 |
| Shipping charged | $0 | $8.00 |
| Card fee, 2.9% + 30¢ | -$3.49 | -$0.97 |
| **Arrives in the bank** | **$106.51** | **$22.03** |
| Label, taken separately | -$10.50 | -$8.24 |

New shops can wait [up to 5 business days](https://help.shopify.com/en/manual/payments/shopify-payments/getting-paid-with-shopify-payments/understanding-payout-delays) for the first payouts, and Shopify can [hold some back](https://help.shopify.com/en/manual/payments/shopify-payments/payouts/reserves). Never plan to pay a supplier with this week's sales.

### First of the month, one hour

- [ ] Payouts in Shopify match the bank
- [ ] Every purchase has a receipt, photographed
- [ ] Stock counted
- [ ] Sales tax moved to savings
- [ ] 30% of profit moved to savings
- [ ] Real cost per item compared with `catalog/pricing.yaml`
- [ ] The page below filled in

```
Month:
Orders ____  Items ____
Sales + shipping - refunds            = ____
- goods sold                          = ____
- postage, packing, fees              = ____
= kept per order x orders             = ____
- monthly bills                       = ____
= profit                              = ____
Cash in bank ____  of that, not mine (tax, unshipped orders) ____
One thing that cost more than expected:
```

**Break-even:** monthly bills divided by profit per order. `pnpm pricing` prints it.

## Cash before the first sale

Estimates. Change them as quotes arrive.

| | Keychain first | Hoodie first |
| --- | --- | --- |
| Sample | $110, $75 back on ordering | $200 |
| First run | $532 (100) | about $1,300 to $2,000 (24) |
| Mailers, cards | $50 | $60 |
| Shopify, domain, 3 months | $120 | $120 |
| Licence, permit, name | $50 to $200 | the same |
| Accountant hour, copyright | $200 to $350 | the same |
| Spare, 20% | $210 | $400 |
| **Money at risk** | **about $1,300 to $1,600** | **about $2,300 to $3,300** |

Rules:

- Decide the most you will lose before you start. Stop there.
- Money for unshipped orders is not yours yet. Leave it.
- Suggested reserve: two months of bills plus the refund of your five biggest open orders.
- No loans and no advances against sales in the first year. A fixed fee on an advance is a high interest rate in disguise.

## Insurance

Your home insurance probably does not cover a business. General liability with product cover averages about [$43 a month for clothing shops](https://www.insureon.com/retail-business-insurance/clothing-stores/cost) (search summary). Needed when a market or a shop asks for a certificate. Suggested before then: from the first hoodie sold to a stranger.

## Ask the accountant

1. Sole owner or LLC, in my state, at under $20,000 of sales?
2. Which state, county and city forms do I file, even at zero?
3. How do I treat stock?
4. Can I count the money I spent before opening?
5. Part of my home and my computer: worth claiming?
6. What percentage should I really set aside?
7. What would make you want to see me again before next year?

## If you stop

Fulfil or refund every order. Final sales tax return, close permits. Sell or write off stock. Cancel Shopify after exporting everything. Mark the final Schedule C. Keep the records.

## Open questions for Olive

1. **Which US state do you live in and run this from?** That is your "home state". Everything above depends on it.
2. **How much can you lose?** Recommended: write one number down now.
3. **Sole owner or LLC?** Recommended: ask the accountant, lean LLC if the yearly fee is under about $150.

## Sources checked

Read 2026-12-26: IRS on [self-employment tax](https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes), [estimated tax](https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes), [dates](https://www.irs.gov/faqs/estimated-tax/individuals/individuals-2), [1099-K](https://www.irs.gov/businesses/understanding-your-form-1099-k), [1099-NEC](https://www.irs.gov/instructions/i1099mec), [records](https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records), [small business guide](https://www.irs.gov/publications/p334); [FinCEN](https://www.fincen.gov/boi), [SBA](https://www.sba.gov/business-guide/launch-your-business/choose-business-structure), [Shopify Tax](https://www.shopify.com/tax), [Shopify state list](https://help.shopify.com/en/manual/taxes/us/us-tax-reference). Not opened: the EIN and Schedule C pages. Seen only as search summaries: payout delays, reserves, insurance price. The $100,000 line, the 30% and all start-up costs are rules of thumb.

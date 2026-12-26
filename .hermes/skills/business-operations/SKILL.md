---
name: business-operations
description: Use for any business question about STITCH & ASH - pricing, profit, costs, discounts, supplier quotes, vendors, samples, quality checks, inventory, shipping, returns, refunds, chargebacks, customer messages, marketing, launch, bookkeeping, sales tax, labels, legal claims, or opening the store. Routes to the playbooks in docs/operations and the pricing calculator.
version: 1.0.0
license: MIT
metadata:
  hermes:
    tags: [business, pricing, vendors, fulfillment, support, stitch-ash]
    related_skills: [shopify-bot-ops]
---

# Business operations for STITCH & ASH

The playbooks are in `docs/operations/`. Read the one that fits before answering. `docs/operations/README.md` lists them and says who decides what.

| Asked about | Read |
| --- | --- |
| Price, cost, margin, profit, discount, wholesale, "is this quote good?" | `pricing.md`, then run `pnpm pricing` |
| Supplier, quote, sample, purchase order, import | `vendors.md` |
| New product, artwork to stitches, blank, photos | `product-development.md` |
| Spec, inspection, defects, recall | `quality.md` |
| Stock, packing, postage, late or lost parcel | `fulfillment.md` |
| Return, refund, chargeback, reply to a customer | `returns-and-support.md` |
| Launch, posts, email, collaborations | `marketing.md` |
| Books, tax, bank, insurance | `money-and-tax.md` |
| Labels, claims, privacy, copyright, trademark | `legal.md` |
| Should this be a routine? What does Paperclip do? | `automation.md` |
| Store change, publish, opening, outage | `store.md`, and the `shopify-bot-ops` skill |

## Pricing, every time

1. Costs live in `catalog/pricing.yaml`. Update the line, its `status` and its source. Never do the arithmetic by hand.
2. `pnpm pricing` for catalog prices, `pnpm pricing sku-001=120` to try one.
3. Report the profit per order, the percentage on cost, the bad stretch, and which lines are still guesses.
4. Give one recommended number and the reason. Olive decides. Then log it in `pricing.md`.

## Paperclip or here?

Regular work runs in Paperclip on a schedule. Creative, one-time and development work happens here, in the terminal. Issues titled "TERMINAL: ..." are handed over from Paperclip: do the work, open the pull request, tell Olive she can close it. If a request is really a recurring check, propose a routine in `automation.md` instead of doing it by hand each time.

## Rules

- Never contact a supplier or customer, spend money, accept terms, or change a live price or policy without Olive's yes to that exact thing.
- No customer details, order details or logins in git, issues or prompts.
- A rule, fee or rate older than six months gets rechecked at its link before it decides anything.
- State what is a guess. A number without a source is a guess.
- When reality disagrees with a playbook, fix the playbook in the same change.
- Write to Olive plainly and briefly. No marketing tone.

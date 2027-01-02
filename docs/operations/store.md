# Running the store

How to change what the store says and sells, publish it, undo it, open it, and what to do when it breaks.

## Read this first

- **Shopify is the truth for products**: names, prices, sizes, descriptions and stock (Olive, 2027-01-01). The site shows what Shopify says. The files in `catalog/products/` are a copy, used for checking and for working out profit.
- **Settings are declared in code**, never edited by hand: the refund policy (`catalog/returns/`), the collections (`catalog/collections/`), and whether an item sells at zero stock (`inventoryPolicy`). `plan` shows any difference and `apply` fixes it. Shipping rates are declared in `catalog/shipping/` and compared, but Shopify's own page still sets them.
- **Always pull before you apply.** Apply writes the files over Shopify, so an old file would undo a change made by hand.
- There are two separate things to update: **Shopify** (prices, names, checkout) and **the site** (pages, pictures). They can disagree.
- Always look at the plan before applying it.
- Olive approves: prices, opening or closing the store, shipping charges, policies, deleting anything.
- No passwords, customer names, emails or order details in git, issues, or AI chats.

## Change a product or price

**By hand:** change it in Shopify's admin. The site follows. Keep the description's shape: one paragraph, then a heading and a list for each fact. For a price, run `pnpm pricing sku-001=130` first. See [pricing.md](pricing.md). Then `nix run .#catalog-pull` and open a pull request with what changed, so the copy and the profit numbers stay right.

**From the files**, for a bigger change or when an AI agent does it:

1. `nix run .#catalog-pull`, so you start from what Shopify says now.
2. Edit `catalog/products/sku-00X.yaml`. For a price, run `pnpm pricing` first.
3. Every claim needs proof from the supplier: material, size, origin, care, lead time.
4. `pnpm catalog:validate && pnpm catalog:test`
5. Open a pull request. It merges itself once the checks pass if the title starts with `feat:` or `fix:`.
6. Plan, read the plan, apply:

```sh
nix run .#catalog-plan
nix run .#catalog-apply
```

7. Look at the live product pages and put one in the cart. The price in the cart is the one that counts.

**Stop if the plan shows** anything you did not change, a status going to or from `ACTIVE`, or a variant disappearing. Lines about stock and shipping are reports. Apply does not write those.

### Logging in to Shopify from the terminal

Both commands need the store's app login. They find it in one of two ways:

| Where | How |
| --- | --- |
| nixlab's encrypted file, `secrets/shopify.yaml` | Needs the key file `nixlab/secrets/keys/users/olive.txt`. It is kept in Olive's password manager, not in git. Then `export SOPS_AGE_KEY_FILE=` that path |
| The cluster's copy, secret `shopify-secrets` in namespace `apps` | Works from any machine with cluster access. Command below |

```sh
get() { kubectl get secret -n apps shopify-secrets -o "jsonpath={.data.$1}" | base64 -d; }
SHOPIFY_CLIENT_ID=$(get SHOPIFY_CLIENT_ID) SHOPIFY_CLIENT_SECRET=$(get SHOPIFY_CLIENT_SECRET) \
  nix run .#catalog-plan
```

This login can do nearly everything in the store. Never print it, save it to a file, or paste it anywhere. AI agents use it only when Olive has asked for that store change.

### Undo a change

1. `git revert` the commit, open the pull request, merge.
2. `nix run .#catalog-plan`. It should show the exact reverse.
3. `nix run .#catalog-apply`.

If a wrong price is live and people are buying, do step 3 from the reverted branch straight away and merge after. Then decide about orders already placed: under $20 of difference, honour it. More than that, write to the customer and offer a full refund or the right price. Do not just cancel.

## Publish the site

Merging to `main` starts a deploy to https://preview.stitch-ash.com. A scheduled run tries again later.

Check that it really published:

```sh
git ls-remote origin main
curl -s https://preview.stitch-ash.com/__build.json
```

The two commit numbers must match. A green run is not proof. See [the QA checklist](../qa-checklist.md).

A deploy goes through while Shopify's "Opening soon" password is on, so the preview keeps up before launch. Nobody can check out until you turn that password off, which is on the opening-day list below.

## Not for sale yet

The hoodie and the patch are **Draft** in Shopify (Olive, 2027-01-01), so the site does not show them. Set each one to Active when its sample is in your hands and has passed [quality.md](quality.md). The questions about it on the About page come back by themselves.

## Opening day

Do these in order. Each one is a yes or no.

**Business**

- [ ] Must-do list in [legal.md](legal.md) is finished
- [ ] Tax permit or a written reason none is needed: [money-and-tax.md](money-and-tax.md)
- [ ] A real sample of every product for sale is in your hands and passed [quality.md](quality.md)
- [ ] Prices come from quotes, not guesses: [pricing.md](pricing.md)

**Store**

- [ ] Shipping and terms pages are published in Shopify. Refund, privacy and contact are (2027-01-01)
- [ ] An email address on the domain sends and receives
- [ ] Shopify Payments is on, with a bank account
- [ ] Sales tax settings match your registrations
- [ ] Stock numbers are real, or the item says it is made to order with a true lead time
- [ ] Order notification reaches your phone
- [ ] The two waiting routines are switched on: open orders, and stock. See [automation.md](automation.md)
- [ ] Two-step login on Shopify, Cloudflare, GitHub, the domain registrar, the bank and email. Recovery codes printed

**Prove it**

- [ ] Remove the store password (Olive only)
- [ ] On a phone, off your own wifi, buy the cheapest item with a real card
- [ ] The confirmation email arrives and reads right
- [ ] Total, tax and shipping are what you expect
- [ ] Buy a label, refund the order, see the refund arrive
- [ ] `www.stitch-ash.com` shows the shop, not a password page
- [ ] A test message from the contact page reaches your inbox

If any of the last seven fail, put the password back and fix it.

## Alerts in Discord

New orders, started checkouts and refunds post to `stitch-ash-shop` in the olivepasta server, without customer details. Shopify has no cart alert for a site like this one: [cart webhooks cover its own themes only](https://shopify.dev/docs/api/admin-graphql/latest/enums/WebhookSubscriptionTopic).

What is sent is in `server/utils/shop-alert.ts`. After changing which events there are, log in as above and run `pnpm webhooks:plan`, then `pnpm webhooks:apply`, with `SHOPIFY_WEBHOOK_KEY` from the secret `stitch-ash-discord` in namespace `apps`. The site holds the same key and the Discord address as Cloudflare Pages secrets.

## Close or pause the store

Reasons: a safety problem, no stock, illness, a wrong price you cannot fix quickly, holiday.

1. For one product: set `status: DRAFT` in its file, plan, apply.
2. For everything: Shopify admin, Online Store, Preferences, turn on password protection.
3. Write to everyone with an open order the same day. Templates in [fulfillment.md](fulfillment.md).
4. Pausing does not pause duties: open orders, refunds and tax filings carry on.

## When something breaks

First ten minutes: is money or a customer affected? If yes, stop the harm first (draft the product, or turn on the password), then look for the cause.

| What you see | Look here first | Then |
| --- | --- | --- |
| Site is down | [Cloudflare status](https://www.cloudflarestatus.com) | Roll back in Cloudflare Pages, Deployments, "Rollback" |
| Checkout is down | [Shopify status](https://www.shopifystatus.com) | Wait. Post a short note. Do not take card details any other way |
| Site shows old prices | Compare `__build.json` with `main` | Start the deploy workflow by hand |
| Site says "Unavailable" | The storefront token | `pnpm shopify:doctor` |
| Orders stopped | Buy something yourself on a phone | Payments page in Shopify for holds or messages |
| A login leaked | Revoke it at the source before anything else | Issue a new one, update nixlab, check recent changes |
| Shopify account locked or payout held | The email and banner in admin | Send what they ask for the same day. See [money-and-tax.md](money-and-tax.md) |
| Strange orders arriving fast | Do not ship. Hold them | [returns-and-support.md](returns-and-support.md) |

Afterwards write five lines in the log: when, what broke, who it touched, what fixed it, what stops it next time.

## Regular checks

Paperclip does the daily look at the site and the weekly comparison with the catalog. See [automation.md](automation.md). These are yours:

| When | What |
| --- | --- |
| Weekly | Open the site on a phone, put one item in the cart, reach checkout. Send yourself a contact message |
| Monthly | Read the list of Shopify apps and staff and remove what you do not use |
| Every quarter | Prices ([pricing.md](pricing.md)), passwords and recovery codes, domain renewal date, every claim on every product page |
| Every year | Export orders, customers and payouts and store them with the tax records |

## Open questions for Olive

1. **Let the site publish while the store is closed?** Recommended: make the checkout check a warning until opening day, then a hard stop again.
2. **What email address should customers write to?** Recommended: `hello@stitch-ash.com`.
3. **Who else can get in if you cannot?** Recommended: a sealed copy of recovery codes with one person you trust.

## Sources checked

This repository on 2026-12-26: `flake.nix`, `scripts/catalog.ts`, `.github/workflows/deploy.yml`, `scripts/ci/`, [shopify-bot-bootstrap.md](../shopify-bot-bootstrap.md), [declarative-business.md](../declarative-business.md). Store state read through Shopify's Admin API the same day.

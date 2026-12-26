# What runs where

Regular work runs in Paperclip on a schedule. Creative, one-time and development work happens in the terminal, with Olive and omp.

## Which one?

Ask: **would the instructions be the same next week?** Yes: Paperclip. No: terminal.

| Paperclip | Terminal |
| --- | --- |
| Checks, counts, reminders, reports | Design, Studio, lettering |
| Comparing the store with the catalog | Changing the store |
| Noticing that something broke | Fixing it |
| Saying a price is too low | Choosing a price |
| Saying a customer has waited a day | Answering the customer |
| Saying stock is low | Ordering more |
| Listing claims without proof | Writing the page |
| Reminding about a date | Research, suppliers, launches, posts |

## How work crosses over

**Paperclip to terminal.** An agent that finds something files one unassigned issue: "TERMINAL: what is wrong". It holds the evidence, the page or file, and how to tell it is fixed. Olive opens omp in this repository and says "do STI-123". When it is merged, she closes the issue. If agents cannot see it is fixed, they say so in the Monday summary. They do not chase.

**Terminal to Paperclip.** Done the same thing by hand three times? Write it as a routine: which playbook, what to read, what to report, when to stay quiet. Add it to the table below and to Paperclip's config in the same week.

**The rules live in one place:** these playbooks. Paperclip agents read them from `main`. Change a rule here and the agents follow it at their next run. Only names, schedules and who does what live in Paperclip's config.

## The routines

Times are Pacific.

| When | What | Agent | Playbook |
| --- | --- | --- | --- |
| Daily 8:00 | Is the live site up, right, and current? | qa-verifier | [store](store.md) |
| Weekdays 9:00 | Messages and signups waiting | storefront-lead | [returns and support](returns-and-support.md) |
| Monday 9:00 | One-page summary for Olive, with one decision | ash-gm | [README](README.md) |
| Wednesday 10:00 | Store matches catalog, prices pay | commerce-eng | [store](store.md), [pricing](pricing.md) |
| 1st of the month | Month on a page | merch-lead | [money](money-and-tax.md) |
| 2 January, April, July, October | Prices, losses, suppliers, claims, rules | merch-lead | [pricing](pricing.md), [vendors](vendors.md), [legal](legal.md) |
| 1 January, April, June, September | Tax date coming | ash-gm | [money](money-and-tax.md) |

**Written, switched off until opening day:**

| When | What | Agent | Playbook |
| --- | --- | --- | --- |
| Weekdays 8:30 | Orders about to be late, parcels stuck | commerce-eng | [fulfillment](fulfillment.md) |
| Friday 10:00 | What to reorder | commerce-eng | [fulfillment](fulfillment.md) |

**Switched off for good, because they are creative or already done elsewhere:** the hourly art round, weekly art-bug triage, and the daily design-token check, which CI does on every pull request.

design-lead has no routines. It answers if Olive asks.

## What agents may never do

Contact customers or suppliers, spend, refund, publish, change the live store, open pull requests, approve a design, or put customer details in an issue.

## Changing the setup

It is a file: `charts/paperclip/companies.json` in `casazza-info/paperclip-deploy`. Change it by pull request. A job applies it to Paperclip after the merge. Changes made by hand in Paperclip's screens are overwritten.

- A routine is known by its **title**. A new title makes a second routine and leaves the old one running. To retire one, set `"status": "paused"`. Deleting it from the file does nothing.
- To see it: https://paperclip.casazza.io, company "Stitch and Ash", Routines.

## Is it worth having?

Every quarter, for each routine: did it change what anyone did? If it was quiet for three months because nothing can go wrong, make it rarer. If its reports were ignored, make it shorter or end it. Agents wake only for a routine or an issue given to them. They do not check in on their own.

#!/usr/bin/env tsx
// Prints what every product earns at its catalog price. `pnpm pricing sku-001=120` tries another price.
import { loadCatalogDirectory } from "../src/catalog/load.ts";
import { addOn, goodsFor, guesses, loadPricing, monthly, once, order, priceFor, reaches } from "../src/catalog/pricing.ts";

const pricing = await loadPricing("catalog/pricing.yaml");
const products = await loadCatalogDirectory("catalog/products");
const tries = new Map(process.argv.slice(2).map(arg => {
  const [handle, price] = arg.split("=");
  if (!handle || !pricing.products[handle] || !(Number(price) > 0)) throw new Error(`expected something like sku-001=120, got "${arg}"`);
  return [handle, Number(price)];
}));

const usd = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(n).toFixed(2)}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;
const { low, high } = pricing.target;
let missed = false;

for (const product of products) {
  const entry = pricing.products[product.handle];
  if (!entry) throw new Error(`${product.handle} has no costs in catalog/pricing.yaml`);
  for (const [name, route] of Object.entries(entry.routes)) {
    const current = name === entry.current;
    for (const price of tries.has(product.handle) ? [tries.get(product.handle)!] : [...new Set(product.variants.map(v => Number(v.price)))]) {
      const now = order(pricing, route, price), bad = order(pricing, route, price, true);
      const verdict = !reaches(now.markup, low) ? "TOO LOW" : now.markup > high ? "above target" : "on target";
      if (current && !reaches(now.markup, low)) missed = true;
      console.log(`\n${product.title} at ${usd(price)}${current ? "" : " (alternative)"}: ${route.title}`);
      console.log(`  goods ${usd(now.goods)}  postage ${usd(now.postage)}  card ${usd(now.card)}  losses ${usd(now.losses)}  shipping paid by customer ${usd(now.shipping)}`);
      console.log(`  profit ${usd(now.profit)} an order, ${pct(now.markup)} on cost: ${verdict}`);
      const extra = addOn(pricing, route, price);
      console.log(`  added to another order ${usd(extra.profit)}, ${pct(extra.markup)} on cost`);
      console.log(`  bad stretch ${usd(bad.profit)} an order, ${pct(bad.markup)} on cost`);
      console.log(`  price for ${pct(low)}: ${usd(priceFor(pricing, route, low))}, for ${pct(high)}: ${usd(priceFor(pricing, route, high))}; no profit at ${usd(priceFor(pricing, route, 0))}`);
      console.log(`  at ${usd(price)} the goods may cost at most ${usd(goodsFor(pricing, route, price, low))} for ${pct(low)}`);
      if (now.profit > 0) console.log(`  orders to cover a month of fixed costs: ${Math.ceil(monthly(pricing) / now.profit)}; to earn back samples: ${Math.ceil(once(pricing) / now.profit)}`);
      if (entry.market && (price < entry.market.low || price > entry.market.high)) console.log(`  outside what similar shops charge: ${usd(entry.market.low)} to ${usd(entry.market.high)}`);
      const unsure = guesses(route);
      if (unsure.length) console.log(`  still guesses: ${unsure.map(l => `${l.name} ${usd(l.cost)}`).join(", ")}`);
    }
  }
}
if (missed) {
  console.log(`\nAt least one price is under the ${pct(low)} target. See docs/operations/pricing.md.`);
  process.exitCode = 1;
}

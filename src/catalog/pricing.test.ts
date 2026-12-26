import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadCatalogDirectory } from "./load.js";
import { addOn, goodsFor, loadPricing, order, priceFor, PricingSchema, reaches, type Route } from "./pricing.js";

const estimate = "estimate" as const;
const route: Route = {
  title: "test",
  postage: { cost: 9, status: estimate },
  supplierCoversFaults: false,
  costs: [{ name: "a", cost: 4, status: estimate }, { name: "b", cost: 1, status: estimate }],
};
const pricing = PricingSchema.parse({
  target: { low: 0.5, high: 1 },
  order: { shippingCharged: 8, freeShippingFrom: 70, cardRate: 0.03, cardFixed: 0.3, salesTax: 0, chargebackFee: 15 },
  losses: { faulty: 0.05, lost: 0.05, refunded: 0.01, chargeback: 0.01 },
  badCase: { losses: 2, costs: 2 },
  fixed: { monthly: [], once: [] },
  products: { x: { current: "r", routes: { r: route } } },
});
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.005, `${a} is not ${b}`);

describe("pricing", () => {
  it("counts postage, card fee and every loss against the price and the shipping charged", () => {
    const o = order(pricing, route, 12);
    near(o.card, 0.9); // 3% of $20, plus 30 cents
    near(o.losses, 1.95); // 10% of $14 replaced, 1% of $20 refunded, 1% of $35 charged back
    near(o.profit, 3.15); // 20 - 5 - 9 - 0.90 - 1.95
    near(o.markup, 3.15 / 8.85); // the customer's $8 is not part of our cost
  });

  it("pays the postage itself once shipping is free", () => {
    near(order(pricing, route, 69).shipping, 8);
    near(order(pricing, route, 70).shipping, 0);
    assert.ok(order(pricing, route, 70).profit < order(pricing, route, 69).profit);
  });

  it("does not charge faults to us when the supplier covers them", () => {
    near(order(pricing, route, 12).losses - order(pricing, { ...route, supplierCoversFaults: true }, 12).losses, 1.4);
  });

  it("is worse in a bad stretch and better as an add-on", () => {
    assert.ok(order(pricing, route, 12, true).profit < order(pricing, route, 12).profit);
    assert.ok(addOn(pricing, route, 12).profit > order(pricing, route, 12).profit);
  });

  it("finds the lowest price for a profit, and the cost that price allows", () => {
    const price = priceFor(pricing, route, 0.5);
    assert.ok(reaches(order(pricing, route, price).markup, 0.5));
    assert.ok(!reaches(order(pricing, route, price - 1).markup, 0.5));
    near(order(pricing, route, 30, false, goodsFor(pricing, route, 30, 0.5)).markup, 0.5);
  });

  it("has costs for every product we sell", async () => {
    const real = await loadPricing("catalog/pricing.yaml");
    const handles = (await loadCatalogDirectory("catalog/products")).map(p => p.handle).sort();
    assert.deepEqual(Object.keys(real.products).sort(), handles);
  });
});

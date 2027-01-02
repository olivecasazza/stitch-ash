import assert from "node:assert/strict";
import test from "node:test";
import { ALERTS } from "../../server/utils/shop-alert.ts";

const person = { email: "zoe@example.com", customer: { first_name: "Zoe" }, shipping_address: { address1: "1 Main St" } };

test("an order says what sold and for how much", () => {
  const text = ALERTS["orders/create"]!({ ...person, id: 7, name: "#1002", total_price: "145.00", currency: "USD", line_items: [{ quantity: 1, title: "Hoodie", variant_title: "L" }, { quantity: 2, title: "Keychain", variant_title: null }] });
  assert.match(text, /#1002\*\*, 145\.00 USD\n1 × Hoodie, L\n2 × Keychain\n.*orders\/7/);
});

test("no alert names the customer", () => {
  for (const alert of Object.values(ALERTS)) assert.doesNotMatch(alert({ ...person, id: 7, order_id: 7 }), /zoe|Main St/i);
});

test("a refund counts what came back, not what was bought", () => {
  assert.match(ALERTS["refunds/create"]!({ order_id: 7, refund_line_items: [{ quantity: 1, line_item: { quantity: 3, title: "Keychain" } }] }), /1 × Keychain/);
});

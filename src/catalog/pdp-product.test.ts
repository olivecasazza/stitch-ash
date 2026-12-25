import assert from "node:assert/strict";
import test from "node:test";

import { resolveSizeValues, resolveVariantId } from "../../app/utils/pdp-product";

test("size values come from Shopify variants when there is a real choice", () => {
  assert.deepEqual(resolveSizeValues({ variantTitles: ["S", "M", "L"], staticLabels: ["STALE"] }), ["S", "M", "L"]);
});

test("a single \"Default Title\" variant is not a size choice", () => {
  // Shopify's placeholder for a single-variant product. Counting it would give
  // a one-variant product two "sizes" and render a size picker it does not
  // have.
  assert.deepEqual(resolveSizeValues({ variantTitles: ["Default Title"], staticLabels: [] }), ["One size"]);
});

test("a real single size is preserved rather than flattened", () => {
  assert.deepEqual(resolveSizeValues({ variantTitles: ["One size"], staticLabels: [] }), ["One size"]);
});

test("static labels remain the fallback when Shopify exposes no titles", () => {
  assert.deepEqual(resolveSizeValues({ variantTitles: [], staticLabels: ["S", "M"] }), ["S", "M"]);
});

test("an unreadable size falls back rather than rendering an empty picker", () => {
  assert.deepEqual(resolveSizeValues({ variantTitles: ["  "], staticLabels: [] }), ["One size"]);
});

const SIZED = [
  { id: "gid://variant/1", title: "S", availableForSale: true },
  { id: "gid://variant/2", title: "M", availableForSale: true },
  { id: "gid://variant/3", title: "XXL", availableForSale: false },
];

test("the selected size selects that size's variant, not the first one", () => {
  // The money bug. Taking "first available variant" regardless of the
  // selection means a customer who picks XXL is served S.
  assert.equal(resolveVariantId({ variants: SIZED, selectedSize: "M" }), "gid://variant/2");
});

test("a selected size that is sold out does not silently become another size", () => {
  // Still the customer's chosen variant; the page renders the sold-out state.
  assert.equal(resolveVariantId({ variants: SIZED, selectedSize: "XXL" }), "gid://variant/3");
});

test("no selection falls back to the first purchasable variant", () => {
  assert.equal(resolveVariantId({ variants: SIZED }), "gid://variant/1");
});

test("a size the store does not spell the same way falls back instead of returning nothing", () => {
  assert.equal(resolveVariantId({ variants: SIZED, selectedSize: "2XL" }), "gid://variant/1");
});

test("no variants means no cart id", () => {
  assert.equal(resolveVariantId({ variants: [] }), null);
  assert.equal(resolveVariantId({ variants: [{ id: null, title: "S" }] }), null);
});

test("an entirely sold-out product still resolves so the page can say so", () => {
  const soldOut = [{ id: "gid://variant/9", title: "S", availableForSale: false }];
  assert.equal(resolveVariantId({ variants: soldOut, selectedSize: "S" }), "gid://variant/9");
});

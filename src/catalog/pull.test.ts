import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parse } from "yaml";
import { pullProduct } from "./pull.ts";
import type { CatalogProduct, ShopifyProduct } from "./schema.ts";

const file = await readFile("catalog/products/sku-001.yaml", "utf8");
const ours = parse(file) as CatalogProduct;
const store = (): ShopifyProduct => ({
  id: "gid://shopify/Product/1", title: ours.title, handle: ours.handle, status: ours.status,
  productType: ours.productType ?? null, vendor: ours.vendor ?? null, tags: [...ours.tags!].reverse(), bodyHtml: ours.bodyHtml!,
  options: ours.options!,
  variants: ours.variants.map(v => ({ id: v.sku, sku: v.sku, price: v.price, selectedOptions: [], inventoryPolicy: v.inventoryPolicy!, inventoryQuantity: 0 })),
}) as ShopifyProduct;

test("a store that agrees leaves the file exactly as it is", () => {
  assert.equal(pullProduct(file, store()), file);
});

test("what was changed in Shopify reaches the file, and prices stay text", () => {
  const live = store();
  live.title = "Heavy hoodie";
  live.bodyHtml = "<p>New words.</p>";
  live.variants[2]!.price = "130.00";
  const pulled = parse(pullProduct(file, live)) as CatalogProduct;
  assert.deepEqual([pulled.title, pulled.bodyHtml], ["Heavy hoodie", "<p>New words.</p>"]);
  assert.deepEqual(pulled.variants.map(v => v.price), ["125.00", "125.00", "130.00", "125.00", "125.00"]);
});

test("a size added in Shopify is reported, never dropped", () => {
  const live = store();
  live.variants.push({ ...live.variants[0]!, sku: "sku-001-3XL" });
  assert.throws(() => pullProduct(file, live), /sku-001-3XL/);
});

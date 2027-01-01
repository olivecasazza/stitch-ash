import { Document, parseDocument, Scalar } from "yaml";
import type { ShopifyProduct } from "./schema.js";

/**
 * Shopify is the record for everything said about a product. This rewrites a catalog file to
 * say what the store says, keeping its comments and layout, so the copy in git can be checked,
 * priced and reviewed.
 */
export function pullProduct(yaml: string, remote: ShopifyProduct): string {
  const doc: Document = parseDocument(yaml);
  const body = new Scalar(remote.bodyHtml ?? "");
  body.type = "BLOCK_LITERAL";
  const fields = { title: remote.title, productType: remote.productType ?? "", vendor: remote.vendor ?? "", status: remote.status, bodyHtml: body };
  for (const [key, value] of Object.entries(fields)) doc.set(key, value);

  const tags = (doc.toJS().tags ?? []) as string[];
  if ([...tags].sort().join() !== [...remote.tags].sort().join()) doc.set("tags", doc.createNode(remote.tags));

  const ours = doc.toJS().variants as { sku: string; price: string; inventoryPolicy?: string }[];
  const skus = (list: { sku: string }[]) => list.map(v => v.sku).sort().join(", ");
  if (skus(ours) !== skus(remote.variants)) {
    throw new Error(`${remote.handle}: Shopify sells ${skus(remote.variants)}, the catalog file lists ${skus(ours)}. Add or remove the variant in the file by hand.`);
  }
  ours.forEach((variant, i) => {
    const live = remote.variants.find(v => v.sku === variant.sku)!;
    if (live.price !== variant.price) {
      const price = new Scalar(live.price);
      price.type = "QUOTE_DOUBLE";
      doc.setIn(["variants", i, "price"], price);
    }
    if (live.inventoryPolicy && live.inventoryPolicy !== variant.inventoryPolicy) doc.setIn(["variants", i, "inventoryPolicy"], live.inventoryPolicy);
  });
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
}

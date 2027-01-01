/**
 * What an open piece shows and which variant it sells, kept out of the page so it
 * can be tested without a browser.
 */
import type { ProductPicture } from '../data/pictures'
import type { Model } from '../stitch/products'
import type { ProductSpecSection } from './product-specs'

export interface Piece {
  handle: string;
  name: string;
  price: string;
  about: string;
  details: ProductSpecSection[];
  sizes: string[];
  pictures: ProductPicture[];
  /** The pictures are Studio renderings, and the page has to say so. */
  rendered: boolean;
  /** Which 3D model draws the piece live over those renderings. */
  model?: Model;
  variants: PdpVariant[];
}

export interface PdpVariant {
  id?: string | null;
  title?: string | null;
  availableForSale?: boolean | null;
}

/**
 * The size options a piece offers, from Shopify's variant titles in store order.
 * "Default Title" is Shopify's placeholder for a product with one variant, never a size.
 */
export function resolveSizeValues(variantTitles: string[]): string[] {
  const titles = variantTitles.map(title => title.trim()).filter(title => title !== "" && title !== "Default Title");
  return titles.length ? titles : ["One size"];
}

export interface ResolveVariantIdInput {
  variants: PdpVariant[];
  /** The size the customer has selected, when the page offers a choice. */
  selectedSize?: string | null;
}

/**
 * Which variant id goes in the cart.
 *
 * The selected size must select that size's variant. Picking "the first
 * available variant" regardless of the selection means a customer who chooses
 * XXL is served whatever the store happened to list first — a silent wrong
 * order, which is the most expensive kind of bug on a storefront.
 *
 * Falls back to the first purchasable variant when there is no usable
 * selection (single-variant product, or a size label the store does not
 * spell the same way), and to the first variant at all when nothing is
 * purchasable, so the page can still render the sold-out state honestly
 * instead of hiding itself.
 */
export function resolveVariantId(input: ResolveVariantIdInput): string | null {
  const variants = input.variants.filter((variant): variant is PdpVariant & { id: string } => Boolean(variant?.id));

  if (variants.length === 0) return null;

  const selectedSize = (input.selectedSize ?? "").trim();
  if (selectedSize !== "") {
    const byTitle = variants.find(variant => (variant.title ?? "").trim() === selectedSize);
    if (byTitle?.id) return byTitle.id;
  }

  const purchasable = variants.find(variant => variant.availableForSale);
  return (purchasable ?? variants[0]!).id;
}

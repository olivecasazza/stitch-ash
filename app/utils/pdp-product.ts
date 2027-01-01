/**
 * What an open piece shows and which variant it sells, kept out of the page so it
 * can be tested without a browser.
 */
import type { ProductAccordionSection, ProductPicture } from '../data/products'
import type { Model } from '../stitch/products'

export interface Piece {
  handle: string;
  name: string;
  price: string;
  about: string;
  details: ProductAccordionSection[];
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

export interface ResolveSizeValuesInput {
  /** Variant titles as returned by the Storefront API, in store order. */
  variantTitles: string[];
  /** Labels from the static array's `sizes`, e.g. `["S","M","L"]`. */
  staticLabels: string[];
}

/**
 * The size options a piece offers.
 *
 * Shopify's titles are authoritative when there is a real choice to make.
 * "Default Title" is Shopify's placeholder for a single-variant product and is
 * never a size, so it is filtered out before the multi-option test — otherwise
 * a one-variant product reads as two options and shows a size picker it does
 * not have. The static list is the pre-launch fallback; "One size" is the
 * honest last resort.
 */
export function resolveSizeValues(input: ResolveSizeValuesInput): string[] {
  const variantTitles = input.variantTitles
    .map(title => (title ?? "").trim())
    .filter(title => title !== "" && title !== "Default Title");

  if (variantTitles.length > 1) return variantTitles;

  const staticLabels = input.staticLabels.map(label => (label ?? "").trim()).filter(label => label !== "");
  if (staticLabels.length > 0) return staticLabels;

  return variantTitles.length === 1 ? variantTitles : ["One size"];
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

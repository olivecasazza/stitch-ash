import type { Model } from '../stitch/products'
import type { View } from '../stitch/view'

/**
 * The three pieces, as the repo knows them. Shopify is the source of truth on
 * the live site for names, prices and facts; this mirror fills in when it returns
 * nothing, and carries the pictures until there are photographs. `details` must match the
 * catalog YAML word for word (src/catalog/product-copy.test.ts).
 */
export interface ProductSize {
    label: string
    value: string
}

export interface ProductAccordionSection {
    label: string
    /** One fact per line, DESIGN.md "Product copy". */
    lines: string[]
}

export interface ProductPicture {
    src: string
    alt: string
    /** Lit as if the pointer were over it, for small sizes where the resting light is too dim to read. */
    thumb?: string
    /** Where the live rendering looks for this picture. Omitted: the framing saved in Studio. */
    view?: Partial<View>
}

export interface StaticProduct {
    /** Shopify handle and URL slug. */
    handle: string
    name: string
    /** Whole US dollars. */
    price: number
    /** One "One size" entry for unsized pieces. */
    sizes: ProductSize[]
    details: ProductAccordionSection[]
    /** Exported from studio/, and labelled as renderings on the page. They win over Shopify's pictures: delete them once real photographs are uploaded. */
    renders: ProductPicture[]
    /** The 3D model drawn live over the renders, lit by the pointer. */
    model: Model
}

export const PRODUCTS: StaticProduct[] = [
    {
        handle: 'sku-001',
        name: 'Hoodie',
        price: 110,
        details: [
            { label: 'Material', lines: ['420 gsm fleece.', '75% cotton, 25% polyester.'] },
            { label: 'Fit', lines: ['Oversized, dropped shoulder.', '65 cm across the chest in L.', 'No drawcord.'] },
            { label: 'Embroidery', lines: ['Grey thread on black, darker towards the middle.', '34 cm circle on the back.', 'The same circle on every size.'] },
            { label: 'Care', lines: ['Cold wash, inside out.', 'Tumble dry low or hang.', 'Do not dry-clean.'] },
            { label: 'Shipping & Returns', lines: ['Made to order.', 'Tracked shipping.', 'No returns. Faulty or wrong items replaced.'] },
        ],
        sizes: [{ label: 'S', value: 'S' }, { label: 'M', value: 'M' }, { label: 'L', value: 'L' }, { label: 'XL', value: 'XL' }, { label: 'XXL', value: 'XXL' }],
        renders: [
            { src: '/renders/hoodie.webp', thumb: '/renders/thumb/hoodie.webp', alt: 'Black hoodie from the back, a circle of grey stitched lettering that darkens towards the middle' },
            { src: '/renders/hoodie-close.webp', thumb: '/renders/thumb/hoodie-close.webp', alt: 'The stitched letters up close', view: { frame: 17.5, panx: -7.8, pany: 7.5 } },
        ],
        model: 'hoodie',
    },
    {
        handle: 'sku-002',
        name: 'Keychain',
        price: 15,
        details: [
            { label: 'Material', lines: ['Black twill.', 'Corded edge.', 'Metal split ring.'] },
            { label: 'Size', lines: ['14 × 3 cm.'] },
            { label: 'Embroidery', lines: ['Black thread on black.'] },
            { label: 'Care', lines: ['Spot clean only.'] },
            { label: 'Shipping & Returns', lines: ['Tracked shipping.', 'No returns. Faulty or wrong items replaced.'] },
        ],
        sizes: [{ label: 'One size', value: 'one-size' }],
        renders: [
            { src: '/renders/keychain.webp', thumb: '/renders/thumb/keychain.webp', alt: 'Black flight-tag keychain, stitch & ash in black thread, metal split ring' },
            { src: '/renders/keychain-close.webp', thumb: '/renders/thumb/keychain-close.webp', alt: 'The eyelet, ring and lettering up close', view: { frame: 7, panx: 3.8, pany: 0.3 } },
        ],
        model: 'keychain',
    },
    {
        handle: 'sku-003',
        name: 'Patch',
        price: 12,
        details: [
            { label: 'Material', lines: ['Black twill.', 'Corded edge.'] },
            { label: 'Size', lines: ['Round, 9 cm across.'] },
            { label: 'Embroidery', lines: ['Grey thread on black.', 'The inner rings are printed.'] },
            { label: 'Application', lines: ['Adhesive back, or sew on.'] },
            { label: 'Care', lines: ['Sewn on: cold wash, inside out.'] },
            { label: 'Shipping & Returns', lines: ['Tracked shipping.', 'No returns. Faulty or wrong items replaced.'] },
        ],
        sizes: [{ label: 'One size', value: 'one-size' }],
        renders: [
            { src: '/renders/patch.webp', thumb: '/renders/thumb/patch.webp', alt: 'Round black patch, stitch & ash in rings of grey thread' },
            { src: '/renders/patch-close.webp', thumb: '/renders/thumb/patch-close.webp', alt: 'The stitched letters up close', view: { frame: 4.6, panx: -1.9, pany: 1.9 } },
        ],
        model: 'patch',
    },
]

/** The rendering a listing shows for a handle Shopify has no picture for. */
export function renderOf(handle: string) {
    const first = PRODUCTS.find(p => p.handle === handle)?.renders[0]
    return first && { src: first.thumb ?? first.src, alt: first.alt }
}

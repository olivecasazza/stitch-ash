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
}

export const PRODUCTS: StaticProduct[] = [
    {
        handle: 'sku-001',
        name: 'Hoodie',
        price: 110,
        details: [
            { label: 'Material', lines: ['Heavyweight fleece.'] },
            { label: 'Fit', lines: ['Oversized.'] },
            { label: 'Embroidery', lines: ['Grey thread on black.', 'Large circle on the back.'] },
            { label: 'Care', lines: ['Cold wash, inside out.', 'Tumble dry low or hang.', 'Do not dry-clean.'] },
            { label: 'Shipping & Returns', lines: ['Made to order.', 'Tracked shipping.', 'No returns. Faulty or wrong items replaced.'] },
        ],
        sizes: [{ label: 'S', value: 'S' }, { label: 'M', value: 'M' }, { label: 'L', value: 'L' }, { label: 'XL', value: 'XL' }, { label: 'XXL', value: 'XXL' }],
        renders: [
            { src: '/renders/hoodie.webp', alt: 'Black hoodie from the back, a circle of grey stitched lettering between the shoulders' },
            { src: '/renders/hoodie-close.webp', alt: 'The stitched circle up close' },
        ],
    },
    {
        handle: 'sku-002',
        name: 'Keychain',
        price: 10,
        details: [
            { label: 'Material', lines: ['Black twill.', 'Corded edge.', 'Metal split ring.'] },
            { label: 'Size', lines: ['14 × 3 cm.'] },
            { label: 'Embroidery', lines: ['Grey thread on black.'] },
            { label: 'Care', lines: ['Spot clean only.'] },
            { label: 'Shipping & Returns', lines: ['Tracked shipping.', 'No returns. Faulty or wrong items replaced.'] },
        ],
        sizes: [{ label: 'One size', value: 'one-size' }],
        renders: [
            { src: '/renders/keychain.webp', alt: 'Black flight-tag keychain, stitch & ash in grey thread, metal split ring' },
            { src: '/renders/keychain-close.webp', alt: 'The eyelet, ring and lettering up close' },
        ],
    },
    {
        handle: 'sku-003',
        name: 'Patch',
        price: 6,
        details: [
            { label: 'Material', lines: ['Black twill.', 'Corded edge.'] },
            { label: 'Size', lines: ['6 × 6 cm design area.'] },
            { label: 'Embroidery', lines: ['Grey thread on black.'] },
            { label: 'Application', lines: ['Adhesive back, or sew on.'] },
            { label: 'Care', lines: ['Sewn on: cold wash, inside out.'] },
            { label: 'Shipping & Returns', lines: ['Tracked shipping.', 'No returns. Faulty or wrong items replaced.'] },
        ],
        sizes: [{ label: 'One size', value: 'one-size' }],
        renders: [
            { src: '/renders/patch.webp', alt: 'Square black patch, stitch & ash in grey thread over two lines' },
            { src: '/renders/patch-close.webp', alt: 'The stitched letters up close' },
        ],
    },
]

/** The rendering a listing shows for a handle Shopify has no picture for. */
export const renderOf = (handle: string) => PRODUCTS.find(p => p.handle === handle)?.renders[0]

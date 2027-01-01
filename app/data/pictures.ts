import type { Model } from '../stitch/products'
import type { View } from '../stitch/view'

/**
 * The renderings that stand in until a piece has photographs, by Shopify handle. Names, prices,
 * sizes, descriptions and stock all come from Shopify and are not repeated here.
 */
export interface ProductPicture {
    src: string
    alt: string
    /** Lit as if the pointer were over it, for small sizes where the resting light is too dim to read. */
    thumb?: string
    /** Where the live rendering looks for this picture. Omitted: the framing saved in Studio. */
    view?: Partial<View>
}

export interface Rendered {
    /** Exported from studio/, and labelled as renderings on the page. They win over Shopify's pictures: delete the entry once real photographs are uploaded. */
    renders: ProductPicture[]
    /** The 3D model drawn live over the renders, lit by the pointer. */
    model: Model
}

export const RENDERED: Record<string, Rendered> = {
    'sku-001': {
        renders: [
            { src: '/renders/hoodie.webp', thumb: '/renders/thumb/hoodie.webp', alt: 'Black hoodie from the back, a circle of dark grey stitched lettering' },
            { src: '/renders/hoodie-close.webp', thumb: '/renders/thumb/hoodie-close.webp', alt: 'The stitched letters up close', view: { frame: 9, panx: -9.5, pany: 10, bold: 4.5 } },
        ],
        model: 'hoodie',
    },
    'sku-002': {
        renders: [
            { src: '/renders/keychain.webp', thumb: '/renders/thumb/keychain.webp', alt: 'Black flight-tag keychain, bare winter trees in black thread with stitch & ash in the gaps between them, metal split ring' },
            { src: '/renders/keychain-close.webp', thumb: '/renders/thumb/keychain-close.webp', alt: 'The stitched branches up close', view: { frame: 6, panx: -1, pany: 0 } },
        ],
        model: 'keychain',
    },
    'sku-003': {
        renders: [
            { src: '/renders/patch.webp', thumb: '/renders/thumb/patch.webp', alt: 'Round black patch, stitch & ash in rings of dark grey thread' },
            { src: '/renders/patch-close.webp', thumb: '/renders/thumb/patch-close.webp', alt: 'The stitched letters up close', view: { frame: 4.6, panx: -1.9, pany: 1.9, bold: 4.5 } },
        ],
        model: 'patch',
    },
}

/** The rendering a listing shows for a handle Shopify has no picture for. */
export function renderOf(handle: string) {
    const first = RENDERED[handle]?.renders[0]
    return first && { src: first.thumb ?? first.src, alt: first.alt }
}

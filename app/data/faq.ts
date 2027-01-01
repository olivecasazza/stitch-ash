/**
 * The About page. What is true of every order is explained here
 * once, and every piece links to it. What is true of one piece belongs in its Shopify description.
 * Only what is true today: no delivery date until a supplier has given one in writing.
 */

/** Word for word catalog/returns/default.yaml (src/catalog/product-copy.test.ts). */
export const RETURNS = [
    'Keychains and patches: send them back unused within 30 days for a refund. You pay the postage. A patch that has been peeled cannot come back.',
    'Hoodies: made for you, so no returns or exchanges.',
    'Faulty or wrong: we replace it, whatever it is.',
]

export const ABOUT = [
    'Stitch & Ash makes embroidered pieces in black: a hoodie, a keychain and a patch.',
    'Each one carries the name, in lettering drawn for it. On the hoodie and patch it turns in rings. On the keychain it hides between winter trees.',
]

export interface Question {
    /** The address of the answer, /about#<id>. */
    id: string
    ask: string
    /** One paragraph each. */
    answer: string[]
    /** Two-column figures under the answer. */
    figures?: [string, string][]
    link?: { to: string, name: string }
}

export const QUESTIONS: Question[] = [
    {
        id: 'shipping',
        ask: 'What does shipping cost?',
        answer: ['We ship within the US only, always with tracking.'],
        figures: [['Standard', '$8, free from $70'], ['Express', '$15']],
    },
    { id: 'made-to-order', ask: 'Is it ready to ship?', answer: ['The hoodie is made after you order it, so it takes longer than the keychain and patch.'] },
    { id: 'returns', ask: 'Can I return it?', answer: [...RETURNS, 'For any of these, send us a message first.'], link: { to: '/contact', name: 'Contact' } },
    {
        id: 'sizes',
        ask: 'Which hoodie size do I need?',
        answer: ['It is cut oversized. Lay a hoodie you like flat, measure from armpit to armpit, and compare it with the sizes on the hoodie.'],
        link: { to: '/product/sku-001', name: 'Hoodie' },
    },
    { id: 'patch', ask: 'How do I put the patch on?', answer: ['Peel the back and press it on. Sew it on if it will be washed.'] },
    { id: 'pictures', ask: 'Are these photographs?', answer: ['No. They are renderings of the designs, and the stitching on the real thing may differ slightly.'] },
    { id: 'order', ask: 'Where is my order?', answer: ['Sign in with the email you ordered with.'], link: { to: '/account', name: 'Orders' } },
]

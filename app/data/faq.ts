/**
 * The About page. What is true of every order is explained here
 * once, and every piece links to it. What is true of one piece belongs in its Shopify description.
 * Only what is true today. A delivery time needs a supplier behind it.
 */

/** Word for word catalog/returns/default.yaml (src/catalog/product-copy.test.ts). */
export const RETURNS = [
    'Keychains and patches: send them back unused within 30 days for a refund. You pay the postage. A patch that has been peeled cannot come back.',
    'Hoodies: made for you, so no returns or exchanges.',
    'Faulty or wrong: we replace it, whatever it is.',
]

export const ABOUT = [
    'Stitch & Ash makes embroidered pieces in black.',
    'Each one carries the name, in lettering drawn for it: turning in rings, or hidden between winter trees.',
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
    /** Only asked while this product is for sale, by Shopify handle. */
    about?: string
}

export const QUESTIONS: Question[] = [
    {
        id: 'shipping',
        ask: 'What does shipping cost?',
        answer: ['We ship within the US only, always with tracking.'],
        figures: [['Standard', '$8, free from $70'], ['Express', '$15']],
    },
    { id: 'delivery', ask: 'When will it arrive?', answer: ['We post within a week of your order. Standard shipping then takes 3 to 7 days.'] },
    // Apliiq: about a week to make, 1 to 5 days in the post. https://help.apliiq.com/portal/en/kb/articles/how-long-does-it-take-to-get-my-order
    { id: 'made-to-order', ask: 'How long does a hoodie take?', answer: ['It is made after you order it. Allow up to three weeks.'], about: 'sku-001' },
    { id: 'returns', ask: 'Can I return it?', answer: [...RETURNS, 'For any of these, send us a message first.'], link: { to: '/contact', name: 'Contact' } },
    {
        id: 'sizes',
        ask: 'Which hoodie size do I need?',
        answer: ['It is cut oversized. Lay a hoodie you like flat, measure from armpit to armpit, and compare it with the sizes on the hoodie.'],
        link: { to: '/product/sku-001', name: 'Hoodie' },
        about: 'sku-001',
    },
    { id: 'patch', ask: 'How do I put the patch on?', answer: ['Peel the back and press it on. Sew it on if it will be washed.'], about: 'sku-003' },
    { id: 'pictures', ask: 'Are these photographs?', answer: ['No. They are renderings of the designs, and the stitching on the real thing may differ slightly.'] },
    { id: 'order', ask: 'Where is my order?', answer: ['Sign in with the email you ordered with.'], link: { to: '/account', name: 'Orders' } },
]

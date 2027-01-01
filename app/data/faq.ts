/**
 * The About page. Shipping, returns and sizes are explained here once, and every piece links to it.
 * Only what is true today: no delivery date until a supplier has given one in writing.
 */

/** Word for word catalog/returns/default.yaml (src/catalog/product-copy.test.ts). */
export const RETURNS = 'No returns. Faulty or wrong items replaced.'

export const ABOUT = [
    'Stitch & Ash makes embroidered pieces in black: a hoodie, a keychain and a patch.',
    'Each one carries the name, in lettering drawn for it. On the hoodie and patch it turns in rings. On the keychain it hides between winter trees.',
]

export interface Question {
    /** The address of the answer, /about#<id>. */
    id: string
    ask: string
    answer: string
    /** Two-column figures under the answer. */
    figures?: [string, string][]
    link?: { to: string, name: string }
}

export const QUESTIONS: Question[] = [
    {
        id: 'shipping',
        ask: 'What does shipping cost?',
        answer: 'We ship within the US only, always with tracking.',
        figures: [['Standard', '$8, free from $70'], ['Express', '$15']],
    },
    { id: 'made-to-order', ask: 'Is it ready to ship?', answer: 'The hoodie is made after you order it, so it takes longer than the keychain and patch.' },
    { id: 'returns', ask: 'Can I return it?', answer: `${RETURNS} If something is wrong, send us a message.`, link: { to: '/contact', name: 'Contact' } },
    {
        id: 'sizes',
        ask: 'Which hoodie size do I need?',
        answer: 'It is cut oversized. Lay a hoodie you like flat, measure from armpit to armpit, and compare.',
        figures: [['S', '59 cm'], ['M', '62 cm'], ['L', '65 cm'], ['XL', '68 cm'], ['XXL', '71 cm']],
    },
    { id: 'patch', ask: 'How do I put the patch on?', answer: 'Peel the back and press it on. Sew it on if it will be washed.' },
    { id: 'pictures', ask: 'Are these photographs?', answer: 'No. They are renderings of the designs, and the stitching on the real thing may differ slightly.' },
    { id: 'order', ask: 'Where is my order?', answer: 'Sign in with the email you ordered with.', link: { to: '/account', name: 'Orders' } },
]

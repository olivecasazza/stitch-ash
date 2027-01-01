export interface Message {
    id: string
    kind: string
    name?: string
    email: string
    description?: string
    sku?: string | null
    createdAt: string
}

/** One message as an email. Nothing a visitor typed reaches the headers, except an address that can only be an address. */
export function mail(m: Message, from: string, to: string): string {
    const text = [`From: ${m.name || '(no name)'} <${m.email}>`, `Sent: ${m.createdAt}`, ...(m.sku ? [`Product: ${m.sku}`] : []), '', m.description ?? `(${m.kind})`].join('\n')
    const bytes = new TextEncoder().encode(text)
    const body = btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/.{76}/g, '$&\r\n')
    const reply = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(m.email) ? [`Reply-To: ${m.email}`] : []
    return [
        `From: Stitch & Ash <${from}>`,
        `To: ${to}`,
        ...reply,
        'Subject: Message from the shop',
        `Message-ID: <${m.id.replace(/[^\w-]/g, '-')}@${from.split('@')[1]}>`,
        `Date: ${new Date(m.createdAt).toUTCString()}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8',
        'Content-Transfer-Encoding: base64',
        '',
        body,
    ].join('\r\n')
}

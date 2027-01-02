/** What Shopify tells us about, and how each reads in Discord. Never who the customer is. */
const ADMIN = 'https://admin.shopify.com/store/stitch-and-ash'

const money = (amount: unknown, currency: unknown) => `${Number(amount ?? 0).toFixed(2)} ${currency ?? 'USD'}`
const items = (lines: any[] = []) =>
    lines.map(l => `${l.quantity} × ${[l.title, l.variant_title].filter(Boolean).join(', ')}`).join('\n')

export const ALERTS: Record<string, (body: any) => string> = {
    'orders/create': o => `**New order ${o.name}**, ${money(o.total_price, o.currency)}\n${items(o.line_items)}\n<${ADMIN}/orders/${o.id}>`,
    'checkouts/create': c => `**Checkout started**, ${money(c.total_price, c.currency)}\n${items(c.line_items)}`,
    'refunds/create': r => `**Refund made**\n${items(r.refund_line_items?.map((l: any) => ({ ...l.line_item, quantity: l.quantity })))}\n<${ADMIN}/orders/${r.order_id}>`,
}

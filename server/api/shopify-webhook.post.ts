import { ALERTS } from '../utils/shop-alert'

/**
 * Shopify posts here (scripts/webhooks.ts) and the news goes to Discord.
 * The key in the address proves it is Shopify. Checking Shopify's signature instead would put
 * the app's secret, which can change the whole shop, on this public site.
 */
export default defineEventHandler(async (event) => {
    const env = event.context.cloudflare?.env ?? process.env
    if (!env.SHOPIFY_WEBHOOK_KEY || getQuery(event).key !== env.SHOPIFY_WEBHOOK_KEY)
        throw createError({ statusCode: 401, statusMessage: 'Not allowed.' })

    const alert = ALERTS[getHeader(event, 'x-shopify-topic') ?? '']
    if (!alert) throw createError({ statusCode: 400, statusMessage: 'Unknown topic.' })

    const content = alert(await readBody(event)).slice(0, 2000)
    const sent = await fetch(env.DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
    })
    // anything but success makes Shopify try again later
    if (!sent.ok) throw createError({ statusCode: 503, statusMessage: 'Discord did not take it.' })
    return { ok: true }
})

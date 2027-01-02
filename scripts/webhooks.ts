#!/usr/bin/env tsx
/** The Shopify webhooks that feed Discord. `plan` shows what would change, `apply` changes it. */
import { ALERTS } from "../server/utils/shop-alert.ts";
import { buildAdminClient, shopifyAdminFetch } from "../src/catalog/shopify-admin.ts";

// the same site by its Cloudflare name: Shopify refuses to post to the shop's own domains
const SITE = "https://stitch-ash-web.pages.dev/api/shopify-webhook";

const command = process.argv[2];
const key = process.env.SHOPIFY_WEBHOOK_KEY;
if (!["plan", "apply"].includes(command ?? "") || !key) {
  console.error("Usage: SHOPIFY_WEBHOOK_KEY=... pnpm webhooks:plan | webhooks:apply");
  process.exit(2);
}

type Hook = { id: string; topic: string; uri: string };
const client = await buildAdminClient();
const { webhookSubscriptions } = await shopifyAdminFetch(client, `{ webhookSubscriptions(first: 100) { nodes { id topic uri } } }`) as {
  webhookSubscriptions: { nodes: Hook[] };
};
const uri = `${SITE}?key=${key}`;
const want = Object.keys(ALERTS).map(topic => topic.toUpperCase().replace("/", "_"));
const ours = webhookSubscriptions.nodes.filter(h => h.uri.startsWith(SITE));
const keep = ours.filter(h => h.uri === uri && want.includes(h.topic));
const add = want.filter(topic => !keep.some(h => h.topic === topic));
const remove = ours.filter(h => !keep.includes(h));

for (const topic of add) console.log(`+ ${topic}`);
for (const h of remove) console.log(`- ${h.topic}`);
if (!add.length && !remove.length) console.log("webhooks: nothing to change");

if (command === "apply") {
  const run = async (query: string, variables: Record<string, unknown>) => {
    const [result] = Object.values(await shopifyAdminFetch(client, query, variables) as Record<string, { userErrors: { message: string }[] }>);
    if (result!.userErrors.length) throw new Error(result!.userErrors.map(e => e.message).join(", "));
  };
  for (const topic of add) await run(`mutation ($topic: WebhookSubscriptionTopic!, $hook: WebhookSubscriptionInput!) {
    webhookSubscriptionCreate(topic: $topic, webhookSubscription: $hook) { userErrors { message } }
  }`, { topic, hook: { uri, format: "JSON" } });
  for (const { id } of remove) await run(`mutation ($id: ID!) { webhookSubscriptionDelete(id: $id) { userErrors { message } } }`, { id });
  console.log("webhooks: applied");
}

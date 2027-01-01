import type { ReturnsPolicy } from "./schema.js";
import { shopifyAdminFetch, type AdminClient } from "./shopify-admin.js";

/** The refund policy as Shopify stores it: one paragraph a line. */
export function refundPolicyBody(policy: ReturnsPolicy): string {
  const text = (line: string) => line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return policy.lines.map(line => `<p>${text(line)}</p>`).join("\n");
}

export async function getRefundPolicy(client: AdminClient): Promise<string> {
  const { shop } = await shopifyAdminFetch(client, `{ shop { shopPolicies { type body } } }`) as {
    shop: { shopPolicies: { type: string; body: string }[] };
  };
  return shop.shopPolicies.find(p => p.type === "REFUND_POLICY")?.body ?? "";
}

export async function applyRefundPolicy(client: AdminClient, body: string): Promise<void> {
  const { shopPolicyUpdate } = await shopifyAdminFetch(client, `
    mutation setPolicy($policy: ShopPolicyInput!) {
      shopPolicyUpdate(shopPolicy: $policy) { shopPolicy { body } userErrors { field message } }
    }
  `, { policy: { type: "REFUND_POLICY", body } }) as {
    shopPolicyUpdate: { shopPolicy: { body: string } | null; userErrors: { message: string }[] };
  };
  if (shopPolicyUpdate.userErrors.length || !shopPolicyUpdate.shopPolicy) {
    throw new Error(`Refund policy not saved: ${shopPolicyUpdate.userErrors.map(e => e.message).join(", ") || "no policy returned"}`);
  }
}

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { ReturnsPolicySchema, type ReturnsPolicy } from "./schema.js";

/**
 * STI-681: the returns loader, mirroring `loadShippingPolicies` exactly —
 * same schema-validated parse, same aggregated validation error.
 *
 * The single source of the returns promise: policies.ts writes it to Shopify as the
 * refund policy, and the About page shows the same words.
 */
export async function loadReturnsPolicies(dir: string): Promise<ReturnsPolicy[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const yamlFiles = entries.filter(e => e.isFile() && e.name.endsWith(".yaml"));

  const policies: ReturnsPolicy[] = [];
  const errors: string[] = [];

  for (const entry of yamlFiles) {
    const content = await readFile(join(dir, entry.name), "utf-8");
    const raw = parseYaml(content);
    const result = ReturnsPolicySchema.safeParse(raw);
    if (!result.success) {
      errors.push(`${entry.name}: ${result.error.message}`);
      continue;
    }
    policies.push(result.data);
  }

  if (errors.length > 0) {
    throw new Error(`Catalog validation errors:\n${errors.join("\n")}`);
  }

  return policies;
}